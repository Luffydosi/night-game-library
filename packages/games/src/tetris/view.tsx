import React, { useEffect, useRef } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { useLiveController } from '../shared/liveInput';
import { playGameSfx } from '../shared/sfx';
import {
  TETRIS_COLORS,
  TETRIS_COLS,
  TETRIS_ROWS,
  computeGhostY,
  getPieceBlocks,
  type TetrisState,
  type TetrominoKind,
} from './rules';

function MiniTetromino({ kind, x, y, cell = 11 }: { kind: TetrominoKind; x: number; y: number; cell?: number }) {
  const blocks = getPieceBlocks({ kind, rot: 0, x: 0, y: 0 });
  const minX = Math.min(...blocks.map((b) => b.x));
  const minY = Math.min(...blocks.map((b) => b.y));
  return (
    <g transform={`translate(${x}, ${y})`}>
      {blocks.map((b, i) => (
        <rect
          key={i}
          x={(b.x - minX) * cell}
          y={(b.y - minY) * cell}
          width={cell - 1.5}
          height={cell - 1.5}
          rx={2}
          fill={TETRIS_COLORS[kind]}
          stroke="#0f172a"
          strokeWidth={0.8}
        />
      ))}
    </g>
  );
}

export function TetrisView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as TetrisState;
  const myId = s.players.includes(userId) ? userId : s.players[0]!;
  const myBoard = s.boards[myId]!;
  const isSeated = s.players.includes(userId);
  const canPlay = isSeated && !s.done && !myBoard.eliminated && canAct;

  const { sendInput } = useLiveController({ enabled: canPlay, onLiveInput });
  const prevLinesRef = useRef<number | null>(null);

  useEffect(() => {
    if (prevLinesRef.current !== null && myBoard.lines > prevLinesRef.current) {
      playGameSfx('score');
    }
    prevLinesRef.current = myBoard.lines;
  }, [myBoard.lines]);

  const cellSize = 22;
  const sidebarW = 92;
  const leftPad = 68;
  const w = leftPad + TETRIS_COLS * cellSize + sidebarW;
  const h = TETRIS_ROWS * cellSize + 16;

  const activeCells = new Set(getPieceBlocks(myBoard.active).map((b) => `${b.x},${b.y}`));
  const ghostY = computeGhostY(myBoard.grid, myBoard.active);
  const ghostCells = new Set(
    ghostY !== myBoard.active.y
      ? getPieceBlocks({ ...myBoard.active, y: ghostY }).map((b) => `${b.x},${b.y}`)
      : []
  );
  const nextList = myBoard.nextQueue && myBoard.nextQueue.length > 0 ? myBoard.nextQueue.slice(0, 3) : [myBoard.nextKind];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Tetris</strong> · Lv {myBoard.level} · Lines {myBoard.lines}
          {myBoard.clearBanner ? ` · ${myBoard.clearBanner}` : ''}
        </span>
        <span style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.players.map((p) => (
            <span key={p} style={{ fontWeight: 700, opacity: s.boards[p]?.eliminated ? 0.45 : 1 }}>
              {playerLabel(lobby, p)}: {s.boards[p]?.score ?? 0}
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" aria-label="Tetris board" style={{ background: '#070b14', borderRadius: 12 }}>
          {/* Left HOLD Slot */}
          <rect x={8} y={8} width={54} height={68} rx={6} fill="#111827" stroke={myBoard.holdUsed ? '#334155' : '#64748b'} strokeWidth={1.5} />
          <text x={35} y={23} textAnchor="middle" fill="#94a3b8" fontSize={10} fontWeight={800}>
            HOLD
          </text>
          {myBoard.holdKind && <MiniTetromino kind={myBoard.holdKind} x={14} y={32} cell={10} />}

          {/* Playfield */}
          <rect x={leftPad} y={8} width={TETRIS_COLS * cellSize} height={TETRIS_ROWS * cellSize} fill="#111827" stroke="#334155" strokeWidth={2} />
          {myBoard.grid.map((row, r) =>
            row.map((cell, c) => {
              const key = `${c},${r}`;
              const isAct = activeCells.has(key);
              const isGhost = !isAct && !cell && ghostCells.has(key);
              const fill = isAct
                ? TETRIS_COLORS[myBoard.active.kind]
                : cell
                  ? TETRIS_COLORS[cell]
                  : null;
              if (!fill) {
                return (
                  <g key={`${r}-${c}`}>
                    <rect
                      x={leftPad + c * cellSize + 0.5}
                      y={8 + r * cellSize + 0.5}
                      width={cellSize - 1}
                      height={cellSize - 1}
                      fill="#161f33"
                    />
                    {isGhost && (
                      <rect
                        x={leftPad + c * cellSize + 2}
                        y={8 + r * cellSize + 2}
                        width={cellSize - 4}
                        height={cellSize - 4}
                        rx={3}
                        fill="none"
                        stroke={TETRIS_COLORS[myBoard.active.kind]}
                        strokeOpacity={0.65}
                        strokeDasharray="3 2"
                        strokeWidth={1.5}
                      />
                    )}
                  </g>
                );
              }
              return (
                <g key={`${r}-${c}`}>
                  <rect
                    x={leftPad + c * cellSize + 1}
                    y={8 + r * cellSize + 1}
                    width={cellSize - 2}
                    height={cellSize - 2}
                    rx={3}
                    fill={fill}
                    stroke="#0f172a"
                    strokeWidth={1}
                  />
                  <rect
                    x={leftPad + c * cellSize + 3}
                    y={8 + r * cellSize + 3}
                    width={cellSize - 6}
                    height={4}
                    rx={1}
                    fill="rgba(255,255,255,0.35)"
                  />
                </g>
              );
            })
          )}

          {/* Right NEXT 3-Queue */}
          <rect x={leftPad + TETRIS_COLS * cellSize + 8} y={8} width={76} height={190} rx={6} fill="#111827" stroke="#334155" strokeWidth={1.5} />
          <text x={leftPad + TETRIS_COLS * cellSize + 46} y={24} textAnchor="middle" fill="#94a3b8" fontSize={10} fontWeight={800}>
            NEXT
          </text>
          {nextList.map((k, idx) => (
            <MiniTetromino key={idx} kind={k} x={leftPad + TETRIS_COLS * cellSize + 22} y={36 + idx * 50} cell={10} />
          ))}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            <button type="button" disabled={!canPlay} onPointerDown={() => sendInput({ dx: -1 }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: -1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ◀
            </button>
            <button type="button" disabled={!canPlay} onPointerDown={() => sendInput({ dx: 1 }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: 1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▶
            </button>
            <button
              type="button"
              disabled={!canPlay}
              onPointerDown={() => {
                playGameSfx('tap');
                sendInput({ ability: true }, true);
              }}
              onPointerUp={() => sendInput({ ability: false }, true)}
              onClick={() => sendInput({ ability: true }, true)}
              style={{ minWidth: 44, minHeight: 44 }}
            >
              ↻ Rot
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={!canPlay}
              onPointerDown={() => {
                playGameSfx('hit');
                sendInput({ fire: true }, true);
              }}
              onPointerUp={() => sendInput({ fire: false }, true)}
              onClick={() => sendInput({ fire: true }, true)}
              style={{ minWidth: 56, minHeight: 44 }}
            >
              Drop
            </button>
            <button
              type="button"
              className="btn-teal"
              disabled={!canPlay || myBoard.holdUsed}
              onPointerDown={() => {
                playGameSfx('card');
                sendInput({ hold: true }, true);
              }}
              onPointerUp={() => sendInput({ hold: false }, true)}
              onClick={() => sendInput({ hold: true }, true)}
              style={{ minHeight: 44 }}
            >
              Hold
            </button>
          </div>
          {isSeated && (
            <button
              type="button"
              className="btn-danger"
              data-action="sdk-forfeit"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'forfeit' })}
              style={{ minHeight: 44 }}
            >
              Top Out
            </button>
          )}
        </div>
      ) : (
        <ScorePodium
          players={s.players}
          scores={Object.fromEntries(s.players.map((p) => [p, s.boards[p]?.score ?? 0]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}

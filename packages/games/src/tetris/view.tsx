import React from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { useLiveController } from '../shared/liveInput';
import {
  TETRIS_COLORS,
  TETRIS_COLS,
  TETRIS_ROWS,
  getPieceBlocks,
  type TetrisState,
} from './rules';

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
  const cellSize = 22;
  const w = TETRIS_COLS * cellSize + 84;
  const h = TETRIS_ROWS * cellSize + 16;

  const activeCells = new Set(getPieceBlocks(myBoard.active).map((b) => `${b.x},${b.y}`));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Tetris</strong> · Score {myBoard.score} · Lines {myBoard.lines}
        </span>
        <span style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.players.map((p) => (
            <span key={p} style={{ fontWeight: 700, opacity: s.boards[p]?.eliminated ? 0.45 : 1 }}>
              {playerLabel(lobby, p)}: {s.boards[p]?.score ?? 0}
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 110 }}>
        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" aria-label="Tetris board" style={{ background: '#090d16', borderRadius: 12 }}>
          <rect x={8} y={8} width={TETRIS_COLS * cellSize} height={TETRIS_ROWS * cellSize} fill="#111827" stroke="#334155" strokeWidth={2} />
          {myBoard.grid.map((row, r) =>
            row.map((cell, c) => {
              const isAct = activeCells.has(`${c},${r}`);
              const fill = isAct
                ? TETRIS_COLORS[myBoard.active.kind]
                : cell
                  ? TETRIS_COLORS[cell]
                  : null;
              if (!fill) {
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={8 + c * cellSize + 0.5}
                    y={8 + r * cellSize + 0.5}
                    width={cellSize - 1}
                    height={cellSize - 1}
                    fill="#161f33"
                  />
                );
              }
              return (
                <rect
                  key={`${r}-${c}`}
                  x={8 + c * cellSize + 1}
                  y={8 + r * cellSize + 1}
                  width={cellSize - 2}
                  height={cellSize - 2}
                  rx={3}
                  fill={fill}
                  stroke="#0f172a"
                  strokeWidth={1}
                />
              );
            })
          )}
          <text x={8 + TETRIS_COLS * cellSize + 12} y={32} fill="#94a3b8" fontSize={12} fontWeight={700}>
            NEXT
          </text>
          <text x={8 + TETRIS_COLS * cellSize + 12} y={62} fill={TETRIS_COLORS[myBoard.nextKind]} fontSize={26} fontWeight={900}>
            {myBoard.nextKind}
          </text>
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
            <button type="button" disabled={!canPlay} onPointerDown={() => sendInput({ ability: true }, true)} onPointerUp={() => sendInput({ ability: false }, true)} onClick={() => sendInput({ ability: true }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ↻ Rot
            </button>
            <button type="button" className="btn-primary" disabled={!canPlay} onPointerDown={() => sendInput({ fire: true }, true)} onPointerUp={() => sendInput({ fire: false }, true)} onClick={() => sendInput({ fire: true }, true)} style={{ minWidth: 56, minHeight: 44 }}>
              Drop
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

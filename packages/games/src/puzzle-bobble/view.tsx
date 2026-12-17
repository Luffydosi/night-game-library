import React, { useEffect, useRef } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint, useLiveController } from '../shared/liveInput';
import { playGameSfx } from '../shared/sfx';
import {
  PB_BOARD_H,
  PB_BOARD_W,
  PB_BUBBLE_R,
  PB_COLORS,
  cellCenter,
  type PuzzleBobbleState,
} from './rules';

export function PuzzleBobbleView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as PuzzleBobbleState;
  const myId = s.players.includes(userId) ? userId : s.players[0]!;
  const myBoard = s.boards[myId]!;
  const isSeated = s.players.includes(userId);
  const canPlay = isSeated && !s.done && !myBoard.eliminated && canAct;

  const { sendInput } = useLiveController({ enabled: canPlay, onLiveInput });
  const prevScoreRef = useRef<number | null>(null);

  useEffect(() => {
    if (prevScoreRef.current !== null && myBoard.score > prevScoreRef.current) {
      playGameSfx('score');
    }
    prevScoreRef.current = myBoard.score;
  }, [myBoard.score]);

  const ceilingDrop = Math.min(48, Math.floor(myBoard.shotsFired / 6) * 8);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Puzzle Bobble</strong> · Shots {myBoard.shotsFired}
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
        <svg
          viewBox={`0 0 ${PB_BOARD_W} ${PB_BOARD_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Puzzle Bobble board"
          style={{ background: '#0b1224', borderRadius: 12, border: '3px solid #334155', cursor: canPlay ? 'crosshair' : 'default' }}
          onPointerMove={(e) => {
            if (!canPlay) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (pt) sendInput({ aimX: pt.x, aimY: pt.y });
          }}
          onClick={(e) => {
            if (!canPlay) return;
            playGameSfx('hit');
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (pt) sendInput({ aimX: pt.x, aimY: pt.y, fire: true }, true);
          }}
        >
          {/* Steel ceiling bar */}
          <rect x={0} y={0} width={PB_BOARD_W} height={6 + ceilingDrop} fill="#334155" />
          <line x1={0} y1={6 + ceilingDrop} x2={PB_BOARD_W} y2={6 + ceilingDrop} stroke="#94a3b8" strokeWidth={2} />

          {/* Danger bottom deadline */}
          <line x1={0} y1={PB_BOARD_H - 58} x2={PB_BOARD_W} y2={PB_BOARD_H - 58} stroke="#ef4444" strokeWidth={2} strokeDasharray="6 6" opacity={0.7} />

          {/* Glossy Shaded Arcade Bubbles */}
          {myBoard.grid.map((row, r) =>
            row.map((colorIdx, c) => {
              if (colorIdx === null) return null;
              const ctr = cellCenter(r, c);
              return (
                <g key={`${r}-${c}`}>
                  <circle
                    cx={ctr.x}
                    cy={ctr.y}
                    r={PB_BUBBLE_R - 1}
                    fill={PB_COLORS[colorIdx] ?? '#ffffff'}
                    stroke="#0f172a"
                    strokeWidth={1.4}
                  />
                  <circle cx={ctr.x - 4} cy={ctr.y - 4} r={3.5} fill="#ffffff" opacity={0.45} />
                </g>
              );
            })
          )}

          {/* Active flying projectile */}
          {myBoard.activeShot && (
            <g>
              <circle
                cx={myBoard.activeShot.x}
                cy={myBoard.activeShot.y}
                r={PB_BUBBLE_R - 1}
                fill={PB_COLORS[myBoard.activeShot.colorIdx] ?? '#ffffff'}
                stroke="#ffffff"
                strokeWidth={1.6}
              />
              <circle cx={myBoard.activeShot.x - 4} cy={myBoard.activeShot.y - 4} r={3.5} fill="#ffffff" opacity={0.5} />
            </g>
          )}

          {/* Bub/Bob Geared Aim Cannon & Loaded + Next Bubbles */}
          <circle cx={PB_BOARD_W / 2} cy={PB_BOARD_H - 28} r={22} fill="#1e293b" stroke="#64748b" strokeWidth={2} strokeDasharray="5 3" />
          <line
            x1={PB_BOARD_W / 2}
            y1={PB_BOARD_H - 28}
            x2={PB_BOARD_W / 2 + Math.cos(myBoard.aimAngle) * 52}
            y2={PB_BOARD_H - 28 + Math.sin(myBoard.aimAngle) * 52}
            stroke="#e2e8f0"
            strokeWidth={4}
            strokeLinecap="round"
          />
          <circle
            cx={PB_BOARD_W / 2}
            cy={PB_BOARD_H - 28}
            r={PB_BUBBLE_R - 1}
            fill={PB_COLORS[myBoard.currentColor] ?? '#ffffff'}
            stroke="#ffffff"
            strokeWidth={2}
          />
          <text x={34} y={PB_BOARD_H - 38} textAnchor="middle" fill="#94a3b8" fontSize={8} fontWeight={800}>
            NEXT
          </text>
          <circle
            cx={34}
            cy={PB_BOARD_H - 22}
            r={9.5}
            fill={PB_COLORS[myBoard.nextColor] ?? '#ffffff'}
            stroke="#cbd5e1"
            strokeWidth={1.4}
          />
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <button type="button" disabled={!canPlay} onPointerDown={() => sendInput({ dx: -1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: -1 }, true)} style={{ minHeight: 44 }}>
              ◀ Aim
            </button>
            <button type="button" disabled={!canPlay} onPointerDown={() => sendInput({ dx: 1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: 1 }, true)} style={{ minHeight: 44 }}>
              Aim ▶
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
              style={{ minHeight: 44 }}
            >
              Shoot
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
              Concede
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

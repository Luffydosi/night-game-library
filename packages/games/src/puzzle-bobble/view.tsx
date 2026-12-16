import React from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint, useLiveController } from '../shared/liveInput';
import {
  PB_BOARD_H,
  PB_BOARD_W,
  PB_BUBBLE_R,
  PB_COLORS,
  PB_ROWS,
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Puzzle Bobble</strong>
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
        <svg
          viewBox={`0 0 ${PB_BOARD_W} ${PB_BOARD_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Puzzle Bobble board"
          style={{ background: '#0f172a', borderRadius: 12, border: '2px solid #334155', cursor: canPlay ? 'crosshair' : 'default' }}
          onPointerMove={(e) => {
            if (!canPlay) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (pt) sendInput({ aimX: pt.x, aimY: pt.y });
          }}
          onClick={(e) => {
            if (!canPlay) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (pt) sendInput({ aimX: pt.x, aimY: pt.y, fire: true }, true);
          }}
        >
          {/* Danger bottom line */}
          <line x1={0} y1={PB_BOARD_H - 58} x2={PB_BOARD_W} y2={PB_BOARD_H - 58} stroke="#ef4444" strokeWidth={2} strokeDasharray="6 6" opacity={0.6} />

          {/* Grid Bubbles */}
          {myBoard.grid.map((row, r) =>
            row.map((colorIdx, c) => {
              if (colorIdx === null) return null;
              const ctr = cellCenter(r, c);
              return (
                <circle
                  key={`${r}-${c}`}
                  cx={ctr.x}
                  cy={ctr.y}
                  r={PB_BUBBLE_R - 1}
                  fill={PB_COLORS[colorIdx] ?? '#ffffff'}
                  stroke="#ffffff"
                  strokeWidth={1.2}
                />
              );
            })
          )}

          {/* Active projectile */}
          {myBoard.activeShot && (
            <circle
              cx={myBoard.activeShot.x}
              cy={myBoard.activeShot.y}
              r={PB_BUBBLE_R - 1}
              fill={PB_COLORS[myBoard.activeShot.colorIdx] ?? '#ffffff'}
              stroke="#ffffff"
              strokeWidth={1.5}
            />
          )}

          {/* Aim cannon + loaded bubble */}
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
          <circle
            cx={34}
            cy={PB_BOARD_H - 24}
            r={9}
            fill={PB_COLORS[myBoard.nextColor] ?? '#ffffff'}
            stroke="#94a3b8"
            strokeWidth={1.2}
          />
          {rNotice(PB_ROWS)}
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
            <button type="button" className="btn-primary" disabled={!canPlay} onPointerDown={() => sendInput({ fire: true }, true)} onPointerUp={() => sendInput({ fire: false }, true)} onClick={() => sendInput({ fire: true }, true)} style={{ minHeight: 44 }}>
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

function rNotice(_r: number) {
  return null;
}

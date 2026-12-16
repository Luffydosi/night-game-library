import React from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { useLiveController } from '../shared/liveInput';
import { DINO_GROUND_Y, DINO_H, DINO_W, DINO_X, type ChromeDinoState } from './rules';

export function ChromeDinoView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as ChromeDinoState;
  const me = s.runners.find((r) => r.playerId === userId);
  const canRun = Boolean(me && me.alive && !s.done && canAct);
  const { sendInput } = useLiveController({ enabled: canRun, onLiveInput });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Chrome Dino</strong> · Speed {Math.round(s.speed)}
        </span>
        <span style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.runners.map((r) => (
            <span key={r.playerId} style={{ color: r.color, opacity: r.alive ? 1 : 0.45, fontWeight: 700 }}>
              {playerLabel(lobby, r.playerId)}: {Math.round(r.distance)}m
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 110 }}>
        <svg viewBox={`0 0 ${DINO_W} ${DINO_H}`} preserveAspectRatio="xMidYMid meet" aria-label="Chrome Dino desert" style={{ background: '#1e293b', borderRadius: 12 }}>
          <line x1={0} y1={DINO_GROUND_Y} x2={DINO_W} y2={DINO_GROUND_Y} stroke="#94a3b8" strokeWidth={3} />
          {s.obstacles.map((o) => (
            <rect
              key={o.id}
              x={o.x}
              y={o.y}
              width={o.w}
              height={o.h}
              rx={4}
              fill={o.kind === 'ptero-high' ? '#f59e0b' : '#22c55e'}
            />
          ))}
          {s.runners.map((r, idx) =>
            r.alive ? (
              <rect
                key={r.playerId}
                x={DINO_X - 13 + idx * 4}
                y={r.y - (r.ducking ? 24 : 42)}
                width={26}
                height={r.ducking ? 24 : 42}
                rx={5}
                fill={r.color}
                stroke={r.playerId === userId ? '#ffffff' : 'none'}
                strokeWidth={2}
              />
            ) : null
          )}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <button type="button" className="btn-primary" disabled={!canRun} onPointerDown={() => sendInput({ fire: true }, true)} onPointerUp={() => sendInput({ fire: false }, true)} onClick={() => sendInput({ fire: true }, true)} style={{ minHeight: 44 }}>
              Jump ▲
            </button>
            <button type="button" disabled={!canRun} onPointerDown={() => sendInput({ dy: 1 }, true)} onPointerUp={() => sendInput({ dy: 0 }, true)} onClick={() => sendInput({ dy: 1 }, true)} style={{ minHeight: 44 }}>
              Duck ▼
            </button>
          </div>
          {s.players.includes(userId) && (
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
          scores={Object.fromEntries(s.runners.map((r) => [r.playerId, Math.round(r.distance)]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}

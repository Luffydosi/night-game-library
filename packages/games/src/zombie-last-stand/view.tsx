import React from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint, useLiveController } from '../shared/liveInput';
import { ZLS_H, ZLS_MAX_WAVES, ZLS_W, type ZombieLastStandState } from './rules';

export function ZombieLastStandView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as ZombieLastStandState;
  const me = s.survivors.find((sv) => sv.playerId === userId);
  const canFight = Boolean(me && !me.dead && !me.downed && !s.done && canAct);
  const { sendInput } = useLiveController({ enabled: canFight, onLiveInput });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>★ Zombie Last Stand</strong> · Wave {s.wave}/{ZLS_MAX_WAVES}
          {s.betweenWaveTicks > 0 ? ' (Break!)' : ''}
        </span>
        <span style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.survivors.map((sv) => (
            <span key={sv.playerId} style={{ color: sv.color, opacity: sv.dead ? 0.45 : 1, fontWeight: 700 }}>
              {playerLabel(lobby, sv.playerId)}: {sv.hp}HP
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 110 }}>
        <svg
          viewBox={`0 0 ${ZLS_W} ${ZLS_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Zombie Last Stand arena"
          style={{ background: '#111827', borderRadius: 12, cursor: canFight ? 'crosshair' : 'default', touchAction: 'none' }}
          onPointerDown={(e) => {
            if (!canFight) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (pt) sendInput({ aimX: pt.x, aimY: pt.y, fire: true }, true);
          }}
          onPointerMove={(e) => {
            if (!canFight) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (pt) sendInput({ aimX: pt.x, aimY: pt.y });
          }}
          onPointerUp={() => {
            if (!canFight) return;
            sendInput({ fire: false }, true);
          }}
        >
          {s.zombies.map((z) => (
            <circle
              key={z.id}
              cx={z.x}
              cy={z.y}
              r={z.kind === 'brute' ? 16 : z.kind === 'runner' ? 9 : 12}
              fill={z.kind === 'brute' ? '#991b1b' : z.kind === 'runner' ? '#84cc16' : '#16a34a'}
              stroke="#052e16"
              strokeWidth={2}
            />
          ))}
          {s.bullets.map((b) => (
            <circle key={b.id} cx={b.x} cy={b.y} r={3.5} fill="#fde047" />
          ))}
          {s.survivors.map((sv) =>
            !sv.dead ? (
              <g key={sv.playerId}>
                <circle
                  cx={sv.x}
                  cy={sv.y}
                  r={14}
                  fill={sv.downed ? '#64748b' : sv.color}
                  stroke={sv.playerId === userId ? '#ffffff' : '#0f172a'}
                  strokeWidth={2.5}
                />
                {sv.downed && (
                  <text x={sv.x} y={sv.y - 18} textAnchor="middle" fill="#f87171" fontSize={12} fontWeight={800}>
                    DOWN
                  </text>
                )}
              </g>
            ) : null
          )}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            <button type="button" disabled={!canFight} onPointerDown={() => sendInput({ dx: -1, dy: 0 }, true)} onPointerUp={() => sendInput({ dx: 0, dy: 0 }, true)} onClick={() => sendInput({ dx: -1, dy: 0 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ◀
            </button>
            <button type="button" disabled={!canFight} onPointerDown={() => sendInput({ dx: 0, dy: -1 }, true)} onPointerUp={() => sendInput({ dx: 0, dy: 0 }, true)} onClick={() => sendInput({ dx: 0, dy: -1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▲
            </button>
            <button type="button" disabled={!canFight} onPointerDown={() => sendInput({ dx: 0, dy: 1 }, true)} onPointerUp={() => sendInput({ dx: 0, dy: 0 }, true)} onClick={() => sendInput({ dx: 0, dy: 1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▼
            </button>
            <button type="button" disabled={!canFight} onPointerDown={() => sendInput({ dx: 1, dy: 0 }, true)} onPointerUp={() => sendInput({ dx: 0, dy: 0 }, true)} onClick={() => sendInput({ dx: 1, dy: 0 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▶
            </button>
            <button type="button" className="btn-primary" disabled={!canFight} onPointerDown={() => sendInput({ fire: true }, true)} onPointerUp={() => sendInput({ fire: false }, true)} onClick={() => sendInput({ fire: true }, true)} style={{ minHeight: 44 }}>
              Shoot ({me?.ammo ?? 0})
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
              Abandon
            </button>
          )}
        </div>
      ) : (
        <ScorePodium
          players={s.players}
          scores={Object.fromEntries(s.survivors.map((sv) => [sv.playerId, sv.kills * 10 + (s.coopWin ? 100 : 0)]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}

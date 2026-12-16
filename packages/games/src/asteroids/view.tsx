import React from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { useLiveController } from '../shared/liveInput';
import { AST_H, AST_W, type AsteroidsState } from './rules';

export function AsteroidsView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as AsteroidsState;
  const me = s.ships.find((sh) => sh.playerId === userId);
  const canFly = Boolean(me && me.lives > 0 && !s.done && canAct);
  const { sendInput } = useLiveController({ enabled: canFly, onLiveInput });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Asteroids</strong>
        </span>
        <span style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.ships.map((sh) => (
            <span key={sh.playerId} style={{ color: sh.color, opacity: sh.lives > 0 ? 1 : 0.45, fontWeight: 700 }}>
              {playerLabel(lobby, sh.playerId)}: {sh.score} ({sh.lives}♥)
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 110 }}>
        <svg viewBox={`0 0 ${AST_W} ${AST_H}`} preserveAspectRatio="xMidYMid meet" aria-label="Asteroids space" style={{ background: '#050814', borderRadius: 12 }}>
          {s.rocks.map((r) => (
            <circle key={r.id} cx={r.x} cy={r.y} r={r.radius} fill="none" stroke="#94a3b8" strokeWidth={2.5} strokeDasharray="8 4" />
          ))}
          {s.shots.map((sh) => (
            <circle key={sh.id} cx={sh.x} cy={sh.y} r={3.5} fill="#fbbf24" />
          ))}
          {s.ships.map((sh) =>
            sh.lives > 0 ? (
              <g key={sh.playerId} transform={`translate(${sh.x.toFixed(1)}, ${sh.y.toFixed(1)}) rotate(${((sh.angle * 180) / Math.PI).toFixed(1)})`}>
                <polygon
                  points="16,0 -11,-9 -7,0 -11,9"
                  fill={sh.color}
                  stroke={sh.playerId === userId ? '#ffffff' : 'none'}
                  strokeWidth={2}
                />
              </g>
            ) : null
          )}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            <button type="button" disabled={!canFly} onPointerDown={() => sendInput({ dx: -1 }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: -1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ↺
            </button>
            <button type="button" disabled={!canFly} onPointerDown={() => sendInput({ dy: -1 }, true)} onPointerUp={() => sendInput({ dy: 0 }, true)} onClick={() => sendInput({ dy: -1 }, true)} style={{ minWidth: 56, minHeight: 44 }}>
              Thrust
            </button>
            <button type="button" disabled={!canFly} onPointerDown={() => sendInput({ dx: 1 }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: 1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ↻
            </button>
            <button type="button" className="btn-primary" disabled={!canFly} onPointerDown={() => sendInput({ fire: true }, true)} onPointerUp={() => sendInput({ fire: false }, true)} onClick={() => sendInput({ fire: true }, true)} style={{ minWidth: 56, minHeight: 44 }}>
              Fire
            </button>
            <button type="button" className="btn-teal" disabled={!canFly} onPointerDown={() => sendInput({ ability: true }, true)} onPointerUp={() => sendInput({ ability: false }, true)} onClick={() => sendInput({ ability: true }, true)} style={{ minHeight: 44 }}>
              Warp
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
          scores={Object.fromEntries(s.ships.map((sh) => [sh.playerId, sh.score + sh.lives * 100]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}

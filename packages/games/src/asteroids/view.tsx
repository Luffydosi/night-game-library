import React, { useEffect, useRef } from 'react';
import type { GameViewProps } from '../views';
import { UiIcon } from '../shared/BoardArt';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { useLiveController } from '../shared/liveInput';
import { playGameSfx } from '../shared/sfx';
import { AST_H, AST_W, type AsteroidsState } from './rules';

function jaggedRockPoints(id: number, r: number): string {
  const verts = 9;
  const pts: string[] = [];
  for (let i = 0; i < verts; i++) {
    const ang = (i / verts) * Math.PI * 2;
    const jitter = 0.78 + (((id * 17 + i * 31) % 7) / 6) * 0.34;
    const rr = r * jitter;
    pts.push(`${(Math.cos(ang) * rr).toFixed(1)},${(Math.sin(ang) * rr).toFixed(1)}`);
  }
  return pts.join(' ');
}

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
  const prevScoreRef = useRef<number | null>(null);

  useEffect(() => {
    if (!me) return;
    if (prevScoreRef.current !== null && me.score > prevScoreRef.current) {
      playGameSfx('explosion');
    }
    prevScoreRef.current = me.score;
  }, [me?.score]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Asteroids CRT</strong>
        </span>
        <span style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.ships.map((sh) => (
            <span key={sh.playerId} style={{ color: sh.color, opacity: sh.lives > 0 ? 1 : 0.45, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              {playerLabel(lobby, sh.playerId)}: {sh.score} ({sh.lives}
              <UiIcon name="heart" size={11} color={sh.color} />)
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg viewBox={`0 0 ${AST_W} ${AST_H}`} preserveAspectRatio="xMidYMid meet" aria-label="Asteroids space" style={{ background: '#02040a', borderRadius: 12, border: '2px solid #0e7490' }}>
          {/* Vector Starfield */}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <circle key={i} cx={(i * 89 + 41) % AST_W} cy={(i * 67 + 29) % AST_H} r={1.2} fill="#67e8f9" opacity={0.4} />
          ))}

          {/* Jagged Wireframe Vector Rocks */}
          {s.rocks.map((r) => (
            <polygon
              key={r.id}
              points={jaggedRockPoints(r.id, r.radius)}
              transform={`translate(${r.x.toFixed(1)}, ${r.y.toFixed(1)}) rotate(${((s.tickCount + r.id * 25) % 360).toFixed(0)})`}
              fill="rgba(34,211,238,0.06)"
              stroke="#67e8f9"
              strokeWidth={2}
            />
          ))}

          {/* Laser Bolts */}
          {s.shots.map((sh) => (
            <circle key={sh.id} cx={sh.x} cy={sh.y} r={3.5} fill="#fde047" />
          ))}

          {/* Vector Ships + Thruster Plumes */}
          {s.ships.map((sh) =>
            sh.lives > 0 ? (
              <g key={sh.playerId} transform={`translate(${sh.x.toFixed(1)}, ${sh.y.toFixed(1)}) rotate(${((sh.angle * 180) / Math.PI).toFixed(1)})`}>
                {Math.hypot(sh.vx, sh.vy) > 1.2 && (
                  <polygon points="-10,-4 -20,0 -10,4" fill="#fb923c" opacity={s.tickCount % 2 === 0 ? 0.9 : 0.45} />
                )}
                <polygon
                  points="16,0 -12,-10 -7,0 -12,10"
                  fill="none"
                  stroke={sh.playerId === userId ? '#ffffff' : sh.color}
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
                <polygon points="10,0 -7,-5 -4,0 -7,5" fill={sh.color} opacity={0.45} />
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
            <button
              type="button"
              className="btn-primary"
              disabled={!canFly}
              onPointerDown={() => {
                playGameSfx('laser');
                sendInput({ fire: true }, true);
              }}
              onPointerUp={() => sendInput({ fire: false }, true)}
              onClick={() => sendInput({ fire: true }, true)}
              style={{ minWidth: 56, minHeight: 44 }}
            >
              Fire
            </button>
            <button
              type="button"
              className="btn-teal"
              disabled={!canFly}
              onPointerDown={() => {
                playGameSfx('jump');
                sendInput({ ability: true }, true);
              }}
              onPointerUp={() => sendInput({ ability: false }, true)}
              onClick={() => sendInput({ ability: true }, true)}
              style={{ minHeight: 44 }}
            >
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

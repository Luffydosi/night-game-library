import React, { useState } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import { BOWL_LANE_H, BOWL_LANE_W, type BowlingState } from './rules';

const PIN_COORDS: ReadonlyArray<{ num: number; x: number; y: number }> = [
  { num: 1, x: 80, y: 120 },
  { num: 2, x: 66, y: 98 },
  { num: 3, x: 94, y: 98 },
  { num: 4, x: 52, y: 76 },
  { num: 5, x: 80, y: 76 },
  { num: 6, x: 108, y: 76 },
  { num: 7, x: 38, y: 54 },
  { num: 8, x: 66, y: 54 },
  { num: 9, x: 94, y: 54 },
  { num: 10, x: 122, y: 54 },
];

export function BowlingView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const s = view as BowlingState;
  const activePlayer = s.players[s.turnIndex]!;
  const isMyTurn = activePlayer === userId && !s.done && canAct && !movePending;
  const [laneX, setLaneX] = useState(0);
  const [angleDeg, setAngleDeg] = useState(0);
  const [spin, setSpin] = useState(0);

  const rollBall = (power: number) => {
    if (!isMyTurn) return;
    playGameSfx('hit');
    vibrateGame(18);
    onSendMove({ type: 'roll', laneX, angleDeg, spin, power });
  };

  const aimStartX = 80 + laneX;
  const aimEndX = aimStartX + Math.sin((angleDeg * Math.PI) / 180) * 260 + spin * 20;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '100%', maxWidth: '100%', minWidth: 0, height: '100%', minHeight: 0, overflow: 'hidden' }}>
      <div className="banner">
        <span>
          <strong>Bowling</strong> · F{s.frame}/10 (B{s.ballInFrame}) ·{' '}
          {isMyTurn ? 'Your bowl' : `${playerLabel(lobby, activePlayer)}`}
        </span>
        <span style={{ fontSize: 'var(--text-xs)' }}>
          Last: {s.lastKnockedCount} pin{s.lastKnockedCount === 1 ? '' : 's'}
        </span>
      </div>

      {/* Compact Frame Scoreboard */}
      <div style={{ display: 'flex', flexWrap: 'nowrap', overflowX: 'auto', gap: '0.25rem', width: '100%', maxWidth: '100%', minWidth: 0, flexShrink: 0, scrollbarWidth: 'none' }}>
        {s.players.map((p) => (
          <div
            key={p}
            className="badge"
            style={{
              fontSize: '10px',
              padding: '0.08rem 0.34rem',
              flexShrink: 0,
              background: p === activePlayer && !s.done ? 'rgba(224, 159, 62, 0.2)' : undefined,
              borderColor: p === activePlayer && !s.done ? '#e09f3e' : undefined,
            }}
          >
            <span>{playerLabel(lobby, p)}:</span>
            <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{s.sheets[p]?.totalScore ?? 0}</strong>
          </div>
        ))}
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg
          viewBox={`0 0 ${BOWL_LANE_W + 40} ${BOWL_LANE_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Bowling lane"
          style={{ background: '#0f172a', borderRadius: 12 }}
        >
          {/* Gutters + Lane Wood */}
          <rect x={14} y={16} width={BOWL_LANE_W + 12} height={448} rx={8} fill="#1e293b" />
          <rect x={20} y={16} width={BOWL_LANE_W} height={448} fill="#d9a86c" stroke="#92400e" strokeWidth={2} />
          {/* Lane boards */}
          {[40, 60, 80, 100, 120, 140, 160].map((bx) => (
            <line key={bx} x1={bx} y1={16} x2={bx} y2={464} stroke="#b45309" strokeWidth={0.6} opacity={0.35} />
          ))}
          {/* Arrows */}
          {[55, 80, 100, 120, 145].map((ax) => (
            <polygon key={ax} points={`${ax},290 ${ax - 4},302 ${ax + 4},302`} fill="#78350f" opacity={0.65} />
          ))}
          {/* Last roll path */}
          {s.lastRollPath.length >= 2 && (
            <polyline
              points={s.lastRollPath.map((pt) => `${pt.x + 20},${pt.y}`).join(' ')}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={4}
              strokeDasharray="6 4"
            />
          )}
          {/* Aim guide */}
          {isMyTurn && (
            <line
              x1={aimStartX + 20}
              y1={440}
              x2={Math.max(20, Math.min(180, aimEndX + 20))}
              y2={120}
              stroke="#ef4444"
              strokeWidth={3}
              strokeDasharray="6 6"
            />
          )}
          {/* Pins */}
          {PIN_COORDS.map((pin) => {
            const standing = s.standingPins.includes(pin.num);
            return (
              <g key={pin.num}>
                <circle
                  cx={pin.x + 20}
                  cy={pin.y}
                  r={7.5}
                  fill={standing ? '#ffffff' : 'rgba(15,23,42,0.35)'}
                  stroke={standing ? '#dc2626' : '#64748b'}
                  strokeWidth={standing ? 2.5 : 1}
                />
              </g>
            );
          })}
          {/* Ball at release */}
          <circle cx={aimStartX + 20} cy={442} r={12} fill="#1d4ed8" stroke="#ffffff" strokeWidth={2} />
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center', justifyContent: 'space-between', width: '100%', maxWidth: '100%', minWidth: 0, flexShrink: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', maxWidth: '100%', minWidth: 0 }}>
            <button type="button" disabled={!isMyTurn} onClick={() => setLaneX((v) => Math.max(-44, v - 12))} style={{ minHeight: 44, minWidth: 44, padding: '0.2rem 0.45rem' }}>
              ◀ Aim
            </button>
            <button type="button" disabled={!isMyTurn} onClick={() => setLaneX((v) => Math.min(44, v + 12))} style={{ minHeight: 44, minWidth: 44, padding: '0.2rem 0.45rem' }}>
              Aim ▶
            </button>
            <button type="button" disabled={!isMyTurn} onClick={() => setAngleDeg((v) => Math.max(-12, v - 3))} style={{ minHeight: 44, minWidth: 44, padding: '0.2rem 0.4rem' }}>
              ∠-
            </button>
            <button type="button" disabled={!isMyTurn} onClick={() => setAngleDeg((v) => Math.min(12, v + 3))} style={{ minHeight: 44, minWidth: 44, padding: '0.2rem 0.4rem' }}>
              ∠+
            </button>
            <button type="button" disabled={!isMyTurn} onClick={() => setSpin((v) => (v === 0 ? -0.6 : v < 0 ? 0.6 : 0))} style={{ minHeight: 44, padding: '0.2rem 0.45rem' }}>
              Hook:{spin === 0 ? '0' : spin < 0 ? 'L' : 'R'}
            </button>
            <button type="button" className="btn-primary" disabled={!isMyTurn} onClick={() => rollBall(0.92)} style={{ minHeight: 44, padding: '0.2rem 0.55rem' }}>
              Bowl!
            </button>
          </div>
          {s.players.includes(userId) && (
            <button
              type="button"
              className="btn-danger"
              data-action="sdk-forfeit"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'forfeit' })}
              style={{ minHeight: 44, padding: '0.2rem 0.5rem' }}
            >
              Forfeit
            </button>
          )}
        </div>
      ) : (
        <ScorePodium
          players={s.players}
          scores={Object.fromEntries(s.players.map((p) => [p, s.sheets[p]?.totalScore ?? 0]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}

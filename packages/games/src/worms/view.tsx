import React, { useState } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint } from '../shared/liveInput';
import { WORMS_H, WORMS_W, WORMS_WATER_Y, type WormWeapon, type WormsState } from './rules';

export function WormsView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const s = view as WormsState;
  const activePlayer = s.players[s.turnIndex]!;
  const isMyTurn = activePlayer === userId && !s.done && canAct && !movePending;
  const [weapon, setWeapon] = useState<WormWeapon>('bazooka');
  const [power, setPower] = useState(0.76);
  const myWorm = s.worms.find((w) => w.playerId === activePlayer)!;

  const terrainPoly =
    `0,${WORMS_H} ` +
    s.terrainY.map((gy, idx) => `${idx * 10 + 5},${gy}`).join(' ') +
    ` ${WORMS_W},${WORMS_H}`;

  const fireAtPoint = (tx: number, ty: number) => {
    if (!isMyTurn) return;
    const angleDeg = (Math.atan2(ty - (myWorm.y - 12), tx - myWorm.x) * 180) / Math.PI;
    onSendMove({ type: 'fire', weapon, angleDeg, power });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Worms</strong> · Rd {s.round} · Wind: {s.wind >= 0 ? `→ ${s.wind}` : `← ${Math.abs(s.wind)}`} ·{' '}
          {isMyTurn ? 'Your shot' : `${playerLabel(lobby, activePlayer)}'s shot`}
        </span>
        <span style={{ fontSize: 'var(--text-xs)' }}>{s.lastMessage}</span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 110 }}>
        <svg
          viewBox={`0 0 ${WORMS_W} ${WORMS_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Worms island terrain"
          style={{ background: '#0c4a6e', borderRadius: 12, cursor: isMyTurn ? 'crosshair' : 'default' }}
          onClick={(e) => {
            if (!isMyTurn) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (!pt) return;
            fireAtPoint(pt.x * WORMS_W, pt.y * WORMS_H);
          }}
        >
          {/* Sky & Water */}
          <rect x={0} y={0} width={WORMS_W} height={WORMS_WATER_Y} fill="#1e3a5f" />
          <rect x={0} y={WORMS_WATER_Y} width={WORMS_W} height={WORMS_H - WORMS_WATER_Y} fill="#0284c7" opacity={0.85} />
          {/* Island terrain */}
          <polygon points={terrainPoly} fill="#4d7c0f" stroke="#bef264" strokeWidth={3} />
          {/* Projectile trajectory */}
          {s.lastPath.length >= 2 && (
            <polyline
              points={s.lastPath.map((pt) => `${pt.x},${pt.y}`).join(' ')}
              fill="none"
              stroke="#fbbf24"
              strokeWidth={3}
              strokeDasharray="6 4"
            />
          )}
          {/* Worms */}
          {s.worms.map((w) =>
            w.hp > 0 ? (
              <g key={w.playerId}>
                <circle cx={w.x} cy={w.y - 10} r={11} fill={w.color} stroke={w.playerId === activePlayer ? '#ffffff' : '#0f172a'} strokeWidth={2.5} />
                <text x={w.x} y={w.y - 26} textAnchor="middle" fill="#f8fafc" fontSize={12} fontWeight={800}>
                  {w.hp} HP
                </text>
              </g>
            ) : null
          )}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {(['bazooka', 'grenade', 'shotgun'] as const).map((wp) => (
              <button
                key={wp}
                type="button"
                className={weapon === wp ? 'btn-teal' : ''}
                disabled={!isMyTurn}
                onClick={() => setWeapon(wp)}
                style={{ minHeight: 44 }}
              >
                {wp}
              </button>
            ))}
            <button
              type="button"
              className="btn-primary"
              disabled={!isMyTurn}
              onClick={() => {
                const target = s.worms.find((w) => w.playerId !== activePlayer && w.hp > 0) ?? { x: WORMS_W / 2, y: 200 };
                fireAtPoint(target.x, Math.max(80, target.y - 90));
              }}
              style={{ minHeight: 44 }}
            >
              Fire at Foe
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
              Surrender
            </button>
          )}
        </div>
      ) : (
        <ScorePodium
          players={s.players}
          scores={Object.fromEntries(s.worms.map((w) => [w.playerId, w.hp + (s.damageDealt[w.playerId] ?? 0)]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}

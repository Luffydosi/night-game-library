import React, { useState } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint } from '../shared/liveInput';
import { playGameSfx, vibrateGame } from '../shared/sfx';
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
    playGameSfx('explosion');
    vibrateGame(18);
    const angleDeg = (Math.atan2(ty - (myWorm.y - 12), tx - myWorm.x) * 180) / Math.PI;
    onSendMove({ type: 'fire', weapon, angleDeg, power });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Worms</strong> · Rd {s.round} · Wind: {s.wind >= 0 ? `→ ${s.wind}` : `← ${Math.abs(s.wind)}`} ·{' '}
          {isMyTurn ? 'Your shot' : `${playerLabel(lobby, activePlayer)}'s shot`}
        </span>
        <span style={{ fontSize: 'var(--text-xs)' }}>{s.lastMessage}</span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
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
          <defs>
            <linearGradient id="worms-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#1e3a5f" />
            </linearGradient>
          </defs>
          {/* Sky & Ocean Waves */}
          <rect x={0} y={0} width={WORMS_W} height={WORMS_WATER_Y} fill="url(#worms-sky)" />
          <rect x={0} y={WORMS_WATER_Y} width={WORMS_W} height={WORMS_H - WORMS_WATER_Y} fill="#0284c7" opacity={0.9} />
          <path d={`M0,${WORMS_WATER_Y} Q200,${WORMS_WATER_Y - 6} 400,${WORMS_WATER_Y} T800,${WORMS_WATER_Y}`} fill="none" stroke="#bae6fd" strokeWidth={2} />

          {/* Island Terrain + Subsoil Cutaway */}
          <polygon points={terrainPoly} fill="#4d7c0f" stroke="#bef264" strokeWidth={3} />

          {/* Last Blast Crater Halo */}
          {s.lastCrater && (
            <circle cx={s.lastCrater.x} cy={s.lastCrater.y} r={s.lastCrater.r} fill="rgba(249,115,22,0.28)" stroke="#fb923c" strokeWidth={1.5} strokeDasharray="4 4" />
          )}

          {/* Projectile Trajectory */}
          {s.lastPath.length >= 2 && (
            <polyline
              points={s.lastPath.map((pt) => `${pt.x},${pt.y}`).join(' ')}
              fill="none"
              stroke="#fbbf24"
              strokeWidth={3}
              strokeDasharray="6 4"
            />
          )}

          {/* Articulated Worms Sprites with Headbands + Bazooka Tube */}
          {s.worms.map((w) =>
            w.hp > 0 ? (
              <g key={w.playerId} transform={`translate(${w.x}, ${w.y})`}>
                {/* Body curve + tail */}
                <path d="M-8,0 C-10,-10 -5,-22 2,-22 C7,-22 9,-12 7,0 Z" fill="#fda4af" stroke={w.playerId === activePlayer ? '#ffffff' : '#0f172a'} strokeWidth={1.8} />
                {/* Team Headband */}
                <rect x={-5} y={-20} width={11} height={4} rx={1.5} fill={w.color} />
                {/* Eyes */}
                <circle cx={1} cy={-14} r={2} fill="#ffffff" />
                <circle cx={1.8} cy={-14} r={1} fill="#0f172a" />
                {/* Weapon Barrel */}
                <line x1={-2} y1={-9} x2={14} y2={-15} stroke="#334155" strokeWidth={4} strokeLinecap="round" />
                <text y={-28} textAnchor="middle" fill="#f8fafc" fontSize={11} fontWeight={800}>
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
                onClick={() => {
                  playGameSfx('tap');
                  setWeapon(wp);
                }}
                style={{ minHeight: 44 }}
              >
                {wp}
              </button>
            ))}
            <button
              type="button"
              disabled={!isMyTurn}
              onClick={() => setPower((p) => (p > 0.8 ? 0.55 : Number((p + 0.12).toFixed(2))))}
              style={{ minHeight: 44 }}
            >
              Pwr {Math.round(power * 100)}%
            </button>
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

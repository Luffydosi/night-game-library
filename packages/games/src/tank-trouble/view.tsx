import React, { useEffect, useRef } from 'react';
import type { GameViewProps } from '../views';
import { UiIcon } from '../shared/BoardArt';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint, useLiveController } from '../shared/liveInput';
import { playGameSfx } from '../shared/sfx';
import { TT_BULLET_R, TT_HEIGHT, TT_TANK_R, TT_WIDTH, type TankTroubleState, type TankWeaponKind } from './rules';

const PICKUP_STYLE: Record<Exclude<TankWeaponKind, 'normal'>, { bg: string; label: string }> = {
  laser: { bg: '#06b6d4', label: 'LSR' },
  gatling: { bg: '#eab308', label: 'GAT' },
  mine: { bg: '#dc2626', label: 'MIN' },
  missile: { bg: '#a855f7', label: 'MSL' },
  frag: { bg: '#f97316', label: 'FRG' },
};

export function TankTroubleView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as TankTroubleState;
  const myTank = s.tanks.find((t) => t.playerId === userId);
  const canDrive = Boolean(myTank && myTank.alive && !s.done && canAct);
  const { sendInput } = useLiveController({ enabled: canDrive, onLiveInput });
  const prevRoundRef = useRef<number | null>(null);

  useEffect(() => {
    if (prevRoundRef.current !== null && s.round > prevRoundRef.current) {
      playGameSfx('explosion');
    }
    prevRoundRef.current = s.round;
  }, [s.round]);

  const steerToPointer = (e: { currentTarget: unknown; clientX: number; clientY: number }) => {
    const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!pt) return;
    sendInput({ aimX: pt.x, aimY: pt.y });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', height: '100%', minHeight: 0 }}>
      <div className="banner">
        <span>
          <strong>Tank Trouble</strong> · Rd {s.round}/{s.targetRounds}
          {myTank?.weapon && myTank.weapon !== 'normal' ? ` · ${myTank.weapon.toUpperCase()} (${myTank.weaponAmmo ?? 0})` : ''}
        </span>
        <span style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.tanks.map((t) => (
            <span key={t.playerId} style={{ color: t.color, opacity: t.alive ? 1 : 0.45, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              {playerLabel(lobby, t.playerId)}: {s.roundWins[t.playerId] ?? 0}
              <UiIcon name="star" size={11} color={t.color} />
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg
          viewBox={`0 0 ${TT_WIDTH} ${TT_HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Tank Trouble maze"
          style={{ background: '#f3f4f6', borderRadius: 12, touchAction: 'none', border: '2px solid #9ca3af' }}
          onPointerDown={(e) => {
            if (!canDrive) return;
            steerToPointer(e);
          }}
          onPointerMove={(e) => {
            if (!canDrive || (e.buttons ?? 0) === 0) return;
            steerToPointer(e);
          }}
        >
          {/* Maze Walls */}
          {s.walls.map((w) => (
            <line key={w.id} x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke="#1f2937" strokeWidth={5.5} strokeLinecap="round" />
          ))}

          {/* Weapon Pickup Crates */}
          {(s.pickups ?? []).map((pk) => {
            const st = PICKUP_STYLE[pk.kind] ?? { bg: '#0284c7', label: 'WPN' };
            return (
              <g key={pk.id} transform={`translate(${pk.x}, ${pk.y})`}>
                <rect x={-11} y={-11} width={22} height={22} rx={4} fill={st.bg} stroke="#0f172a" strokeWidth={1.8} />
                <text y={3.5} textAnchor="middle" fill="#ffffff" fontSize={7.5} fontWeight={900}>
                  {st.label}
                </text>
              </g>
            );
          })}

          {/* Armed & Arming Landmines */}
          {(s.mines ?? []).map((mn) => (
            <g key={mn.id} transform={`translate(${mn.x}, ${mn.y})`} opacity={mn.armTicks > 0 ? 0.55 : 1}>
              <circle r={8} fill="#1f2937" stroke="#dc2626" strokeWidth={2} />
              <circle r={3} fill={s.tickCount % 6 < 3 ? '#ef4444' : '#fde047'} />
            </g>
          ))}

          {/* Tanks with Tracks + Turret + Barrel */}
          {s.tanks.map((t) =>
            t.alive ? (
              <g key={t.playerId} transform={`translate(${t.x.toFixed(1)}, ${t.y.toFixed(1)}) rotate(${((t.angle * 180) / Math.PI).toFixed(1)})`}>
                <rect x={-TT_TANK_R} y={-TT_TANK_R} width={TT_TANK_R * 2} height={5} rx={1.5} fill="#111827" />
                <rect x={-TT_TANK_R} y={TT_TANK_R - 5} width={TT_TANK_R * 2} height={5} rx={1.5} fill="#111827" />
                <rect x={-TT_TANK_R + 2} y={-TT_TANK_R * 0.72} width={(TT_TANK_R - 2) * 2} height={TT_TANK_R * 1.44} rx={4} fill={t.color} stroke={t.playerId === userId ? '#111827' : '#ffffff'} strokeWidth={2} />
                <line x1={0} y1={0} x2={TT_TANK_R + 9} y2={0} stroke="#111827" strokeWidth={5} strokeLinecap="round" />
                <circle cx={0} cy={0} r={6.5} fill="#1f2937" stroke="#ffffff" strokeWidth={1.2} />
              </g>
            ) : null
          )}

          {/* Bullets & Special Ordnance */}
          {s.bullets.map((b) => (
            <circle
              key={b.id}
              cx={b.x}
              cy={b.y}
              r={b.kind === 'frag' ? 7 : b.kind === 'missile' ? 6 : TT_BULLET_R}
              fill={
                b.kind === 'laser'
                  ? '#06b6d4'
                  : b.kind === 'missile'
                    ? '#a855f7'
                    : b.kind === 'frag'
                      ? '#ea580c'
                      : b.kind === 'gatling'
                        ? '#eab308'
                        : '#111827'
              }
              stroke="#ffffff"
              strokeWidth={1}
            />
          ))}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            <button type="button" disabled={!canDrive} onPointerDown={() => sendInput({ dx: -1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: -1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ↺
            </button>
            <button type="button" disabled={!canDrive} onPointerDown={() => sendInput({ dy: -1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dy: 0 }, true)} onClick={() => sendInput({ dy: -1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▲
            </button>
            <button type="button" disabled={!canDrive} onPointerDown={() => sendInput({ dy: 1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dy: 0 }, true)} onClick={() => sendInput({ dy: 1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▼
            </button>
            <button type="button" disabled={!canDrive} onPointerDown={() => sendInput({ dx: 1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: 1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ↻
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={!canDrive}
              onPointerDown={() => {
                playGameSfx('laser');
                sendInput({ fire: true }, true);
              }}
              onPointerUp={() => sendInput({ fire: false }, true)}
              onClick={() => sendInput({ fire: true }, true)}
              style={{ minWidth: 64, minHeight: 44 }}
            >
              Fire
            </button>
          </div>
          {s.players.includes(userId) && (
            <button
              type="button"
              className="btn-danger"
              data-action="sdk-forfeit"
              disabled={!canAct || movePending || !myTank?.alive}
              onClick={() => onSendMove({ type: 'forfeit' })}
              style={{ minHeight: 44 }}
            >
              Concede
            </button>
          )}
        </div>
      ) : (
        <ScorePodium players={s.players} scores={s.roundWins} lobby={lobby} />
      )}
    </div>
  );
}

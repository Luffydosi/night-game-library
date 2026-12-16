import React from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint, useLiveController } from '../shared/liveInput';
import { TT_BULLET_R, TT_HEIGHT, TT_TANK_R, TT_WIDTH, type TankTroubleState } from './rules';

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

  const steerToPointer = (e: { currentTarget: unknown; clientX: number; clientY: number }) => {
    const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!pt) return;
    sendInput({ aimX: pt.x, aimY: pt.y });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0 }}>
      <div className="banner">
        <span>
          <strong>Tank Trouble</strong> · Rd {s.round} · First to {s.targetRounds}
        </span>
        <span style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.tanks.map((t) => (
            <span key={t.playerId} style={{ color: t.color, opacity: t.alive ? 1 : 0.45, fontWeight: 700 }}>
              {playerLabel(lobby, t.playerId)}: {s.roundWins[t.playerId] ?? 0}★
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 110 }}>
        <svg
          viewBox={`0 0 ${TT_WIDTH} ${TT_HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Tank Trouble maze"
          style={{ background: '#e5e7eb', borderRadius: 12, touchAction: 'none' }}
          onPointerDown={(e) => {
            if (!canDrive) return;
            steerToPointer(e);
          }}
          onPointerMove={(e) => {
            if (!canDrive || (e.buttons ?? 0) === 0) return;
            steerToPointer(e);
          }}
        >
          {s.walls.map((w) => (
            <line key={w.id} x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke="#1f2937" strokeWidth={5} strokeLinecap="round" />
          ))}
          {s.tanks.map((t) =>
            t.alive ? (
              <g key={t.playerId} transform={`translate(${t.x.toFixed(1)}, ${t.y.toFixed(1)}) rotate(${((t.angle * 180) / Math.PI).toFixed(1)})`}>
                <rect x={-TT_TANK_R} y={-TT_TANK_R * 0.8} width={TT_TANK_R * 2} height={TT_TANK_R * 1.6} rx={4} fill={t.color} stroke={t.playerId === userId ? '#111827' : '#ffffff'} strokeWidth={2.5} />
                <line x1={0} y1={0} x2={TT_TANK_R + 7} y2={0} stroke="#111827" strokeWidth={5} strokeLinecap="round" />
                <circle cx={0} cy={0} r={6} fill="#111827" opacity={0.65} />
              </g>
            ) : null
          )}
          {s.bullets.map((b) => (
            <circle key={b.id} cx={b.x} cy={b.y} r={TT_BULLET_R} fill="#111827" />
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
              onPointerDown={() => sendInput({ fire: true }, true)}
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

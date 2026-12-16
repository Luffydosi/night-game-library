import React from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { useLiveController } from '../shared/liveInput';
import { MK_H, MK_ITEM_BOXES, MK_LAPS, MK_W, type MarioKartState } from './rules';

export function MarioKartView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as MarioKartState;
  const me = s.racers.find((r) => r.playerId === userId);
  const canDrive = Boolean(me && !me.finished && !s.done && canAct);
  const { sendInput } = useLiveController({ enabled: canDrive, onLiveInput });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Mario Kart</strong> · {me ? `Lap ${me.lap}/${MK_LAPS} · Item: ${me.item ?? 'none'}` : `${MK_LAPS} Laps`}
        </span>
        <span style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.racers.map((r) => (
            <span key={r.playerId} style={{ color: r.color, fontWeight: 700 }}>
              {playerLabel(lobby, r.playerId)}: L{r.lap}
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 110 }}>
        <svg viewBox={`0 0 ${MK_W} ${MK_H}`} preserveAspectRatio="xMidYMid meet" aria-label="Mario Kart circuit" style={{ background: '#166534', borderRadius: 12 }}>
          {/* Oval track asphalt */}
          <ellipse cx={400} cy={260} rx={322} ry={200} fill="#334155" stroke="#ffffff" strokeWidth={4} />
          <ellipse cx={400} cy={260} rx={126} ry={79} fill="#15803d" stroke="#f8fafc" strokeWidth={3} />
          {/* Start/Finish checkered band */}
          <rect x={392} y={339} width={16} height={120} fill="#f8fafc" stroke="#0f172a" strokeWidth={2} />

          {/* Item boxes */}
          {MK_ITEM_BOXES.map((box, i) => (
            <rect key={i} x={box.x - 12} y={box.y - 12} width={24} height={24} rx={4} fill="#eab308" stroke="#ffffff" strokeWidth={2} />
          ))}

          {/* Hazards */}
          {s.hazards.map((h) => (
            <circle key={h.id} cx={h.x} cy={h.y} r={8} fill={h.kind === 'banana' ? '#facc15' : '#22c55e'} stroke="#0f172a" strokeWidth={1.5} />
          ))}

          {/* Karts */}
          {s.racers.map((r) => (
            <g key={r.playerId} transform={`translate(${r.x.toFixed(1)}, ${r.y.toFixed(1)}) rotate(${((r.angle * 180) / Math.PI).toFixed(1)})`}>
              <rect x={-14} y={-9} width={28} height={18} rx={5} fill={r.color} stroke={r.playerId === userId ? '#ffffff' : '#0f172a'} strokeWidth={2} />
              <circle cx={6} cy={0} r={4} fill="#fef3c7" />
            </g>
          ))}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            <button type="button" disabled={!canDrive} onPointerDown={() => sendInput({ dx: -1 }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: -1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ↺
            </button>
            <button type="button" className="btn-primary" disabled={!canDrive} onPointerDown={() => sendInput({ fire: true }, true)} onPointerUp={() => sendInput({ fire: false }, true)} onClick={() => sendInput({ fire: true }, true)} style={{ minWidth: 64, minHeight: 44 }}>
              Gas
            </button>
            <button type="button" disabled={!canDrive} onPointerDown={() => sendInput({ dx: 1 }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: 1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ↻
            </button>
            <button type="button" className="btn-teal" disabled={!canDrive} onPointerDown={() => sendInput({ ability: true }, true)} onPointerUp={() => sendInput({ ability: false }, true)} onClick={() => sendInput({ ability: true }, true)} style={{ minHeight: 44 }}>
              Item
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
          scores={Object.fromEntries(s.racers.map((r) => [r.playerId, r.progress * 10 + (r.finished ? 25 : 0)]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}

import React, { useEffect, useRef } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { useLiveController } from '../shared/liveInput';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import {
  MK_CHARACTERS,
  MK_H,
  MK_ITEM_BOXES,
  MK_LAPS,
  MK_TRACKS,
  MK_W,
  type MarioKartState,
} from './rules';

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
  const track = MK_TRACKS[s.trackId] ?? MK_TRACKS['mario-circuit'];
  const prevLapRef = useRef<number | null>(null);
  const prevCoinsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!me) return;
    if (prevLapRef.current !== null && me.lap > prevLapRef.current) {
      playGameSfx('score');
      vibrateGame([20, 30, 20]);
    }
    if (prevCoinsRef.current !== null && me.coins > prevCoinsRef.current) {
      playGameSfx('item');
    }
    prevLapRef.current = me.lap;
    prevCoinsRef.current = me.coins;
  }, [me?.lap, me?.coins]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>{track.name}</strong> ({s.cc}) ·{' '}
          {me ? `Lap ${me.lap}/${MK_LAPS} · Coins: ${me.coins} · Item: ${me.item ?? 'Empty'}` : `${MK_LAPS} Laps`}
        </span>
        <span style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.racers.map((r) => {
            const cDef = MK_CHARACTERS.find((c) => c.id === r.character);
            return (
              <span key={r.playerId} style={{ color: r.color, fontWeight: 700 }}>
                {cDef?.label ?? playerLabel(lobby, r.playerId)}: L{r.lap}
              </span>
            );
          })}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg viewBox={`0 0 ${MK_W} ${MK_H}`} preserveAspectRatio="xMidYMid meet" aria-label="Mario Kart circuit" style={{ background: track.grassColor, borderRadius: 12 }}>
          {/* Grandstand & Track Curbs */}
          <ellipse cx={400} cy={260} rx={332} ry={208} fill="none" stroke={track.curbColor} strokeWidth={12} strokeDasharray="24 24" />
          <ellipse cx={400} cy={260} rx={322} ry={200} fill={track.roadColor} stroke="#f8fafc" strokeWidth={4} />
          <ellipse cx={400} cy={260} rx={224} ry={140} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={2} strokeDasharray="16 14" />
          <ellipse cx={400} cy={260} rx={126} ry={79} fill={track.grassColor} stroke={track.curbColor} strokeWidth={5} />

          {/* Checkered Start / Finish Banner */}
          <g>
            <rect x={392} y={339} width={16} height={120} fill="#ffffff" stroke="#0f172a" strokeWidth={2} />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((row) => (
              <g key={row}>
                <rect x={392 + (row % 2) * 8} y={339 + row * 15} width={8} height={15} fill="#0f172a" />
              </g>
            ))}
          </g>

          {/* Question Item Boxes */}
          {MK_ITEM_BOXES.map((box, i) => (
            <g key={i} transform={`translate(${box.x}, ${box.y}) rotate(${((s.tickCount * 3 + i * 30) % 360).toFixed(0)})`}>
              <rect x={-12} y={-12} width={24} height={24} rx={4} fill="#facc15" stroke="#ffffff" strokeWidth={2} />
              <text y={5} textAnchor="middle" fill="#1e1b4b" fontSize={15} fontWeight={900}>
                ?
              </text>
            </g>
          ))}

          {/* Track Coins */}
          {s.trackCoins.map((c) =>
            c.cooldown === 0 ? (
              <g key={c.id} transform={`translate(${c.x}, ${c.y})`}>
                <ellipse cx={0} cy={0} rx={7} ry={9} fill="#facc15" stroke="#a16207" strokeWidth={1.5} />
                <line x1={0} y1={-4} x2={0} y2={4} stroke="#92400e" strokeWidth={2} />
              </g>
            ) : null
          )}

          {/* Track Hazards: Banana Peel, Green Shell, Red Shell */}
          {s.hazards.map((h) => (
            <g key={h.id} transform={`translate(${h.x.toFixed(1)}, ${h.y.toFixed(1)})`}>
              {h.kind === 'banana' ? (
                <path d="M-8,4 Q0,-9 8,4 Q2,2 -2,2 Z" fill="#facc15" stroke="#78350f" strokeWidth={1.5} />
              ) : (
                <g>
                  <circle r={9} fill={h.kind === 'red-shell' ? '#dc2626' : '#16a34a'} stroke="#ffffff" strokeWidth={1.8} />
                  <polygon points="-5,0 0,-5 5,0 0,5" fill="#fef08a" opacity={0.85} />
                </g>
              )}
            </g>
          ))}

          {/* Racers with Character Kart + Wheels + Cap + Drift/Star Effects */}
          {s.racers.map((r) => {
            const charDef = MK_CHARACTERS.find((c) => c.id === r.character) ?? MK_CHARACTERS[0]!;
            const isStar = r.starTicks > 0;
            const isBoost = r.boostTicks > 0;
            const isSpin = r.spinTicks > 0;
            const rot = ((r.angle * 180) / Math.PI + (isSpin ? s.tickCount * 35 : 0)).toFixed(1);
            return (
              <g key={r.playerId} transform={`translate(${r.x.toFixed(1)}, ${r.y.toFixed(1)}) rotate(${rot})`}>
                {isStar && (
                  <circle r={22} fill="none" stroke={s.tickCount % 4 < 2 ? '#fde047' : '#ec4899'} strokeWidth={3} strokeDasharray="6 4" />
                )}
                {isBoost && (
                  <polygon points="-16,-5 -28,0 -16,5" fill="#f97316" opacity={0.9} />
                )}
                {r.driftCharge > 10 && !isBoost && (
                  <circle cx={-16} cy={0} r={5} fill={r.driftCharge > 25 ? '#f97316' : '#38bdf8'} opacity={0.85} />
                )}
                {/* Four rubber tires */}
                <rect x={-12} y={-13} width={8} height={4} rx={1.5} fill="#0f172a" />
                <rect x={4} y={-13} width={8} height={4} rx={1.5} fill="#0f172a" />
                <rect x={-12} y={9} width={8} height={4} rx={1.5} fill="#0f172a" />
                <rect x={4} y={9} width={8} height={4} rx={1.5} fill="#0f172a" />
                {/* Kart chassis */}
                <rect x={-14} y={-9} width={28} height={18} rx={6} fill={charDef.color} stroke={r.playerId === userId ? '#ffffff' : '#0f172a'} strokeWidth={2} />
                {/* Character helmet/cap + emblem */}
                <circle cx={1} cy={0} r={6.5} fill={charDef.capColor} stroke="#ffffff" strokeWidth={1.2} />
                <text x={1} y={3} textAnchor="middle" fill="#ffffff" fontSize={7.5} fontWeight={900}>
                  {charDef.label.slice(0, 1)}
                </text>
              </g>
            );
          })}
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
            <button
              type="button"
              className="btn-teal"
              disabled={!canDrive}
              onPointerDown={() => {
                if (me?.item) playGameSfx('item');
                sendInput({ ability: true }, true);
              }}
              onPointerUp={() => sendInput({ ability: false }, true)}
              onClick={() => {
                if (me?.item) playGameSfx('item');
                sendInput({ ability: true }, true);
              }}
              style={{ minHeight: 44 }}
            >
              {me?.item ? `Use ${me.item}` : 'Item'}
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

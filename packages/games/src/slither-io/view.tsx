import React, { useEffect, useRef } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint, useLiveController } from '../shared/liveInput';
import { playGameSfx } from '../shared/sfx';
import { SL_H, SL_W, type SlitherIoState } from './rules';

export function SlitherIoView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as SlitherIoState;
  const me = s.snakes.find((sn) => sn.playerId === userId);
  const canSteer = Boolean(me && me.alive && !s.done && canAct);
  const { sendInput } = useLiveController({ enabled: canSteer, onLiveInput });
  const prevScoreRef = useRef<number | null>(null);

  useEffect(() => {
    if (!me) return;
    if (prevScoreRef.current !== null && me.score > prevScoreRef.current) {
      playGameSfx('item');
    }
    prevScoreRef.current = me.score;
  }, [me?.score]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Slither.io</strong>
        </span>
        <span style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.snakes.filter((sn) => !sn.isBot).map((sn) => (
            <span key={sn.playerId} style={{ color: sn.color, opacity: sn.alive ? 1 : 0.45, fontWeight: 700 }}>
              {playerLabel(lobby, sn.playerId)}: {sn.score}
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg
          viewBox={`0 0 ${SL_W} ${SL_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Slither.io arena"
          style={{ background: '#090d16', borderRadius: 12, border: '3px solid #ef4444', touchAction: 'none' }}
          onPointerMove={(e) => {
            if (!canSteer) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (pt) sendInput({ aimX: pt.x, aimY: pt.y });
          }}
          onPointerDown={(e) => {
            if (!canSteer) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (pt) sendInput({ aimX: pt.x, aimY: pt.y }, true);
          }}
        >
          <defs>
            <pattern id="slither-hex" width="44" height="38" patternUnits="userSpaceOnUse">
              <polygon points="11,0 33,0 44,19 33,38 11,38 0,19" fill="none" stroke="#161f33" strokeWidth="1.5" />
            </pattern>
          </defs>
          <rect x={0} y={0} width={SL_W} height={SL_H} fill="url(#slither-hex)" />

          {/* Glowing Pellets */}
          {s.pellets.map((p) => (
            <g key={p.id}>
              <circle cx={p.x} cy={p.y} r={p.value > 1 ? 8 : 5} fill={p.color} opacity={0.28} />
              <circle cx={p.x} cy={p.y} r={p.value > 1 ? 5.5 : 3.5} fill={p.color} />
            </g>
          ))}

          {/* Bioluminescent Striped Snakes + Tracking Eyes */}
          {s.snakes.map((sn) => {
            if (!sn.alive) return null;
            const deg = ((sn.angle * 180) / Math.PI).toFixed(1);
            return (
              <g key={sn.playerId}>
                <polyline
                  points={sn.segments.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ')}
                  fill="none"
                  stroke={sn.color}
                  strokeWidth={15}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.85}
                />
                <polyline
                  points={sn.segments.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ')}
                  fill="none"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth={7}
                  strokeDasharray="6 10"
                  strokeLinecap="round"
                />
                <g transform={`translate(${sn.x.toFixed(1)}, ${sn.y.toFixed(1)}) rotate(${deg})`}>
                  <circle r={10.5} fill={sn.color} stroke={sn.playerId === userId ? '#ffffff' : '#0f172a'} strokeWidth={2.2} />
                  <circle cx={4} cy={-4.5} r={3.2} fill="#ffffff" />
                  <circle cx={5.2} cy={-4.5} r={1.6} fill="#0f172a" />
                  <circle cx={4} cy={4.5} r={3.2} fill="#ffffff" />
                  <circle cx={5.2} cy={4.5} r={1.6} fill="#0f172a" />
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <button type="button" disabled={!canSteer} onPointerDown={() => sendInput({ dx: -1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: -1 }, true)} style={{ minHeight: 44 }}>
              ↺ Left
            </button>
            <button type="button" disabled={!canSteer} onPointerDown={() => sendInput({ dx: 1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: 1 }, true)} style={{ minHeight: 44 }}>
              Right ↻
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={!canSteer}
              onPointerDown={() => {
                playGameSfx('jump');
                sendInput({ fire: true }, true);
              }}
              onPointerUp={() => sendInput({ fire: false }, true)}
              onClick={() => sendInput({ fire: true }, true)}
              style={{ minHeight: 44 }}
            >
              Boost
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
          scores={Object.fromEntries(s.snakes.filter((sn) => !sn.isBot).map((sn) => [sn.playerId, sn.score + (sn.alive ? 50 : 0)]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}

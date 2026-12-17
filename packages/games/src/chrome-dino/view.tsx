import React, { useEffect, useRef } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { useLiveController } from '../shared/liveInput';
import { playGameSfx } from '../shared/sfx';
import { DINO_GROUND_Y, DINO_H, DINO_W, DINO_X, type ChromeDinoState } from './rules';

export function ChromeDinoView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as ChromeDinoState;
  const me = s.runners.find((r) => r.playerId === userId);
  const canRun = Boolean(me && me.alive && !s.done && canAct);
  const { sendInput } = useLiveController({ enabled: canRun, onLiveInput });
  const topDist = Math.max(0, ...s.runners.map((r) => Math.round(r.distance)));
  const isNight = Math.floor(topDist / 700) % 2 === 1;
  const prevAliveRef = useRef<boolean | null>(null);
  const legFrame = Math.floor(s.tickCount / 3) % 2;

  useEffect(() => {
    if (!me) return;
    if (prevAliveRef.current === true && !me.alive) {
      playGameSfx('hit');
    }
    prevAliveRef.current = me.alive;
  }, [me?.alive]);

  const skyBg = isNight ? '#090d16' : '#f1f5f9';
  const inkStroke = isNight ? '#e2e8f0' : '#334155';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Chrome Dino</strong> · {isNight ? 'Night' : 'Day'} · Speed {Math.round(s.speed)}
        </span>
        <span style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.runners.map((r) => (
            <span key={r.playerId} style={{ color: r.color, opacity: r.alive ? 1 : 0.45, fontWeight: 700 }}>
              {playerLabel(lobby, r.playerId)}: {String(Math.round(r.distance)).padStart(5, '0')}
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg viewBox={`0 0 ${DINO_W} ${DINO_H}`} preserveAspectRatio="xMidYMid meet" aria-label="Chrome Dino desert" style={{ background: skyBg, borderRadius: 12, border: '2px solid #475569' }}>
          {/* Moon or Sun + Desert Clouds */}
          {isNight ? (
            <g>
              <path d="M680,45 A18,18 0 1,0 698,63 A14,14 0 1,1 680,45 Z" fill="#fef08a" />
              <circle cx={190} cy={52} r={2} fill="#fde047" />
              <circle cx={420} cy={38} r={2} fill="#fde047" />
              <circle cx={590} cy={70} r={1.8} fill="#fde047" />
            </g>
          ) : (
            <g opacity={0.45}>
              <path d="M160,64 h44 a10,10 0 0,0 -8,-14 a12,12 0 0,0 -22,-2 a8,8 0 0,0 -14,16 Z" fill="#cbd5e1" />
              <path d="M540,48 h52 a10,10 0 0,0 -8,-14 a14,14 0 0,0 -26,-2 a8,8 0 0,0 -18,16 Z" fill="#cbd5e1" />
            </g>
          )}

          {/* Horizon & scrolling pebble marks */}
          <line x1={0} y1={DINO_GROUND_Y} x2={DINO_W} y2={DINO_GROUND_Y} stroke={inkStroke} strokeWidth={2.5} />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const px = ((i * 130 - s.tickCount * 7) % DINO_W + DINO_W) % DINO_W;
            return <line key={i} x1={px} y1={DINO_GROUND_Y + 8} x2={px + 18} y2={DINO_GROUND_Y + 8} stroke={inkStroke} strokeWidth={2} opacity={0.5} />;
          })}

          {/* Branching Saguaro Cacti & Flapping Pterodactyls */}
          {s.obstacles.map((o) =>
            o.kind === 'ptero-high' ? (
              <g key={o.id} transform={`translate(${o.x}, ${o.y})`}>
                <path
                  d={legFrame === 0
                    ? `M0,12 L${o.w * 0.4},8 L${o.w * 0.6},0 L${o.w * 0.72},9 L${o.w},12 L${o.w * 0.4},16 Z`
                    : `M0,12 L${o.w * 0.4},10 L${o.w * 0.6},22 L${o.w * 0.72},11 L${o.w},12 L${o.w * 0.4},15 Z`}
                  fill={isNight ? '#fbbf24' : '#475569'}
                />
              </g>
            ) : (
              <g key={o.id} transform={`translate(${o.x}, ${o.y})`}>
                <rect x={o.w * 0.34} y={0} width={o.w * 0.32} height={o.h} rx={3} fill="#15803d" stroke="#14532d" strokeWidth={1.2} />
                <path d={`M${o.w * 0.34},${o.h * 0.45} H2 V${o.h * 0.22}`} fill="none" stroke="#15803d" strokeWidth={Math.max(4, o.w * 0.22)} strokeLinecap="round" />
                <path d={`M${o.w * 0.66},${o.h * 0.52} H${o.w - 2} V${o.h * 0.28}`} fill="none" stroke="#15803d" strokeWidth={Math.max(4, o.w * 0.22)} strokeLinecap="round" />
              </g>
            )
          )}

          {/* Pixel-Style T-Rex Runners */}
          {s.runners.map((r, idx) => {
            if (!r.alive) return null;
            const dx = DINO_X - 15 + idx * 5;
            const strokeCol = r.playerId === userId ? (isNight ? '#ffffff' : '#0f172a') : 'none';
            if (r.ducking) {
              return (
                <g key={r.playerId} transform={`translate(${dx}, ${r.y - 24})`}>
                  <rect x={0} y={4} width={28} height={14} rx={3} fill={r.color} stroke={strokeCol} strokeWidth={1.5} />
                  <rect x={24} y={2} width={14} height={11} rx={2} fill={r.color} />
                  <circle cx={32} cy={6} r={1.8} fill={skyBg} />
                  <rect x={legFrame === 0 ? 8 : 14} y={18} width={4} height={6} fill={r.color} />
                  <rect x={legFrame === 0 ? 18 : 6} y={18} width={4} height={6} fill={r.color} />
                </g>
              );
            }
            return (
              <g key={r.playerId} transform={`translate(${dx}, ${r.y - 44})`}>
                {/* Head + snout */}
                <rect x={12} y={0} width={18} height={14} rx={3} fill={r.color} stroke={strokeCol} strokeWidth={1.5} />
                <circle cx={18} cy={5} r={2} fill={skyBg} />
                {/* Body + tail + tiny arm */}
                <polygon points="0,24 10,16 14,12 22,12 22,32 8,32" fill={r.color} />
                <rect x={22} y={19} width={6} height={3} fill={r.color} />
                {/* Animated legs */}
                <rect x={10} y={32} width={4} height={legFrame === 0 ? 12 : 8} fill={r.color} />
                <rect x={17} y={32} width={4} height={legFrame === 0 ? 8 : 12} fill={r.color} />
              </g>
            );
          })}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <button
              type="button"
              className="btn-primary"
              disabled={!canRun}
              onPointerDown={() => {
                playGameSfx('jump');
                sendInput({ fire: true }, true);
              }}
              onPointerUp={() => sendInput({ fire: false }, true)}
              onClick={() => sendInput({ fire: true }, true)}
              style={{ minHeight: 44 }}
            >
              Jump ▲
            </button>
            <button type="button" disabled={!canRun} onPointerDown={() => sendInput({ dy: 1 }, true)} onPointerUp={() => sendInput({ dy: 0 }, true)} onClick={() => sendInput({ dy: 1 }, true)} style={{ minHeight: 44 }}>
              Duck ▼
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
          scores={Object.fromEntries(s.runners.map((r) => [r.playerId, Math.round(r.distance)]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}

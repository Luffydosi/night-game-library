import React, { useEffect, useRef } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint, useLiveController } from '../shared/liveInput';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import { ZLS_H, ZLS_MAX_WAVES, ZLS_W, type ZombieLastStandState } from './rules';

export function ZombieLastStandView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as ZombieLastStandState;
  const me = s.survivors.find((sv) => sv.playerId === userId);
  const canFight = Boolean(me && !me.dead && !me.downed && !s.done && canAct);
  const { sendInput } = useLiveController({ enabled: canFight, onLiveInput });
  const prevWaveRef = useRef(s.wave);
  const prevDoneRef = useRef(s.done);

  useEffect(() => {
    if (s.wave !== prevWaveRef.current) {
      prevWaveRef.current = s.wave;
      playGameSfx('alert');
    }
    if (s.done && !prevDoneRef.current) {
      prevDoneRef.current = true;
      playGameSfx(s.coopWin ? 'win' : 'lose');
    } else if (!s.done) {
      prevDoneRef.current = false;
    }
  }, [s.wave, s.done, s.coopWin]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Zombie Last Stand</strong> · Wave {s.wave}/{ZLS_MAX_WAVES}
          {s.betweenWaveTicks > 0 ? ' (Break!)' : ''}
        </span>
        <span style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.survivors.map((sv) => (
            <span key={sv.playerId} style={{ color: sv.color, opacity: sv.dead ? 0.45 : 1, fontWeight: 700 }}>
              {playerLabel(lobby, sv.playerId)}: {sv.hp}HP
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg
          viewBox={`0 0 ${ZLS_W} ${ZLS_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Zombie Last Stand arena"
          style={{ background: '#0b1220', borderRadius: 12, cursor: canFight ? 'crosshair' : 'default', touchAction: 'none' }}
          onPointerDown={(e) => {
            if (!canFight) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (pt) {
              playGameSfx('laser');
              vibrateGame(10);
              sendInput({ aimX: pt.x, aimY: pt.y, fire: true }, true);
            }
          }}
          onPointerMove={(e) => {
            if (!canFight) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (pt) sendInput({ aimX: pt.x, aimY: pt.y });
          }}
          onPointerUp={() => {
            if (!canFight) return;
            sendInput({ fire: false }, true);
          }}
        >
          <defs>
            <pattern id="zls-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="0.7" />
            </pattern>
            <radialGradient id="zls-light" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor="#1e293b" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#020617" stopOpacity="0.85" />
            </radialGradient>
          </defs>
          <rect x={0} y={0} width={ZLS_W} height={ZLS_H} fill="url(#zls-grid)" />
          <rect x={0} y={0} width={ZLS_W} height={ZLS_H} fill="url(#zls-light)" />
          <circle cx={ZLS_W / 2} cy={ZLS_H / 2} r={Math.min(ZLS_W, ZLS_H) * 0.28} fill="none" stroke="#334155" strokeWidth={1.5} strokeDasharray="6 6" />
          {s.zombies.map((z) => {
            const r = z.kind === 'brute' ? 16 : z.kind === 'runner' ? 9 : 12;
            const fill = z.kind === 'brute' ? '#991b1b' : z.kind === 'runner' ? '#84cc16' : '#16a34a';
            return (
              <g key={z.id}>
                {z.kind === 'brute' && (
                  <circle cx={z.x} cy={z.y} r={r + 3} fill="none" stroke="#ef4444" strokeWidth={1.5} strokeDasharray="4 3" />
                )}
                <circle cx={z.x} cy={z.y} r={r} fill={fill} stroke="#052e16" strokeWidth={2} />
                <circle cx={z.x - r * 0.3} cy={z.y - 2} r={2} fill={z.kind === 'brute' ? '#fde047' : '#ef4444'} />
                <circle cx={z.x + r * 0.3} cy={z.y - 2} r={2} fill={z.kind === 'brute' ? '#fde047' : '#ef4444'} />
              </g>
            );
          })}
          {s.bullets.map((b) => (
            <g key={b.id}>
              <circle cx={b.x} cy={b.y} r={5} fill="#facc15" fillOpacity={0.35} />
              <circle cx={b.x} cy={b.y} r={2.8} fill="#fef08a" />
            </g>
          ))}
          {s.survivors.map((sv) =>
            !sv.dead ? (
              <g key={sv.playerId}>
                <circle
                  cx={sv.x}
                  cy={sv.y}
                  r={14}
                  fill={sv.downed ? '#64748b' : sv.color}
                  stroke={sv.playerId === userId ? '#ffffff' : '#0f172a'}
                  strokeWidth={2.5}
                />
                {!sv.downed && (
                  <rect x={sv.x - 6} y={sv.y - 5} width={12} height={4.5} rx={2} fill="#e0f2fe" fillOpacity={0.9} />
                )}
                {sv.downed && (
                  <text x={sv.x} y={sv.y - 18} textAnchor="middle" fill="#f87171" fontSize={12} fontWeight={800}>
                    DOWN
                  </text>
                )}
              </g>
            ) : null
          )}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            <button type="button" disabled={!canFight} onPointerDown={() => sendInput({ dx: -1, dy: 0 }, true)} onPointerUp={() => sendInput({ dx: 0, dy: 0 }, true)} onClick={() => sendInput({ dx: -1, dy: 0 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ◀
            </button>
            <button type="button" disabled={!canFight} onPointerDown={() => sendInput({ dx: 0, dy: -1 }, true)} onPointerUp={() => sendInput({ dx: 0, dy: 0 }, true)} onClick={() => sendInput({ dx: 0, dy: -1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▲
            </button>
            <button type="button" disabled={!canFight} onPointerDown={() => sendInput({ dx: 0, dy: 1 }, true)} onPointerUp={() => sendInput({ dx: 0, dy: 0 }, true)} onClick={() => sendInput({ dx: 0, dy: 1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▼
            </button>
            <button type="button" disabled={!canFight} onPointerDown={() => sendInput({ dx: 1, dy: 0 }, true)} onPointerUp={() => sendInput({ dx: 0, dy: 0 }, true)} onClick={() => sendInput({ dx: 1, dy: 0 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▶
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={!canFight}
              onPointerDown={() => {
                playGameSfx('laser');
                vibrateGame(10);
                sendInput({ fire: true }, true);
              }}
              onPointerUp={() => sendInput({ fire: false }, true)}
              onClick={() => {
                playGameSfx('laser');
                sendInput({ fire: true }, true);
              }}
              style={{ minHeight: 44 }}
            >
              Shoot ({me?.ammo ?? 0})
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
              Abandon
            </button>
          )}
        </div>
      ) : (
        <ScorePodium
          players={s.players}
          scores={Object.fromEntries(s.survivors.map((sv) => [sv.playerId, sv.kills * 10 + (s.coopWin ? 100 : 0)]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}

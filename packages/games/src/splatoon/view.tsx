import React from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { useLiveController } from '../shared/liveInput';
import { playGameSfx } from '../shared/sfx';
import { SPL_COLS, SPL_ROWS, type SplatoonState } from './rules';

export function SplatoonView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as SplatoonState;
  const isSeated = s.players.includes(userId);
  const canPlay = isSeated && !s.done && canAct;
  const { sendInput } = useLiveController({ enabled: canPlay, onLiveInput });
  const cell = 24;

  const colorById = Object.fromEntries(s.inklings.map((i) => [i.playerId, i.color]));
  const counts: Record<string, number> = {};
  let totalInked = 0;
  for (const p of s.players) counts[p] = 0;
  for (const row of s.grid) {
    for (const c of row) {
      if (c && counts[c] !== undefined) {
        counts[c]! += 1;
        totalInked++;
      }
    }
  }
  const denom = Math.max(1, totalInked);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Splatoon Turf War</strong> · {Math.max(0, Math.ceil((s.maxTicks - s.tickCount) / 20))}s
        </span>
        <span style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.players.map((p) => (
            <span key={p} style={{ color: colorById[p], fontWeight: 700 }}>
              {playerLabel(lobby, p)}: {counts[p] ?? 0}
            </span>
          ))}
        </span>
      </div>

      {/* Turf Share Meter */}
      <div style={{ display: 'flex', height: 8, width: '100%', borderRadius: 99, overflow: 'hidden', background: '#1e293b', flexShrink: 0 }}>
        {s.players.map((p) => (
          <div
            key={p}
            style={{
              width: `${((counts[p] ?? 0) / denom) * 100}%`,
              background: colorById[p] ?? '#475569',
              transition: 'width 120ms linear',
            }}
          />
        ))}
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg viewBox={`0 0 ${SPL_COLS * cell} ${SPL_ROWS * cell}`} preserveAspectRatio="xMidYMid meet" aria-label="Splatoon arena" style={{ background: '#0f172a', borderRadius: 12, border: '2px solid #334155' }}>
          {s.grid.map((row, r) =>
            row.map((owner, c) => {
              const color = owner ? colorById[owner] ?? '#334155' : null;
              return (
                <g key={`${r}-${c}`}>
                  <rect
                    x={c * cell}
                    y={r * cell}
                    width={cell}
                    height={cell}
                    fill={color ?? ((r + c) % 2 === 0 ? '#182235' : '#1e293b')}
                    opacity={color ? 0.85 : 1}
                    stroke="#0b1120"
                    strokeWidth={0.5}
                  />
                  {color && (
                    <circle
                      cx={c * cell + ((r * 7 + c * 11) % 9) + 7}
                      cy={r * cell + ((r * 13 + c * 5) % 9) + 7}
                      r={2.5}
                      fill="#ffffff"
                      opacity={0.22}
                    />
                  )}
                </g>
              );
            })
          )}

          {/* Inkling Squid-Kid Sprites */}
          {s.inklings.map((ink) => {
            const cx = ink.col * cell + cell / 2;
            const cy = ink.row * cell + cell / 2;
            const deg = (Math.atan2(ink.facingR, ink.facingC) * 180) / Math.PI + 90;
            return (
              <g key={ink.playerId} transform={`translate(${cx}, ${cy}) rotate(${deg.toFixed(0)})`}>
                {/* Ink tank on back */}
                <rect x={-4} y={4} width={8} height={6} rx={2} fill="#0f172a" stroke={ink.color} strokeWidth={1.2} />
                {/* Squid hood & tentacles */}
                <polygon points="0,-12 9,2 4,8 -4,8 -9,2" fill={ink.color} stroke={ink.playerId === userId ? '#ffffff' : '#0f172a'} strokeWidth={1.8} />
                {/* Eyes & goggles */}
                <rect x={-6} y={-5} width={12} height={5} rx={2.5} fill="#0f172a" />
                <circle cx={-3} cy={-2.5} r={1.8} fill="#ffffff" />
                <circle cx={3} cy={-2.5} r={1.8} fill="#ffffff" />
              </g>
            );
          })}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            <button type="button" disabled={!canPlay} onPointerDown={() => sendInput({ dx: -1, dy: 0 }, true)} onPointerUp={() => sendInput({ dx: 0, dy: 0 }, true)} onClick={() => sendInput({ dx: -1, dy: 0 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ◀
            </button>
            <button type="button" disabled={!canPlay} onPointerDown={() => sendInput({ dx: 0, dy: -1 }, true)} onPointerUp={() => sendInput({ dx: 0, dy: 0 }, true)} onClick={() => sendInput({ dx: 0, dy: -1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▲
            </button>
            <button type="button" disabled={!canPlay} onPointerDown={() => sendInput({ dx: 0, dy: 1 }, true)} onPointerUp={() => sendInput({ dx: 0, dy: 0 }, true)} onClick={() => sendInput({ dx: 0, dy: 1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▼
            </button>
            <button type="button" disabled={!canPlay} onPointerDown={() => sendInput({ dx: 1, dy: 0 }, true)} onPointerUp={() => sendInput({ dx: 0, dy: 0 }, true)} onClick={() => sendInput({ dx: 1, dy: 0 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▶
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={!canPlay}
              onPointerDown={() => {
                playGameSfx('splat');
                sendInput({ fire: true }, true);
              }}
              onPointerUp={() => sendInput({ fire: false }, true)}
              onClick={() => sendInput({ fire: true }, true)}
              style={{ minHeight: 44 }}
            >
              Spray
            </button>
            <button
              type="button"
              className="btn-teal"
              disabled={!canPlay}
              onPointerDown={() => {
                playGameSfx('explosion');
                sendInput({ ability: true }, true);
              }}
              onPointerUp={() => sendInput({ ability: false }, true)}
              onClick={() => sendInput({ ability: true }, true)}
              style={{ minHeight: 44 }}
            >
              Splat Bomb
            </button>
          </div>
          {isSeated && (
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
        <ScorePodium players={s.players} scores={counts} lobby={lobby} />
      )}
    </div>
  );
}

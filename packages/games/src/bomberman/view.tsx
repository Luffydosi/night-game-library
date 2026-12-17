import React, { useEffect, useRef } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { useLiveController } from '../shared/liveInput';
import { playGameSfx } from '../shared/sfx';
import { BM_COLS, BM_ROWS, type BombermanState } from './rules';

export function BombermanView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as BombermanState;
  const me = s.runners.find((r) => r.playerId === userId);
  const canPlay = Boolean(me && me.alive && !s.done && canAct);
  const { sendInput } = useLiveController({ enabled: canPlay, onLiveInput });
  const cell = 36;
  const prevFlameCountRef = useRef<number>(0);

  useEffect(() => {
    if (s.flames.length > 0 && prevFlameCountRef.current === 0) {
      playGameSfx('explosion');
    }
    prevFlameCountRef.current = s.flames.length;
  }, [s.flames.length]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Bomberman</strong>
        </span>
        <span style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.runners.map((r) => (
            <span key={r.playerId} style={{ color: r.color, opacity: r.alive ? 1 : 0.45, fontWeight: 700 }}>
              {playerLabel(lobby, r.playerId)}: {r.alive ? 'Alive' : 'Out'}
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg viewBox={`0 0 ${BM_COLS * cell} ${BM_ROWS * cell}`} preserveAspectRatio="xMidYMid meet" aria-label="Bomberman grid" style={{ background: '#14532d', borderRadius: 12 }}>
          {/* Grid Tiles: Beveled Stone Walls & Terracotta Brick Crates */}
          {s.grid.map((row, r) =>
            row.map((kind, c) => {
              const x = c * cell;
              const y = r * cell;
              if (kind === 'wall') {
                return (
                  <g key={`${r}-${c}`}>
                    <rect x={x + 1} y={y + 1} width={cell - 2} height={cell - 2} rx={3} fill="#475569" stroke="#1e293b" strokeWidth={1.5} />
                    <rect x={x + 5} y={y + 5} width={cell - 10} height={cell - 10} rx={2} fill="#64748b" />
                  </g>
                );
              }
              if (kind === 'brick') {
                return (
                  <g key={`${r}-${c}`}>
                    <rect x={x + 1} y={y + 1} width={cell - 2} height={cell - 2} rx={3} fill="#b45309" stroke="#451a03" strokeWidth={1.5} />
                    <line x1={x + 2} y1={y + cell / 2} x2={x + cell - 2} y2={y + cell / 2} stroke="#78350f" strokeWidth={1.5} />
                    <line x1={x + cell / 2} y1={y + 2} x2={x + cell / 2} y2={y + cell / 2} stroke="#78350f" strokeWidth={1.5} />
                    <line x1={x + cell * 0.25} y1={y + cell / 2} x2={x + cell * 0.25} y2={y + cell - 2} stroke="#78350f" strokeWidth={1.5} />
                  </g>
                );
              }
              return (
                <rect key={`${r}-${c}`} x={x} y={y} width={cell} height={cell} fill="#15803d" stroke="#166534" strokeWidth={0.6} />
              );
            })
          )}

          {/* Powerup Crates: Extra Bomb (B) & Fire Up (F) */}
          {s.powerups.map((p, i) => {
            const cx = p.col * cell + cell / 2;
            const cy = p.row * cell + cell / 2;
            return (
              <g key={i} transform={`translate(${cx}, ${cy})`}>
                <rect x={-10} y={-10} width={20} height={20} rx={4} fill={p.kind === 'bomb' ? '#0284c7' : '#ea580c'} stroke="#ffffff" strokeWidth={1.8} />
                <text y={4} textAnchor="middle" fill="#ffffff" fontSize={11} fontWeight={900}>
                  {p.kind === 'bomb' ? '+B' : '+F'}
                </text>
              </g>
            );
          })}

          {/* Ticking Black Bombs with Lit Spark Fuse */}
          {s.bombs.map((b) => {
            const cx = b.col * cell + cell / 2;
            const cy = b.row * cell + cell / 2;
            const pulse = b.fuseTicks % 6 < 3 ? 11.5 : 10;
            return (
              <g key={b.id} transform={`translate(${cx}, ${cy})`}>
                <circle r={pulse} fill="#0f172a" stroke="#ef4444" strokeWidth={1.8} />
                <circle cx={-3} cy={-3} r={2.5} fill="rgba(255,255,255,0.4)" />
                <path d="M5,-9 L10,-14" stroke="#d6d3d1" strokeWidth={2} strokeLinecap="round" />
                <circle cx={11} cy={-14} r={3} fill="#fbbf24" />
              </g>
            );
          })}

          {/* Blast Flames */}
          {s.flames.map((f, i) => (
            <g key={i} transform={`translate(${f.col * cell}, ${f.row * cell})`}>
              <rect x={2} y={2} width={cell - 4} height={cell - 4} rx={6} fill="#f97316" />
              <rect x={7} y={7} width={cell - 14} height={cell - 14} rx={4} fill="#fde047" />
            </g>
          ))}

          {/* Bomberman Sprites (Helmet + Antenna + Visor) */}
          {s.runners.map((r) => {
            if (!r.alive) return null;
            const cx = r.col * cell + cell / 2;
            const cy = r.row * cell + cell / 2;
            return (
              <g key={r.playerId} transform={`translate(${cx}, ${cy})`}>
                <line x1={0} y1={-10} x2={0} y2={-15} stroke="#ffffff" strokeWidth={1.8} />
                <circle cx={0} cy={-16} r={3} fill={r.color} />
                <circle r={11.5} fill="#f8fafc" stroke={r.playerId === userId ? r.color : '#0f172a'} strokeWidth={2.5} />
                <rect x={-7} y={-4} width={14} height={7} rx={3} fill="#fcd34d" stroke="#0f172a" strokeWidth={1} />
                <line x1={-3} y1={-2} x2={-3} y2={1} stroke="#0f172a" strokeWidth={1.8} />
                <line x1={3} y1={-2} x2={3} y2={1} stroke="#0f172a" strokeWidth={1.8} />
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
                playGameSfx('tap');
                sendInput({ fire: true }, true);
              }}
              onPointerUp={() => sendInput({ fire: false }, true)}
              onClick={() => sendInput({ fire: true }, true)}
              style={{ minHeight: 44 }}
            >
              Drop Bomb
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
          scores={Object.fromEntries(s.runners.map((r) => [r.playerId, r.cratesBroken * 10 + (r.alive ? 50 : 0)]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}

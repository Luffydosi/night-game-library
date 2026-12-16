import React from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { useLiveController } from '../shared/liveInput';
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Bomberman</strong>
        </span>
        <span style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.runners.map((r) => (
            <span key={r.playerId} style={{ color: r.color, opacity: r.alive ? 1 : 0.45, fontWeight: 700 }}>
              {playerLabel(lobby, r.playerId)}: {r.alive ? 'Alive' : 'Out'}
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 110 }}>
        <svg viewBox={`0 0 ${BM_COLS * cell} ${BM_ROWS * cell}`} preserveAspectRatio="xMidYMid meet" aria-label="Bomberman grid" style={{ background: '#14532d', borderRadius: 12 }}>
          {s.grid.map((row, r) =>
            row.map((kind, c) => (
              <rect
                key={`${r}-${c}`}
                x={c * cell}
                y={r * cell}
                width={cell}
                height={cell}
                fill={kind === 'wall' ? '#334155' : kind === 'brick' ? '#b45309' : '#166534'}
                stroke="#0f172a"
                strokeWidth={kind === 'empty' ? 0.4 : 1.5}
              />
            ))
          )}
          {s.powerups.map((p, i) => (
            <circle key={i} cx={p.col * cell + cell / 2} cy={p.row * cell + cell / 2} r={8} fill={p.kind === 'bomb' ? '#38bdf8' : '#f97316'} stroke="#ffffff" strokeWidth={1.5} />
          ))}
          {s.bombs.map((b) => (
            <circle key={b.id} cx={b.col * cell + cell / 2} cy={b.row * cell + cell / 2} r={11} fill="#090d16" stroke="#f87171" strokeWidth={2} />
          ))}
          {s.flames.map((f, i) => (
            <rect key={i} x={f.col * cell + 3} y={f.row * cell + 3} width={cell - 6} height={cell - 6} rx={6} fill="#f59e0b" opacity={0.88} />
          ))}
          {s.runners.map((r) =>
            r.alive ? (
              <circle
                key={r.playerId}
                cx={r.col * cell + cell / 2}
                cy={r.row * cell + cell / 2}
                r={12}
                fill={r.color}
                stroke={r.playerId === userId ? '#ffffff' : '#0f172a'}
                strokeWidth={2.5}
              />
            ) : null
          )}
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
            <button type="button" className="btn-primary" disabled={!canPlay} onPointerDown={() => sendInput({ fire: true }, true)} onPointerUp={() => sendInput({ fire: false }, true)} onClick={() => sendInput({ fire: true }, true)} style={{ minHeight: 44 }}>
              💣 Bomb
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

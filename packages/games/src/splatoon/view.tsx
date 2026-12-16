import React from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { useLiveController } from '../shared/liveInput';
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
  for (const p of s.players) counts[p] = 0;
  for (const row of s.grid) {
    for (const c of row) {
      if (c && counts[c] !== undefined) counts[c]! += 1;
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Splatoon Turf War</strong> · {Math.max(0, Math.ceil((s.maxTicks - s.tickCount) / 20))}s
        </span>
        <span style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.players.map((p) => (
            <span key={p} style={{ color: colorById[p], fontWeight: 700 }}>
              {playerLabel(lobby, p)}: {counts[p] ?? 0}
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 110 }}>
        <svg viewBox={`0 0 ${SPL_COLS * cell} ${SPL_ROWS * cell}`} preserveAspectRatio="xMidYMid meet" aria-label="Splatoon arena" style={{ background: '#0f172a', borderRadius: 12 }}>
          {s.grid.map((row, r) =>
            row.map((owner, c) => (
              <rect
                key={`${r}-${c}`}
                x={c * cell}
                y={r * cell}
                width={cell}
                height={cell}
                fill={owner ? (colorById[owner] ?? '#334155') : '#1e293b'}
                opacity={owner ? 0.78 : 1}
                stroke="#0f172a"
                strokeWidth={0.5}
              />
            ))
          )}
          {s.inklings.map((ink) => (
            <circle
              key={ink.playerId}
              cx={ink.col * cell + cell / 2}
              cy={ink.row * cell + cell / 2}
              r={9}
              fill={ink.color}
              stroke="#ffffff"
              strokeWidth={ink.playerId === userId ? 3 : 1.5}
            />
          ))}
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
              Spray
            </button>
            <button type="button" className="btn-teal" disabled={!canPlay} onPointerDown={() => sendInput({ ability: true }, true)} onPointerUp={() => sendInput({ ability: false }, true)} onClick={() => sendInput({ ability: true }, true)} style={{ minHeight: 44 }}>
              Bomb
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

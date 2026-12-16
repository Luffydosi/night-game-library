import React from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint, useLiveController } from '../shared/liveInput';
import { AGAR_H, AGAR_W, massToRadius, type AgarIoState } from './rules';

export function AgarIoView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as AgarIoState;
  const alive = s.cells.some((c) => c.ownerId === userId);
  const canPlay = alive && !s.done && canAct;
  const { sendInput } = useLiveController({ enabled: canPlay, onLiveInput });

  const playerMass = (pid: string) =>
    s.cells.filter((c) => c.ownerId === pid).reduce((sum, c) => sum + Math.round(c.mass), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Agar.io</strong>
        </span>
        <span style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.players.map((p) => (
            <span key={p} style={{ fontWeight: 700, opacity: s.eliminated.includes(p) ? 0.45 : 1 }}>
              {playerLabel(lobby, p)}: {playerMass(p)}
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 110 }}>
        <svg
          viewBox={`0 0 ${AGAR_W} ${AGAR_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Agar.io petri dish"
          style={{ background: '#f8fafc', borderRadius: 12, border: '3px solid #cbd5e1', touchAction: 'none' }}
          onPointerMove={(e) => {
            if (!canPlay) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (pt) sendInput({ aimX: pt.x, aimY: pt.y });
          }}
          onPointerDown={(e) => {
            if (!canPlay) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (pt) sendInput({ aimX: pt.x, aimY: pt.y }, true);
          }}
        >
          {s.foods.map((f) => (
            <circle key={f.id} cx={f.x} cy={f.y} r={5} fill={f.color} opacity={0.85} />
          ))}
          {s.cells.map((c) => {
            const r = massToRadius(c.mass);
            return (
              <g key={c.id}>
                <circle cx={c.x} cy={c.y} r={r} fill={c.color} stroke={c.ownerId === userId ? '#0f172a' : '#ffffff'} strokeWidth={2.5} opacity={0.92} />
                <text x={c.x} y={c.y + 4} textAnchor="middle" fill="#ffffff" fontSize={12} fontWeight={800}>
                  {Math.round(c.mass)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            <button type="button" disabled={!canPlay} onPointerDown={() => sendInput({ dx: -1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: -1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ◀
            </button>
            <button type="button" disabled={!canPlay} onPointerDown={() => sendInput({ dy: -1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dy: 0 }, true)} onClick={() => sendInput({ dy: -1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▲
            </button>
            <button type="button" disabled={!canPlay} onPointerDown={() => sendInput({ dy: 1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dy: 0 }, true)} onClick={() => sendInput({ dy: 1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▼
            </button>
            <button type="button" disabled={!canPlay} onPointerDown={() => sendInput({ dx: 1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: 1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
              ▶
            </button>
            <button type="button" className="btn-primary" disabled={!canPlay} onPointerDown={() => sendInput({ fire: true }, true)} onPointerUp={() => sendInput({ fire: false }, true)} onClick={() => sendInput({ fire: true }, true)} style={{ minHeight: 44 }}>
              Split
            </button>
            <button type="button" className="btn-teal" disabled={!canPlay} onPointerDown={() => sendInput({ ability: true }, true)} onPointerUp={() => sendInput({ ability: false }, true)} onClick={() => sendInput({ ability: true }, true)} style={{ minHeight: 44 }}>
              Eject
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
        <ScorePodium players={s.players} scores={Object.fromEntries(s.players.map((p) => [p, playerMass(p)]))} lobby={lobby} />
      )}
    </div>
  );
}

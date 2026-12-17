import React, { useEffect, useRef } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint, useLiveController } from '../shared/liveInput';
import { playGameSfx } from '../shared/sfx';
import {
  AH_GOAL_BOTTOM,
  AH_GOAL_TOP,
  AH_HEIGHT,
  AH_MALLET_R,
  AH_PUCK_R,
  AH_WIDTH,
  type AirHockeyState,
} from './rules';

export function AirHockeyView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as AirHockeyState;
  const p0 = s.players[0]!;
  const p1 = s.players[1]!;
  const isSeated = s.players.includes(userId);
  const { sendInput } = useLiveController({
    enabled: !s.done && isSeated && canAct,
    onLiveInput,
  });

  const totalGoals = (s.scores[p0] ?? 0) + (s.scores[p1] ?? 0);
  const prevGoalsRef = useRef<number | null>(null);
  useEffect(() => {
    if (prevGoalsRef.current !== null && totalGoals > prevGoalsRef.current) {
      playGameSfx('score');
    }
    prevGoalsRef.current = totalGoals;
  }, [totalGoals]);

  const handlePointer = (e: { currentTarget: unknown; clientX: number; clientY: number }) => {
    const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!pt) return;
    sendInput({ aimX: pt.x, aimY: pt.y });
  };

  const m0 = s.world.bodies.find((b) => b.id === `mallet-${p0}`);
  const m1 = s.world.bodies.find((b) => b.id === `mallet-${p1}`);
  const puck = s.world.bodies.find((b) => b.id === 'puck');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', height: '100%', minHeight: 0 }}>
      <div className="banner">
        <span>
          <strong>Air Hockey</strong> · First to {s.targetGoals}
        </span>
        <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>
          {playerLabel(lobby, p0)} {s.scores[p0] ?? 0} — {s.scores[p1] ?? 0} {playerLabel(lobby, p1)}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg
          viewBox={`0 0 ${AH_WIDTH} ${AH_HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Air Hockey rink"
          style={{ background: '#0e1729', borderRadius: 14, border: '3px solid #334155', touchAction: 'none' }}
          onPointerDown={(e) => {
            if (!isSeated || s.done || !canAct) return;
            handlePointer(e);
          }}
          onPointerMove={(e) => {
            if (!isSeated || s.done || !canAct) return;
            if ((e.buttons ?? 0) > 0) handlePointer(e);
          }}
        >
          {/* Ice markings */}
          <line x1={AH_WIDTH / 2} y1={0} x2={AH_WIDTH / 2} y2={AH_HEIGHT} stroke="#ef4444" strokeWidth={3} strokeDasharray="10 8" opacity={0.55} />
          <circle cx={AH_WIDTH / 2} cy={AH_HEIGHT / 2} r={62} fill="none" stroke="#38bdf8" strokeWidth={2.5} opacity={0.5} />
          {/* Goal mouths */}
          <rect x={0} y={AH_GOAL_TOP} width={10} height={AH_GOAL_BOTTOM - AH_GOAL_TOP} fill="#ff6b6b" opacity={0.75} />
          <rect x={AH_WIDTH - 10} y={AH_GOAL_TOP} width={10} height={AH_GOAL_BOTTOM - AH_GOAL_TOP} fill="#38b2ac" opacity={0.75} />
          <path d={`M 0 ${AH_GOAL_TOP} A 78 78 0 0 1 0 ${AH_GOAL_BOTTOM}`} fill="none" stroke="#ff6b6b" strokeWidth={2.5} opacity={0.55} />
          <path d={`M ${AH_WIDTH} ${AH_GOAL_TOP} A 78 78 0 0 0 ${AH_WIDTH} ${AH_GOAL_BOTTOM}`} fill="none" stroke="#38b2ac" strokeWidth={2.5} opacity={0.55} />

          {/* Mallets */}
          {m0 && (
            <g>
              <circle cx={m0.x} cy={m0.y} r={AH_MALLET_R} fill="#ef4444" stroke="#ffffff" strokeWidth={3} />
              <circle cx={m0.x} cy={m0.y} r={10} fill="#991b1b" />
            </g>
          )}
          {m1 && (
            <g>
              <circle cx={m1.x} cy={m1.y} r={AH_MALLET_R} fill="#14b8a6" stroke="#ffffff" strokeWidth={3} />
              <circle cx={m1.x} cy={m1.y} r={10} fill="#115e59" />
            </g>
          )}
          {/* Puck */}
          {puck && (
            <circle cx={puck.x} cy={puck.y} r={AH_PUCK_R} fill="#fbbf24" stroke="#fef3c7" strokeWidth={2.5} />
          )}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {[
              { label: '◀', dx: -1, dy: 0 },
              { label: '▲', dx: 0, dy: -1 },
              { label: '▼', dx: 0, dy: 1 },
              { label: '▶', dx: 1, dy: 0 },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                disabled={!isSeated || !canAct}
                onPointerDown={() => sendInput({ dx: btn.dx, dy: btn.dy, aimX: undefined, aimY: undefined }, true)}
                onPointerUp={() => sendInput({ dx: 0, dy: 0 }, true)}
                onClick={() => sendInput({ dx: btn.dx, dy: btn.dy }, true)}
                style={{ minWidth: 44, minHeight: 44 }}
              >
                {btn.label}
              </button>
            ))}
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
        <ScorePodium players={s.players} scores={s.scores} lobby={lobby} />
      )}
    </div>
  );
}

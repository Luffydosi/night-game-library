import React, { useEffect, useRef } from 'react';
import type { GameViewProps } from '../views';
import { UiIcon } from '../shared/BoardArt';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint, useLiveController } from '../shared/liveInput';
import { playGameSfx } from '../shared/sfx';
import {
  THREE_PONG_SIDES,
  THREE_PONG_VERTICES,
  TP_BALL_R,
  TP_CORNER_GUARD,
  TP_HEIGHT,
  TP_WIDTH,
  getPaddleSegment,
  type ThreePongState,
} from './rules';

const PLAYER_COLORS = ['#ff6b6b', '#38b2ac', '#f59e0b'] as const;

export function ThreeSidedPongView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as ThreePongState;
  const isSeated = s.players.includes(userId);
  const { sendInput } = useLiveController({
    enabled: !s.done && isSeated && canAct && (s.lives[userId] ?? 0) > 0,
    onLiveInput,
  });

  const totalLives = s.players.reduce((sum, p) => sum + (s.lives[p] ?? 0), 0);
  const prevLivesRef = useRef<number | null>(null);
  useEffect(() => {
    if (prevLivesRef.current !== null && totalLives < prevLivesRef.current) {
      playGameSfx('hit');
    }
    prevLivesRef.current = totalLives;
  }, [totalLives]);

  const handlePointer = (e: { currentTarget: unknown; clientX: number; clientY: number }) => {
    const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!pt) return;
    sendInput({ aimX: pt.x, aimY: pt.y });
  };

  const triPoints = THREE_PONG_VERTICES.map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)}`).join(' ');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', height: '100%', minHeight: 0 }}>
      <div className="banner">
        <span>
          <strong>Three-sided Pong</strong>
        </span>
        <span style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
          {s.players.map((p, idx) => (
            <span key={p} style={{ color: PLAYER_COLORS[idx], fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              {playerLabel(lobby, p)}: {s.lives[p] ?? 0}
              <UiIcon name="heart" size={11} color={PLAYER_COLORS[idx]} />
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg
          viewBox={`0 0 ${TP_WIDTH} ${TP_HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Three-sided Pong arena"
          style={{ background: '#0b1020', borderRadius: 12, touchAction: 'none' }}
          onPointerDown={(e) => {
            if (!isSeated || s.done || !canAct) return;
            handlePointer(e);
          }}
          onPointerMove={(e) => {
            if (!isSeated || s.done || !canAct) return;
            if ((e.buttons ?? 0) > 0) handlePointer(e);
          }}
        >
          <polygon points={triPoints} fill="#121a30" stroke="#2d3b63" strokeWidth={3} />
          {THREE_PONG_SIDES.map((side, idx) => {
            const p = s.players[idx]!;
            const alive = (s.lives[p] ?? 0) > 0;
            const guardEnd1 = {
              x: side.a.x + side.tangentX * side.length * TP_CORNER_GUARD,
              y: side.a.y + side.tangentY * side.length * TP_CORNER_GUARD,
            };
            const guardStart2 = {
              x: side.a.x + side.tangentX * side.length * (1 - TP_CORNER_GUARD),
              y: side.a.y + side.tangentY * side.length * (1 - TP_CORNER_GUARD),
            };
            const seg = getPaddleSegment(idx, s.paddleT[p] ?? 0.5);
            return (
              <g key={p}>
                {/* Open/Sealed goal edge */}
                <line
                  x1={side.a.x}
                  y1={side.a.y}
                  x2={side.b.x}
                  y2={side.b.y}
                  stroke={alive ? PLAYER_COLORS[idx] : '#475569'}
                  strokeWidth={alive ? 3 : 6}
                  strokeDasharray={alive ? '8 8' : undefined}
                  opacity={alive ? 0.45 : 0.85}
                />
                {/* Corner solid bumpers */}
                <line x1={side.a.x} y1={side.a.y} x2={guardEnd1.x} y2={guardEnd1.y} stroke="#94a3b8" strokeWidth={8} strokeLinecap="round" />
                <line x1={guardStart2.x} y1={guardStart2.y} x2={side.b.x} y2={side.b.y} stroke="#94a3b8" strokeWidth={8} strokeLinecap="round" />
                {/* Active paddle */}
                {alive && (
                  <line
                    x1={seg.x1}
                    y1={seg.y1}
                    x2={seg.x2}
                    y2={seg.y2}
                    stroke={PLAYER_COLORS[idx]}
                    strokeWidth={14}
                    strokeLinecap="round"
                  />
                )}
              </g>
            );
          })}
          <circle cx={s.ballX} cy={s.ballY} r={TP_BALL_R} fill="#ffffff" stroke="#fbbf24" strokeWidth={3} />
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.45rem' }}>
            <button
              type="button"
              disabled={!isSeated || !canAct || (s.lives[userId] ?? 0) <= 0}
              onPointerDown={() => sendInput({ dx: -1, aimX: undefined, aimY: undefined }, true)}
              onPointerUp={() => sendInput({ dx: 0 }, true)}
              onClick={() => sendInput({ dx: -1 }, true)}
              style={{ minWidth: 68, minHeight: 44 }}
            >
              ◀ Slide
            </button>
            <button
              type="button"
              disabled={!isSeated || !canAct || (s.lives[userId] ?? 0) <= 0}
              onPointerDown={() => sendInput({ dx: 1, aimX: undefined, aimY: undefined }, true)}
              onPointerUp={() => sendInput({ dx: 0 }, true)}
              onClick={() => sendInput({ dx: 1 }, true)}
              style={{ minWidth: 68, minHeight: 44 }}
            >
              Slide ▶
            </button>
          </div>
          {isSeated && (
            <button
              type="button"
              className="btn-danger"
              data-action="sdk-forfeit"
              disabled={!canAct || movePending || (s.lives[userId] ?? 0) <= 0}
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
          scores={Object.fromEntries(s.players.map((p) => [p, (s.lives[p] ?? 0) * 10 + (s.rallyPoints[p] ?? 0)]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}

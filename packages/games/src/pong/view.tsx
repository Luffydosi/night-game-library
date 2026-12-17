import React, { useEffect, useRef } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint, useLiveController } from '../shared/liveInput';
import { playGameSfx } from '../shared/sfx';
import {
  PONG_BALL_R,
  PONG_HEIGHT,
  PONG_LEFT_X,
  PONG_PADDLE_H,
  PONG_PADDLE_W,
  PONG_RIGHT_X,
  PONG_WIDTH,
  type PongState,
} from './rules';

export function PongView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as PongState;
  const p0 = s.players[0]!;
  const p1 = s.players[1]!;
  const isSeated = s.players.includes(userId);
  const sideLabel = userId === p0 ? 'Left Paddle' : userId === p1 ? 'Right Paddle' : 'Spectating';

  const { sendInput } = useLiveController({
    enabled: !s.done && isSeated && canAct,
    onLiveInput,
  });

  const totalScore = (s.scores[p0] ?? 0) + (s.scores[p1] ?? 0);
  const prevScoreRef = useRef<number | null>(null);
  useEffect(() => {
    if (prevScoreRef.current !== null && totalScore > prevScoreRef.current) {
      playGameSfx('score');
    }
    prevScoreRef.current = totalScore;
  }, [totalScore]);

  const handlePointer = (e: { currentTarget: unknown; clientX: number; clientY: number }) => {
    const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!pt) return;
    sendInput({ aimY: pt.y });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', height: '100%', minHeight: 0 }}>
      <div className="banner">
        <span>
          <strong>Pong</strong> · {sideLabel} · First to {s.targetScore}
        </span>
        <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>
          {playerLabel(lobby, p0)} {s.scores[p0] ?? 0} — {s.scores[p1] ?? 0} {playerLabel(lobby, p1)}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg
          viewBox={`0 0 ${PONG_WIDTH} ${PONG_HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Pong arena"
          style={{ background: '#0b1020', borderRadius: 12, border: '2px solid #2b3556', touchAction: 'none' }}
          onPointerDown={(e) => {
            if (!isSeated || s.done || !canAct) return;
            handlePointer(e);
          }}
          onPointerMove={(e) => {
            if (!isSeated || s.done || !canAct) return;
            if ((e.buttons ?? 0) > 0) handlePointer(e);
          }}
        >
          <line
            x1={PONG_WIDTH / 2}
            y1={12}
            x2={PONG_WIDTH / 2}
            y2={PONG_HEIGHT - 12}
            stroke="#334168"
            strokeWidth={4}
            strokeDasharray="14 12"
          />
          <text x={PONG_WIDTH * 0.25} y={64} textAnchor="middle" fill="#ff7b72" fontSize={44} fontWeight={800} opacity={0.85}>
            {s.scores[p0] ?? 0}
          </text>
          <text x={PONG_WIDTH * 0.75} y={64} textAnchor="middle" fill="#4fd1c5" fontSize={44} fontWeight={800} opacity={0.85}>
            {s.scores[p1] ?? 0}
          </text>

          {/* Left Paddle */}
          <rect
            x={PONG_LEFT_X}
            y={(s.paddleY[p0] ?? PONG_HEIGHT / 2) - PONG_PADDLE_H / 2}
            width={PONG_PADDLE_W}
            height={PONG_PADDLE_H}
            rx={6}
            fill="#ff6b6b"
            stroke={userId === p0 ? '#ffffff' : 'none'}
            strokeWidth={2}
          />
          {/* Right Paddle */}
          <rect
            x={PONG_RIGHT_X}
            y={(s.paddleY[p1] ?? PONG_HEIGHT / 2) - PONG_PADDLE_H / 2}
            width={PONG_PADDLE_W}
            height={PONG_PADDLE_H}
            rx={6}
            fill="#38b2ac"
            stroke={userId === p1 ? '#ffffff' : 'none'}
            strokeWidth={2}
          />
          {/* Ball */}
          <circle cx={s.ballX} cy={s.ballY} r={PONG_BALL_R} fill="#fbbf24" />
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={!isSeated || !canAct}
              onPointerDown={() => sendInput({ aimY: undefined, dy: -1 }, true)}
              onPointerUp={() => sendInput({ dy: 0 }, true)}
              onPointerCancel={() => sendInput({ dy: 0 }, true)}
              onClick={() => sendInput({ aimY: undefined, dy: -1 }, true)}
              style={{ minWidth: 68, minHeight: 44 }}
            >
              ▲ Up
            </button>
            <button
              type="button"
              disabled={!isSeated || !canAct}
              onPointerDown={() => sendInput({ aimY: undefined, dy: 1 }, true)}
              onPointerUp={() => sendInput({ dy: 0 }, true)}
              onPointerCancel={() => sendInput({ dy: 0 }, true)}
              onClick={() => sendInput({ aimY: undefined, dy: 1 }, true)}
              style={{ minWidth: 68, minHeight: 44 }}
            >
              ▼ Down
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
        <ScorePodium players={s.players} scores={s.scores} lobby={lobby} />
      )}
    </div>
  );
}

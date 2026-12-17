import React, { useState } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint } from '../shared/liveInput';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import {
  POOL_BALL_R,
  POOL_H,
  POOL_POCKET_R,
  POOL_W,
  type EightBallPoolState,
} from './rules';

const BALL_COLORS: Record<number, string> = {
  0: '#ffffff',
  1: '#eab308',
  2: '#2563eb',
  3: '#dc2626',
  4: '#7c3aed',
  5: '#ea580c',
  6: '#16a34a',
  7: '#7f1d1d',
  8: '#111827',
  9: '#eab308',
  10: '#2563eb',
  11: '#dc2626',
  12: '#7c3aed',
  13: '#ea580c',
  14: '#16a34a',
  15: '#7f1d1d',
};

export function EightBallPoolView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const s = view as EightBallPoolState;
  const activePlayer = s.players[s.turnIndex]!;
  const isMyTurn = activePlayer === userId && !s.done && canAct && !movePending;
  const [power, setPower] = useState(0.82);

  const cue = s.balls.find((b) => b.num === 0)!;

  const shootToward = (targetX: number, targetY: number) => {
    if (!isMyTurn) return;
    playGameSfx('hit');
    vibrateGame(16);
    const angleDeg = (Math.atan2(targetY - cue.y, targetX - cue.x) * 180) / Math.PI;
    onSendMove({ type: 'shot', angleDeg, power });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0 }}>
      <div className="banner">
        <span>
          <strong>8-Ball Pool</strong> · {playerLabel(lobby, s.players[0]!)} ({s.groups[s.players[0]!] ?? 'open'}) vs{' '}
          {playerLabel(lobby, s.players[1]!)} ({s.groups[s.players[1]!] ?? 'open'}) ·{' '}
          {isMyTurn ? (s.ballInHand ? 'Your shot (Ball-in-Hand)' : 'Your shot') : `${playerLabel(lobby, activePlayer)}'s shot`}
        </span>
        <span style={{ fontSize: 'var(--text-xs)' }}>{s.lastMessage}</span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg
          viewBox={`0 0 ${POOL_W} ${POOL_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="8-Ball Pool table"
          style={{ background: '#451a03', borderRadius: 16, border: '6px solid #78350f', cursor: isMyTurn ? 'crosshair' : 'default' }}
          onClick={(e) => {
            if (!isMyTurn) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (!pt) return;
            shootToward(pt.x * POOL_W, pt.y * POOL_H);
          }}
        >
          {/* Green felt & head string */}
          <rect x={16} y={16} width={POOL_W - 32} height={POOL_H - 32} rx={10} fill="#15803d" stroke="#166534" strokeWidth={3} />
          <line x1={220} y1={16} x2={220} y2={POOL_H - 16} stroke="#86efac" strokeWidth={1.5} opacity={0.4} strokeDasharray="6 6" />

          {/* 6 Pockets */}
          {[
            [24, 24],
            [POOL_W / 2, 18],
            [POOL_W - 24, 24],
            [24, POOL_H - 24],
            [POOL_W / 2, POOL_H - 18],
            [POOL_W - 24, POOL_H - 24],
          ].map(([px, py], i) => (
            <circle key={i} cx={px} cy={py} r={POOL_POCKET_R} fill="#090d16" />
          ))}

          {/* Cue path */}
          {s.lastShotPath.length >= 2 && (
            <polyline
              points={s.lastShotPath.map((pt) => `${pt.x},${pt.y}`).join(' ')}
              fill="none"
              stroke="#fef08a"
              strokeWidth={2.5}
              strokeDasharray="6 4"
            />
          )}

          {/* Balls */}
          {s.balls.map((b) =>
            !b.pocketed ? (
              <g key={b.num}>
                <circle
                  cx={b.x}
                  cy={b.y}
                  r={POOL_BALL_R}
                  fill={b.num >= 9 ? '#ffffff' : BALL_COLORS[b.num]}
                  stroke="#0f172a"
                  strokeWidth={1.2}
                />
                {b.num >= 9 && (
                  <rect
                    x={b.x - POOL_BALL_R + 2}
                    y={b.y - 5}
                    width={(POOL_BALL_R - 2) * 2}
                    height={10}
                    rx={3}
                    fill={BALL_COLORS[b.num]}
                  />
                )}
                {b.num > 0 && (
                  <text x={b.x} y={b.y + 3.5} textAnchor="middle" fill={b.num === 8 ? '#ffffff' : '#0f172a'} fontSize={8.5} fontWeight={800}>
                    {b.num}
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
            <button type="button" disabled={!isMyTurn} onClick={() => setPower(0.55)} style={{ minHeight: 44 }}>
              Soft
            </button>
            <button type="button" disabled={!isMyTurn} onClick={() => setPower(0.95)} style={{ minHeight: 44 }}>
              Power
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={!isMyTurn}
              onClick={() => {
                const grp = s.groups[activePlayer];
                const remTarget =
                  s.balls.find((b) => !b.pocketed && (grp ? (grp === 'solid' ? b.num >= 1 && b.num <= 7 : b.num >= 9) : b.num !== 0 && b.num !== 8)) ??
                  s.balls.find((b) => !b.pocketed && b.num === 8) ??
                  { x: 575, y: 210 };
                shootToward(remTarget.x, remTarget.y);
              }}
              style={{ minHeight: 44 }}
            >
              Aim & Shoot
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
          scores={Object.fromEntries(s.players.map((p) => [p, p === s.winnerId ? 10 : 0]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}

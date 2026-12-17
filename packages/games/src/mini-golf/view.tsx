import React, { useState } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint } from '../shared/liveInput';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import {
  GOLF_BALL_R,
  GOLF_CUP_R,
  GOLF_H,
  GOLF_HOLES,
  GOLF_W,
  type MiniGolfState,
} from './rules';

const BALL_PALETTE = ['#ffffff', '#38bdf8', '#fbbf24', '#f472b6', '#a78bfa'] as const;

export function MiniGolfView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const s = view as MiniGolfState;
  const activePlayer = s.players[s.turnIndex]!;
  const isMyTurn = activePlayer === userId && !s.done && canAct && !movePending;
  const hole = GOLF_HOLES[s.holeIndex]!;
  const [power, setPower] = useState(0.72);
  const myBall = s.progress[activePlayer]!;

  const puttToward = (tx: number, ty: number) => {
    if (!isMyTurn) return;
    playGameSfx('tap');
    vibrateGame(12);
    const angleDeg = (Math.atan2(ty - myBall.y, tx - myBall.x) * 180) / Math.PI;
    onSendMove({ type: 'putt', angleDeg, power });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0 }}>
      <div className="banner">
        <span>
          <strong>Mini Golf</strong> · Hole {hole.number}/{s.totalHoles} (Par {hole.par}) ·{' '}
          {isMyTurn ? 'Your putt' : `${playerLabel(lobby, activePlayer)}'s putt`}
        </span>
        <span style={{ fontSize: 'var(--text-xs)' }}>{s.lastMessage}</span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', flexShrink: 0 }}>
        {s.players.map((p, idx) => (
          <div
            key={p}
            className="badge"
            style={{ borderColor: p === activePlayer && !s.done ? BALL_PALETTE[idx] : undefined }}
          >
            <span>{playerLabel(lobby, p)}:</span>
            <strong>{s.progress[p]?.totalStrokes ?? 0}</strong>
          </div>
        ))}
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg
          viewBox={`0 0 ${GOLF_W} ${GOLF_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Mini Golf course"
          style={{ background: '#14532d', borderRadius: 14, border: '6px solid #78350f', cursor: isMyTurn ? 'crosshair' : 'default' }}
          onClick={(e) => {
            if (!isMyTurn) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (!pt) return;
            puttToward(pt.x * GOLF_W, pt.y * GOLF_H);
          }}
        >
          {/* Fairway */}
          <rect x={16} y={16} width={GOLF_W - 32} height={GOLF_H - 32} rx={8} fill="#16a34a" />
          {/* Sand & Water */}
          {hole.zones.map((z, i) => (
            <rect
              key={i}
              x={z.x}
              y={z.y}
              width={z.w}
              height={z.h}
              rx={14}
              fill={z.kind === 'water' ? '#0284c7' : '#eab308'}
              opacity={0.75}
            />
          ))}
          {/* Obstacles */}
          {hole.walls.map((w) => (
            <line key={w.id} x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke="#92400e" strokeWidth={12} strokeLinecap="round" />
          ))}
          {/* Cup & Flag */}
          <circle cx={hole.cup.x} cy={hole.cup.y} r={GOLF_CUP_R} fill="#0f172a" stroke="#ffffff" strokeWidth={2} />
          <line x1={hole.cup.x} y1={hole.cup.y} x2={hole.cup.x} y2={hole.cup.y - 36} stroke="#f8fafc" strokeWidth={2.5} />
          <polygon points={`${hole.cup.x},${hole.cup.y - 36} ${hole.cup.x + 22},${hole.cup.y - 28} ${hole.cup.x},${hole.cup.y - 20}`} fill="#ef4444" />

          {/* Last putt trace */}
          {s.lastPath.length >= 2 && (
            <polyline
              points={s.lastPath.map((pt) => `${pt.x},${pt.y}`).join(' ')}
              fill="none"
              stroke="#fef08a"
              strokeWidth={2.5}
              strokeDasharray="5 5"
            />
          )}

          {/* Player Balls */}
          {s.players.map((p, idx) => {
            const prog = s.progress[p]!;
            return (
              <circle
                key={p}
                cx={prog.x}
                cy={prog.y}
                r={GOLF_BALL_R}
                fill={BALL_PALETTE[idx % BALL_PALETTE.length]}
                stroke={p === activePlayer ? '#111827' : '#475569'}
                strokeWidth={p === activePlayer ? 2.5 : 1.5}
                opacity={prog.holed ? 0.5 : 1}
              />
            );
          })}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            <button type="button" disabled={!isMyTurn} onClick={() => setPower(0.45)} style={{ minHeight: 44 }}>
              Tap
            </button>
            <button type="button" disabled={!isMyTurn} onClick={() => setPower(0.85)} style={{ minHeight: 44 }}>
              Drive
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={!isMyTurn}
              onClick={() => puttToward(hole.cup.x, hole.cup.y)}
              style={{ minHeight: 44 }}
            >
              Putt Toward Cup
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
              Withdraw
            </button>
          )}
        </div>
      ) : (
        <ScorePodium
          players={s.players}
          scores={Object.fromEntries(s.players.map((p) => [p, s.progress[p]?.totalStrokes ?? 0]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}

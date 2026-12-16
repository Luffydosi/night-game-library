import { useState } from 'react';
import type { GameViewProps } from '../views';
import { getLegalQuoridorPawnMoves, QUORIDOR_SIZE, type QuoridorMove, type QuoridorState } from './rules';

const PAWN_COLORS = ['#f43f5e', '#38bdf8', '#10b981', '#f59e0b'];

export function QuoridorView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    pawns: { r: number; c: number }[];
    wallsLeft: number[];
    hWalls: boolean[];
    vWalls: boolean[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const [wallMode, setWallMode] = useState<'move' | 'h' | 'v'>('move');
  const myIdx = v.players.indexOf(userId);
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const wallsLeft = myIdx >= 0 ? (v.wallsLeft[myIdx] ?? 0) : 0;
  const legalMoves =
    isMyTurn && myIdx >= 0
      ? getLegalQuoridorPawnMoves({ ...v, turnIndex: myIdx, winnerIndex: null } as QuoridorState, myIdx)
      : [];

  const cellSize = 32;
  const gap = 6;
  const pad = 10;
  const boardSize = pad * 2 + QUORIDOR_SIZE * cellSize + (QUORIDOR_SIZE - 1) * gap;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.4rem',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.4rem',
          fontSize: 'var(--text-xs)',
          color: 'var(--text-secondary)',
          flexShrink: 0,
        }}
      >
        <span>
          {v.done
            ? `Winner: ${v.winner}`
            : isMyTurn
              ? `Your turn (Walls: ${wallsLeft})`
              : `Waiting for ${v.currentPlayer}`}
        </span>
        {isMyTurn && wallsLeft > 0 && (
          <div style={{ display: 'flex', gap: '0.3rem' }}>
            <button
              type="button"
              className={`btn-compact ${wallMode === 'move' ? 'btn-primary' : ''}`}
              onClick={() => setWallMode('move')}
            >
              Move
            </button>
            <button
              type="button"
              className={`btn-compact ${wallMode === 'h' ? 'btn-primary' : ''}`}
              onClick={() => setWallMode('h')}
            >
              H-Wall
            </button>
            <button
              type="button"
              className={`btn-compact ${wallMode === 'v' ? 'btn-primary' : ''}`}
              onClick={() => setWallMode('v')}
            >
              V-Wall
            </button>
          </div>
        )}
      </div>
      <div className="svg-board-wrap">
        <svg viewBox={`0 0 ${boardSize} ${boardSize}`} role="img" aria-label="Quoridor 9x9 board">
          <rect x="0" y="0" width={boardSize} height={boardSize} rx="12" fill="#1e293b" />
          {Array.from({ length: QUORIDOR_SIZE * QUORIDOR_SIZE }, (_, idx) => {
            const r = Math.floor(idx / QUORIDOR_SIZE);
            const c = idx % QUORIDOR_SIZE;
            const x = pad + c * (cellSize + gap);
            const y = pad + r * (cellSize + gap);
            const pawnIdx = v.pawns.findIndex((p) => p.r === r && p.c === c);
            const isLegal = wallMode === 'move' && legalMoves.some((m) => m.r === r && m.c === c);
            return (
              <g key={idx}>
                <rect
                  data-cell={idx}
                  data-legal={isLegal ? '1' : '0'}
                  x={x}
                  y={y}
                  width={cellSize}
                  height={cellSize}
                  rx="4"
                  fill={isLegal ? '#d97706' : '#334155'}
                  stroke={isLegal ? '#fde047' : '#475569'}
                  strokeWidth={isLegal ? 1.8 : 1}
                  style={{ cursor: isLegal ? 'pointer' : 'default' }}
                  onClick={() => {
                    if (isLegal) {
                      onSendMove({ type: 'move', r, c } satisfies QuoridorMove);
                    }
                  }}
                />
                {pawnIdx >= 0 && (
                  <circle
                    cx={x + cellSize / 2}
                    cy={y + cellSize / 2}
                    r={10}
                    fill={PAWN_COLORS[pawnIdx % PAWN_COLORS.length]}
                    stroke="#ffffff"
                    strokeWidth="2"
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}

          {/* Placed horizontal & vertical walls */}
          {v.hWalls.map((active, wIdx) => {
            if (!active) return null;
            const r = Math.floor(wIdx / 8);
            const c = wIdx % 8;
            const x = pad + c * (cellSize + gap);
            const y = pad + r * (cellSize + gap) + cellSize + 1;
            return (
              <rect
                key={`hw-${wIdx}`}
                x={x}
                y={y}
                width={cellSize * 2 + gap}
                height={gap - 2}
                rx="2"
                fill="#f59e0b"
              />
            );
          })}
          {v.vWalls.map((active, wIdx) => {
            if (!active) return null;
            const r = Math.floor(wIdx / 8);
            const c = wIdx % 8;
            const x = pad + c * (cellSize + gap) + cellSize + 1;
            const y = pad + r * (cellSize + gap);
            return (
              <rect
                key={`vw-${wIdx}`}
                x={x}
                y={y}
                width={gap - 2}
                height={cellSize * 2 + gap}
                rx="2"
                fill="#f59e0b"
              />
            );
          })}

          {/* Wall placement targets */}
          {isMyTurn &&
            wallMode !== 'move' &&
            Array.from({ length: 64 }, (_, wIdx) => {
              const r = Math.floor(wIdx / 8);
              const c = wIdx % 8;
              const cx = pad + (c + 1) * cellSize + c * gap + gap / 2;
              const cy = pad + (r + 1) * cellSize + r * gap + gap / 2;
              return (
                <circle
                  key={`wt-${wIdx}`}
                  cx={cx}
                  cy={cy}
                  r={5}
                  fill="rgba(245, 158, 11, 0.55)"
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    onSendMove({ type: 'wall', orientation: wallMode, r, c } satisfies QuoridorMove);
                    setWallMode('move');
                  }}
                />
              );
            })}
        </svg>
      </div>
    </div>
  );
}

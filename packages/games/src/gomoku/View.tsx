import type { GameViewProps } from '../views';
import { GOMOKU_SIZE, type GomokuMove } from './rules';

const STAR_POINTS: readonly [number, number][] = [
  [3, 3],
  [3, 11],
  [7, 7],
  [11, 3],
  [11, 11],
];

export function GomokuView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    board: (number | null)[];
    currentPlayer: string;
    winner: string | null;
    isDraw: boolean;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const pad = 18;
  const step = 20;
  const size = pad * 2 + step * (GOMOKU_SIZE - 1);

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
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', flexShrink: 0 }}>
        {v.done
          ? v.isDraw
            ? 'Draw!'
            : `Winner: ${v.winner}`
          : isMyTurn
            ? 'Your turn — place a stone'
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="svg-board-wrap">
        <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Gomoku 15x15 board">
          <rect x="0" y="0" width={size} height={size} rx="12" fill="#d9a45b" stroke="#8c5a1b" strokeWidth="3" />
          {Array.from({ length: GOMOKU_SIZE }, (_, i) => {
            const pos = pad + i * step;
            return (
              <g key={`grid-${i}`}>
                <line x1={pad} y1={pos} x2={size - pad} y2={pos} stroke="#5c3a11" strokeWidth="1" />
                <line x1={pos} y1={pad} x2={pos} y2={size - pad} stroke="#5c3a11" strokeWidth="1" />
              </g>
            );
          })}
          {STAR_POINTS.map(([r, c]) => (
            <circle key={`star-${r}-${c}`} cx={pad + c * step} cy={pad + r * step} r={2.8} fill="#5c3a11" />
          ))}
          {v.board.map((cell, idx) => {
            const r = Math.floor(idx / GOMOKU_SIZE);
            const c = idx % GOMOKU_SIZE;
            const cx = pad + c * step;
            const cy = pad + r * step;
            return (
              <circle
                key={idx}
                data-cell={idx}
                data-owner={cell === null ? '' : String(cell)}
                cx={cx}
                cy={cy}
                r={cell === null ? 8.5 : 8.5}
                fill={cell === 0 ? '#0f172a' : cell === 1 ? '#f8fafc' : 'transparent'}
                stroke={cell === 1 ? '#64748b' : cell === 0 ? '#334155' : 'transparent'}
                strokeWidth={cell !== null ? 1.2 : 0}
                style={{ cursor: isMyTurn && cell === null ? 'pointer' : 'default' }}
                onClick={() => {
                  if (isMyTurn && cell === null) {
                    onSendMove({ type: 'place', row: r, col: c } satisfies GomokuMove);
                  }
                }}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}

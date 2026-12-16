import type { GameViewProps } from '../views';
import { HEX_SIZE, type HexMove } from './rules';

export function HexView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    board: (number | null)[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;

  return (
    <div className="flex flex-col items-center gap-2 p-2 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done ? `Winner: ${v.winner}` : isMyTurn ? 'Your turn — place a hex' : `Waiting for ${v.currentPlayer}`}
      </div>
      <svg viewBox="-10 -10 280 185" className="h-56 w-full max-w-sm rounded-xl bg-slate-900 p-2">
        {v.board.map((owner, idx) => {
          const r = Math.floor(idx / HEX_SIZE);
          const c = idx % HEX_SIZE;
          const cx = 18 + c * 18 + r * 9;
          const cy = 15 + r * 16;
          return (
            <circle
              key={idx}
              data-cell={idx}
              cx={cx}
              cy={cy}
              r={7.5}
              fill={owner === 0 ? '#ef4444' : owner === 1 ? '#3b82f6' : '#334155'}
              stroke="#64748b"
              strokeWidth={1}
              className={isMyTurn && owner === null ? 'cursor-pointer hover:opacity-80' : ''}
              onClick={() => {
                if (isMyTurn && owner === null) {
                  onSendMove({ type: 'place', row: r, col: c } satisfies HexMove);
                }
              }}
            />
          );
        })}
      </svg>
    </div>
  );
}

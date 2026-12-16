import type { GameViewProps } from '../views';
import { GOMOKU_SIZE, type GomokuMove } from './rules';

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

  return (
    <div className="flex flex-col items-center gap-2 p-2 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done
          ? v.isDraw
            ? 'Draw!'
            : `Winner: ${v.winner}`
          : isMyTurn
            ? 'Your turn — place a stone'
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div
        className="grid gap-px rounded-lg bg-amber-800 p-1.5"
        style={{ gridTemplateColumns: `repeat(${GOMOKU_SIZE}, minmax(0, 1fr))` }}
      >
        {v.board.map((cell, idx) => {
          const r = Math.floor(idx / GOMOKU_SIZE);
          const c = idx % GOMOKU_SIZE;
          return (
            <button
              key={idx}
              type="button"
              data-cell={idx}
              disabled={!isMyTurn || cell !== null}
              onClick={() => onSendMove({ type: 'place', row: r, col: c } satisfies GomokuMove)}
              className="flex h-4 w-4 items-center justify-center rounded-sm bg-amber-600/80 hover:bg-amber-500/80 sm:h-5 sm:w-5"
            >
              {cell !== null && (
                <span className={`h-3.5 w-3.5 rounded-full sm:h-4 sm:w-4 ${cell === 0 ? 'bg-slate-950' : 'bg-white'}`} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

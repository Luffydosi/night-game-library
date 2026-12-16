import type { GameViewProps } from '../views';
import { getOthelloFlips, type OthelloMove } from './rules';

export function OthelloView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    board: (number | null)[];
    currentPlayer: string;
    done: boolean;
  };
  const myIdx = v.players.indexOf(userId);
  const isMyTurn = v.currentPlayer === userId && !v.done;

  return (
    <div className="flex flex-col items-center gap-2 p-2 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done
          ? 'Game Over!'
          : isMyTurn
            ? 'Your turn — tap a valid square'
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="grid grid-cols-8 gap-0.5 rounded-lg bg-emerald-900 p-1.5">
        {v.board.map((cell, idx) => {
          const r = Math.floor(idx / 8);
          const c = idx % 8;
          const canPlay = isMyTurn && myIdx >= 0 && getOthelloFlips(v.board, myIdx, r, c).length > 0;
          return (
            <button
              key={idx}
              type="button"
              data-cell={idx}
              disabled={!canPlay}
              onClick={() => onSendMove({ type: 'place', row: r, col: c } satisfies OthelloMove)}
              className={`flex h-8 w-8 items-center justify-center rounded-sm bg-emerald-700 sm:h-9 sm:w-9 ${
                canPlay ? 'ring-1 ring-amber-300/70 hover:bg-emerald-600' : ''
              }`}
            >
              {cell !== null && (
                <span
                  className={`h-6 w-6 rounded-full ${
                    cell === 0 ? 'bg-slate-950' : 'bg-white'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

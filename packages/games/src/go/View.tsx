import type { GameViewProps } from '../views';
import type { GoMove } from './rules';

export function GoView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    size: number;
    board: (number | null)[];
    currentPlayer: string;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;

  return (
    <div className="flex flex-col items-center gap-2 p-2 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done ? 'Game Over!' : isMyTurn ? 'Your turn — place stone or pass' : `Waiting for ${v.currentPlayer}`}
      </div>
      <div
        className="grid gap-0.5 rounded-lg bg-amber-700 p-2"
        style={{ gridTemplateColumns: `repeat(${v.size}, minmax(0, 1fr))` }}
      >
        {v.board.map((cell, idx) => {
          const r = Math.floor(idx / v.size);
          const c = idx % v.size;
          return (
            <button
              key={idx}
              type="button"
              data-cell={idx}
              disabled={!isMyTurn || cell !== null}
              onClick={() => onSendMove({ type: 'place', row: r, col: c } satisfies GoMove)}
              className="flex h-7 w-7 items-center justify-center rounded-sm bg-amber-600/80 hover:bg-amber-500/80"
            >
              {cell !== null && (
                <span className={`h-5 w-5 rounded-full ${cell === 0 ? 'bg-slate-950' : 'bg-white'}`} />
              )}
            </button>
          );
        })}
      </div>
      {isMyTurn && (
        <button
          type="button"
          onClick={() => onSendMove({ type: 'pass' } satisfies GoMove)}
          className="rounded bg-slate-700 px-3 py-1 text-xs font-semibold hover:bg-slate-600"
        >
          Pass
        </button>
      )}
    </div>
  );
}

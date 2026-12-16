import type { GameViewProps } from '../views';
import type { MancalaMove } from './rules';

export function MancalaView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    pits: number[];
    currentPlayer: string;
    done: boolean;
  };
  const myIdx = v.players.indexOf(userId);
  const isMyTurn = v.currentPlayer === userId && !v.done;

  return (
    <div className="flex flex-col items-center gap-3 p-2 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done ? 'Game Over!' : isMyTurn ? 'Your turn — pick a pit' : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="flex items-center gap-2 rounded-2xl bg-amber-950/80 p-3 shadow-lg">
        <div className="flex h-24 w-12 items-center justify-center rounded-xl bg-amber-900 font-bold">
          {v.pits[13]}
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex gap-1.5">
            {[12, 11, 10, 9, 8, 7].map((idx) => (
              <button
                key={idx}
                type="button"
                data-pit={idx}
                disabled={!isMyTurn || myIdx !== 1 || v.pits[idx] === 0}
                onClick={() => onSendMove({ type: 'sow', pitIndex: idx - 7 } satisfies MancalaMove)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-800 text-sm font-bold disabled:opacity-50"
              >
                {v.pits[idx]}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <button
                key={idx}
                type="button"
                data-pit={idx}
                disabled={!isMyTurn || myIdx !== 0 || v.pits[idx] === 0}
                onClick={() => onSendMove({ type: 'sow', pitIndex: idx } satisfies MancalaMove)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-800 text-sm font-bold disabled:opacity-50"
              >
                {v.pits[idx]}
              </button>
            ))}
          </div>
        </div>
        <div className="flex h-24 w-12 items-center justify-center rounded-xl bg-amber-900 font-bold">
          {v.pits[6]}
        </div>
      </div>
    </div>
  );
}

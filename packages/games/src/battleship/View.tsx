import type { GameViewProps } from '../views';
import type { BattleshipMove } from './rules';

export function BattleshipView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    myShips: boolean[] | null;
    myShots: ('hit' | 'miss' | null)[] | null;
    opponentShots: ('hit' | 'miss' | null)[] | null;
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;

  return (
    <div className="flex flex-col items-center gap-3 p-2 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done ? `Winner: ${v.winner}` : isMyTurn ? 'Your turn — fire at enemy grid' : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="flex flex-wrap justify-center gap-4">
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] uppercase tracking-wider text-slate-400">Target Grid</span>
          <div className="grid grid-cols-10 gap-0.5 rounded bg-slate-800 p-1">
            {(v.myShots ?? Array(100).fill(null)).map((shot, i) => (
              <button
                key={i}
                type="button"
                data-cell={i}
                disabled={!isMyTurn || shot !== null}
                onClick={() =>
                  onSendMove({ type: 'fire', row: Math.floor(i / 10), col: i % 10 } satisfies BattleshipMove)
                }
                className={`h-5 w-5 rounded-sm text-[10px] font-bold ${
                  shot === 'hit'
                    ? 'bg-rose-500 text-white'
                    : shot === 'miss'
                      ? 'bg-slate-600 text-slate-300'
                      : 'bg-sky-900/60 hover:bg-sky-700'
                }`}
              >
                {shot === 'hit' ? '×' : shot === 'miss' ? '•' : ''}
              </button>
            ))}
          </div>
        </div>
        {v.myShips && (
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] uppercase tracking-wider text-slate-400">Your Fleet</span>
            <div className="grid grid-cols-10 gap-0.5 rounded bg-slate-800 p-1">
              {v.myShips.map((hasShip, i) => {
                const oppShot = v.opponentShots?.[i];
                return (
                  <div
                    key={i}
                    className={`h-4 w-4 rounded-sm ${
                      oppShot === 'hit'
                        ? 'bg-rose-600'
                        : oppShot === 'miss'
                          ? 'bg-slate-600'
                          : hasShip
                            ? 'bg-emerald-600'
                            : 'bg-slate-900'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

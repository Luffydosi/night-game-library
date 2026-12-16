import type { GameViewProps } from '../views';
import type { BookCricketMove } from './rules';

export function BookCricketView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    runs: number[];
    wickets: number[];
    balls: number[];
    currentPlayer: string;
    lastPage: number | null;
    lastOutcome: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;

  return (
    <div className="flex flex-col items-center gap-3 p-3 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done
          ? 'Innings Complete!'
          : isMyTurn
            ? 'Your turn to bat — Open a page!'
            : `Batting: ${v.currentPlayer}`}
      </div>
      {v.lastOutcome && <div className="text-xs text-amber-300">{v.lastOutcome}</div>}
      <div className="grid w-full max-w-sm grid-cols-1 gap-1.5">
        {v.players.map((p, i) => (
          <div key={p} className="flex items-center justify-between rounded bg-slate-800 px-3 py-1.5 text-xs">
            <span className="truncate font-medium">{p}</span>
            <span className="font-mono text-emerald-300">
              {v.runs[i] ?? 0}/{v.wickets[i] ?? 0} ({v.balls[i] ?? 0}b)
            </span>
          </div>
        ))}
      </div>
      <button
        type="button"
        disabled={!isMyTurn}
        onClick={() => onSendMove({ type: 'bat' } satisfies BookCricketMove)}
        className="rounded-lg bg-emerald-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
      >
        Open Page (Bat)
      </button>
    </div>
  );
}

import type { GameViewProps } from '../views';
import type { PigDiceMove } from './rules';

export function PigDiceView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    scores: number[];
    turnTotal: number;
    currentPlayer: string;
    lastRoll: number | null;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;

  return (
    <div className="flex flex-col items-center gap-3 p-3 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done
          ? `Winner: ${v.winner}`
          : isMyTurn
            ? `Your turn — Turn Total: ${v.turnTotal}`
            : `Waiting for ${v.currentPlayer} (Turn Total: ${v.turnTotal})`}
      </div>
      <div className="grid w-full max-w-sm grid-cols-2 gap-2">
        {v.players.map((p, i) => (
          <div key={p} className="flex items-center justify-between rounded bg-slate-800 px-2.5 py-1.5 text-xs">
            <span className="truncate font-medium">{p}</span>
            <span className="font-mono text-amber-300">{v.scores[i] ?? 0} / 100</span>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={!isMyTurn}
          onClick={() => onSendMove({ type: 'roll' } satisfies PigDiceMove)}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
        >
          Roll {v.lastRoll ? `(${v.lastRoll})` : ''}
        </button>
        <button
          type="button"
          disabled={!isMyTurn}
          onClick={() => onSendMove({ type: 'hold' } satisfies PigDiceMove)}
          className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-40"
        >
          Hold (+{v.turnTotal})
        </button>
      </div>
    </div>
  );
}

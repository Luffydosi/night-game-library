import type { GameViewProps } from '../views';
import type { SnakesAndLaddersMove } from './rules';

export function SnakesAndLaddersView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    positions: number[];
    currentPlayer: string;
    lastRoll: number | null;
    lastEvent: string | null;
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
            ? 'Your turn — Roll the die!'
            : `Waiting for ${v.currentPlayer}`}
      </div>
      {v.lastEvent && <div className="text-xs text-amber-300">{v.lastEvent}</div>}
      <div className="grid w-full max-w-sm grid-cols-2 gap-2">
        {v.players.map((p, i) => (
          <div key={p} className="flex items-center justify-between rounded bg-slate-800 px-2.5 py-1.5 text-xs">
            <span className="truncate font-medium">{p}</span>
            <span className="font-mono text-emerald-300">Sq {v.positions[i] ?? 0}/100</span>
          </div>
        ))}
      </div>
      <button
        type="button"
        disabled={!isMyTurn}
        onClick={() => onSendMove({ type: 'roll' } satisfies SnakesAndLaddersMove)}
        className="rounded-lg bg-emerald-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
      >
        Roll Die {v.lastRoll ? `(Last: ${v.lastRoll})` : ''}
      </button>
    </div>
  );
}

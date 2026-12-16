import type { GameViewProps } from '../views';
import type { TambolaMove, TambolaTicket } from './rules';

export function TambolaView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    tickets: TambolaTicket[];
    marked: boolean[][][];
    lastCalled: number | null;
    scores: number[];
    currentPlayer: string;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const myIdx = Math.max(0, v.players.indexOf(userId));
  const ticket = v.tickets[myIdx] ?? [];
  const myMarked = v.marked[myIdx] ?? [];

  return (
    <div className="flex flex-col items-center gap-3 p-3 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done
          ? 'Full House! Game Over'
          : isMyTurn
            ? 'Your turn — Call next number'
            : `Waiting for ${v.currentPlayer}`}
        {v.lastCalled ? ` • Last: ${v.lastCalled}` : ''}
      </div>
      <div className="grid grid-cols-9 gap-1 rounded-lg bg-slate-800 p-2">
        {ticket.flatMap((row, r) =>
          row.map((num, c) => {
            const isMarked = myMarked[r]?.[c] ?? false;
            return (
              <div
                key={`${r}-${c}`}
                className={`flex h-7 w-7 items-center justify-center rounded text-[11px] font-mono ${
                  num === null
                    ? 'bg-slate-900/40'
                    : isMarked
                      ? 'bg-emerald-500 font-bold text-slate-950'
                      : 'bg-slate-700 text-slate-100'
                }`}
              >
                {num ?? ''}
              </div>
            );
          }),
        )}
      </div>
      <button
        type="button"
        disabled={!isMyTurn}
        onClick={() => onSendMove({ type: 'call' } satisfies TambolaMove)}
        className="rounded-lg bg-emerald-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
      >
        Call Number
      </button>
    </div>
  );
}

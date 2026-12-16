import type { GameViewProps } from '../views';
import type { ConnectFourMove } from './rules';

const DISC_COLORS = ['bg-rose-500', 'bg-amber-400', 'bg-emerald-500', 'bg-sky-500'];

export function ConnectFourView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    rows: number;
    cols: number;
    board: (number | null)[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;

  return (
    <div className="flex flex-col items-center gap-3 p-3 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done
          ? v.winner
            ? `Winner: ${v.winner}`
            : 'Draw!'
          : isMyTurn
            ? 'Your turn — tap a column'
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div
        className="grid gap-1.5 rounded-xl bg-blue-700 p-2 shadow-lg"
        style={{ gridTemplateColumns: `repeat(${v.cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: v.cols }, (_, c) => (
          <button
            key={`drop-${c}`}
            type="button"
            disabled={!isMyTurn || v.board[c] !== null}
            onClick={() => onSendMove({ type: 'drop', col: c } satisfies ConnectFourMove)}
            className="rounded bg-blue-900/70 px-2 py-1 text-[10px] font-bold text-blue-100 hover:bg-blue-800 disabled:opacity-40"
          >
            ↓
          </button>
        ))}
        {v.board.map((cell, idx) => (
          <div
            key={idx}
            className={`h-8 w-8 rounded-full border border-blue-900 sm:h-10 sm:w-10 ${
              cell === null ? 'bg-slate-950' : DISC_COLORS[cell % DISC_COLORS.length]
            }`}
          />
        ))}
      </div>
    </div>
  );
}

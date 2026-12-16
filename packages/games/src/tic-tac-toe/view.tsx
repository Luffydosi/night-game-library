import type { GameViewProps } from '../views';
import type { TicTacToeMove } from './rules';

const MARKS = ['X', 'O', '△', '□', '◇'];
const MARK_COLORS = ['text-rose-400', 'text-sky-400', 'text-emerald-400', 'text-amber-400', 'text-violet-400'];

export function TicTacToeView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    size: number;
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
            ? 'Your turn — tap a cell'
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div
        className="grid gap-2 rounded-xl bg-slate-800 p-3"
        style={{ gridTemplateColumns: `repeat(${v.size}, minmax(0, 1fr))` }}
      >
        {v.board.map((cell, idx) => (
          <button
            key={idx}
            type="button"
            disabled={!isMyTurn || cell !== null}
            onClick={() => onSendMove({ type: 'mark', cell: idx } satisfies TicTacToeMove)}
            className="flex h-14 w-14 items-center justify-center rounded-lg border border-slate-600 bg-slate-900 text-2xl font-black disabled:opacity-70"
          >
            {cell !== null ? (
              <span className={MARK_COLORS[cell % MARK_COLORS.length]}>{MARKS[cell % MARKS.length]}</span>
            ) : null}
          </button>
        ))}
      </div>
    </div>
  );
}

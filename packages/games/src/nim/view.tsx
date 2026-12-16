import type { GameViewProps } from '../views';
import type { NimMove } from './rules';

export function NimView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    heaps: number[];
    currentPlayer: string;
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
            ? 'Your turn — take 1 or more stones from any heap'
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="flex flex-col gap-2">
        {v.heaps.map((count, hIdx) => (
          <div key={hIdx} className="flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2">
            <span className="w-14 text-xs text-slate-400">Heap {hIdx + 1}</span>
            <div className="flex gap-1">
              {Array.from({ length: count }, (_, sIdx) => (
                <button
                  key={sIdx}
                  type="button"
                  disabled={!isMyTurn}
                  onClick={() =>
                    onSendMove({ type: 'take', heapIndex: hIdx, count: count - sIdx } satisfies NimMove)
                  }
                  className="h-6 w-6 rounded-full bg-amber-400 text-[10px] font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                  title={`Take ${count - sIdx}`}
                >
                  {count - sIdx}
                </button>
              ))}
              {count === 0 && <span className="text-xs text-slate-500">empty</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

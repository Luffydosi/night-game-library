import type { GameViewProps } from '../views';
import type { DominoTile, DominoesMove } from './rules';

export function DominoesView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    myHand: DominoTile[];
    boneyardCount: number;
    chain: DominoTile[];
    leftEnd: number | null;
    rightEnd: number | null;
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const canPlayAny = v.myHand.some(
    (t) =>
      v.leftEnd === null ||
      t[0] === v.leftEnd ||
      t[1] === v.leftEnd ||
      t[0] === v.rightEnd ||
      t[1] === v.rightEnd,
  );

  return (
    <div className="flex flex-col items-center gap-3 p-2 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done
          ? `Winner: ${v.winner}`
          : isMyTurn
            ? `Your turn (Ends: ${v.leftEnd ?? '—'} | ${v.rightEnd ?? '—'})`
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="flex max-w-md flex-wrap justify-center gap-1 rounded-lg bg-slate-900 p-2">
        {v.chain.length === 0 ? (
          <span className="text-xs text-slate-500">Empty table</span>
        ) : (
          v.chain.map((t, i) => (
            <span key={i} className="rounded border border-slate-600 bg-slate-800 px-1.5 py-0.5 text-xs font-mono">
              {t[0]}|{t[1]}
            </span>
          ))
        )}
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        {v.myHand.map((t, idx) => {
          const canLeft = isMyTurn && (v.leftEnd === null || t[0] === v.leftEnd || t[1] === v.leftEnd);
          const canRight = isMyTurn && (v.rightEnd === null || t[0] === v.rightEnd || t[1] === v.rightEnd);
          return (
            <button
              key={idx}
              type="button"
              disabled={!canLeft && !canRight}
              onClick={() =>
                onSendMove({ type: 'play', tileIndex: idx, end: canLeft ? 'left' : 'right' } satisfies DominoesMove)
              }
              className="rounded border border-amber-500/50 bg-amber-950 px-2.5 py-1 text-xs font-bold disabled:opacity-40"
            >
              {t[0]}|{t[1]}
            </button>
          );
        })}
      </div>
      {isMyTurn && !canPlayAny && (
        <div className="flex gap-2">
          {v.boneyardCount > 0 ? (
            <button
              type="button"
              onClick={() => onSendMove({ type: 'draw' } satisfies DominoesMove)}
              className="rounded bg-sky-700 px-3 py-1 text-xs font-semibold hover:bg-sky-600"
            >
              Draw ({v.boneyardCount})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSendMove({ type: 'pass' } satisfies DominoesMove)}
              className="rounded bg-slate-700 px-3 py-1 text-xs font-semibold hover:bg-slate-600"
            >
              Pass
            </button>
          )}
        </div>
      )}
    </div>
  );
}

import type { GameViewProps } from '../views';
import type { LiarsDiceBid, LiarsDiceMove } from './rules';

export function LiarsDiceView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    diceCounts: number[];
    myDice: number[];
    currentPlayer: string;
    currentBid: LiarsDiceBid | null;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const nextQty = v.currentBid ? v.currentBid.quantity + 1 : 1;
  const nextFace = v.currentBid ? v.currentBid.face : 2;

  return (
    <div className="flex flex-col items-center gap-3 p-3 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done
          ? `Winner: ${v.winner}`
          : isMyTurn
            ? 'Your turn — Raise bid or call Liar!'
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="text-xs text-amber-300">
        {v.currentBid
          ? `Current Bid: ${v.currentBid.quantity}× ${v.currentBid.face}s`
          : 'No bid yet'}
      </div>
      <div className="flex items-center gap-1.5 rounded bg-slate-800 px-3 py-2 text-xs">
        <span className="text-slate-400">Your Dice:</span>
        {v.myDice.map((d, i) => (
          <span key={i} className="rounded bg-slate-900 px-2 py-0.5 font-mono font-bold text-emerald-300">
            {d}
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={!isMyTurn}
          onClick={() => onSendMove({ type: 'bid', quantity: nextQty, face: nextFace } satisfies LiarsDiceMove)}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
        >
          Bid {nextQty}× {nextFace}s
        </button>
        <button
          type="button"
          disabled={!isMyTurn || !v.currentBid}
          onClick={() => onSendMove({ type: 'liar' } satisfies LiarsDiceMove)}
          className="rounded-lg bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-400 disabled:opacity-40"
        >
          Liar!
        </button>
      </div>
    </div>
  );
}

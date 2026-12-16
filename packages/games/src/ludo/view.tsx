import type { GameViewProps } from '../views';
import { getLegalLudoTokens, type LudoMove } from './rules';

export function LudoView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    tokens: number[][];
    currentPlayer: string;
    phase: 'roll' | 'move';
    lastRoll: number | null;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const myIdx = v.players.indexOf(userId);
  const myTokens = myIdx >= 0 ? v.tokens[myIdx] ?? [] : [];
  const legalTokens =
    isMyTurn && v.phase === 'move' && v.lastRoll !== null
      ? getLegalLudoTokens(myTokens, v.lastRoll)
      : [];

  return (
    <div className="flex flex-col items-center gap-3 p-3 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done
          ? `Winner: ${v.winner}`
          : isMyTurn
            ? v.phase === 'roll'
              ? 'Your turn — Roll the die'
              : `Rolled ${v.lastRoll} — Pick a token to move`
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="grid w-full max-w-sm grid-cols-2 gap-2">
        {v.players.map((p, i) => (
          <div key={p} className="rounded bg-slate-800 px-2.5 py-1.5 text-xs">
            <div className="font-medium truncate">{p}</div>
            <div className="mt-1 flex gap-1 font-mono text-[10px] text-amber-300">
              {(v.tokens[i] ?? []).map((pos, ti) => (
                <span key={ti} className="rounded bg-slate-900 px-1.5 py-0.5">
                  {pos === -1 ? 'Y' : pos === 56 ? 'H' : pos}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      {v.phase === 'roll' ? (
        <button
          type="button"
          disabled={!isMyTurn}
          onClick={() => onSendMove({ type: 'roll' } satisfies LudoMove)}
          className="rounded-lg bg-emerald-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
        >
          Roll Die {v.lastRoll ? `(Last: ${v.lastRoll})` : ''}
        </button>
      ) : (
        <div className="flex gap-2">
          {[0, 1, 2, 3].map((ti) => (
            <button
              key={ti}
              type="button"
              disabled={!isMyTurn || !legalTokens.includes(ti)}
              onClick={() => onSendMove({ type: 'move', tokenIndex: ti } satisfies LudoMove)}
              className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-30"
            >
              Token {ti + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

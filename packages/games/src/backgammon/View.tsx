import type { GameViewProps } from '../views';
import { getLegalBackgammonMoves, type BackgammonMove, type BackgammonState } from './rules';

export function BackgammonView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    points: number[];
    bar: [number, number];
    borneOff: [number, number];
    dice: number[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const turnIndex = v.players.indexOf(v.currentPlayer);
  const legal =
    isMyTurn && v.dice.length > 0
      ? getLegalBackgammonMoves({
          ...v,
          turnIndex,
          winnerIndex: null,
        } as BackgammonState)
      : [];

  return (
    <div className="flex flex-col items-center gap-3 p-2 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done
          ? `Winner: ${v.winner}`
          : isMyTurn
            ? v.dice.length === 0
              ? 'Your turn — roll dice'
              : `Dice: ${v.dice.join(', ')}`
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="flex gap-4 text-xs text-slate-400">
        <span>Bar: {v.bar[0]} / {v.bar[1]}</span>
        <span>Off: {v.borneOff[0]} / {v.borneOff[1]}</span>
      </div>
      {isMyTurn && v.dice.length === 0 && (
        <button
          type="button"
          onClick={() => onSendMove({ type: 'roll' } satisfies BackgammonMove)}
          className="rounded-lg bg-amber-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-amber-500"
        >
          Roll Dice
        </button>
      )}
      {isMyTurn && v.dice.length > 0 && (
        <div className="flex max-w-md flex-wrap justify-center gap-1.5">
          {legal.length === 0 ? (
            <button
              type="button"
              onClick={() => onSendMove({ type: 'pass' } satisfies BackgammonMove)}
              className="rounded bg-slate-700 px-3 py-1 text-xs"
            >
              Pass
            </button>
          ) : (
            legal.slice(0, 8).map((m, i) => (
              <button
                key={i}
                type="button"
                onClick={() =>
                  onSendMove({ type: 'move', from: m.from, to: m.to, die: m.die } satisfies BackgammonMove)
                }
                className="rounded bg-slate-800 px-2.5 py-1 text-xs hover:bg-slate-700"
              >
                {String(m.from)} → {String(m.to)} ({m.die})
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

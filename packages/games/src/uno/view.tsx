import { useState } from 'react';
import type { GameViewProps } from '../views';
import type { UnoCard, UnoColor, UnoMove } from './rules';

const UNO_COLORS: UnoColor[] = ['red', 'yellow', 'green', 'blue'];
const BG_MAP: Record<UnoColor | 'wild', string> = {
  red: 'bg-red-600',
  yellow: 'bg-amber-500 text-slate-950',
  green: 'bg-emerald-600',
  blue: 'bg-sky-600',
  wild: 'bg-slate-800 border-amber-400',
};

export function UnoView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    currentPlayer: string;
    hands: Record<string, UnoCard[] | number>;
    stockCount: number;
    topDiscard: UnoCard;
    activeColor: UnoColor;
    drawnPlayableId: string | null;
    pendingWild4: { playedBy: string; targetPlayer: string } | null;
    unoVulnerable: string | null;
    scores: Record<string, number>;
    round: number;
    lastAction: string;
    done: boolean;
  };
  const [wildColor, setWildColor] = useState<UnoColor>('red');
  const myHand = Array.isArray(v.hands[userId]) ? (v.hands[userId] as UnoCard[]) : [];
  const isMyTurn = v.currentPlayer === userId && !v.done;

  return (
    <div className="flex flex-col gap-3 p-3 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span>Round {v.round} · Turn: <strong>{v.currentPlayer}</strong></span>
        <span>Active: <strong className="uppercase">{v.activeColor}</strong> · Stock: {v.stockCount}</span>
      </div>
      <div className="text-xs text-amber-300">{v.lastAction}</div>

      <div className="flex items-center gap-3">
        <div className={`rounded-lg border px-4 py-3 text-sm font-bold uppercase ${BG_MAP[v.topDiscard.color]}`}>
          {v.topDiscard.value}
        </div>
        {isMyTurn && !v.pendingWild4 && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onSendMove({ type: 'draw_card' } satisfies UnoMove)}
              className="rounded bg-slate-700 px-3 py-1.5 text-xs font-semibold"
            >
              Draw
            </button>
            {v.drawnPlayableId && (
              <button
                type="button"
                onClick={() => onSendMove({ type: 'pass_drawn' } satisfies UnoMove)}
                className="rounded bg-slate-600 px-3 py-1.5 text-xs font-semibold"
              >
                Pass
              </button>
            )}
          </div>
        )}
      </div>

      {v.pendingWild4 && v.pendingWild4.targetPlayer === userId && (
        <div className="flex gap-2 rounded bg-slate-800 p-2">
          <button
            type="button"
            onClick={() => onSendMove({ type: 'accept_wild4' } satisfies UnoMove)}
            className="rounded bg-rose-600 px-3 py-1 text-xs font-semibold"
          >
            Accept +4
          </button>
          <button
            type="button"
            onClick={() => onSendMove({ type: 'challenge_wild4' } satisfies UnoMove)}
            className="rounded bg-amber-500 px-3 py-1 text-xs font-semibold text-slate-950"
          >
            Challenge Bluff
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span>Wild color:</span>
        {UNO_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setWildColor(c)}
            className={`rounded px-2 py-0.5 uppercase ${BG_MAP[c]} ${wildColor === c ? 'ring-2 ring-white' : 'opacity-60'}`}
          >
            {c}
          </button>
        ))}
        {myHand.length <= 2 && (
          <button
            type="button"
            onClick={() => onSendMove({ type: 'call_uno' } satisfies UnoMove)}
            className="ml-auto rounded bg-amber-500 px-2.5 py-1 font-bold text-slate-950"
          >
            UNO!
          </button>
        )}
        {v.unoVulnerable && v.unoVulnerable !== userId && (
          <button
            type="button"
            onClick={() => onSendMove({ type: 'catch_uno', targetId: v.unoVulnerable! } satisfies UnoMove)}
            className="rounded bg-rose-600 px-2.5 py-1 font-bold"
          >
            Catch {v.unoVulnerable}!
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {myHand.map((c) => (
          <button
            key={c.id}
            type="button"
            disabled={!isMyTurn}
            onClick={() =>
              onSendMove({
                type: 'play_card',
                cardId: c.id,
                chosenColor: c.color === 'wild' ? wildColor : undefined,
              } satisfies UnoMove)
            }
            className={`rounded border px-2.5 py-2 text-xs font-bold uppercase disabled:opacity-50 ${BG_MAP[c.color]}`}
          >
            {c.value}
          </button>
        ))}
      </div>
    </div>
  );
}

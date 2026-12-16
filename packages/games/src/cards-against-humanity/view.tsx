import { useState } from 'react';
import type { GameViewProps } from '../views';
import type { CahBlackCard, CahMove, CahWhiteCard } from './rules';

export function CardsAgainstHumanityView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    czar: string;
    phase: 'submit' | 'judge' | 'finished';
    hands: Record<string, CahWhiteCard[] | number>;
    currentBlack: CahBlackCard;
    hasSubmitted: boolean;
    anonymizedSubmissions: CahWhiteCard[][];
    scores: Record<string, number>;
    round: number;
    lastAction: string;
    done: boolean;
  };
  const [selected, setSelected] = useState<string[]>([]);
  const myHand = Array.isArray(v.hands[userId]) ? (v.hands[userId] as CahWhiteCard[]) : [];
  const isCzar = v.czar === userId;

  const toggle = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= v.currentBlack.pick) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  return (
    <div className="flex flex-col gap-3 p-3 text-slate-100">
      <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-300">
        <span>Round {v.round} · Czar: <strong>{v.czar}</strong></span>
        <span>{v.lastAction}</span>
      </div>

      <div className="rounded-xl border border-slate-700 bg-slate-950 p-4 text-sm font-semibold">
        {v.currentBlack.text} <span className="text-xs text-amber-400">(Pick {v.currentBlack.pick})</span>
      </div>

      {v.phase === 'judge' && (
        <div className="flex flex-col gap-2">
          {v.anonymizedSubmissions.map((cards, idx) => (
            <button
              key={idx}
              type="button"
              disabled={!isCzar}
              onClick={() => onSendMove({ type: 'judge_winner', submissionIndex: idx } satisfies CahMove)}
              className="rounded-lg border border-slate-700 bg-slate-800 p-2.5 text-left text-xs disabled:opacity-70"
            >
              {cards.map((c) => c.text).join(' / ')}
            </button>
          ))}
        </div>
      )}

      {v.phase === 'submit' && !isCzar && !v.hasSubmitted && (
        <>
          <div className="flex flex-wrap gap-1.5">
            {myHand.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => toggle(c.id)}
                className={`rounded border px-2.5 py-1.5 text-xs ${
                  selected.includes(c.id)
                    ? 'border-amber-400 bg-amber-500/20'
                    : 'border-slate-700 bg-slate-800'
                }`}
              >
                {c.text}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={selected.length !== v.currentBlack.pick}
            onClick={() => {
              onSendMove({ type: 'submit_cards', cardIds: selected } satisfies CahMove);
              setSelected([]);
            }}
            className="w-fit rounded bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 disabled:opacity-40"
          >
            Submit ({selected.length}/{v.currentBlack.pick})
          </button>
        </>
      )}
    </div>
  );
}

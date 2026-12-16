import type { GameViewProps } from '../views';
import type { EkCard, EkMove } from './rules';

export function ExplodingKittensView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    alive: string[];
    currentPlayer: string | null;
    turnsRemaining: number;
    phase: 'play' | 'favor_give' | 'reinsert' | 'finished';
    hands: Record<string, EkCard[] | number>;
    drawPileCount: number;
    peeked: EkCard[] | null;
    favorTarget: { requester: string; target: string } | null;
    reinsertPlayer: string | null;
    lastAction: string;
    done: boolean;
  };
  const myHand = Array.isArray(v.hands[userId]) ? (v.hands[userId] as EkCard[]) : [];
  const isMyTurn = v.currentPlayer === userId && !v.done;

  return (
    <div className="flex flex-col gap-3 p-3 text-slate-100">
      <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-300">
        <span>Turn: <strong>{v.currentPlayer ?? '—'}</strong> ({v.turnsRemaining}x)</span>
        <span>Draw Pile: {v.drawPileCount} · Alive: {v.alive.length}</span>
      </div>
      <div className="text-xs text-amber-300">{v.lastAction}</div>

      {v.peeked && (
        <div className="rounded bg-slate-800 p-2 text-xs">
          Top 3: {v.peeked.map((c) => c.type).join(' → ')}
        </div>
      )}

      {v.phase === 'reinsert' && v.reinsertPlayer === userId && (
        <div className="flex flex-wrap gap-2 rounded bg-rose-950 p-2 text-xs">
          <span>Reinsert Kitten at depth:</span>
          {[0, 1, 2, v.drawPileCount].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onSendMove({ type: 'reinsert_kitten', depth: d } satisfies EkMove)}
              className="rounded bg-amber-500 px-2 py-1 font-semibold text-slate-950"
            >
              {d === 0 ? 'Top' : d === v.drawPileCount ? 'Bottom' : `Depth ${d}`}
            </button>
          ))}
        </div>
      )}

      {isMyTurn && v.phase === 'play' && (
        <button
          type="button"
          onClick={() => onSendMove({ type: 'draw_card' } satisfies EkMove)}
          className="w-fit rounded bg-emerald-600 px-4 py-2 text-xs font-semibold"
        >
          Draw Card (End Turn)
        </button>
      )}

      <div className="flex flex-wrap gap-1.5">
        {myHand.map((c) => (
          <button
            key={c.id}
            type="button"
            disabled={!isMyTurn && !(v.phase === 'favor_give' && v.favorTarget?.target === userId)}
            onClick={() => {
              if (v.phase === 'favor_give' && v.favorTarget?.target === userId) {
                onSendMove({ type: 'give_favor', cardId: c.id } satisfies EkMove);
              } else {
                onSendMove({ type: 'play_card', cardId: c.id } satisfies EkMove);
              }
            }}
            className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium disabled:opacity-50"
          >
            {c.type}
          </button>
        ))}
      </div>
    </div>
  );
}

import { useState } from 'react';
import type { GameViewProps } from '../views';
import { SEQUENCE_BOARD, type SequenceMove } from './rules';

const CHIP_COLORS = ['bg-sky-500', 'bg-rose-500', 'bg-emerald-500', 'bg-amber-500'];

export function SequenceView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    chips: (number | null)[];
    myHand: string[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const [selectedCard, setSelectedCard] = useState<number>(0);
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const activeCardIdx = selectedCard < v.myHand.length ? selectedCard : 0;
  const activeCard = v.myHand[activeCardIdx];

  return (
    <div className="flex flex-col items-center gap-2 p-2 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done ? `Winner: ${v.winner}` : isMyTurn ? 'Your turn — select card & tap board' : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="grid grid-cols-10 gap-0.5 rounded-lg bg-slate-800 p-1">
        {SEQUENCE_BOARD.map((label, idx) => {
          const chip = v.chips[idx];
          return (
            <button
              key={idx}
              type="button"
              data-cell={idx}
              disabled={!isMyTurn || label === 'FREE'}
              onClick={() => onSendMove({ type: 'play', cardIndex: activeCardIdx, cell: idx } satisfies SequenceMove)}
              className={`relative flex h-6 w-6 items-center justify-center rounded-sm text-[8px] font-bold sm:h-7 sm:w-7 ${
                label === 'FREE' ? 'bg-amber-700 text-white' : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {label === 'FREE' ? '★' : label}
              {chip !== null && chip !== undefined && (
                <span className={`absolute inset-1 rounded-full opacity-80 ${CHIP_COLORS[chip % CHIP_COLORS.length]}`} />
              )}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-1">
        {v.myHand.map((c, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setSelectedCard(idx)}
            className={`rounded px-2 py-1 text-xs font-bold ${
              activeCardIdx === idx ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {c}
          </button>
        ))}
        {isMyTurn && activeCard && (
          <button
            type="button"
            onClick={() => onSendMove({ type: 'discard_dead', cardIndex: activeCardIdx } satisfies SequenceMove)}
            className="rounded bg-slate-700 px-2 py-1 text-xs"
          >
            Discard Dead
          </button>
        )}
      </div>
    </div>
  );
}

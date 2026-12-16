import { useState } from 'react';
import type { GameViewProps } from '../views';
import type { DraughtsMove, DraughtsPiece } from './rules';

export function DraughtsView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    board: DraughtsPiece[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const [selected, setSelected] = useState<number | null>(null);
  const myIdx = v.players.indexOf(userId);
  const isMyTurn = v.currentPlayer === userId && !v.done;

  return (
    <div className="flex flex-col items-center gap-2 p-2 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done ? `Winner: ${v.winner}` : isMyTurn ? 'Your turn' : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="grid grid-cols-8 overflow-hidden rounded-lg border border-slate-700">
        {v.board.map((piece, idx) => {
          const r = Math.floor(idx / 8);
          const c = idx % 8;
          const isDark = (r + c) % 2 === 1;
          const isSel = selected === idx;
          return (
            <button
              key={idx}
              type="button"
              data-square={idx}
              data-owner={piece ? piece.owner : ''}
              onClick={() => {
                if (!isMyTurn) return;
                if (piece && piece.owner === myIdx) {
                  setSelected(idx);
                } else if (selected !== null && !piece) {
                  onSendMove({ type: 'move', from: selected, to: idx } satisfies DraughtsMove);
                  setSelected(null);
                }
              }}
              className={`flex h-8 w-8 items-center justify-center sm:h-10 sm:w-10 ${
                isSel ? 'bg-amber-600' : isDark ? 'bg-slate-800' : 'bg-slate-300'
              }`}
            >
              {piece && (
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-[10px] font-bold ${
                    piece.owner === 0
                      ? 'border-rose-300 bg-rose-600 text-white'
                      : 'border-slate-300 bg-slate-950 text-white'
                  }`}
                >
                  {piece.king ? 'K' : ''}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

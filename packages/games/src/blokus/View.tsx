import { useState } from 'react';
import type { GameViewProps } from '../views';
import { BLOKUS_PIECES, BLOKUS_SIZE, type BlokusMove } from './rules';

const COLORS = ['bg-sky-500', 'bg-rose-500', 'bg-emerald-500', 'bg-amber-500'];

export function BlokusView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    board: (number | null)[];
    remaining: number[][];
    currentPlayer: string;
    done: boolean;
  };
  const myIdx = v.players.indexOf(userId);
  const myRem = myIdx >= 0 ? v.remaining[myIdx] ?? [] : [];
  const [selectedPiece, setSelectedPiece] = useState<number>(0);
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const activePiece = myRem.includes(selectedPiece) ? selectedPiece : (myRem[0] ?? 0);

  return (
    <div className="flex flex-col items-center gap-2 p-2 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done ? 'Game Over!' : isMyTurn ? 'Your turn — select piece & tap board or pass' : `Waiting for ${v.currentPlayer}`}
      </div>
      <div
        className="grid gap-px rounded bg-slate-800 p-1"
        style={{ gridTemplateColumns: `repeat(${BLOKUS_SIZE}, minmax(0, 1fr))` }}
      >
        {v.board.map((cell, idx) => {
          const r = Math.floor(idx / BLOKUS_SIZE);
          const c = idx % BLOKUS_SIZE;
          return (
            <button
              key={idx}
              type="button"
              data-cell={idx}
              disabled={!isMyTurn || cell !== null}
              onClick={() => onSendMove({ type: 'place', pieceIndex: activePiece, row: r, col: c } satisfies BlokusMove)}
              className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${cell !== null ? COLORS[cell % COLORS.length] : 'bg-slate-900 hover:bg-slate-700'}`}
            />
          );
        })}
      </div>
      {isMyTurn && (
        <div className="flex flex-wrap items-center justify-center gap-1">
          {myRem.slice(0, 6).map((pIdx) => (
            <button
              key={pIdx}
              type="button"
              onClick={() => setSelectedPiece(pIdx)}
              className={`rounded px-2 py-0.5 text-[10px] ${
                activePiece === pIdx ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              P{pIdx}({BLOKUS_PIECES[pIdx]!.length})
            </button>
          ))}
          <button
            type="button"
            onClick={() => onSendMove({ type: 'pass' } satisfies BlokusMove)}
            className="rounded bg-slate-700 px-2.5 py-0.5 text-xs font-semibold hover:bg-slate-600"
          >
            Pass
          </button>
        </div>
      )}
    </div>
  );
}

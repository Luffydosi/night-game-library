import { useState } from 'react';
import { Chess } from 'chess.js';
import type { GameViewProps } from '../views';
import type { ChessMove } from './rules';

const PIECE_UNICODE: Record<string, string> = {
  wp: '♙', wn: '♘', wb: '♗', wr: '♖', wq: '♕', wk: '♔',
  bp: '♟', bn: '♞', bb: '♝', br: '♜', bq: '♛', bk: '♚',
};

export function ChessView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    fen: string;
    inCheck: boolean;
    currentPlayer: string;
    winner: string | null;
    isDraw: boolean;
    done: boolean;
  };
  const [selected, setSelected] = useState<string | null>(null);
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const chess = new Chess(v.fen);
  const board = chess.board();

  return (
    <div className="flex flex-col items-center gap-2 p-2 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done
          ? v.isDraw
            ? 'Draw!'
            : `Winner: ${v.winner}`
          : isMyTurn
            ? `Your turn${v.inCheck ? ' (CHECK!)' : ''}`
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="grid grid-cols-8 overflow-hidden rounded-lg border border-slate-700">
        {board.map((row, r) =>
          row.map((sq, c) => {
            const file = 'abcdefgh'[c]!;
            const rank = String(8 - r);
            const square = `${file}${rank}`;
            const isDark = (r + c) % 2 === 1;
            const isSel = selected === square;
            const symbol = sq ? PIECE_UNICODE[`${sq.color}${sq.type}`] : '';
            return (
              <button
                key={square}
                type="button"
                data-square={square}
                onClick={() => {
                  if (!isMyTurn) return;
                  if (!selected) {
                    if (sq) setSelected(square);
                  } else if (selected === square) {
                    setSelected(null);
                  } else {
                    onSendMove({ type: 'move', from: selected, to: square } satisfies ChessMove);
                    setSelected(null);
                  }
                }}
                className={`flex h-8 w-8 items-center justify-center text-lg sm:h-10 sm:w-10 ${
                  isSel ? 'bg-amber-500/70' : isDark ? 'bg-slate-700' : 'bg-slate-400 text-slate-950'
                }`}
              >
                {symbol}
              </button>
            );
          })
        )}
      </div>
      {isMyTurn && (
        <button
          type="button"
          onClick={() => onSendMove({ type: 'resign' } satisfies ChessMove)}
          className="rounded bg-rose-700 px-3 py-1 text-xs font-semibold hover:bg-rose-600"
        >
          Resign
        </button>
      )}
    </div>
  );
}

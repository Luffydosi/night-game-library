import type { GameViewProps } from '../views';
import { getLegalQuoridorPawnMoves, QUORIDOR_SIZE, type QuoridorMove, type QuoridorState } from './rules';

const PAWN_COLORS = ['bg-rose-500', 'bg-sky-500', 'bg-emerald-500', 'bg-amber-500'];

export function QuoridorView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    pawns: { r: number; c: number }[];
    wallsLeft: number[];
    hWalls: boolean[];
    vWalls: boolean[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const myIdx = v.players.indexOf(userId);
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const legalMoves = isMyTurn && myIdx >= 0
    ? getLegalQuoridorPawnMoves({ ...v, turnIndex: myIdx, winnerIndex: null } as QuoridorState, myIdx)
    : [];

  return (
    <div className="flex flex-col items-center gap-2 p-2 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done ? `Winner: ${v.winner}` : isMyTurn ? `Your turn (Walls: ${v.wallsLeft[myIdx] ?? 0})` : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="grid grid-cols-9 gap-1 rounded-lg bg-slate-800 p-2">
        {Array.from({ length: QUORIDOR_SIZE * QUORIDOR_SIZE }, (_, idx) => {
          const r = Math.floor(idx / QUORIDOR_SIZE);
          const c = idx % QUORIDOR_SIZE;
          const pawnIdx = v.pawns.findIndex((p) => p.r === r && p.c === c);
          const isLegal = legalMoves.some((m) => m.r === r && m.c === c);
          return (
            <button
              key={idx}
              type="button"
              data-cell={idx}
              disabled={!isLegal}
              onClick={() => onSendMove({ type: 'move', r, c } satisfies QuoridorMove)}
              className={`flex h-6 w-6 items-center justify-center rounded-sm sm:h-7 sm:w-7 ${
                isLegal ? 'bg-amber-600/70 ring-1 ring-amber-300 hover:bg-amber-500' : 'bg-slate-700'
              }`}
            >
              {pawnIdx >= 0 && (
                <span className={`h-4 w-4 rounded-full ${PAWN_COLORS[pawnIdx % PAWN_COLORS.length]}`} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

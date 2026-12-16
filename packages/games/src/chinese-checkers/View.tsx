import { useState } from 'react';
import type { GameViewProps } from '../views';
import { STAR_COORDS, getReachableHoles, type ChineseCheckersMove } from './rules';

const PEG_COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#a855f7'];

export function ChineseCheckersView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    board: (number | null)[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const [selected, setSelected] = useState<number | null>(null);
  const myIdx = v.players.indexOf(userId);
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const reachable = selected !== null && isMyTurn ? getReachableHoles(v.board, selected) : new Set<number>();

  return (
    <div className="flex flex-col items-center gap-2 p-2 text-slate-100">
      <div className="text-xs text-slate-300">
        {v.done ? `Winner: ${v.winner}` : isMyTurn ? 'Your turn — select a peg' : `Waiting for ${v.currentPlayer}`}
      </div>
      <svg viewBox="-150 -150 300 300" className="h-64 w-64 max-w-full rounded-xl bg-slate-900 p-2">
        {STAR_COORDS.map((c, idx) => {
          const x = (c.q + c.r * 0.5) * 16;
          const y = c.r * 14;
          const owner = v.board[idx];
          const isSel = selected === idx;
          const isReach = reachable.has(idx);
          const fill = owner !== null && owner !== undefined ? PEG_COLORS[owner % PEG_COLORS.length] : '#334155';
          return (
            <circle
              key={idx}
              data-hole={idx}
              data-owner={owner !== null && owner !== undefined ? owner : ''}
              data-reachable={isReach ? 'true' : undefined}
              cx={x}
              cy={y}
              r={isSel ? 6.5 : 5.5}
              fill={fill}
              stroke={isSel ? '#fff' : isReach ? '#fde047' : 'none'}
              strokeWidth={isSel || isReach ? 1.8 : 0}
              className="cursor-pointer"
              onClick={() => {
                if (!isMyTurn) return;
                if (owner === myIdx) {
                  setSelected(idx);
                } else if (selected !== null && isReach) {
                  onSendMove({ type: 'move', from: selected, to: idx } satisfies ChineseCheckersMove);
                  setSelected(null);
                }
              }}
            />
          );
        })}
      </svg>
      {isMyTurn && (
        <button
          type="button"
          onClick={() => onSendMove({ type: 'resign' } satisfies ChineseCheckersMove)}
          className="rounded bg-rose-700 px-3 py-1 text-xs font-semibold hover:bg-rose-600"
        >
          Resign
        </button>
      )}
    </div>
  );
}

import { useState } from 'react';
import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { DraughtsMove, DraughtsPiece } from './rules';

export function DraughtsView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    board: DraughtsPiece[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const [selected, setSelected] = useState<number | null>(null);
  const myIdx = v.players.indexOf(userId);
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;

  return (
    <div className="game-stage-col">
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Draughts (Checkers)</strong> ·{' '}
          {v.done
            ? `Winner: ${getDisplayName(lobby, v.winner)}`
            : isMyTurn
              ? 'Your turn — jump captures are mandatory'
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(8, minmax(0, 1fr))',
          width: '100%',
          maxWidth: 360,
          aspectRatio: '1 / 1',
          borderRadius: 10,
          overflow: 'hidden',
          border: '3px solid #14532d',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {v.board.map((piece, idx) => {
          const r = Math.floor(idx / 8);
          const c = idx % 8;
          const isDark = (r + c) % 2 === 1;
          const isSel = selected === idx;
          return (
            <button
              key={idx}
              type="button"
              className="board-tile-btn"
              data-square={idx}
              data-owner={piece ? piece.owner : ''}
              aria-label={`Square ${idx}`}
              onClick={() => {
                if (!isMyTurn) return;
                if (piece && piece.owner === myIdx) {
                  playGameSfx('tap');
                  setSelected(idx);
                } else if (selected !== null && !piece) {
                  playGameSfx('move');
                  vibrateGame(14);
                  onSendMove({ type: 'move', from: selected, to: idx } satisfies DraughtsMove);
                  setSelected(null);
                }
              }}
              style={{
                width: '100%',
                height: '100%',
                border: isSel ? '2px solid #fde047' : 'none',
                borderRadius: 0,
                background: isSel ? '#ca8a04' : isDark ? '#166534' : '#f3e5c8',
                opacity: 1,
              }}
            >
              {piece && (
                <span
                  style={{
                    width: '78%',
                    height: '78%',
                    borderRadius: '50%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.7rem',
                    fontWeight: 900,
                    background:
                      piece.owner === 0
                        ? 'radial-gradient(circle at 35% 30%, #f87171, #dc2626 65%, #7f1d1d)'
                        : 'radial-gradient(circle at 35% 30%, #475569, #0f172a 70%)',
                    border: `2px solid ${piece.owner === 0 ? '#fecaca' : '#cbd5e1'}`,
                    color: '#fde047',
                    boxShadow: 'inset 0 0 0 3px rgba(255,255,255,0.18)',
                  }}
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

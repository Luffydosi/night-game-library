import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import { getOthelloFlips, type OthelloMove } from './rules';

export function OthelloView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    board: (number | null)[];
    currentPlayer: string;
    done: boolean;
  };
  const myIdx = v.players.indexOf(userId);
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;
  const blackCount = v.board.filter((x) => x === 0).length;
  const whiteCount = v.board.filter((x) => x === 1).length;

  return (
    <div className="game-stage-col">
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Othello</strong> ·{' '}
          {v.done
            ? 'Match Complete'
            : isMyTurn
              ? 'Your turn — tap highlighted square'
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        <span style={{ display: 'flex', gap: '0.4rem' }}>
          <span className="badge">● Black {blackCount}</span>
          <span className="badge">○ White {whiteCount}</span>
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(8, minmax(0, 1fr))',
          gap: 2,
          padding: 6,
          width: '100%',
          maxWidth: 360,
          aspectRatio: '1 / 1',
          borderRadius: 10,
          background: '#064e3b',
          border: '3px solid #022c22',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {v.board.map((cell, idx) => {
          const r = Math.floor(idx / 8);
          const c = idx % 8;
          const canPlay = isMyTurn && myIdx >= 0 && getOthelloFlips(v.board, myIdx, r, c).length > 0;
          return (
            <button
              key={idx}
              type="button"
              className="board-tile-btn"
              data-cell={idx}
              disabled={!canPlay}
              aria-label={`Row ${r + 1} Col ${c + 1}`}
              onClick={() => {
                playGameSfx('move');
                vibrateGame(14);
                onSendMove({ type: 'place', row: r, col: c } satisfies OthelloMove);
              }}
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 3,
                background: canPlay ? '#047857' : '#059669',
                border: canPlay ? '1px solid #fde047' : '1px solid #064e3b',
                opacity: 1,
              }}
            >
              {cell !== null ? (
                <span
                  style={{
                    width: '78%',
                    height: '78%',
                    borderRadius: '50%',
                    background:
                      cell === 0
                        ? 'radial-gradient(circle at 30% 30%, #475569, #090d16 70%)'
                        : 'radial-gradient(circle at 30% 30%, #ffffff, #cbd5e1 85%)',
                    border: cell === 0 ? '1px solid #64748b' : '1px solid #94a3b8',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.4)',
                  }}
                />
              ) : canPlay ? (
                <span style={{ width: '26%', height: '26%', borderRadius: '50%', background: 'rgba(253, 224, 71, 0.7)' }} />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

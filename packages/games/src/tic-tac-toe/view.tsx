import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { TicTacToeMove } from './rules';

const MARK_COLORS = ['#fb7185', '#38bdf8', '#34d399', '#fbbf24', '#c084fc'] as const;

function MarkSvg({ owner }: { owner: number }) {
  const color = MARK_COLORS[owner % MARK_COLORS.length]!;
  const kind = owner % 5;
  return (
    <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true">
      {kind === 0 && (
        <g stroke={color} strokeWidth="5" strokeLinecap="round">
          <line x1="9" y1="9" x2="31" y2="31" />
          <line x1="31" y1="9" x2="9" y2="31" />
        </g>
      )}
      {kind === 1 && (
        <circle cx="20" cy="20" r="12" fill="none" stroke={color} strokeWidth="5" />
      )}
      {kind === 2 && (
        <polygon points="20,7 33,31 7,31" fill="none" stroke={color} strokeWidth="4.5" strokeLinejoin="round" />
      )}
      {kind === 3 && (
        <rect x="9" y="9" width="22" height="22" rx="3" fill="none" stroke={color} strokeWidth="4.5" />
      )}
      {kind === 4 && (
        <polygon points="20,6 34,20 20,34 6,20" fill="none" stroke={color} strokeWidth="4.5" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export function TicTacToeView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    size: number;
    board: (number | null)[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;
  const isLarge = v.size > 3;

  return (
    <div className="game-stage-col" style={{ justifyContent: 'center' }}>
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>{isLarge ? 'Triple Tac (5×5)' : 'Tic-Tac-Toe'}</strong> ·{' '}
          {v.done
            ? v.winner
              ? `Winner: ${getDisplayName(lobby, v.winner)}`
              : 'Draw!'
            : isMyTurn
              ? 'Your turn — tap any open square'
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        <span style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          {v.players.map((p, idx) => (
            <span
              key={p}
              className="badge"
              style={{ borderColor: MARK_COLORS[idx % MARK_COLORS.length] }}
            >
              {getDisplayName(lobby, p)}
            </span>
          ))}
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${v.size}, minmax(44px, 1fr))`,
          gap: isLarge ? '0.35rem' : '0.55rem',
          padding: '0.75rem',
          borderRadius: 'var(--radius-md)',
          background: 'linear-gradient(145deg, #161b2e, #0e1322)',
          border: '2px solid var(--border-strong)',
          width: '100%',
          maxWidth: isLarge ? 304 : 280,
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {v.board.map((cell, idx) => {
          const playable = isMyTurn && cell === null;
          return (
            <button
              key={idx}
              type="button"
              disabled={!playable}
              onClick={() => {
                playGameSfx('tap');
                vibrateGame(12);
                onSendMove({ type: 'mark', cell: idx } satisfies TicTacToeMove);
              }}
              aria-label={`Cell ${idx + 1}`}
              style={{
                width: '100%',
                minWidth: 44,
                minHeight: 44,
                aspectRatio: '1 / 1',
                padding: 0,
                background: cell === null ? '#0b1020' : '#1b223a',
                borderColor: playable ? 'var(--accent-teal)' : 'var(--border-subtle)',
                borderRadius: 10,
                opacity: 1,
              }}
            >
              {cell !== null ? <MarkSvg owner={cell} /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

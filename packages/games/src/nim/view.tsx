import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { NimMove } from './rules';

export function NimView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    heaps: number[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;

  return (
    <div className="game-stage-col">
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Nim</strong> ·{' '}
          {v.done
            ? `Winner: ${getDisplayName(lobby, v.winner)}`
            : isMyTurn
              ? 'Your turn — take stones from one heap'
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        <span className="badge">Last stone wins</span>
      </div>

      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 520,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem',
          background: 'linear-gradient(160deg, #1b2236, #111625)',
        }}
      >
        {v.heaps.map((count, hIdx) => (
          <div
            key={hIdx}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem',
              padding: '0.55rem 0.7rem',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <strong style={{ fontSize: 'var(--text-sm)', color: 'var(--accent-gold)' }}>
                Heap {hIdx + 1} ({count})
              </strong>
              <svg width={Math.max(40, count * 22)} height="22" viewBox={`0 0 ${Math.max(40, count * 22)} 22`} aria-hidden="true">
                {Array.from({ length: count }, (_, i) => (
                  <g key={i} transform={`translate(${11 + i * 21}, 11)`}>
                    <circle r="8.5" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
                    <circle cx="-2.5" cy="-2.5" r="2.2" fill="rgba(255,255,255,0.55)" />
                  </g>
                ))}
              </svg>
            </div>

            {count > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {Array.from({ length: count }, (_, sIdx) => {
                  const takeCount = sIdx + 1;
                  return (
                    <button
                      key={takeCount}
                      type="button"
                      className={isMyTurn ? 'btn-primary' : ''}
                      disabled={!isMyTurn}
                      onClick={() => {
                        playGameSfx('tap');
                        vibrateGame(12);
                        onSendMove({ type: 'take', heapIndex: hIdx, count: takeCount } satisfies NimMove);
                      }}
                    >
                      Take {takeCount}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Heap empty</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

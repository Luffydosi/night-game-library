import type { GameViewProps } from '../views';
import type { DominoTile, DominoesMove } from './rules';

export function DominoesView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    myHand: DominoTile[];
    boneyardCount: number;
    chain: DominoTile[];
    leftEnd: number | null;
    rightEnd: number | null;
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const canPlayAny = v.myHand.some(
    (t) =>
      v.leftEnd === null ||
      t[0] === v.leftEnd ||
      t[1] === v.leftEnd ||
      t[0] === v.rightEnd ||
      t[1] === v.rightEnd,
  );

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.65rem',
        overflowY: 'auto',
        padding: '0.25rem',
      }}
    >
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
        {v.done
          ? `Winner: ${v.winner}`
          : isMyTurn
            ? `Your turn (Ends: ${v.leftEnd ?? '—'} | ${v.rightEnd ?? '—'})`
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '0.35rem',
          maxWidth: '100%',
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.5rem',
        }}
      >
        {v.chain.length === 0 ? (
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Empty table</span>
        ) : (
          v.chain.map((t, i) => (
            <span
              key={i}
              style={{
                borderRadius: 4,
                border: '1px solid var(--border-strong)',
                background: 'var(--bg-card)',
                padding: '0.2rem 0.45rem',
                fontSize: 'var(--text-xs)',
                fontFamily: 'monospace',
                fontWeight: 700,
              }}
            >
              {t[0]}|{t[1]}
            </span>
          ))
        )}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.4rem' }}>
        {v.myHand.map((t, idx) => {
          const canLeft = isMyTurn && (v.leftEnd === null || t[0] === v.leftEnd || t[1] === v.leftEnd);
          const canRight = isMyTurn && (v.rightEnd === null || t[0] === v.rightEnd || t[1] === v.rightEnd);
          return (
            <button
              key={idx}
              type="button"
              disabled={!canLeft && !canRight}
              onClick={() =>
                onSendMove({ type: 'play', tileIndex: idx, end: canLeft ? 'left' : 'right' } satisfies DominoesMove)
              }
            >
              {t[0]}|{t[1]}
            </button>
          );
        })}
      </div>
      {isMyTurn && !canPlayAny && (
        <div style={{ display: 'flex', gap: '0.45rem' }}>
          {v.boneyardCount > 0 ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => onSendMove({ type: 'draw' } satisfies DominoesMove)}
            >
              Draw ({v.boneyardCount})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSendMove({ type: 'pass' } satisfies DominoesMove)}
            >
              Pass
            </button>
          )}
        </div>
      )}
    </div>
  );
}

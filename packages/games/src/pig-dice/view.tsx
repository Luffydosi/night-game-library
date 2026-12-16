import type { GameViewProps } from '../views';
import { BOARD_PLAYER_HEX, DieSvg, getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { PigDiceMove } from './rules';

export function PigDiceView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    scores: number[];
    turnTotal: number;
    currentPlayer: string;
    lastRoll: number | null;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;

  return (
    <div className="game-stage-col" style={{ justifyContent: 'center' }}>
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Pig Dice (First to 100)</strong> ·{' '}
          {v.done
            ? `Winner: ${getDisplayName(lobby, v.winner)}`
            : isMyTurn
              ? `Your turn — Pot: +${v.turnTotal}`
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)} (Pot: +${v.turnTotal})`}
        </span>
      </div>

      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 460,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <DieSvg face={v.lastRoll ?? 6} size={64} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>CURRENT TURN POT</span>
            <strong style={{ fontSize: '1.6rem', color: 'var(--accent-gold)', fontVariantNumeric: 'tabular-nums' }}>
              +{v.turnTotal} pts
            </strong>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.45rem', width: '100%' }}>
          {v.players.map((p, i) => {
            const sc = v.scores[i] ?? 0;
            const color = BOARD_PLAYER_HEX[i % BOARD_PLAYER_HEX.length]!;
            return (
              <div
                key={p}
                style={{
                  padding: '0.5rem 0.65rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface)',
                  border: `1px solid ${p === v.currentPlayer && !v.done ? color : 'var(--border-subtle)'}`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-sm)', marginBottom: '0.25rem' }}>
                  <strong>{getDisplayName(lobby, p)}</strong>
                  <span style={{ fontWeight: 700, color }}>{sc}/100</span>
                </div>
                <div style={{ height: 6, borderRadius: 99, background: '#0f172a', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(100, sc)}%`, height: '100%', background: color }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="wrap-controls">
          <button
            type="button"
            className="btn-primary"
            disabled={!isMyTurn}
            onClick={() => {
              playGameSfx('dice');
              vibrateGame(14);
              onSendMove({ type: 'roll' } satisfies PigDiceMove);
            }}
          >
            Roll {v.lastRoll ? `(${v.lastRoll})` : ''}
          </button>
          <button
            type="button"
            className="btn-teal"
            disabled={!isMyTurn}
            onClick={() => {
              playGameSfx('score');
              vibrateGame(18);
              onSendMove({ type: 'hold' } satisfies PigDiceMove);
            }}
          >
            Hold (+{v.turnTotal})
          </button>
        </div>
      </div>
    </div>
  );
}

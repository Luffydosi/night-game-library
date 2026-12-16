import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { MancalaMove } from './rules';

export function MancalaView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    pits: number[];
    currentPlayer: string;
    done: boolean;
  };
  const myIdx = v.players.indexOf(userId);
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;

  return (
    <div className="game-stage-col" style={{ justifyContent: 'center' }}>
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Mancala</strong> ·{' '}
          {v.done
            ? 'Match Complete'
            : isMyTurn
              ? 'Your turn — pick one of your pits'
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        <span className="badge badge-ok">
          Stores: {v.pits[6]} vs {v.pits[13]}
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(38px, 56px) minmax(0, 1fr) minmax(38px, 56px)',
          gap: '0.45rem',
          alignItems: 'center',
          width: '100%',
          maxWidth: 480,
          padding: '0.65rem',
          borderRadius: 20,
          background: 'linear-gradient(155deg, #78350f, #451a03)',
          border: '3px solid #92400e',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {/* P2 Store (left) */}
        <div
          style={{
            height: 112,
            borderRadius: 16,
            background: '#271206',
            border: '2px solid #92400e',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fde68a',
            fontWeight: 900,
            fontSize: '1.1rem',
          }}
          title="Player 2 Store"
        >
          <span>{v.pits[13]}</span>
          <span style={{ fontSize: '0.65rem', color: '#cbd5e1', fontWeight: 600 }}>P2</span>
        </div>

        {/* 2x6 Pits */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: 0 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: '0.35rem' }}>
            {[12, 11, 10, 9, 8, 7].map((idx) => (
              <button
                key={idx}
                type="button"
                className="board-tile-btn"
                data-pit={idx}
                disabled={!isMyTurn || myIdx !== 1 || v.pits[idx] === 0}
                aria-label={`Pit ${idx} (${v.pits[idx]} seeds)`}
                onClick={() => {
                  playGameSfx('tap');
                  vibrateGame(14);
                  onSendMove({ type: 'sow', pitIndex: idx - 7 } satisfies MancalaMove);
                }}
                style={{
                  width: '100%',
                  aspectRatio: '1 / 1',
                  borderRadius: '50%',
                  background: 'radial-gradient(circle at 35% 35%, #5c2d11, #2a1004)',
                  border: !isMyTurn || myIdx !== 1 || v.pits[idx] === 0 ? '2px solid #78350f' : '2px solid #fde047',
                  color: '#fef3c7',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  opacity: myIdx === 1 || v.pits[idx]! > 0 ? 1 : 0.65,
                }}
              >
                {v.pits[idx]}
              </button>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: '0.35rem' }}>
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <button
                key={idx}
                type="button"
                className="board-tile-btn"
                data-pit={idx}
                disabled={!isMyTurn || myIdx !== 0 || v.pits[idx] === 0}
                aria-label={`Pit ${idx} (${v.pits[idx]} seeds)`}
                onClick={() => {
                  playGameSfx('tap');
                  vibrateGame(14);
                  onSendMove({ type: 'sow', pitIndex: idx } satisfies MancalaMove);
                }}
                style={{
                  width: '100%',
                  aspectRatio: '1 / 1',
                  borderRadius: '50%',
                  background: 'radial-gradient(circle at 35% 35%, #5c2d11, #2a1004)',
                  border: !isMyTurn || myIdx !== 0 || v.pits[idx] === 0 ? '2px solid #78350f' : '2px solid #fde047',
                  color: '#fef3c7',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  opacity: myIdx === 0 || v.pits[idx]! > 0 ? 1 : 0.65,
                }}
              >
                {v.pits[idx]}
              </button>
            ))}
          </div>
        </div>

        {/* P1 Store (right) */}
        <div
          style={{
            height: 112,
            borderRadius: 16,
            background: '#271206',
            border: '2px solid #92400e',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fde68a',
            fontWeight: 900,
            fontSize: '1.1rem',
          }}
          title="Player 1 Store"
        >
          <span>{v.pits[6]}</span>
          <span style={{ fontSize: '0.65rem', color: '#cbd5e1', fontWeight: 600 }}>P1</span>
        </div>
      </div>
    </div>
  );
}

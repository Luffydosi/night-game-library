import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { formatOutcomeWithNames } from '../shared/ScorePodium';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { EkCard, EkCardType, EkMove } from './rules';

const EK_THEME: Record<EkCardType, { bg: string; border: string; label: string }> = {
  exploding_kitten: { bg: '#7f1d1d', border: '#ef4444', label: 'Exploding Kitten' },
  defuse: { bg: '#065f46', border: '#34d399', label: 'Defuse' },
  skip: { bg: '#1e3a8a', border: '#60a5fa', label: 'Skip' },
  attack: { bg: '#78350f', border: '#f59e0b', label: 'Attack' },
  shuffle: { bg: '#4c1d95', border: '#a78bfa', label: 'Shuffle' },
  favor: { bg: '#374151', border: '#cbd5e1', label: 'Favor' },
  see_future: { bg: '#831843', border: '#f472b6', label: 'See Future' },
  nope: { bg: '#991b1b', border: '#fca5a5', label: 'Nope' },
  tacocat: { bg: '#3f3f46', border: '#fde047', label: 'Tacocat' },
  cattermelon: { bg: '#14532d', border: '#86efac', label: 'Cattermelon' },
  beard_cat: { bg: '#422006', border: '#fdba74', label: 'Beard Cat' },
  rainbow_cat: { bg: '#312e81', border: '#c084fc', label: 'Rainbow Cat' },
};

function EkBadgeSvg({ type }: { type: EkCardType }) {
  const th = EK_THEME[type] ?? { bg: '#1e293b', border: '#64748b', label: type };
  return (
    <svg viewBox="0 0 36 28" width="32" height="24" aria-hidden="true">
      <rect x="2" y="2" width="32" height="24" rx="5" fill={th.bg} stroke={th.border} strokeWidth="2" />
      <circle cx="18" cy="14" r="6" fill={th.border} fillOpacity="0.9" />
    </svg>
  );
}

export function ExplodingKittensView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    alive: string[];
    currentPlayer: string | null;
    turnsRemaining: number;
    phase: 'play' | 'favor_give' | 'reinsert' | 'finished';
    hands: Record<string, EkCard[] | number>;
    drawPileCount: number;
    peeked: EkCard[] | null;
    favorTarget: { requester: string; target: string } | null;
    reinsertPlayer: string | null;
    lastAction: string;
    done: boolean;
  };
  const myHand = Array.isArray(v.hands[userId]) ? (v.hands[userId] as EkCard[]) : [];
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;
  const mustGiveFavor = v.phase === 'favor_give' && v.favorTarget?.target === userId;

  return (
    <div className="game-stage-col" style={{ justifyContent: 'center' }}>
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Exploding Kittens</strong> · Turn:{' '}
          <strong>{getDisplayName(lobby, v.currentPlayer)}</strong> ({v.turnsRemaining}x)
        </span>
        <span className="badge badge-warn">
          Deck: {v.drawPileCount} · Alive: {v.alive.length}
        </span>
      </div>

      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--accent-primary)', textAlign: 'center' }}>
        {formatOutcomeWithNames(lobby, v.lastAction)}
      </div>

      {v.peeked && (
        <div className="banner banner-warn" style={{ width: '100%', maxWidth: 460 }}>
          <span>Top 3 Cards: {v.peeked.map((c) => EK_THEME[c.type]?.label ?? c.type).join(' → ')}</span>
        </div>
      )}

      {v.phase === 'reinsert' && v.reinsertPlayer === userId && (
        <div
          className="card"
          style={{
            width: '100%',
            maxWidth: 480,
            background: '#450a0a',
            borderColor: '#ef4444',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.4rem',
          }}
        >
          <span style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: '#fecaca' }}>
            Reinsert Exploding Kitten at depth:
          </span>
          {[0, 1, 2, v.drawPileCount].map((d) => (
            <button
              key={d}
              type="button"
              className="btn-primary"
              onClick={() => {
                playGameSfx('alert');
                onSendMove({ type: 'reinsert_kitten', depth: d } satisfies EkMove);
              }}
            >
              {d === 0 ? 'Top' : d === v.drawPileCount ? 'Bottom' : `Depth ${d}`}
            </button>
          ))}
        </div>
      )}

      {isMyTurn && v.phase === 'play' && (
        <div className="wrap-controls">
          <button
            type="button"
            className="btn-teal"
            onClick={() => {
              playGameSfx('card');
              vibrateGame(16);
              onSendMove({ type: 'draw_card' } satisfies EkMove);
            }}
          >
            Draw Card (End Turn)
          </button>
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.45rem', width: '100%', maxWidth: 560 }}>
        {myHand.map((c) => {
          const th = EK_THEME[c.type] ?? { bg: '#1e293b', border: '#64748b', label: c.type };
          return (
            <button
              key={c.id}
              type="button"
              className="playing-card-btn"
              disabled={!isMyTurn && !mustGiveFavor}
              onClick={() => {
                playGameSfx(c.type === 'defuse' ? 'score' : 'card');
                vibrateGame(14);
                if (mustGiveFavor) {
                  onSendMove({ type: 'give_favor', cardId: c.id } satisfies EkMove);
                } else {
                  onSendMove({ type: 'play_card', cardId: c.id } satisfies EkMove);
                }
              }}
              style={{
                background: th.bg,
                border: `2px solid ${th.border}`,
                color: '#f8fafc',
                gap: '0.25rem',
                padding: '0.35rem 0.45rem',
                minWidth: 74,
              }}
            >
              <EkBadgeSvg type={c.type} />
              <span style={{ fontSize: '0.72rem', fontWeight: 800 }}>{th.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

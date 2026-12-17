import { useState } from 'react';
import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { formatOutcomeWithNames } from '../shared/ScorePodium';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { CahBlackCard, CahMove, CahWhiteCard } from './rules';

export function CardsAgainstHumanityView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    czar: string;
    phase: 'submit' | 'judge' | 'finished';
    hands: Record<string, CahWhiteCard[] | number>;
    currentBlack: CahBlackCard;
    hasSubmitted: boolean;
    anonymizedSubmissions: CahWhiteCard[][];
    scores: Record<string, number>;
    round: number;
    lastAction: string;
    done: boolean;
  };
  const [selected, setSelected] = useState<string[]>([]);
  const myHand = Array.isArray(v.hands[userId]) ? (v.hands[userId] as CahWhiteCard[]) : [];
  const isCzar = v.czar === userId;

  const toggle = (id: string) => {
    playGameSfx('tap');
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= v.currentBlack.pick) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  return (
    <div className="game-stage-col" style={{ justifyContent: 'center' }}>
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Cards Against Humanity</strong> · Rd {v.round} · Czar:{' '}
          <strong>{getDisplayName(lobby, v.czar)}</strong>
        </span>
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
          {formatOutcomeWithNames(lobby, v.lastAction)}
        </span>
      </div>

      {/* Authentic Gloss Black Prompt Card */}
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 460,
          background: '#05070b',
          color: '#ffffff',
          border: '2px solid #334155',
          borderRadius: 14,
          padding: '0.9rem 1rem',
          boxShadow: '0 8px 20px rgba(0,0,0,0.45)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
        }}
      >
        <div style={{ fontSize: 'var(--text-md)', fontWeight: 800, lineHeight: 1.35 }}>
          {v.currentBlack.text}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#fde047', fontWeight: 700 }}>
          <span>Cards Against Humanity</span>
          <span>Pick {v.currentBlack.pick}</span>
        </div>
      </div>

      {v.phase === 'judge' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', width: '100%', maxWidth: 480 }}>
          {v.anonymizedSubmissions.map((cards, idx) => (
            <button
              key={idx}
              type="button"
              disabled={!isCzar || !canAct || movePending}
              onClick={() => {
                playGameSfx('score');
                vibrateGame(18);
                onSendMove({ type: 'judge_winner', submissionIndex: idx } satisfies CahMove);
              }}
              style={{
                background: '#ffffff',
                color: '#0f172a',
                border: '2px solid #cbd5e1',
                borderRadius: 10,
                padding: '0.6rem 0.75rem',
                textAlign: 'left',
                fontWeight: 700,
                fontSize: 'var(--text-xs)',
                boxShadow: '0 4px 10px rgba(0,0,0,0.28)',
              }}
            >
              {cards.map((c) => c.text).join(' / ')}
            </button>
          ))}
        </div>
      )}

      {v.phase === 'submit' && !isCzar && !v.hasSubmitted && (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.4rem', width: '100%', maxWidth: 560 }}>
            {myHand.map((c) => {
              const isSel = selected.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggle(c.id)}
                  style={{
                    background: isSel ? '#fefce8' : '#ffffff',
                    color: '#0f172a',
                    border: isSel ? '3px solid #f59e0b' : '2px solid #cbd5e1',
                    borderRadius: 10,
                    padding: '0.45rem 0.65rem',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 700,
                    boxShadow: '0 3px 8px rgba(0,0,0,0.25)',
                  }}
                >
                  {c.text}
                </button>
              );
            })}
          </div>
          <div className="wrap-controls">
            <button
              type="button"
              className="btn-primary"
              disabled={selected.length !== v.currentBlack.pick || !canAct || movePending}
              onClick={() => {
                playGameSfx('card');
                vibrateGame(14);
                onSendMove({ type: 'submit_cards', cardIds: selected } satisfies CahMove);
                setSelected([]);
              }}
            >
              Submit ({selected.length}/{v.currentBlack.pick})
            </button>
          </div>
        </>
      )}
    </div>
  );
}

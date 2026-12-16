import React, { useState } from 'react';
import type { GameViewProps } from '../views';
import { formatOutcomeWithNames, playerLabel, ScorePodium } from '../shared/ScorePodium';
import type { EmojiRiddleMove, EmojiRiddleViewState } from './rules';

export function EmojiRiddleView({
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as EmojiRiddleViewState;
  const [guessText, setGuessText] = useState('');

  const handleGuessSubmit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const trimmed = guessText.trim();
    if (!trimmed || !canAct || movePending) return;
    const sent = onSendMove({
      type: 'guess',
      text: trimmed,
    } satisfies EmojiRiddleMove);
    if (sent) {
      setGuessText('');
    }
  };

  return (
    <div
      style={{
        height: '100%',
        width: '100%',
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.45rem',
        overflow: 'hidden',
        padding: '0.2rem',
        boxSizing: 'border-box',
      }}
    >
      {/* Scores */}
      <div style={{ flexShrink: 0 }}>
        <ScorePodium
          players={v.players}
          scores={v.scores}
          lobby={lobby}
          activePlayerId={v.solverId}
          winnerId={v.winnerIds?.[0] ?? null}
        />
      </div>

      {/* Prominent Emoji Clue Card */}
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: '0.35rem',
          padding: '0.65rem 0.75rem',
          borderRadius: '14px',
          background: 'var(--bg-surface)',
          border: '1.5px solid var(--border-strong)',
          minWidth: 0,
        }}
      >
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.35rem',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-secondary)',
          }}
        >
          <span>
            Round {v.round}/{v.maxRounds}
          </span>
          <span
            style={{
              fontWeight: 700,
              color: 'var(--accent-primary)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            {v.category}
          </span>
        </div>

        <div
          data-testid="er-emojis"
          style={{
            fontSize: 'clamp(2rem, 8vw, 3.4rem)',
            lineHeight: 1.2,
            letterSpacing: '0.12em',
            padding: '0.25rem 0',
            userSelect: 'none',
          }}
        >
          {v.emojis}
        </div>

        {v.hintPattern && v.phase === 'guessing' && (
          <div
            data-testid="er-hint-pattern"
            style={{
              fontSize: 'var(--text-xs)',
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: 'var(--text-primary)',
              padding: '0.2rem 0.55rem',
              borderRadius: '999px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            Hint: {v.hintPattern}
          </div>
        )}

        {(v.phase === 'reveal' || v.done) && v.answer && (
          <div
            data-testid="er-answer"
            style={{
              fontSize: 'clamp(1rem, 3.4vw, 1.35rem)',
              fontWeight: 800,
              color: 'var(--accent-primary)',
              overflowWrap: 'anywhere',
            }}
          >
            {v.answer}
          </div>
        )}

        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', overflowWrap: 'anywhere' }}>
          {formatOutcomeWithNames(lobby, v.lastAction)}
        </div>
      </div>

      {/* Scrollable Controls & Guess Log */}
      <div
        style={{
          flex: '1 1 0%',
          minHeight: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.45rem',
          padding: '0.5rem',
          borderRadius: '10px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {v.phase === 'guessing' && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flexShrink: 0 }}>
            <form
              onSubmit={handleGuessSubmit}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <input
                type="text"
                className="input"
                data-testid="er-input"
                value={guessText}
                disabled={!canAct || movePending}
                placeholder="Type your guess..."
                onChange={(e) => {
                  const tgt = e.target as unknown as { value?: string };
                  setGuessText(tgt.value ?? '');
                }}
                style={{ flex: '1 1 auto', minWidth: 0, minHeight: 44 }}
              />
              <button
                type="submit"
                data-action="er-submit"
                className="btn-primary btn-compact"
                disabled={!canAct || movePending || guessText.trim().length === 0}
                style={{ minHeight: 44 }}
              >
                Guess
              </button>
            </form>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              <button
                type="button"
                data-action="er-hint"
                className="btn-compact"
                disabled={!canAct || movePending || v.hintRevealed}
                onClick={() => onSendMove({ type: 'reveal_hint' } satisfies EmojiRiddleMove)}
                style={{ minHeight: 44 }}
              >
                {v.hintRevealed ? 'Hint Shown' : 'Hint'}
              </button>
              <button
                type="button"
                data-action="er-skip"
                className="btn-danger btn-compact"
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'skip_round' } satisfies EmojiRiddleMove)}
                style={{ minHeight: 44 }}
              >
                Skip
              </button>
            </div>
          </div>
        )}

        {v.phase === 'reveal' && !v.done && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.45rem',
              flexShrink: 0,
            }}
          >
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 600 }}>
              {v.solverId
                ? `${playerLabel(lobby, v.solverId)} earned +3 points!`
                : 'No one solved this riddle.'}
            </span>
            <button
              type="button"
              data-action="er-next"
              className="btn-primary btn-compact"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'next_round' } satisfies EmojiRiddleMove)}
              style={{ minHeight: 44 }}
            >
              Next Riddle
            </button>
          </div>
        )}

        {v.wrongGuesses.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.3rem',
              fontSize: 'var(--text-xs)',
              color: 'var(--text-secondary)',
            }}
          >
            {v.wrongGuesses.slice(-8).map((g, idx) => (
              <span
                key={`${g.player}-${idx}`}
                style={{
                  padding: '0.2rem 0.45rem',
                  borderRadius: '6px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {playerLabel(lobby, g.player)}: {g.text}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';
import {
  MIND_MELD_IDEA_WORDS,
  type MindMeldMove,
  type MindMeldViewState,
} from './rules';

export function MindMeldView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as MindMeldViewState;
  const [wordInput, setWordInput] = useState('');
  const [ideaIndex, setIdeaIndex] = useState(0);

  const hasSubmitted = v.mySubmission !== null;
  const canSubmit = v.phase === 'submitting' && !v.done && !hasSubmitted && canAct && !movePending;

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (v.phase === 'submitting') {
      badges[p] = v.submittedIds.includes(p) ? 'Locked' : 'Thinking';
    } else if (v.matchedPlayers.includes(p)) {
      badges[p] = 'MELD!';
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = wordInput.trim();
    if (!cleaned || !canSubmit) return;
    if (onSendMove({ type: 'submit_word', word: cleaned } satisfies MindMeldMove)) {
      setWordInput('');
    }
  };

  const handleRandomIdea = () => {
    if (!canSubmit) return;
    const pool = MIND_MELD_IDEA_WORDS.filter(
      (w) =>
        w.toLowerCase() !== v.promptA.toLowerCase() &&
        w.toLowerCase() !== v.promptB.toLowerCase()
    );
    const list = pool.length > 0 ? pool : MIND_MELD_IDEA_WORDS;
    const nextIdx = (ideaIndex + 1) % list.length;
    setIdeaIndex(nextIdx);
    setWordInput(list[nextIdx]!);
  };

  const scoreSummary = v.players
    .map((p) => `${playerLabel(lobby, p)}: ${v.scores[p] ?? 0}`)
    .join(' · ');

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.45rem',
        overflow: 'hidden',
        padding: '0.15rem',
      }}
    >
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        highlightMap={badges}
      />

      {/* Top Status + Attempt Tracker */}
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.4rem',
          padding: '0.4rem 0.6rem',
          borderRadius: '10px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: 'var(--text-xs)',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--accent-primary)',
            }}
          >
            Mind Meld
          </span>
          <span className="badge">
            Round {v.round}/{v.maxRounds}
          </span>
          <span className="badge">
            Group Melds: {v.groupScore}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          {Array.from({ length: v.maxAttempts }, (_, i) => {
            const num = i + 1;
            const active = num === v.attempt && !v.done;
            const passed = num < v.attempt || (v.phase === 'reveal' && num <= v.attempt);
            return (
              <span
                key={num}
                style={{
                  padding: '0.15rem 0.45rem',
                  borderRadius: '999px',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 700,
                  background: active
                    ? 'var(--accent-primary)'
                    : passed
                      ? 'var(--bg-elevated)'
                      : 'transparent',
                  color: active
                    ? 'var(--accent-primary-ink)'
                    : passed
                      ? 'var(--text-primary)'
                      : 'var(--text-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                #{num}
              </span>
            );
          })}
        </div>
      </div>

      {/* Main Scrollable Stage */}
      <div
        style={{
          flex: '1 1 0%',
          minHeight: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
          padding: '0.5rem',
          borderRadius: '12px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {/* Prompt A + Prompt B Bridge Cards */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
          }}
        >
          <div
            data-testid="mm-prompt-a"
            style={{
              flex: '1 1 120px',
              minWidth: 0,
              maxWidth: '240px',
              padding: '0.65rem 0.75rem',
              borderRadius: '12px',
              background: 'var(--bg-elevated)',
              border: '1.5px solid var(--accent-primary)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', fontWeight: 600 }}>
              Prompt A
            </div>
            <div style={{ fontSize: 'clamp(1rem, 3vw, 1.3rem)', fontWeight: 800, color: 'var(--text-primary)' }}>
              {v.promptA}
            </div>
          </div>

          <span
            aria-hidden="true"
            style={{
              fontSize: '1.25rem',
              fontWeight: 800,
              color: 'var(--accent-primary)',
              padding: '0 0.2rem',
            }}
          >
            +
          </span>

          <div
            data-testid="mm-prompt-b"
            style={{
              flex: '1 1 120px',
              minWidth: 0,
              maxWidth: '240px',
              padding: '0.65rem 0.75rem',
              borderRadius: '12px',
              background: 'var(--bg-elevated)',
              border: '1.5px solid var(--accent-teal)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', fontWeight: 600 }}>
              Prompt B
            </div>
            <div style={{ fontSize: 'clamp(1rem, 3vw, 1.3rem)', fontWeight: 800, color: 'var(--text-primary)' }}>
              {v.promptB}
            </div>
          </div>
        </div>

        {/* Submission Form */}
        {v.phase === 'submitting' && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {hasSubmitted ? (
              <div className="banner">
                <span>
                  Your word <strong>"{v.mySubmission}"</strong> is locked in ({v.submittedIds.length}/{v.players.length} ready).
                </span>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}
              >
                <input
                  type="text"
                  className="input"
                  data-testid="mm-input"
                  value={wordInput}
                  disabled={!canSubmit}
                  placeholder="Type 1 bridging word..."
                  onChange={(e) => {
                    const tgt = e.target as unknown as { value?: string };
                    setWordInput(tgt.value ?? '');
                  }}
                  style={{ flex: '1 1 150px', minWidth: 0 }}
                />
                <button
                  type="submit"
                  data-action="mm-submit"
                  className="btn-primary btn-compact"
                  disabled={!canSubmit || wordInput.trim().length === 0}
                >
                  Send Word
                </button>
                <button
                  type="button"
                  data-action="mm-idea"
                  className="btn-teal btn-compact"
                  disabled={!canSubmit}
                  onClick={handleRandomIdea}
                >
                  Random Idea
                </button>
              </form>
            )}
          </div>
        )}

        {/* Reveal Banner & Submissions */}
        {(v.phase === 'reveal' || v.done || v.phase === 'finished') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <div
              className={v.roundOutcome === 'meld' ? 'banner' : 'banner banner-warn'}
              style={{
                justifyContent: 'space-between',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontWeight: 700 }}>
                {v.roundOutcome === 'meld'
                  ? `MIND MELD! "${v.meldWord ?? ''}" — ${v.matchedPlayers.map((p) => playerLabel(lobby, p)).join(' & ')}`
                  : v.done
                    ? `Final Scores — ${scoreSummary}`
                    : 'No Mind Meld this round'}
              </span>
              {v.phase === 'reveal' && !v.done && (
                <button
                  type="button"
                  data-action="mm-next"
                  className="btn-primary btn-compact"
                  disabled={!canAct || movePending}
                  onClick={() => onSendMove({ type: 'next_round' } satisfies MindMeldMove)}
                >
                  Next Round
                </button>
              )}
            </div>

            {v.submissions && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {v.players.map((p) => {
                  const matched = v.matchedPlayers.includes(p);
                  return (
                    <div
                      key={p}
                      style={{
                        padding: '0.3rem 0.55rem',
                        borderRadius: '8px',
                        background: matched ? 'rgba(16,185,129,0.18)' : 'var(--bg-elevated)',
                        border: matched
                          ? '1.5px solid #34d399'
                          : '1px solid var(--border-subtle)',
                        fontSize: 'var(--text-xs)',
                      }}
                    >
                      <strong>{playerLabel(lobby, p)}</strong>
                      {p === userId ? ' (You)' : ''}: {v.submissions?.[p] ?? '—'}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Reveal History */}
        {v.history.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--text-secondary)' }}>
              Attempt History
            </div>
            {v.history.map((entry) => (
              <div
                key={entry.attempt}
                style={{
                  padding: '0.35rem 0.5rem',
                  borderRadius: '8px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: 'var(--text-xs)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.2rem',
                }}
              >
                <div style={{ fontWeight: 700, color: entry.melded ? '#34d399' : 'var(--text-primary)' }}>
                  Attempt {entry.attempt}: {entry.promptA} + {entry.promptB}
                  {entry.melded && entry.meldWord ? ` → MELD "${entry.meldWord}"` : ''}
                </div>
                <div style={{ color: 'var(--text-secondary)', display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {v.players.map((p) => (
                    <span key={p}>
                      {playerLabel(lobby, p)}: <strong>{entry.submissions[p] ?? '—'}</strong>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

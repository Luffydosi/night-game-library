import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';
import type { DumbCharadesMove, DumbCharadesViewState } from './rules';

export function DumbCharadesView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as DumbCharadesViewState;
  const [guessText, setGuessText] = useState('');

  const isActor = v.actorId === userId;
  const actorName = playerLabel(lobby, v.actorId);
  const wordHint = `${v.wordCount} ${v.wordCount === 1 ? 'word' : 'words'}`;

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (p === v.actorId && !v.done) {
      badges[p] = 'ACTOR';
    } else if (v.correctGuesser === p && v.phase === 'reveal') {
      badges[p] = '+2';
    }
  }

  const scoreSummary =
    v.teamMode && v.teamScores
      ? `Team A: ${v.teamScores.A} · Team B: ${v.teamScores.B} (to ${v.targetScore})`
      : v.players.map((p) => `${playerLabel(lobby, p)}: ${v.scores[p] ?? 0}`).join(' · ');

  const handleGuessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = guessText.trim();
    if (!cleaned || !v.canGuess || !canAct || movePending) return;
    if (onSendMove({ type: 'guess', text: cleaned } satisfies DumbCharadesMove)) {
      setGuessText('');
    }
  };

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
        activePlayerId={v.done ? null : v.actorId}
        highlightMap={badges}
      />

      {/* Top Turn & Score Bar */}
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.35rem',
          padding: '0.4rem 0.6rem',
          borderRadius: '10px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          fontSize: 'var(--text-xs)',
          color: 'var(--text-secondary)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
          <span
            style={{
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--accent-primary)',
            }}
          >
            Dumb Charades
          </span>
          <span className="badge">
            Turn {v.round}/{v.maxRounds}
          </span>
          {v.teamMode && v.activeTeam && (
            <span className="badge badge-ok">Team {v.activeTeam}</span>
          )}
        </div>
        <span style={{ fontWeight: 600 }}>{scoreSummary}</span>
      </div>

      {/* Scrollable Stage */}
      <div
        style={{
          flex: '1 1 0%',
          minHeight: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
          padding: '0.55rem',
          borderRadius: '12px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {/* Prompt / Clue Card */}
        <div
          style={{
            padding: '0.75rem',
            borderRadius: '12px',
            background: 'var(--bg-elevated)',
            border: isActor || v.phase !== 'acting'
              ? '1.5px solid var(--accent-primary)'
              : '1.5px solid var(--border-strong)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '0.35rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
            <span className="badge">{v.category}</span>
            <span className="badge">{wordHint}</span>
          </div>

          {v.secretPrompt !== null ? (
            <div
              data-testid="dc-prompt"
              style={{
                fontSize: 'clamp(1.1rem, 3.2vw, 1.5rem)',
                fontWeight: 800,
                color: 'var(--text-primary)',
              }}
            >
              {v.secretPrompt}
            </div>
          ) : (
            <div
              data-testid="dc-prompt"
              style={{
                fontSize: 'clamp(0.95rem, 2.8vw, 1.2rem)',
                fontWeight: 700,
                color: 'var(--text-secondary)',
              }}
            >
              {actorName} is acting out a {v.category} ({wordHint})
            </div>
          )}

          {v.phase === 'acting' && !v.done && (
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              {isActor
                ? 'Act silently — no speaking, lip-syncing, or writing!'
                : v.canGuess
                  ? 'Watch the call and type your guess below (or call it out)!'
                  : `Watching Team ${v.activeTeam ?? 'A'} guess...`}
            </div>
          )}
        </div>

        {/* Actor Controls */}
        {v.phase === 'acting' && !v.done && isActor && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              <button
                type="button"
                data-action="dc-skip"
                className="btn-compact"
                disabled={!canAct || movePending || v.skippedThisTurn}
                onClick={() => onSendMove({ type: 'skip_prompt' } satisfies DumbCharadesMove)}
              >
                {v.skippedThisTurn ? 'Prompt Skipped' : 'Skip Prompt'}
              </button>
              <button
                type="button"
                data-action="dc-giveup"
                className="btn-danger btn-compact"
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'give_up' } satisfies DumbCharadesMove)}
              >
                Time Up / Reveal
              </button>
            </div>

            {v.eligibleGuessers.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Voice Callout Award (+2 guesser, +1 you):
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {v.eligibleGuessers.map((p) => (
                    <button
                      key={p}
                      type="button"
                      data-award={p}
                      className="btn-teal btn-compact"
                      disabled={!canAct || movePending}
                      onClick={() =>
                        onSendMove({
                          type: 'award_callout',
                          guesserId: p,
                        } satisfies DumbCharadesMove)
                      }
                    >
                      Guessed by {playerLabel(lobby, p)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Guesser Input */}
        {v.phase === 'acting' && !v.done && !isActor && v.canGuess && (
          <form
            onSubmit={handleGuessSubmit}
            style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}
          >
            <input
              type="text"
              className="input"
              data-testid="dc-input"
              value={guessText}
              disabled={!canAct || movePending}
              placeholder="Type your guess..."
              onChange={(e) => {
                const tgt = e.target as unknown as { value?: string };
                setGuessText(tgt.value ?? '');
              }}
              style={{ flex: '1 1 150px', minWidth: 0 }}
            />
            <button
              type="submit"
              data-action="dc-guess"
              className="btn-primary btn-compact"
              disabled={!canAct || movePending || guessText.trim().length === 0}
            >
              Guess
            </button>
          </form>
        )}

        {/* Wrong Guesses */}
        {v.wrongGuesses.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
            {v.wrongGuesses.slice(-8).map((g, idx) => (
              <span
                key={`${g.player}-${idx}`}
                style={{
                  padding: '0.15rem 0.45rem',
                  borderRadius: '6px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--text-secondary)',
                }}
              >
                {playerLabel(lobby, g.player)}: {g.text}
              </span>
            ))}
          </div>
        )}

        {/* Reveal Phase */}
        {v.phase === 'reveal' && !v.done && (
          <div
            className="banner"
            style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
          >
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600 }}>
              {v.correctGuesser
                ? `${playerLabel(lobby, v.correctGuesser)} got it! (+2 guesser, +1 ${actorName})`
                : v.turnOutcome === 'gave_up'
                  ? 'Actor revealed the prompt.'
                  : "Time's up!"}
            </span>
            <button
              type="button"
              data-action="dc-next"
              className="btn-primary btn-compact"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'next_turn' } satisfies DumbCharadesMove)}
            >
              Next Actor
            </button>
          </div>
        )}

        {(v.done || v.phase === 'finished') && (
          <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--accent-primary)' }}>
            Final Scores — {scoreSummary}
          </div>
        )}
      </div>
    </div>
  );
}

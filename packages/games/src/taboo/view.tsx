import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { formatOutcomeWithNames, playerLabel, ScorePodium } from '../shared/ScorePodium';
import type { TabooMove, TabooViewState } from './rules';

export function TabooView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as TabooViewState;
  const [clueText, setClueText] = useState('');
  const [guessText, setGuessText] = useState('');

  const isClueGiver = v.clueGiverId === userId;
  const clueGiverName = playerLabel(lobby, v.clueGiverId);

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (p === v.clueGiverId && !v.done) {
      badges[p] = 'CLUER';
    } else if (v.correctGuesser === p && v.phase === 'reveal') {
      badges[p] = '+1';
    }
  }

  const scoreSummary =
    v.teamMode && v.teamScores
      ? `Team A: ${v.teamScores.A} · Team B: ${v.teamScores.B} (to ${v.targetScore})`
      : v.players.map((p) => `${playerLabel(lobby, p)}: ${v.scores[p] ?? 0}`).join(' · ');

  const handleClueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = clueText.trim();
    if (!cleaned || !isClueGiver || v.phase !== 'cluing' || !canAct || movePending) return;
    if (onSendMove({ type: 'submit_clue', text: cleaned } satisfies TabooMove)) {
      setClueText('');
    }
  };

  const handleGuessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = guessText.trim();
    if (!cleaned || !v.canGuess || !canAct || movePending) return;
    if (onSendMove({ type: 'guess', text: cleaned } satisfies TabooMove)) {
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
        players={[...v.players]}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.done ? null : v.clueGiverId}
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
              color: '#f43f5e',
            }}
          >
            Taboo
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
        {/* Classic Pink & Cream Taboo Card */}
        {v.currentCard ? (
          <div
            data-testid="tab-card"
            style={{
              borderRadius: '14px',
              overflow: 'hidden',
              border: '2px solid #e11d48',
              background: '#fff7ed',
              boxShadow: '0 4px 12px rgba(225, 29, 72, 0.16)',
              maxWidth: '340px',
              width: '100%',
              margin: '0 auto',
            }}
          >
            <div
              data-testid="tab-target"
              style={{
                background: 'linear-gradient(135deg, #e11d48, #be123c)',
                color: '#ffffff',
                padding: '0.6rem 0.85rem',
                textAlign: 'center',
                fontWeight: 900,
                fontSize: 'clamp(1.05rem, 3.2vw, 1.35rem)',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}
            >
              {v.currentCard.target}
            </div>
            <div
              style={{
                padding: '0.55rem 0.85rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.28rem',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: '#9f1239',
                }}
              >
                Forbidden Words
              </div>
              {v.currentCard.forbidden.map((word) => (
                <div
                  key={word}
                  data-testid="tab-forbidden"
                  style={{
                    padding: '0.24rem 0.5rem',
                    borderRadius: '6px',
                    background: '#ffe4e6',
                    color: '#881337',
                    fontWeight: 700,
                    fontSize: 'var(--text-sm)',
                    border: '1px solid #fecdd3',
                  }}
                >
                  {word}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div
            data-testid="tab-card-hidden"
            style={{
              padding: '0.9rem',
              borderRadius: '14px',
              background: 'var(--bg-elevated)',
              border: '1.5px dashed #fb7185',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.3rem',
            }}
          >
            <div style={{ fontWeight: 800, fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>
              {clueGiverName} is giving clues!
            </div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              Target &amp; forbidden words are hidden from guessers. Read clues below or listen on call and type your guess!
            </div>
          </div>
        )}

        {/* Clues Feed */}
        {v.clues.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
              padding: '0.45rem 0.6rem',
              borderRadius: '10px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--text-secondary)' }}>
              Clues from {clueGiverName}:
            </div>
            {v.clues.map((c, idx) => (
              <div
                key={`${c.player}-${idx}`}
                style={{
                  fontSize: 'var(--text-sm)',
                  fontWeight: 600,
                  color: c.violated ? '#f87171' : 'var(--text-primary)',
                }}
              >
                • {c.text} {c.violated ? '(TABOO!)' : ''}
              </div>
            ))}
          </div>
        )}

        {/* Clue-Giver Controls */}
        {v.phase === 'cluing' && !v.done && isClueGiver && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <form
              onSubmit={handleClueSubmit}
              style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}
            >
              <input
                type="text"
                className="input"
                data-testid="tab-clue-input"
                value={clueText}
                disabled={!canAct || movePending}
                placeholder="Type a clean clue (avoid forbidden words)..."
                onChange={(e) => {
                  const tgt = e.target as unknown as { value?: string };
                  setClueText(tgt.value ?? '');
                }}
                style={{ flex: '1 1 160px', minWidth: 0 }}
              />
              <button
                type="submit"
                data-action="tab-send-clue"
                className="btn-primary btn-compact"
                disabled={!canAct || movePending || clueText.trim().length === 0}
              >
                Send Clue
              </button>
            </form>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.35rem' }}>
              <button
                type="button"
                data-action="tab-skip"
                className="btn-danger btn-compact"
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'skip_card' } satisfies TabooMove)}
              >
                Skip (-1)
              </button>

              {v.eligibleGuessers.map((p) => (
                <button
                  key={p}
                  type="button"
                  data-voice-solved={p}
                  className="btn-teal btn-compact"
                  disabled={!canAct || movePending}
                  onClick={() =>
                    onSendMove({ type: 'voice_solved', guesserId: p } satisfies TabooMove)
                  }
                >
                  Solved by {playerLabel(lobby, p)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Guesser Controls */}
        {v.phase === 'cluing' && !v.done && v.canGuess && (
          <form
            onSubmit={handleGuessSubmit}
            style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}
          >
            <input
              type="text"
              className="input"
              data-testid="tab-guess-input"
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
              data-action="tab-guess"
              className="btn-primary btn-compact"
              disabled={!canAct || movePending || guessText.trim().length === 0}
            >
              Guess
            </button>
          </form>
        )}

        {/* Opposing Team Buzzer Controls */}
        {v.phase === 'cluing' && !v.done && v.canBuzz && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.4rem',
              padding: '0.45rem 0.6rem',
              borderRadius: '10px',
              background: 'rgba(225, 29, 72, 0.1)',
              border: '1px solid rgba(225, 29, 72, 0.35)',
            }}
          >
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', fontWeight: 600 }}>
              Monitor Mode: Hit the buzzer if {clueGiverName} slips a forbidden word!
            </span>
            <button
              type="button"
              data-action="tab-buzz"
              className="btn-danger btn-compact"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'buzz_taboo' } satisfies TabooMove)}
            >
              Buzz! (-1)
            </button>
          </div>
        )}

        {/* Wrong Guesses */}
        {v.wrongGuesses.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', fontSize: 'var(--text-xs)' }}>
            {v.wrongGuesses.slice(-6).map((g, idx) => (
              <span
                key={`${g.player}-${idx}`}
                style={{
                  padding: '0.15rem 0.4rem',
                  borderRadius: '6px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                {playerLabel(lobby, g.player)}: {g.text}
              </span>
            ))}
          </div>
        )}

        {/* Reveal Banner & Next Turn */}
        {v.phase === 'reveal' && !v.done && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.45rem',
              padding: '0.5rem 0.65rem',
              borderRadius: '10px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-primary)' }}>
              {formatOutcomeWithNames(lobby, v.lastAction)}
            </span>
            <button
              type="button"
              data-action="tab-next"
              className="btn-primary btn-compact"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'next_turn' } satisfies TabooMove)}
            >
              Next Turn
            </button>
          </div>
        )}

        {(v.done || v.phase === 'finished') && (
          <div style={{ fontSize: 'var(--text-sm)', fontWeight: 800, color: 'var(--accent-primary)', textAlign: 'center' }}>
            Final Scores — {scoreSummary}
          </div>
        )}
      </div>
    </div>
  );
}

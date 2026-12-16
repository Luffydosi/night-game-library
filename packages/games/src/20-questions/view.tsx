import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { formatOutcomeWithNames, playerLabel, ScorePodium } from '../shared/ScorePodium';
import type {
  TwentyQuestionsAnswer,
  TwentyQuestionsMove,
  TwentyQuestionsViewState,
} from './rules';

const ANSWER_OPTIONS: ReadonlyArray<{
  value: TwentyQuestionsAnswer;
  label: string;
  bg: string;
  fg: string;
  border: string;
}> = [
  { value: 'yes', label: 'Yes', bg: '#10b981', fg: '#062e24', border: '#34d399' },
  { value: 'no', label: 'No', bg: '#e11d48', fg: '#ffffff', border: '#fb7185' },
  { value: 'maybe', label: 'Maybe', bg: '#f59e0b', fg: '#0f172a', border: '#fbbf24' },
  { value: 'close', label: 'Close', bg: '#38bdf8', fg: '#082f49', border: '#7dd3fc' },
];

function formatAnswerBadge(answer: string): { text: string; color: string; bg: string } {
  switch (answer) {
    case 'yes':
      return { text: 'YES', color: '#6ee7b7', bg: 'rgba(16,185,129,0.2)' };
    case 'no':
      return { text: 'NO', color: '#fda4af', bg: 'rgba(244,63,94,0.2)' };
    case 'maybe':
      return { text: 'MAYBE', color: '#fde68a', bg: 'rgba(245,158,11,0.2)' };
    case 'close':
      return { text: 'CLOSE', color: '#7dd3fc', bg: 'rgba(56,189,248,0.2)' };
    case 'guess_right':
      return { text: 'SOLVED', color: '#6ee7b7', bg: 'rgba(16,185,129,0.26)' };
    default:
      return { text: 'MISS', color: '#cbd5e1', bg: 'rgba(148,163,184,0.18)' };
  }
}

export function TwentyQuestionsView({
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as TwentyQuestionsViewState;
  const [inputText, setInputText] = useState('');

  const holderName = playerLabel(lobby, v.holderId);
  const guessers = v.players.filter((p) => p !== v.holderId);
  const badges: Record<string, string> = {};
  if (v.holderId && !v.done) {
    badges[v.holderId] = 'ANSWERER';
  }

  const revealed = v.phase === 'reveal' || v.phase === 'finished' || v.done;
  const showSecret = v.isHolder || revealed;
  const cleanedInput = inputText.trim();
  const canAsk =
    !v.done &&
    v.phase === 'asking' &&
    !v.isHolder &&
    canAct &&
    !movePending &&
    cleanedInput.length > 0 &&
    v.pendingQuestion === null &&
    v.questionsLeft > 0;
  const canGuess =
    !v.done &&
    v.phase === 'asking' &&
    !v.isHolder &&
    canAct &&
    !movePending &&
    cleanedInput.length > 0 &&
    v.questionsLeft > 0;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        width: '100%',
        maxWidth: '680px',
        margin: '0 auto',
        minWidth: 0,
        boxSizing: 'border-box',
      }}
    >
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.holderId}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      {/* Main Stage Card */}
      <div
        data-testid="tq-stage"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.55rem',
          padding: 'clamp(0.6rem, 1.8vw, 1rem)',
          borderRadius: '16px',
          background: 'linear-gradient(155deg, rgba(30,41,59,0.95), rgba(15,23,42,0.98))',
          border: '1.5px solid rgba(56,189,248,0.4)',
          boxShadow: '0 10px 28px rgba(0,0,0,0.35)',
          color: '#f8fafc',
          minWidth: 0,
          boxSizing: 'border-box',
        }}
      >
        {/* Header Bar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.35rem',
            minWidth: 0,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.35rem' }}>
            <span
              style={{
                fontSize: '0.78rem',
                fontWeight: 800,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: '#38bdf8',
              }}
            >
              20 Questions
            </span>
            <span
              style={{
                padding: '0.15rem 0.5rem',
                borderRadius: '999px',
                fontSize: '0.72rem',
                fontWeight: 700,
                background: 'rgba(56,189,248,0.16)',
                color: '#7dd3fc',
                border: '1px solid rgba(56,189,248,0.4)',
              }}
            >
              Round {v.round}/{v.maxRounds}
            </span>
            <span
              style={{
                padding: '0.15rem 0.5rem',
                borderRadius: '999px',
                fontSize: '0.72rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                background:
                  (v.currentCard?.mode ?? v.effectiveMode) === 'nonveg'
                    ? 'rgba(244,63,94,0.2)'
                    : 'rgba(16,185,129,0.2)',
                color:
                  (v.currentCard?.mode ?? v.effectiveMode) === 'nonveg'
                    ? '#fda4af'
                    : '#6ee7b7',
              }}
            >
              {(v.currentCard?.mode ?? v.effectiveMode) === 'nonveg' ? 'Non-Veg' : 'Veg'}
            </span>
          </div>

          <span
            data-testid="tq-counter"
            style={{
              padding: '0.18rem 0.55rem',
              borderRadius: '999px',
              fontSize: '0.78rem',
              fontWeight: 800,
              background:
                v.questionsLeft <= 4
                  ? 'rgba(244,63,94,0.22)'
                  : 'rgba(245,158,11,0.18)',
              color: v.questionsLeft <= 4 ? '#fda4af' : '#fde68a',
              border:
                v.questionsLeft <= 4
                  ? '1px solid rgba(251,113,133,0.45)'
                  : '1px solid rgba(251,191,36,0.4)',
              whiteSpace: 'nowrap',
            }}
          >
            Questions Left: {v.questionsLeft}/{v.maxQuestions}
          </span>
        </div>

        {/* Secret Subject Box */}
        <div
          style={{
            padding: 'clamp(0.65rem, 1.8vh, 1rem)',
            borderRadius: '12px',
            background: showSecret
              ? 'rgba(15,23,42,0.78)'
              : 'repeating-linear-gradient(45deg, rgba(30,41,59,0.85), rgba(30,41,59,0.85) 10px, rgba(15,23,42,0.85) 10px, rgba(15,23,42,0.85) 20px)',
            border: '1px solid rgba(255,255,255,0.12)',
            textAlign: 'center',
            minWidth: 0,
          }}
        >
          <div
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#94a3b8',
              marginBottom: '0.25rem',
            }}
          >
            {revealed
              ? 'Secret Subject Revealed'
              : v.isHolder
              ? 'Your Secret Subject (Keep Hidden!)'
              : `${holderName} is thinking of...`}
          </div>
          <div
            data-testid="tq-secret"
            style={{
              fontSize: 'clamp(1.05rem, 2.8vw, 1.45rem)',
              fontWeight: 800,
              color: showSecret ? '#ffffff' : '#cbd5e1',
              wordBreak: 'break-word',
            }}
          >
            {showSecret ? v.secretThing ?? '—' : '??? — Ask Yes/No questions to discover it!'}
          </div>
          <div
            style={{
              marginTop: '0.35rem',
              fontSize: '0.78rem',
              color: '#94a3b8',
              wordBreak: 'break-word',
            }}
          >
            {formatOutcomeWithNames(lobby, v.lastAction)}
          </div>
        </div>

        {/* Pending Question Callout */}
        {!v.done && v.phase === 'asking' && v.pendingQuestion && (
          <div
            data-testid="tq-pending"
            style={{
              padding: '0.5rem 0.7rem',
              borderRadius: '10px',
              background: 'rgba(245,158,11,0.14)',
              border: '1px solid rgba(251,191,36,0.45)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.15rem',
            }}
          >
            <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#fbbf24', textTransform: 'uppercase' }}>
              Awaiting {holderName}&apos;s Answer
            </span>
            <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#fef3c7', wordBreak: 'break-word' }}>
              {playerLabel(lobby, v.pendingQuestion.from)}: &ldquo;{v.pendingQuestion.text}&rdquo;
            </span>
          </div>
        )}

        {/* Holder Controls */}
        {!v.done && v.phase === 'asking' && v.isHolder && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {ANSWER_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  data-testid={`tq-answer-${opt.value}`}
                  disabled={!canAct || movePending || v.questionsLeft <= 0}
                  onClick={() =>
                    onSendMove({ type: 'answer_question', answer: opt.value } satisfies TwentyQuestionsMove)
                  }
                  style={{
                    flex: '1 1 70px',
                    minHeight: '44px',
                    padding: '0.45rem 0.7rem',
                    borderRadius: '10px',
                    border: `1.5px solid ${opt.border}`,
                    background:
                      !canAct || movePending || v.questionsLeft <= 0
                        ? 'rgba(51,65,85,0.45)'
                        : opt.bg,
                    color:
                      !canAct || movePending || v.questionsLeft <= 0 ? '#94a3b8' : opt.fg,
                    fontWeight: 800,
                    fontSize: '0.88rem',
                    cursor:
                      !canAct || movePending || v.questionsLeft <= 0 ? 'not-allowed' : 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              {guessers.map((g) => (
                <button
                  key={g}
                  type="button"
                  data-testid={`tq-solved-${g}`}
                  disabled={!canAct || movePending}
                  onClick={() =>
                    onSendMove({ type: 'mark_solved', winnerId: g } satisfies TwentyQuestionsMove)
                  }
                  style={{
                    flex: '1 1 auto',
                    minHeight: '44px',
                    padding: '0.45rem 0.7rem',
                    borderRadius: '10px',
                    border: '1.5px solid #34d399',
                    background: !canAct || movePending ? 'rgba(51,65,85,0.45)' : 'rgba(16,185,129,0.2)',
                    color: !canAct || movePending ? '#94a3b8' : '#6ee7b7',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: !canAct || movePending ? 'not-allowed' : 'pointer',
                  }}
                >
                  Solved by {playerLabel(lobby, g)}
                </button>
              ))}
              {onProposeSkip && (
                <button
                  type="button"
                  data-testid="tq-skip"
                  disabled={movePending}
                  onClick={onProposeSkip}
                  style={{
                    flex: '0 1 auto',
                    minHeight: '44px',
                    padding: '0.45rem 0.75rem',
                    borderRadius: '10px',
                    border: '1px solid rgba(148,163,184,0.4)',
                    background: 'rgba(51,65,85,0.85)',
                    color: '#f8fafc',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: movePending ? 'not-allowed' : 'pointer',
                  }}
                >
                  Ask Skip
                </button>
              )}
              <button
                type="button"
                data-action="tq-end"
                data-testid="tq-end"
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'end_round' } satisfies TwentyQuestionsMove)}
                style={{
                  flex: '0 1 auto',
                  minHeight: '44px',
                  padding: '0.45rem 0.75rem',
                  borderRadius: '10px',
                  border: '1px solid rgba(251,113,133,0.45)',
                  background: 'rgba(190,18,60,0.35)',
                  color: '#fda4af',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: !canAct || movePending ? 'not-allowed' : 'pointer',
                }}
              >
                End Round
              </button>
            </div>
          </div>
        )}

        {/* Guesser Controls */}
        {!v.done && v.phase === 'asking' && !v.isHolder && (
          <form
            onSubmit={(e: React.FormEvent) => {
              e.preventDefault();
              if (!canAsk) return;
              if (onSendMove({ type: 'ask_question', text: cleanedInput } satisfies TwentyQuestionsMove)) {
                setInputText('');
              }
            }}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.4rem',
              alignItems: 'center',
              minWidth: 0,
            }}
          >
            <input
              type="text"
              data-testid="tq-input"
              value={inputText}
              disabled={!canAct || movePending || v.questionsLeft <= 0}
              placeholder="Ask a Yes/No question or guess..."
              onChange={(e) => {
                const tgt = e.target as unknown as { value?: string };
                setInputText(tgt.value ?? '');
              }}
              style={{
                flex: '1 1 180px',
                minHeight: '44px',
                fontSize: '16px',
                padding: '0.45rem 0.7rem',
                borderRadius: '10px',
                border: '1px solid rgba(148,163,184,0.4)',
                background: '#0f172a',
                color: '#f8fafc',
                minWidth: 0,
                boxSizing: 'border-box',
              }}
            />
            <button
              type="button"
              data-action="tq-ask"
              data-testid="tq-ask"
              disabled={!canAsk}
              onClick={() => {
                if (!canAsk) return;
                if (onSendMove({ type: 'ask_question', text: cleanedInput } satisfies TwentyQuestionsMove)) {
                  setInputText('');
                }
              }}
              style={{
                minHeight: '44px',
                padding: '0.45rem 0.85rem',
                borderRadius: '10px',
                border: '1.5px solid #fbbf24',
                background: canAsk ? '#f59e0b' : 'rgba(51,65,85,0.45)',
                color: canAsk ? '#0f172a' : '#94a3b8',
                fontWeight: 800,
                fontSize: '0.88rem',
                cursor: canAsk ? 'pointer' : 'not-allowed',
              }}
            >
              Ask
            </button>
            <button
              type="button"
              data-action="tq-guess"
              data-testid="tq-guess"
              disabled={!canGuess}
              onClick={() => {
                if (!canGuess) return;
                if (onSendMove({ type: 'guess_secret', text: cleanedInput } satisfies TwentyQuestionsMove)) {
                  setInputText('');
                }
              }}
              style={{
                minHeight: '44px',
                padding: '0.45rem 0.85rem',
                borderRadius: '10px',
                border: '1.5px solid #34d399',
                background: canGuess ? '#10b981' : 'rgba(51,65,85,0.45)',
                color: canGuess ? '#062e24' : '#94a3b8',
                fontWeight: 800,
                fontSize: '0.88rem',
                cursor: canGuess ? 'pointer' : 'not-allowed',
              }}
            >
              Guess
            </button>
          </form>
        )}

        {/* Reveal Phase Next Round Button */}
        {!v.done && v.phase === 'reveal' && (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              data-action="tq-next"
              data-testid="tq-next"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'next_round' } satisfies TwentyQuestionsMove)}
              style={{
                minHeight: '44px',
                padding: '0.5rem 1rem',
                borderRadius: '10px',
                border: '1.5px solid #fbbf24',
                background: !canAct || movePending ? 'rgba(51,65,85,0.45)' : '#f59e0b',
                color: !canAct || movePending ? '#94a3b8' : '#0f172a',
                fontWeight: 800,
                fontSize: '0.9rem',
                cursor: !canAct || movePending ? 'not-allowed' : 'pointer',
              }}
            >
              {v.round >= v.maxRounds ? 'Finish Match' : 'Next Round'}
            </button>
          </div>
        )}

        {/* Q&A History Log */}
        {v.qaLog.length > 0 && (
          <div
            data-testid="tq-log"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.3rem',
              maxHeight: '180px',
              overflowY: 'auto',
              padding: '0.4rem',
              borderRadius: '10px',
              background: 'rgba(15,23,42,0.65)',
              border: '1px solid rgba(148,163,184,0.2)',
            }}
          >
            {v.qaLog
              .slice()
              .reverse()
              .map((entry) => {
                const badge = formatAnswerBadge(entry.answer);
                const asker = entry.from === 'voice' ? 'Voice' : playerLabel(lobby, entry.from);
                return (
                  <div
                    key={entry.index}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.45rem',
                      fontSize: '0.8rem',
                      padding: '0.25rem 0.4rem',
                      borderRadius: '8px',
                      background: 'rgba(30,41,59,0.75)',
                      minWidth: 0,
                    }}
                  >
                    <span style={{ color: '#e2e8f0', wordBreak: 'break-word', minWidth: 0 }}>
                      <strong style={{ color: '#94a3b8' }}>#{entry.index}</strong> {asker}: {entry.text}
                    </span>
                    <span
                      style={{
                        flexShrink: 0,
                        padding: '0.12rem 0.45rem',
                        borderRadius: '999px',
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        color: badge.color,
                        background: badge.bg,
                      }}
                    >
                      {badge.text}
                    </span>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptInput, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface HowWellViewData {
  players: string[];
  scores: Record<string, number>;
  subjectId: string | null;
  round: number;
  maxRounds: number;
  phase: 'subject_answer' | 'guess' | 'judge' | 'finished';
  currentCard: { id: string; level: string; mode: string; text: string } | null;
  secretAnswer: string | null;
  ownGuess: string | null;
  guessedPlayers: string[];
  guesses: Record<string, string> | null;
  acceptedGuessers: Record<string, boolean> | null;
  effectiveLevel: string;
  effectiveMode: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function HowWellView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as HowWellViewData;
  const [text, setText] = useState('');
  const isSubject = v.subjectId === userId;
  const subjectName = playerLabel(lobby, v.subjectId);

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (p === v.subjectId) badges[p] = 'Spotlight';
    else if (v.phase === 'guess') badges[p] = v.guessedPlayers.includes(p) ? 'Locked' : '...';
    else if (v.acceptedGuessers) badges[p] = v.acceptedGuessers[p] ? '+2' : '0';
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.subjectId}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="How Well Do You Know Me"
        badge={`Spotlight: ${subjectName}`}
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Round ${v.round}/${v.maxRounds}`}
        promptText={v.currentCard?.text ?? 'Match complete!'}
        subText={
          v.phase === 'subject_answer'
            ? isSubject
              ? 'Type your secret true answer (hidden while friends guess).'
              : `Waiting for ${subjectName} to lock their secret answer...`
            : v.phase === 'guess'
            ? isSubject
              ? `Friends are guessing (${v.guessedPlayers.length}/${v.players.length - 1})`
              : v.ownGuess
              ? `Locked: "${v.ownGuess}"`
              : `Guess what ${subjectName} answered!`
            : `True answer: "${v.secretAnswer ?? '-'}"`
        }
        accentColor="#14b8a6"
      >
        {v.phase === 'subject_answer' && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {isSubject && (
              <>
                <PromptInput
                  testId="hwkm-answer-input"
                  value={text}
                  onChange={setText}
                  placeholder="Your secret answer..."
                />
                <ActionButton
                  testId="hwkm-submit-answer"
                  label="Lock Secret Answer"
                  variant="primary"
                  disabled={!canAct || movePending || text.trim().length === 0}
                  onClick={() => {
                    if (onSendMove({ type: 'submit_answer', answer: text.trim() })) setText('');
                  }}
                />
              </>
            )}
            {onProposeSkip && (
              <ActionButton testId="hwkm-skip" label="Ask Skip" variant="secondary" disabled={movePending} onClick={onProposeSkip} />
            )}
          </div>
        )}

        {v.phase === 'guess' && !isSubject && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <PromptInput
              testId="hwkm-guess-input"
              value={text}
              onChange={setText}
              disabled={v.ownGuess !== null}
              placeholder={`What did ${subjectName} write?`}
            />
            <ActionButton
              testId="hwkm-submit-guess"
              label={v.ownGuess ? 'Guess Locked' : 'Lock Secret Guess'}
              variant="success"
              disabled={!canAct || movePending || v.ownGuess !== null || text.trim().length === 0}
              onClick={() => {
                if (onSendMove({ type: 'submit_guess', guess: text.trim() })) setText('');
              }}
            />
          </div>
        )}

        {v.phase === 'judge' && v.guesses && v.acceptedGuessers && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {Object.entries(v.guesses).map(([pid, g]) => {
              const ok = v.acceptedGuessers![pid];
              return (
                <div
                  key={pid}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    padding: '0.4rem 0.6rem',
                    borderRadius: '10px',
                    background: 'rgba(15,23,42,0.75)',
                    border: `1px solid ${ok ? '#34d399' : 'rgba(148,163,184,0.25)'}`,
                  }}
                >
                  <span style={{ fontSize: '0.88rem' }}>
                    <strong>{playerLabel(lobby, pid)}:</strong> {g}
                  </span>
                  {isSubject && (
                    <button
                      type="button"
                      data-testid={`hwkm-toggle-${pid}`}
                      disabled={!canAct || movePending}
                      onClick={() => onSendMove({ type: 'toggle_credit', targetId: pid })}
                      style={{
                        minHeight: '44px',
                        minWidth: '88px',
                        borderRadius: '8px',
                        border: 'none',
                        background: ok ? '#10b981' : '#334155',
                        color: ok ? '#062e24' : '#f8fafc',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {ok ? 'Credit +2' : 'Miss (0)'}
                    </button>
                  )}
                </div>
              );
            })}
            {isSubject && (
              <ActionButton
                testId="hwkm-confirm"
                label="Confirm & Next"
                variant="primary"
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'confirm_round' })}
              />
            )}
          </div>
        )}
      </PromptStage>
    </div>
  );
}

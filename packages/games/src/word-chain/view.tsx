import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { UiIcon } from '../shared/BoardArt';
import { playerLabel } from '../shared/ScorePodium';
import {
  findSuggestedWord,
  WORD_CHAIN_STARTING_LIVES,
  type WordChainMove,
  type WordChainViewState,
} from './rules';

export function WordChainView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as WordChainViewState;
  const [wordInput, setWordInput] = useState('');
  const isMyTurn = !v.done && v.currentPlayerId === userId;
  const canPlayNow = isMyTurn && canAct && !movePending;
  const suggestedWord = findSuggestedWord(v.requiredLetter, v.usedWords);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = wordInput.trim();
    if (!canPlayNow || !trimmed) return;
    if (onSendMove({ type: 'play_word', word: trimmed } satisfies WordChainMove)) {
      setWordInput('');
    }
  };

  const handleHint = () => {
    if (!suggestedWord) return;
    setWordInput(suggestedWord);
  };

  const lastWord = v.usedWords[v.usedWords.length - 1] ?? v.seedWord;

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
        padding: '0.2rem',
        boxSizing: 'border-box',
      }}
    >
      {/* Top Status + Required Letter Hero */}
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.4rem',
          padding: '0.5rem 0.6rem',
          borderRadius: '10px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', minWidth: 0 }}>
            <div
              data-testid="wc-required-letter"
              aria-label={`Required starting letter ${v.requiredLetter}`}
              style={{
                width: '2.75rem',
                height: '2.75rem',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.5rem',
                fontWeight: 900,
                background: 'var(--accent-primary)',
                color: '#ffffff',
                flexShrink: 0,
                boxShadow: '0 2px 10px rgba(0,0,0,0.24)',
              }}
            >
              {v.requiredLetter}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-primary)' }}>
                {v.done
                  ? 'Match Complete'
                  : isMyTurn
                    ? `Your turn! Start with "${v.requiredLetter}"`
                    : `${playerLabel(lobby, v.currentPlayerId)} is thinking...`}
              </span>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                Last word: <strong>{lastWord}</strong> · Turn {v.turnsPlayed}/{v.maxTurns}
              </span>
            </div>
          </div>
        </div>

        {/* Player Lives & Scores */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
          {v.players.map((p) => {
            const lifeCount = v.lives[p] ?? 0;
            const active = !v.done && v.currentPlayerId === p;
            const isWinner = v.winnerIds?.includes(p) ?? false;
            return (
              <div
                key={p}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.2rem 0.5rem',
                  borderRadius: '999px',
                  fontSize: 'var(--text-xs)',
                  fontWeight: active || isWinner ? 700 : 500,
                  background: isWinner
                    ? 'rgba(16,185,129,0.2)'
                    : active
                      ? 'rgba(59,130,246,0.18)'
                      : 'var(--bg-elevated)',
                  border: `1px solid ${
                    isWinner ? '#10b981' : active ? 'var(--accent-primary)' : 'var(--border-subtle)'
                  }`,
                  opacity: lifeCount <= 0 ? 0.65 : 1,
                }}
              >
                <span>{playerLabel(lobby, p)}</span>
                <span aria-label={`${lifeCount} lives`} style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                  {lifeCount > 0 ? (
                    Array.from({ length: WORD_CHAIN_STARTING_LIVES }, (_, idx) => (
                      <UiIcon key={idx} name={idx < lifeCount ? 'heart' : 'heart_off'} size={11} />
                    ))
                  ) : (
                    <UiIcon name="skull" size={12} />
                  )}
                </span>
                <span style={{ color: 'var(--text-secondary)' }}>{v.scores[p] ?? 0} pts</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Scrollable Chain History */}
      <div
        style={{
          flex: '1 1 auto',
          minHeight: 60,
          overflowY: 'auto',
          padding: '0.55rem',
          borderRadius: '10px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.4rem',
        }}
      >
        <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--text-secondary)' }}>
          Word Chain ({v.usedWords.length} word{v.usedWords.length === 1 ? '' : 's'})
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
          {v.history.map((entry, idx) => {
            if (entry.action === 'seed' || entry.action === 'play') {
              return (
                <span
                  key={`${idx}-${entry.word ?? 'w'}`}
                  style={{
                    padding: '0.22rem 0.5rem',
                    borderRadius: '8px',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 700,
                    background: entry.action === 'seed' ? 'rgba(168,85,247,0.18)' : 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {entry.word}
                  {entry.action === 'play' ? (
                    <span style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>
                      {' '}
                      ({playerLabel(lobby, entry.player)})
                    </span>
                  ) : null}
                </span>
              );
            }
            return (
              <span
                key={`${idx}-miss-${entry.player}`}
                style={{
                  padding: '0.22rem 0.5rem',
                  borderRadius: '8px',
                  fontSize: 'var(--text-xs)',
                  background: 'rgba(239,68,68,0.14)',
                  border: '1px solid rgba(239,68,68,0.35)',
                  color: '#ef4444',
                }}
              >
                {playerLabel(lobby, entry.player)} {entry.action === 'timeout' ? 'timed out' : 'passed'} (-1 life)
              </span>
            );
          })}
        </div>
      </div>

      {/* Controls */}
      <div
        style={{
          flexShrink: 0,
          padding: '0.45rem 0.55rem',
          borderRadius: '10px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.4rem',
        }}
      >
        {!v.done ? (
          <form
            onSubmit={handleSubmit}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <input
              type="text"
              className="input"
              data-testid="wc-input"
              value={wordInput}
              disabled={!canPlayNow}
              placeholder={
                isMyTurn
                  ? `Word starting with ${v.requiredLetter}...`
                  : `Waiting for ${playerLabel(lobby, v.currentPlayerId)}...`
              }
              onChange={(e) => {
                const tgt = e.target as unknown as { value?: string };
                setWordInput(tgt.value ?? '');
              }}
              style={{ flex: '1 1 140px', minWidth: 0 }}
            />
            <button
              type="submit"
              className="btn-primary btn-compact"
              data-action="wc-submit"
              disabled={!canPlayNow || wordInput.trim().length < 2}
            >
              Submit Word
            </button>
            <button
              type="button"
              className="btn-compact"
              data-action="wc-hint"
              disabled={!canPlayNow || !suggestedWord}
              onClick={handleHint}
            >
              Hint Word
            </button>
            <button
              type="button"
              className="btn-danger btn-compact"
              data-action="wc-pass"
              disabled={!canPlayNow}
              onClick={() => onSendMove({ type: 'pass_turn' } satisfies WordChainMove)}
            >
              Pass (-1 life)
            </button>
          </form>
        ) : (
          <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--accent-primary)' }}>
            {v.winnerIds && v.winnerIds.length > 0
              ? `Winner${v.winnerIds.length > 1 ? 's' : ''}: ${v.winnerIds
                  .map((id) => playerLabel(lobby, id))
                  .join(', ')}`
              : 'Match Complete!'}
          </div>
        )}
      </div>
    </div>
  );
}

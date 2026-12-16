import React, { useState } from 'react';
import { normalizeWord, type WordleLetterState } from '@ngl/engines';
import type { GameViewProps } from '../viewTypes';
import { formatOutcomeWithNames, playerLabel } from '../shared/ScorePodium';
import {
  WORDLE_MAX_GUESSES,
  WORDLE_VALID_GUESSES,
  WORDLE_WORD_LENGTH,
  type WordleMove,
  type WordleViewState,
} from './rules';

const KB_ROWS: readonly (readonly string[])[] = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
];

function tileColors(state: WordleLetterState | undefined): {
  fill: string;
  stroke: string;
  text: string;
} {
  switch (state) {
    case 'green':
      return { fill: '#16a34a', stroke: '#22c55e', text: '#ffffff' };
    case 'yellow':
      return { fill: '#ca8a04', stroke: '#eab308', text: '#ffffff' };
    case 'grey':
      return { fill: '#334155', stroke: '#475569', text: '#cbd5e1' };
    default:
      return { fill: '#1e293b', stroke: '#475569', text: '#f8fafc' };
  }
}

function miniTileColor(state: WordleLetterState): string {
  switch (state) {
    case 'green':
      return '#22c55e';
    case 'yellow':
      return '#eab308';
    case 'grey':
      return '#475569';
  }
}

export function WordleView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as WordleViewState;
  const [draft, setDraft] = useState('');

  const normalizedDraft = normalizeWord(draft).slice(0, WORDLE_WORD_LENGTH);
  const canGuess = !v.done && v.myStatus === 'playing' && canAct && !movePending;
  const isLengthValid = normalizedDraft.length === WORDLE_WORD_LENGTH;
  const isWordKnown = isLengthValid && WORDLE_VALID_GUESSES.has(normalizedDraft);
  const canSubmit = canGuess && isWordKnown;

  const submitGuess = () => {
    if (!canSubmit) return;
    if (onSendMove({ type: 'submit_guess', word: normalizedDraft } satisfies WordleMove)) {
      setDraft('');
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitGuess();
  };

  const handleSvgKey = (key: string) => {
    if (!canGuess) return;
    if (key === 'ENTER') {
      submitGuess();
      return;
    }
    if (key === 'BACK') {
      setDraft((prev) => normalizeWord(prev).slice(0, -1));
      return;
    }
    setDraft((prev) => {
      const clean = normalizeWord(prev);
      if (clean.length >= WORDLE_WORD_LENGTH) return clean;
      return `${clean}${key}`;
    });
  };

  const activeRowIndex = v.myGuesses.length;
  const statusHeadline = v.done
    ? `Word: ${v.secretWord ?? '-----'}`
    : v.myStatus === 'won'
      ? `Solved in ${v.myGuesses.length}/${WORDLE_MAX_GUESSES}!`
      : v.myStatus === 'lost'
        ? 'Out of tries — waiting for others'
        : v.myStatus === 'spectator'
          ? 'Spectating live Wordle'
          : `Guess ${Math.min(v.myGuesses.length + 1, WORDLE_MAX_GUESSES)}/${WORDLE_MAX_GUESSES}`;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.35rem',
        overflow: 'hidden',
        padding: '0.15rem',
        boxSizing: 'border-box',
      }}
    >
      {/* Top Status & Rival Progress Grids */}
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.25rem',
          padding: '0.35rem 0.5rem',
          borderRadius: '8px',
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
            gap: '0.35rem',
            fontSize: 'var(--text-sm)',
            fontWeight: 700,
            color: v.done || v.myStatus === 'won' ? 'var(--accent-ok)' : 'var(--text-primary)',
          }}
        >
          <span data-testid="wd-status">{statusHeadline}</span>
          <span style={{ fontSize: 'var(--text-xs)', fontWeight: 500, color: 'var(--text-secondary)' }}>
            {formatOutcomeWithNames(lobby, v.lastAction)}
          </span>
        </div>

        {/* Player Progress Mini-Grids (colors only, zero leaked letters) */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
          {v.players.map((p) => {
            const summary = v.playerSummaries[p];
            if (!summary) return null;
            const isSelf = p === userId;
            const isWinner = v.winnerIds?.includes(p) ?? false;
            const badgeText =
              summary.status === 'won'
                ? `${summary.guessesUsed}/6`
                : summary.status === 'lost'
                  ? 'X/6'
                  : `${summary.guessesUsed}/6`;

            return (
              <div
                key={p}
                data-testid={`wd-player-${p}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.2rem 0.4rem',
                  borderRadius: '6px',
                  background: isWinner
                    ? 'rgba(46, 204, 113, 0.16)'
                    : isSelf
                      ? 'rgba(224, 159, 62, 0.15)'
                      : 'var(--bg-elevated)',
                  border: isWinner
                    ? '1px solid var(--accent-ok)'
                    : isSelf
                      ? '1px solid var(--accent-primary)'
                      : '1px solid var(--border-subtle)',
                  fontSize: 'var(--text-xs)',
                }}
              >
                <span style={{ fontWeight: isSelf ? 700 : 600, color: 'var(--text-primary)' }}>
                  {playerLabel(lobby, p)}
                </span>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {badgeText}
                  {v.done ? ` · ${summary.score}pt` : ''}
                </span>
                {summary.evals.length > 0 && (
                  <div
                    aria-hidden="true"
                    style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}
                  >
                    {summary.evals.map((rowEval, rIdx) => (
                      <div key={rIdx} style={{ display: 'flex', gap: '1px' }}>
                        {rowEval.map((tile, cIdx) => (
                          <span
                            key={cIdx}
                            style={{
                              width: 5,
                              height: 5,
                              borderRadius: '1px',
                              background: miniTileColor(tile),
                              display: 'inline-block',
                            }}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main 6x5 SVG Board */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 80 }}>
        <svg viewBox="0 0 260 220" role="img" aria-label="Wordle 6 by 5 board">
          <rect
            x="4"
            y="2"
            width="252"
            height="216"
            rx="10"
            fill="#0f172a"
            stroke="#334155"
            strokeWidth="1.5"
          />
          {Array.from({ length: WORDLE_MAX_GUESSES }, (_, rowIdx) => {
            const guessEntry = v.myGuesses[rowIdx];
            const isCurrentDraftRow =
              !v.done && v.myStatus === 'playing' && rowIdx === activeRowIndex;
            const y = 10 + rowIdx * 34;

            return Array.from({ length: WORDLE_WORD_LENGTH }, (_, colIdx) => {
              const x = 36 + colIdx * 38;
              const letter = guessEntry
                ? guessEntry.word[colIdx] ?? ''
                : isCurrentDraftRow
                  ? normalizedDraft[colIdx] ?? ''
                  : '';
              const evalState = guessEntry ? guessEntry.eval[colIdx] : undefined;
              const colors = guessEntry
                ? tileColors(evalState)
                : isCurrentDraftRow && letter
                  ? { fill: '#1e293b', stroke: '#94a3b8', text: '#f8fafc' }
                  : { fill: '#0b1220', stroke: '#334155', text: '#f8fafc' };

              return (
                <g key={`${rowIdx}-${colIdx}`}>
                  <rect
                    x={x}
                    y={y}
                    width="33"
                    height="30"
                    rx="5"
                    fill={colors.fill}
                    stroke={colors.stroke}
                    strokeWidth="1.6"
                  />
                  {letter && (
                    <text
                      x={x + 16.5}
                      y={y + 20.5}
                      textAnchor="middle"
                      fill={colors.text}
                      fontSize="16"
                      fontWeight="800"
                      fontFamily="system-ui, -apple-system, sans-serif"
                    >
                      {letter}
                    </text>
                  )}
                </g>
              );
            });
          })}
        </svg>
      </div>

      {/* Scrollable Input & SVG Keyboard Drawer */}
      <div
        style={{
          maxHeight: '46%',
          overflowY: 'auto',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.35rem',
          padding: '0.35rem 0.45rem',
          borderRadius: '8px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {!v.done && v.myStatus === 'playing' && (
          <>
            <form
              onSubmit={handleFormSubmit}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <input
                type="text"
                className="input"
                data-testid="wd-input"
                aria-label="5-letter guess"
                maxLength={WORDLE_WORD_LENGTH}
                value={normalizedDraft}
                disabled={!canGuess}
                placeholder="5-letter word..."
                onChange={(e) => {
                  const tgt = e.target as unknown as { value?: string };
                  setDraft(normalizeWord(tgt.value ?? '').slice(0, WORDLE_WORD_LENGTH));
                }}
                style={{
                  flex: '1 1 auto',
                  minWidth: 0,
                  textTransform: 'uppercase',
                  letterSpacing: '0.16em',
                  fontWeight: 800,
                }}
              />
              <button
                type="submit"
                data-action="wd-submit"
                className="btn-primary btn-compact"
                disabled={!canSubmit}
              >
                Guess
              </button>
            </form>

            {isLengthValid && !isWordKnown && (
              <div
                data-testid="wd-validation-hint"
                style={{ fontSize: 'var(--text-xs)', color: 'var(--accent-warn)' }}
              >
                &ldquo;{normalizedDraft}&rdquo; is not in the 5-letter English word list.
              </div>
            )}

            {/* Interactive SVG QWERTY Keyboard (no role="button" so 44px CSS rule stays on HTML buttons) */}
            <svg
              viewBox="0 0 300 84"
              aria-label="Wordle Letter Keyboard"
              style={{
                width: '100%',
                maxWidth: 360,
                height: 'auto',
                display: 'block',
                margin: '0 auto',
                userSelect: 'none',
              }}
            >
              {KB_ROWS.map((rowKeys, rowIdx) => {
                const y = 2 + rowIdx * 27;
                const keyGap = 3;
                const keyWidths = rowKeys.map((k) => (k === 'ENTER' || k === 'BACK' ? 37 : 26));
                const totalRowWidth =
                  keyWidths.reduce((acc, w) => acc + w, 0) + (rowKeys.length - 1) * keyGap;
                let cursorX = (300 - totalRowWidth) / 2;

                return rowKeys.map((key, idx) => {
                  const w = keyWidths[idx]!;
                  const x = cursorX;
                  cursorX += w + keyGap;
                  const letterState =
                    key.length === 1 ? v.myKeyboard[key] : undefined;
                  const colors =
                    key === 'ENTER'
                      ? {
                          fill: canSubmit ? '#16a34a' : '#263147',
                          stroke: canSubmit ? '#22c55e' : '#475569',
                          text: '#f8fafc',
                        }
                      : key === 'BACK'
                        ? { fill: '#263147', stroke: '#475569', text: '#f8fafc' }
                        : tileColors(letterState);
                  const label = key === 'ENTER' ? 'GO' : key === 'BACK' ? 'DEL' : key;

                  return (
                    <g
                      key={key}
                      onClick={() => handleSvgKey(key)}
                      style={{ cursor: canGuess ? 'pointer' : 'default' }}
                    >
                      <rect
                        x={x}
                        y={y}
                        width={w}
                        height="23"
                        rx="4"
                        fill={colors.fill}
                        stroke={colors.stroke}
                        strokeWidth="1"
                      />
                      <text
                        x={x + w / 2}
                        y={y + 15}
                        textAnchor="middle"
                        fill={colors.text}
                        fontSize={key.length > 1 ? '9' : '11'}
                        fontWeight="800"
                        fontFamily="system-ui, -apple-system, sans-serif"
                      >
                        {label}
                      </text>
                    </g>
                  );
                });
              })}
            </svg>
          </>
        )}

        {!v.done && v.myStatus !== 'playing' && (
          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', padding: '0.2rem 0' }}>
            {v.myStatus === 'won'
              ? `You solved it in ${v.myGuesses.length}/${WORDLE_MAX_GUESSES} guesses! Waiting for other players to finish.`
              : v.myStatus === 'lost'
                ? 'You used all 6 guesses. Waiting for other players to finish.'
                : 'Watching match in progress.'}
          </div>
        )}

        {v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--accent-primary)' }}>
              Secret Word: {v.secretWord}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', fontSize: 'var(--text-xs)' }}>
              {v.players.map((p) => {
                const s = v.playerSummaries[p];
                if (!s) return null;
                const isWinner = v.winnerIds?.includes(p) ?? false;
                return (
                  <span
                    key={p}
                    style={{
                      padding: '0.15rem 0.45rem',
                      borderRadius: '6px',
                      background: isWinner ? 'rgba(46, 204, 113, 0.16)' : 'var(--bg-elevated)',
                      border: isWinner ? '1px solid var(--accent-ok)' : '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {playerLabel(lobby, p)}: {s.status === 'won' ? `${s.guessesUsed}/6` : 'X/6'} ({s.score} pts)
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

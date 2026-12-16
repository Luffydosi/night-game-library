import React, { useEffect, useState } from 'react';
import type { GameViewProps } from '../views';
import { formatOutcomeWithNames, playerLabel } from '../shared/ScorePodium';
import { HANGMAN_ALPHABET, type HangmanMove, type HangmanViewState } from './rules';

function renderGallowsFigure(wrongGuesses: number, isLost: boolean): React.ReactNode {
  const strokeColor = isLost ? '#dc2626' : '#0f172a';
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* Gallows Frame */}
      <line x1="16" y1="114" x2="94" y2="114" stroke="#475569" strokeWidth="4" />
      <line x1="34" y1="114" x2="34" y2="16" stroke="#475569" strokeWidth="4" />
      <line x1="34" y1="16" x2="82" y2="16" stroke="#475569" strokeWidth="4" />
      <line x1="34" y1="34" x2="52" y2="16" stroke="#475569" strokeWidth="3" />
      <line x1="82" y1="16" x2="82" y2="29" stroke="#78350f" strokeWidth="2.5" />

      {/* 1: Head */}
      {wrongGuesses >= 1 && (
        <circle
          cx="82"
          cy="39"
          r="10"
          fill="#fef3c7"
          stroke={strokeColor}
          strokeWidth="2.5"
        />
      )}
      {isLost && wrongGuesses >= 1 && (
        <g stroke="#dc2626" strokeWidth="1.5">
          <line x1="77" y1="36" x2="80" y2="39" />
          <line x1="80" y1="36" x2="77" y2="39" />
          <line x1="84" y1="36" x2="87" y2="39" />
          <line x1="87" y1="36" x2="84" y2="39" />
        </g>
      )}
      {/* 2: Torso */}
      {wrongGuesses >= 2 && (
        <line x1="82" y1="49" x2="82" y2="79" stroke={strokeColor} strokeWidth="2.5" />
      )}
      {/* 3: Left Arm */}
      {wrongGuesses >= 3 && (
        <line x1="82" y1="56" x2="66" y2="69" stroke={strokeColor} strokeWidth="2.5" />
      )}
      {/* 4: Right Arm */}
      {wrongGuesses >= 4 && (
        <line x1="82" y1="56" x2="98" y2="69" stroke={strokeColor} strokeWidth="2.5" />
      )}
      {/* 5: Left Leg */}
      {wrongGuesses >= 5 && (
        <line x1="82" y1="79" x2="68" y2="99" stroke={strokeColor} strokeWidth="2.5" />
      )}
      {/* 6: Right Leg */}
      {wrongGuesses >= 6 && (
        <line x1="82" y1="79" x2="96" y2="99" stroke={strokeColor} strokeWidth="2.5" />
      )}
    </g>
  );
}

function renderMaskedWordTiles(
  displayWord: string | null,
  isSolved: boolean,
  isLost: boolean
): React.ReactNode {
  if (!displayWord) {
    return (
      <text
        x="120"
        y="144"
        textAnchor="middle"
        fontSize="12"
        fontWeight="600"
        fill="#64748b"
      >
        Waiting for Word Setter...
      </text>
    );
  }
  const letters = Array.from(displayWord);
  const count = Math.max(1, letters.length);
  const pitch = Math.min(22, 216 / count);
  const slotW = Math.max(11, pitch - 3);
  const startX = 120 - (count * pitch) / 2 + pitch / 2;
  const fontSize = count > 9 ? 12 : count > 6 ? 14 : 16;
  const fill = isSolved ? '#15803d' : isLost ? '#b91c1c' : '#0f172a';
  const lineColor = isSolved ? '#16a34a' : isLost ? '#dc2626' : '#334155';

  return (
    <g>
      {letters.map((ch, idx) => {
        const cx = startX + idx * pitch;
        const shown = ch !== '_';
        return (
          <g key={`${idx}-${ch}`}>
            <line
              x1={cx - slotW / 2}
              y1="149"
              x2={cx + slotW / 2}
              y2="149"
              stroke={lineColor}
              strokeWidth="2"
              strokeLinecap="round"
            />
            {shown && (
              <text
                x={cx}
                y="144"
                textAnchor="middle"
                fontSize={fontSize}
                fontWeight="800"
                fill={fill}
              >
                {ch}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

export function HangmanView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as HangmanViewState;
  const [wordInput, setWordInput] = useState('');
  const [guessWordInput, setGuessWordInput] = useState('');

  useEffect(() => {
    setWordInput('');
    setGuessWordInput('');
  }, [v.round, v.phase]);

  const isPlayer = v.players.includes(userId);
  const isSetter = userId === v.setterId;
  const setterName = playerLabel(lobby, v.setterId);
  const scoreSummary = v.players
    .map((p) => `${playerLabel(lobby, p)}: ${v.scores[p] ?? 0}`)
    .join(' · ');

  const isRevealOrDone = v.phase === 'reveal' || v.done || v.phase === 'finished';
  const isSolved = v.roundOutcome === 'solved';
  const isLost = v.roundOutcome === 'failed' || v.wrongGuesses >= v.maxWrong;

  const displayWord =
    isRevealOrDone && v.secretWord
      ? v.secretWord
      : isSetter && v.secretWord
        ? v.secretWord
        : v.maskedWord;

  const cleanSetWord = wordInput.trim().replace(/[^A-Za-z]/g, '');
  const canSubmitSetWord =
    canAct &&
    !movePending &&
    isSetter &&
    v.phase === 'set_word' &&
    /^[A-Za-z]{3,12}$/.test(wordInput.trim());

  const canGuessNow = canAct && !movePending && v.phase === 'guessing' && isPlayer && !isSetter;
  const canSubmitSolve =
    canGuessNow && /^[A-Za-z]{3,12}$/.test(guessWordInput.trim());

  const handleSetWordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitSetWord) return;
    if (onSendMove({ type: 'set_word', word: cleanSetWord } satisfies HangmanMove)) {
      setWordInput('');
    }
  };

  const handleSolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitSolve) return;
    if (
      onSendMove({
        type: 'guess_word',
        word: guessWordInput.trim(),
      } satisfies HangmanMove)
    ) {
      setGuessWordInput('');
    }
  };

  const actionNote = formatOutcomeWithNames(lobby, v.lastAction) ?? v.lastAction;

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
      }}
    >
      {/* Top Status Bar */}
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.2rem',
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
            fontSize: 'var(--text-xs)',
            color: 'var(--text-secondary)',
          }}
        >
          <span>
            Round {v.round}/{v.maxRounds} · Setter: <strong>{setterName}</strong>
          </span>
          <span style={{ fontWeight: 600 }}>{scoreSummary}</span>
        </div>
        <div
          data-testid="hangman-status"
          style={{
            fontSize: 'var(--text-xs)',
            fontWeight: 700,
            color: isSolved ? '#34d399' : isLost ? '#f87171' : 'var(--accent-primary)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {actionNote}
        </div>
      </div>

      {/* Classic Gallows + Masked Word SVG Board */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 90 }}>
        <svg
          viewBox="0 0 240 160"
          role="img"
          aria-label="Hangman Gallows Board"
          style={{
            background: '#ffffff',
            borderRadius: '10px',
            border: '2px solid var(--border-strong)',
            userSelect: 'none',
          }}
        >
          <rect x="0" y="0" width="240" height="160" rx="8" fill="#ffffff" />
          {renderGallowsFigure(v.wrongGuesses, isLost)}

          {/* Right-side status panel */}
          <rect
            x="110"
            y="16"
            width="118"
            height="96"
            rx="8"
            fill="#f8fafc"
            stroke="#e2e8f0"
            strokeWidth="1.5"
          />
          <text
            x="169"
            y="34"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="#475569"
          >
            {v.phase === 'set_word'
              ? 'SET SECRET WORD'
              : isSolved
                ? 'WORD SOLVED!'
                : isLost
                  ? 'OUT OF GUESSES'
                  : `${v.wordLength ?? 0}-LETTER WORD`}
          </text>

          {/* 6-mistake indicator dots */}
          <text
            x="169"
            y="53"
            textAnchor="middle"
            fontSize="11"
            fontWeight="800"
            fill={isLost ? '#dc2626' : '#0f172a'}
          >
            Mistakes: {v.wrongGuesses}/{v.maxWrong}
          </text>
          {Array.from({ length: v.maxWrong }, (_, i) => {
            const used = i < v.wrongGuesses;
            return (
              <circle
                key={i}
                cx={134 + i * 14}
                cy="68"
                r="4.5"
                fill={used ? '#ef4444' : '#e2e8f0'}
                stroke={used ? '#b91c1c' : '#cbd5e1'}
                strokeWidth="1"
              />
            );
          })}

          <text
            x="169"
            y="90"
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="600"
            fill="#64748b"
          >
            {isSetter && v.phase === 'guessing'
              ? 'Setter View (Secret)'
              : isRevealOrDone
                ? 'Round Complete'
                : v.phase === 'set_word'
                  ? '3–12 A–Z Letters'
                  : `${v.guessedLetters.length} guessed`}
          </text>

          {renderMaskedWordTiles(displayWord, isSolved, isLost)}
        </svg>
      </div>

      {/* Scrollable Control Drawer */}
      <div
        style={{
          maxHeight: '46%',
          overflowY: 'auto',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.4rem',
          padding: '0.35rem 0.4rem',
          borderRadius: '8px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {v.phase === 'set_word' && !v.done && (
          <>
            {isSetter ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <form
                  onSubmit={handleSetWordSubmit}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}
                >
                  <input
                    type="text"
                    className="input"
                    data-word-input="1"
                    value={wordInput}
                    maxLength={12}
                    disabled={!canAct || movePending}
                    placeholder="Secret word (3–12 A–Z)"
                    onChange={(e) => {
                      const tgt = e.target as unknown as { value?: string };
                      setWordInput(tgt.value ?? '');
                    }}
                    style={{ flex: '1 1 130px', minWidth: 0 }}
                  />
                  <button
                    type="submit"
                    data-action="hm-set"
                    className="btn-primary btn-compact"
                    disabled={!canSubmitSetWord}
                    style={{ minWidth: 44, minHeight: 44 }}
                  >
                    Set Word
                  </button>
                  <button
                    type="button"
                    data-action="hm-random"
                    className="btn-teal btn-compact"
                    disabled={!canAct || movePending}
                    onClick={() =>
                      onSendMove({ type: 'set_random_word' } satisfies HangmanMove)
                    }
                    style={{ minWidth: 44, minHeight: 44 }}
                  >
                    Random Word
                  </button>
                </form>
              </div>
            ) : (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', padding: '0.25rem 0' }}>
                Waiting for {setterName} to choose a secret word...
              </div>
            )}
          </>
        )}

        {v.phase === 'guessing' && !v.done && (
          <>
            {isPlayer && !isSetter ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.25rem',
                    justifyContent: 'center',
                  }}
                >
                  {HANGMAN_ALPHABET.map((ch) => {
                    const already = v.guessedLetters.includes(ch);
                    const hit = already && (v.maskedWord ?? '').includes(ch);
                    const className = hit
                      ? 'btn-teal btn-compact'
                      : already
                        ? 'btn-danger btn-compact'
                        : 'btn-compact';
                    return (
                      <button
                        key={ch}
                        type="button"
                        data-letter={ch}
                        className={className}
                        disabled={!canGuessNow || already}
                        onClick={() =>
                          onSendMove({
                            type: 'guess_letter',
                            letter: ch,
                          } satisfies HangmanMove)
                        }
                        style={{
                          minWidth: 44,
                          minHeight: 44,
                          padding: '0.25rem',
                          fontWeight: 700,
                        }}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleSolveSubmit}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                >
                  <input
                    type="text"
                    className="input"
                    data-guess-input="1"
                    value={guessWordInput}
                    maxLength={12}
                    disabled={!canGuessNow}
                    placeholder="Guess full word..."
                    onChange={(e) => {
                      const tgt = e.target as unknown as { value?: string };
                      setGuessWordInput(tgt.value ?? '');
                    }}
                    style={{ flex: '1 1 auto', minWidth: 0 }}
                  />
                  <button
                    type="submit"
                    data-action="hm-solve"
                    className="btn-primary btn-compact"
                    disabled={!canSubmitSolve}
                    style={{ minWidth: 44, minHeight: 44 }}
                  >
                    Solve
                  </button>
                </form>
              </>
            ) : isSetter ? (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', padding: '0.25rem 0' }}>
                Your secret word is <strong>{v.secretWord ?? ''}</strong>. Guessers have{' '}
                {v.maxWrong - v.wrongGuesses} mistake(s) remaining.
              </div>
            ) : (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', padding: '0.25rem 0' }}>
                Spectating — {v.wordLength ?? 0}-letter word ({v.wrongGuesses}/{v.maxWrong} mistakes).
              </div>
            )}
          </>
        )}

        {v.phase === 'reveal' && !v.done && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.4rem',
            }}
          >
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              Word: <strong>{v.secretWord ?? ''}</strong>
              {v.roundWinnerId
                ? ` · ${playerLabel(lobby, v.roundWinnerId)} solved (+3 pts, setter +1)`
                : ` · ${setterName} wins the round (+3 pts)`}
            </span>
            <button
              type="button"
              data-action="hm-next"
              className="btn-primary btn-compact"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'next_round' } satisfies HangmanMove)}
              style={{ minWidth: 44, minHeight: 44 }}
            >
              Next Round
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

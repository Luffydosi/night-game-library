import React, { useEffect, useState } from 'react';
import type { GameViewProps } from '../views';
import { formatOutcomeWithNames, playerLabel } from '../shared/ScorePodium';
import {
  HANGMAN_DUEL_ALPHABET,
  HANGMAN_DUEL_MAX_WRONG,
  type HangmanDuelMove,
  type HangmanDuelViewState,
} from './rules';

function renderDuelGallows(wrongGuesses: number, isLost: boolean): React.ReactNode {
  const strokeColor = isLost ? '#dc2626' : '#0f172a';
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <line x1="14" y1="114" x2="92" y2="114" stroke="#475569" strokeWidth="4" />
      <line x1="32" y1="114" x2="32" y2="16" stroke="#475569" strokeWidth="4" />
      <line x1="32" y1="16" x2="78" y2="16" stroke="#475569" strokeWidth="4" />
      <line x1="32" y1="34" x2="50" y2="16" stroke="#475569" strokeWidth="3" />
      <line x1="78" y1="16" x2="78" y2="29" stroke="#78350f" strokeWidth="2.5" />

      {wrongGuesses >= 1 && (
        <circle
          cx="78"
          cy="39"
          r="10"
          fill="#fef3c7"
          stroke={strokeColor}
          strokeWidth="2.5"
        />
      )}
      {isLost && wrongGuesses >= 1 && (
        <g stroke="#dc2626" strokeWidth="1.5">
          <line x1="73" y1="36" x2="76" y2="39" />
          <line x1="76" y1="36" x2="73" y2="39" />
          <line x1="80" y1="36" x2="83" y2="39" />
          <line x1="83" y1="36" x2="80" y2="39" />
        </g>
      )}
      {wrongGuesses >= 2 && (
        <line x1="78" y1="49" x2="78" y2="79" stroke={strokeColor} strokeWidth="2.5" />
      )}
      {wrongGuesses >= 3 && (
        <line x1="78" y1="56" x2="62" y2="69" stroke={strokeColor} strokeWidth="2.5" />
      )}
      {wrongGuesses >= 4 && (
        <line x1="78" y1="56" x2="94" y2="69" stroke={strokeColor} strokeWidth="2.5" />
      )}
      {wrongGuesses >= 5 && (
        <line x1="78" y1="79" x2="64" y2="99" stroke={strokeColor} strokeWidth="2.5" />
      )}
      {wrongGuesses >= 6 && (
        <line x1="78" y1="79" x2="92" y2="99" stroke={strokeColor} strokeWidth="2.5" />
      )}
    </g>
  );
}

function renderDuelWordBlanks(
  displayWord: string | null,
  wordLength: number,
  isSolved: boolean,
  isLost: boolean
): React.ReactNode {
  const letters = displayWord
    ? Array.from(displayWord)
    : Array.from({ length: wordLength }, () => '_');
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

export function HangmanDuelView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as HangmanDuelViewState;
  const [guessWordInput, setGuessWordInput] = useState('');

  useEffect(() => {
    setGuessWordInput('');
  }, [v.round, v.phase]);

  const myBoard = v.myBoard;
  const myStatus = myBoard?.status ?? 'playing';
  const myWrong = myBoard?.wrongGuesses ?? 0;
  const myMaxWrong = myBoard?.maxWrong ?? HANGMAN_DUEL_MAX_WRONG;

  const isRevealOrDone = v.phase === 'reveal' || v.done || v.phase === 'finished';
  const isSolved = myStatus === 'won' || (isRevealOrDone && v.roundWinnerId === userId);
  const isLost = myStatus === 'lost' || (isRevealOrDone && v.roundOutcome === 'all_lost');

  const displayWord =
    isRevealOrDone && v.secretWord
      ? v.secretWord
      : myBoard
        ? myBoard.maskedWord
        : null;

  const scoreSummary = v.players
    .map((p) => `${playerLabel(lobby, p)}: ${v.scores[p] ?? 0}`)
    .join(' · ');

  const canGuessNow =
    canAct &&
    !movePending &&
    v.phase === 'guessing' &&
    !v.done &&
    myBoard !== null &&
    myBoard.status === 'playing';

  const canSubmitSolve =
    canGuessNow && /^[A-Za-z]{3,12}$/.test(guessWordInput.trim());

  const handleSolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitSolve) return;
    if (
      onSendMove({
        type: 'guess_word',
        word: guessWordInput.trim(),
      } satisfies HangmanDuelMove)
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
            Duel Round {v.round}/{v.maxRounds} · <strong>{v.wordLength} letters</strong>
          </span>
          <span style={{ fontWeight: 600 }}>{scoreSummary}</span>
        </div>
        <div
          data-testid="hangman-duel-status"
          style={{
            fontSize: 'var(--text-xs)',
            fontWeight: 700,
            color:
              v.roundOutcome === 'solved'
                ? '#34d399'
                : v.roundOutcome === 'all_lost'
                  ? '#f87171'
                  : 'var(--accent-primary)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {actionNote}
        </div>
      </div>

      {/* Gallows + Rival Progress Bars SVG Board */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 90 }}>
        <svg
          viewBox="0 0 240 160"
          role="img"
          aria-label="Hangman Duel Board"
          style={{
            background: '#ffffff',
            borderRadius: '10px',
            border: '2px solid var(--border-strong)',
            userSelect: 'none',
          }}
        >
          <rect x="0" y="0" width="240" height="160" rx="8" fill="#ffffff" />
          {renderDuelGallows(myWrong, myStatus === 'lost')}

          {/* Rival & Self Progress Panel */}
          <rect
            x="104"
            y="10"
            width="128"
            height="108"
            rx="8"
            fill="#f8fafc"
            stroke="#e2e8f0"
            strokeWidth="1.5"
          />
          <text
            x="112"
            y="23"
            fontSize="8.5"
            fontWeight="700"
            fill="#475569"
          >
            DUEL PROGRESS ({myWrong}/{myMaxWrong} wrong)
          </text>

          {v.progress.map((p, idx) => {
            const rowY = 30 + idx * 17;
            const label = playerLabel(lobby, p.playerId).slice(0, 8);
            const ratio =
              p.maskedLength > 0
                ? Math.min(1, p.revealedCount / p.maskedLength)
                : 0;
            const barWidth = 52;
            const barColor =
              p.status === 'won'
                ? '#16a34a'
                : p.status === 'lost'
                  ? '#dc2626'
                  : p.playerId === userId
                    ? '#2563eb'
                    : '#0d9488';

            return (
              <g key={p.playerId}>
                <text
                  x="111"
                  y={rowY + 9}
                  fontSize="8.5"
                  fontWeight={p.playerId === userId ? '800' : '600'}
                  fill={p.playerId === userId ? '#1e293b' : '#475569'}
                >
                  {label}
                </text>
                <rect
                  x="154"
                  y={rowY + 2}
                  width={barWidth}
                  height="8"
                  rx="4"
                  fill="#e2e8f0"
                />
                {ratio > 0 && (
                  <rect
                    x="154"
                    y={rowY + 2}
                    width={Math.max(4, barWidth * ratio)}
                    height="8"
                    rx="4"
                    fill={barColor}
                  />
                )}
                <text
                  x="227"
                  y={rowY + 9}
                  textAnchor="end"
                  fontSize="8"
                  fontWeight="700"
                  fill={p.status === 'lost' ? '#dc2626' : '#334155'}
                >
                  {p.status === 'won'
                    ? 'WIN'
                    : p.status === 'lost'
                      ? 'OUT'
                      : `${p.wrongGuesses}/${p.maxWrong}`}
                </text>
              </g>
            );
          })}

          {renderDuelWordBlanks(displayWord, v.wordLength, isSolved, isLost)}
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
        {v.phase === 'guessing' && !v.done && (
          <>
            {myBoard === null ? (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', padding: '0.25rem 0' }}>
                Spectating Hangman Duel ({v.wordLength}-letter secret word).
              </div>
            ) : myBoard.status === 'lost' ? (
              <div style={{ fontSize: 'var(--text-xs)', color: '#f87171', fontWeight: 600, padding: '0.25rem 0' }}>
                You hit {myBoard.maxWrong} mistakes and are out this round — waiting for the remaining players.
              </div>
            ) : (
              <>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.25rem',
                    justifyContent: 'center',
                  }}
                >
                  {HANGMAN_DUEL_ALPHABET.map((ch) => {
                    const already = myBoard.guessedLetters.includes(ch);
                    const hit = already && myBoard.maskedWord.includes(ch);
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
                          } satisfies HangmanDuelMove)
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
                    data-action="hmd-solve"
                    className="btn-primary btn-compact"
                    disabled={!canSubmitSolve}
                    style={{ minWidth: 44, minHeight: 44 }}
                  >
                    Solve
                  </button>
                </form>
              </>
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
                ? ` · ${playerLabel(lobby, v.roundWinnerId)} wins!`
                : ' · No one solved it'}
            </span>
            <button
              type="button"
              data-action="hmd-next"
              className="btn-primary btn-compact"
              disabled={!canAct || movePending}
              onClick={() =>
                onSendMove({ type: 'next_round' } satisfies HangmanDuelMove)
              }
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

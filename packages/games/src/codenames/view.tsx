import React, { useState } from 'react';
import { normalizeWord } from '@ngl/engines';
import type { GameViewProps } from '../views';
import { formatOutcomeWithNames, playerLabel } from '../shared/ScorePodium';
import type {
  CodenamesCardView,
  CodenamesMove,
  CodenamesViewState,
} from './rules';

const BOARD_W = 400;
const BOARD_H = 260;
const PAD_X = 5;
const PAD_Y = 5;
const GAP_X = 5;
const GAP_Y = 5;
const TILE_W = 74;
const TILE_H = 46;

function wordFontSize(word: string): number {
  if (word.length >= 11) return 8;
  if (word.length >= 9) return 9;
  if (word.length >= 7) return 10;
  return 11;
}

function getClassicCardPalette(card: CodenamesCardView): {
  fill: string;
  stroke: string;
  strokeWidth: number;
  text: string;
  badgeFill: string | null;
  badgeText: string | null;
} {
  if (card.revealed) {
    switch (card.color) {
      case 'red':
        return {
          fill: '#dc2626',
          stroke: '#991b1b',
          strokeWidth: 1.5,
          text: '#ffffff',
          badgeFill: '#7f1d1d',
          badgeText: 'RED',
        };
      case 'blue':
        return {
          fill: '#2563eb',
          stroke: '#1e40af',
          strokeWidth: 1.5,
          text: '#ffffff',
          badgeFill: '#1e3a8a',
          badgeText: 'BLUE',
        };
      case 'assassin':
        return {
          fill: '#18181b',
          stroke: '#ef4444',
          strokeWidth: 2,
          text: '#ffffff',
          badgeFill: '#dc2626',
          badgeText: 'X',
        };
      default:
        return {
          fill: '#d6c7a9',
          stroke: '#78716c',
          strokeWidth: 1.5,
          text: '#292524',
          badgeFill: '#a8a29e',
          badgeText: '—',
        };
    }
  }

  // Unrevealed card: Spymasters (or post-game) see key color hint
  if (card.color === 'red') {
    return {
      fill: '#fef2f2',
      stroke: '#dc2626',
      strokeWidth: 2,
      text: '#7f1d1d',
      badgeFill: '#dc2626',
      badgeText: 'R',
    };
  }
  if (card.color === 'blue') {
    return {
      fill: '#eff6ff',
      stroke: '#2563eb',
      strokeWidth: 2,
      text: '#1e3a8a',
      badgeFill: '#2563eb',
      badgeText: 'B',
    };
  }
  if (card.color === 'assassin') {
    return {
      fill: '#27272a',
      stroke: '#f87171',
      strokeWidth: 2,
      text: '#fafafa',
      badgeFill: '#dc2626',
      badgeText: '✕',
    };
  }
  if (card.color === 'neutral') {
    return {
      fill: '#f5f5f4',
      stroke: '#a8a29e',
      strokeWidth: 1.5,
      text: '#44403c',
      badgeFill: '#a8a29e',
      badgeText: '·',
    };
  }

  // Operative / Spectator hidden unrevealed card
  return {
    fill: '#f8fafc',
    stroke: '#64748b',
    strokeWidth: 1.25,
    text: '#0f172a',
    badgeFill: null,
    badgeText: null,
  };
}

function getDuetCardPalette(
  card: CodenamesCardView,
  isAssassinHit: boolean
): {
  fill: string;
  stroke: string;
  strokeWidth: number;
  text: string;
  keyDotFill: string | null;
  keyDotLabel: string | null;
} {
  if (isAssassinHit) {
    return {
      fill: '#18181b',
      stroke: '#ef4444',
      strokeWidth: 2,
      text: '#ffffff',
      keyDotFill: '#dc2626',
      keyDotLabel: 'X',
    };
  }
  if (card.greenRevealed) {
    return {
      fill: '#16a34a',
      stroke: '#14532d',
      strokeWidth: 1.75,
      text: '#ffffff',
      keyDotFill: '#15803d',
      keyDotLabel: 'OK',
    };
  }

  if (card.myColor === 'green') {
    return {
      fill: '#ecfdf5',
      stroke: '#16a34a',
      strokeWidth: 2,
      text: '#14532d',
      keyDotFill: '#16a34a',
      keyDotLabel: 'G',
    };
  }
  if (card.myColor === 'assassin') {
    return {
      fill: '#27272a',
      stroke: '#f87171',
      strokeWidth: 2,
      text: '#fef2f2',
      keyDotFill: '#dc2626',
      keyDotLabel: 'X',
    };
  }
  return {
    fill: '#f8fafc',
    stroke: '#64748b',
    strokeWidth: 1.25,
    text: '#0f172a',
    keyDotFill: null,
    keyDotLabel: null,
  };
}

function duetOtherDotColor(color: CodenamesCardView['otherColor']): string | null {
  if (color === 'green') return '#16a34a';
  if (color === 'assassin') return '#dc2626';
  if (color === 'neutral') return '#a8a29e';
  return null;
}

export function CodenamesView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as CodenamesViewState;
  const [clueWord, setClueWord] = useState('');
  const [clueCount, setClueCount] = useState<number>(1);
  const [localError, setLocalError] = useState<string | null>(null);

  const isClassic = v.mode === 'classic';

  // Determine role pill
  let roleLabel = 'Spectator';
  let roleColor = '#64748b';
  if (isClassic) {
    if (userId === v.redSpymaster) {
      roleLabel = 'Red Spymaster';
      roleColor = '#dc2626';
    } else if (userId === v.blueSpymaster) {
      roleLabel = 'Blue Spymaster';
      roleColor = '#2563eb';
    } else if (v.redPlayers?.includes(userId)) {
      roleLabel = 'Red Operative';
      roleColor = '#dc2626';
    } else if (v.bluePlayers?.includes(userId)) {
      roleLabel = 'Blue Operative';
      roleColor = '#2563eb';
    }
  } else {
    if (v.viewerSide === 'A') {
      roleLabel = 'Side A';
      roleColor = '#0d9488';
    } else if (v.viewerSide === 'B') {
      roleLabel = 'Side B';
      roleColor = '#7c3aed';
    }
  }

  const handleGiveClue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAct || movePending || !v.canGiveClue) return;
    const trimmed = clueWord.trim();
    if (!trimmed || /\s/.test(trimmed)) {
      setLocalError('Clue must be a single word (no spaces).');
      return;
    }
    const norm = normalizeWord(trimmed);
    if (!norm) {
      setLocalError('Clue must contain letters.');
      return;
    }
    const conflict = v.cards.some((c) => {
      const isRevealed = isClassic ? c.revealed : c.greenRevealed;
      if (isRevealed) return false;
      const bw = normalizeWord(c.word);
      return norm === bw || norm.includes(bw) || bw.includes(norm);
    });
    if (conflict) {
      setLocalError('Clue cannot match or contain an unrevealed board word.');
      return;
    }

    setLocalError(null);
    if (
      onSendMove({
        type: 'give_clue',
        word: trimmed,
        count: clueCount,
      } satisfies CodenamesMove)
    ) {
      setClueWord('');
    }
  };

  const handleCardTap = (card: CodenamesCardView) => {
    if (!canAct || movePending || !v.canGuess || v.done) return;
    if (isClassic && card.revealed) return;
    if (!isClassic) {
      if (card.greenRevealed) return;
      if (v.clueGiverSide && card.neutralMarkedBy.includes(v.clueGiverSide)) return;
    }
    onSendMove({ type: 'guess_word', index: card.index } satisfies CodenamesMove);
  };

  const activeClueText = v.activeClue
    ? `${v.activeClue.word} (${v.activeClue.count === -1 ? '∞' : v.activeClue.count})`
    : null;

  const guessLimitLabel =
    isClassic && v.activeClue && v.activeClue.count >= 1
      ? `${v.guessesThisTurn}/${v.maxGuessesThisTurn}`
      : `${v.guessesThisTurn}`;

  const headerScoreText = isClassic
    ? `Red: ${v.redRemaining ?? 0} left · Blue: ${v.blueRemaining ?? 0} left`
    : `Found ${v.foundGreen ?? 0}/${v.totalGreen ?? 15} · Turns ${v.turnsUsed ?? 0}/${v.maxTurns ?? 9}`;

  let phaseStatusText = '';
  if (v.done) {
    if (isClassic) {
      phaseStatusText =
        v.winnerTeam === 'red' ? 'Red Team Wins!' : 'Blue Team Wins!';
    } else {
      phaseStatusText = v.coopWin
        ? `Cooperative Victory! (${v.foundGreen ?? 0}/15)`
        : `Cooperative Loss (${v.foundGreen ?? 0}/15)`;
    }
  } else if (v.phase === 'clue') {
    if (isClassic) {
      phaseStatusText = `${v.activeTeam === 'red' ? 'Red' : 'Blue'} Spymaster giving clue...`;
    } else {
      phaseStatusText = `Side ${v.clueGiverSide} (${playerLabel(lobby, v.activeClueGiverId)}) giving clue...`;
    }
  } else {
    phaseStatusText = activeClueText
      ? `Clue: ${activeClueText} · Guesses: ${guessLimitLabel}`
      : 'Guessing phase';
  }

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
      {/* Header */}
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
          <span data-testid="cn-score-summary" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
            {headerScoreText}
          </span>
          <span
            data-testid="cn-role-pill"
            style={{
              padding: '0.1rem 0.45rem',
              borderRadius: '999px',
              background: roleColor,
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.7rem',
            }}
          >
            {roleLabel}
          </span>
        </div>

        <div
          data-testid="cn-phase-status"
          style={{
            fontSize: 'var(--text-sm)',
            fontWeight: 700,
            color: v.done
              ? v.coopWin === false || v.endReason === 'assassin'
                ? '#f87171'
                : 'var(--accent-primary)'
              : v.canGiveClue || v.canGuess
                ? 'var(--accent-primary)'
                : 'var(--text-primary)',
          }}
        >
          {phaseStatusText}
        </div>
      </div>

      {/* 5x5 SVG Word Grid */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 90 }}>
        <svg
          viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
          role="img"
          aria-label="Codenames 5x5 word board"
          style={{
            background: '#0f172a',
            borderRadius: '10px',
            border: '1.5px solid var(--border-strong)',
            userSelect: 'none',
          }}
        >
          <rect x="0" y="0" width={BOARD_W} height={BOARD_H} rx="10" fill="#0f172a" />
          {v.cards.map((card) => {
            const row = Math.floor(card.index / 5);
            const col = card.index % 5;
            const x = PAD_X + col * (TILE_W + GAP_X);
            const y = PAD_Y + row * (TILE_H + GAP_Y);

            const canClickCard =
              canAct &&
              !movePending &&
              v.canGuess &&
              !v.done &&
              (isClassic
                ? !card.revealed
                : !card.greenRevealed &&
                  !(v.clueGiverSide && card.neutralMarkedBy.includes(v.clueGiverSide)));

            const classicPal = isClassic ? getClassicCardPalette(card) : null;
            const duetPal = !isClassic
              ? getDuetCardPalette(card, v.done && v.assassinIndex === card.index)
              : null;

            const fill = classicPal ? classicPal.fill : duetPal!.fill;
            const stroke = classicPal ? classicPal.stroke : duetPal!.stroke;
            const strokeWidth = classicPal ? classicPal.strokeWidth : duetPal!.strokeWidth;
            const textColor = classicPal ? classicPal.text : duetPal!.text;

            return (
              <g
                key={card.index}
                data-card-idx={card.index}
                data-word={card.word}
                data-revealed={isClassic ? String(card.revealed) : String(card.greenRevealed)}
                role={canClickCard ? 'button' : undefined}
                tabIndex={canClickCard ? 0 : undefined}
                aria-label={`${card.word}${canClickCard ? ' (tap to guess)' : ''}`}
                style={{ cursor: canClickCard ? 'pointer' : 'default' }}
                onClick={() => {
                  if (canClickCard) handleCardTap(card);
                }}
                onKeyDown={(e) => {
                  if (canClickCard && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    handleCardTap(card);
                  }
                }}
              >
                <rect
                  x={x}
                  y={y}
                  width={TILE_W}
                  height={TILE_H}
                  rx="5"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                />
                <text
                  x={x + TILE_W / 2}
                  y={y + TILE_H / 2 + 3.5}
                  textAnchor="middle"
                  fontSize={wordFontSize(card.word)}
                  fontWeight="700"
                  fill={textColor}
                >
                  {card.word}
                </text>

                {/* Classic badge */}
                {classicPal?.badgeFill && classicPal.badgeText && (
                  <g>
                    <rect
                      x={x + TILE_W - 22}
                      y={y + 2}
                      width="20"
                      height="10"
                      rx="3"
                      fill={classicPal.badgeFill}
                    />
                    <text
                      x={x + TILE_W - 12}
                      y={y + 9.5}
                      textAnchor="middle"
                      fontSize="6.5"
                      fontWeight="700"
                      fill="#ffffff"
                    >
                      {classicPal.badgeText}
                    </text>
                  </g>
                )}

                {/* Duet key indicator (own side only while active) */}
                {duetPal?.keyDotFill && duetPal.keyDotLabel && (
                  <g>
                    <rect
                      x={x + 2}
                      y={y + 2}
                      width="12"
                      height="10"
                      rx="3"
                      fill={duetPal.keyDotFill}
                    />
                    <text
                      x={x + 8}
                      y={y + 9.5}
                      textAnchor="middle"
                      fontSize="6.5"
                      fontWeight="700"
                      fill="#ffffff"
                    >
                      {duetPal.keyDotLabel}
                    </text>
                  </g>
                )}

                {/* Duet bystander markers tagged by clue-giver side */}
                {!isClassic && card.neutralMarkedBy.length > 0 && (
                  <g>
                    <rect
                      x={x + TILE_W - 22}
                      y={y + TILE_H - 12}
                      width="20"
                      height="10"
                      rx="3"
                      fill="#b45309"
                    />
                    <text
                      x={x + TILE_W - 12}
                      y={y + TILE_H - 4.5}
                      textAnchor="middle"
                      fontSize="6.5"
                      fontWeight="700"
                      fill="#ffffff"
                    >
                      {card.neutralMarkedBy.join('/')}
                    </text>
                  </g>
                )}

                {/* Post-game Duet partner key dot */}
                {!isClassic && v.done && card.otherColor && (
                  <circle
                    cx={x + 7}
                    cy={y + TILE_H - 7}
                    r="3.5"
                    fill={duetOtherDotColor(card.otherColor) ?? '#94a3b8'}
                    stroke="#ffffff"
                    strokeWidth="0.8"
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Control Drawer */}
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
        {!v.done && v.phase === 'clue' && (
          <>
            {v.canGiveClue ? (
              <form
                onSubmit={handleGiveClue}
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
                  data-testid="cn-clue-word"
                  value={clueWord}
                  disabled={!canAct || movePending}
                  placeholder="One-word clue..."
                  onChange={(e) => {
                    const tgt = e.target as unknown as { value?: string };
                    setClueWord(tgt.value ?? '');
                    if (localError) setLocalError(null);
                  }}
                  style={{ flex: '1 1 110px', minWidth: 0 }}
                />
                <select
                  className="input"
                  aria-label="Clue count"
                  data-testid="cn-clue-count"
                  value={clueCount}
                  disabled={!canAct || movePending}
                  onChange={(e) => {
                    const tgt = e.target as unknown as { value?: string };
                    setClueCount(Number(tgt.value ?? '1'));
                  }}
                  style={{ width: 'auto', minWidth: 74 }}
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                  <option value={-1}>∞</option>
                </select>
                <button
                  type="submit"
                  data-action="cn-give-clue"
                  className="btn-primary btn-compact"
                  disabled={!canAct || movePending || clueWord.trim().length === 0}
                >
                  Give Clue
                </button>
              </form>
            ) : (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                {formatOutcomeWithNames(lobby, v.lastAction) ?? v.lastAction}
              </div>
            )}
            {localError && (
              <div style={{ fontSize: 'var(--text-xs)', color: '#f87171', fontWeight: 600 }}>
                {localError}
              </div>
            )}
          </>
        )}

        {!v.done && v.phase === 'guess' && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.35rem',
            }}
          >
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              {v.canGuess
                ? 'Tap a word tile to guess, or end guessing after at least 1 guess.'
                : formatOutcomeWithNames(lobby, v.lastAction) ?? v.lastAction}
            </span>
            {v.canGuess && (
              <button
                type="button"
                data-action="cn-end-guess"
                className="btn-teal btn-compact"
                disabled={!canAct || movePending || !v.canEndGuessing}
                onClick={() => onSendMove({ type: 'end_guessing' } satisfies CodenamesMove)}
              >
                End Guessing
              </button>
            )}
          </div>
        )}

        {v.done && (
          <div
            style={{
              fontSize: 'var(--text-xs)',
              fontWeight: 700,
              color:
                v.coopWin === false || v.endReason === 'assassin'
                  ? '#f87171'
                  : 'var(--accent-primary)',
            }}
          >
            {formatOutcomeWithNames(lobby, v.lastAction) ?? v.lastAction}
          </div>
        )}

        {v.clueHistory.length > 0 && (
          <div
            data-testid="cn-clue-log"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.25rem',
              fontSize: 'var(--text-xs)',
              color: 'var(--text-secondary)',
            }}
          >
            {v.clueHistory.slice(-8).map((c, idx) => (
              <span
                key={`${c.turn}-${idx}`}
                style={{
                  padding: '0.12rem 0.4rem',
                  borderRadius: '6px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {c.teamOrSide === 'red'
                  ? 'Red'
                  : c.teamOrSide === 'blue'
                    ? 'Blue'
                    : `Side ${c.teamOrSide}`}
                : <strong>{c.word}</strong> ({c.count === -1 ? '∞' : c.count})
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

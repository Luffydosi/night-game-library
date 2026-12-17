import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { UiIcon } from '../shared/BoardArt';
import { formatOutcomeWithNames, playerLabel } from '../shared/ScorePodium';
import type { AtlasCategory, AtlasMove, AtlasViewState } from './rules';

const CATEGORY_COLORS: Record<AtlasCategory, { bg: string; fg: string; border: string }> = {
  Country: { bg: 'rgba(16,185,129,0.2)', fg: '#6ee7b7', border: 'rgba(52,211,153,0.45)' },
  Capital: { bg: 'rgba(245,158,11,0.2)', fg: '#fde68a', border: 'rgba(251,191,36,0.45)' },
  City: { bg: 'rgba(56,189,248,0.2)', fg: '#7dd3fc', border: 'rgba(125,211,252,0.45)' },
  River: { bg: 'rgba(59,130,246,0.22)', fg: '#93c5fd', border: 'rgba(96,165,250,0.45)' },
  Mountain: { bg: 'rgba(168,85,247,0.2)', fg: '#d8b4fe', border: 'rgba(192,132,252,0.45)' },
  Continent: { bg: 'rgba(244,63,94,0.2)', fg: '#fda4af', border: 'rgba(251,113,133,0.45)' },
};

export function AtlasView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as AtlasViewState;
  const [placeInput, setPlaceInput] = useState('');

  const isMyTurn = !v.done && v.currentPlayerId === userId;
  const cleaned = placeInput.trim();
  const canSubmit = isMyTurn && canAct && !movePending && cleaned.length > 0;
  const canPass = isMyTurn && canAct && !movePending;
  const catStyle = CATEGORY_COLORS[v.currentCategory] ?? CATEGORY_COLORS.City;
  const recentChain = v.chain.slice(-10).reverse();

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
      {/* Players Lives & Scores Strip */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.35rem',
          justifyContent: 'center',
          width: '100%',
          minWidth: 0,
        }}
      >
        {v.players.map((p) => {
          const lives = v.lives[p] ?? 0;
          const score = v.scores[p] ?? 0;
          const isActive = !v.done && v.currentPlayerId === p;
          const isWinner = v.winnerIds?.includes(p) ?? false;
          const eliminated = lives <= 0;

          return (
            <div
              key={p}
              data-testid={`atlas-player-${p}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.32rem 0.6rem',
                borderRadius: '999px',
                background: isWinner
                  ? 'rgba(16,185,129,0.22)'
                  : isActive
                  ? 'rgba(245,158,11,0.2)'
                  : 'rgba(30,41,59,0.85)',
                border: isWinner
                  ? '1.5px solid #34d399'
                  : isActive
                  ? '1.5px solid #fbbf24'
                  : '1px solid rgba(148,163,184,0.28)',
                opacity: eliminated ? 0.55 : 1,
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#f8fafc',
                minWidth: 0,
              }}
            >
              <span
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: '100px',
                }}
              >
                {playerLabel(lobby, p)}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                {lives > 0 ? (
                  Array.from({ length: lives }, (_, idx) => <UiIcon key={idx} name="heart" size={12} />)
                ) : (
                  <UiIcon name="skull" size={13} />
                )}
              </span>
              <span
                style={{
                  padding: '0.1rem 0.4rem',
                  borderRadius: '999px',
                  background: 'rgba(15,23,42,0.65)',
                  color: '#fde68a',
                  fontSize: '0.72rem',
                }}
              >
                {score} pts
              </span>
            </div>
          );
        })}
      </div>

      {/* Main Atlas Stage */}
      <div
        data-testid="atlas-stage"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.55rem',
          padding: 'clamp(0.6rem, 1.8vw, 1rem)',
          borderRadius: '16px',
          background: 'linear-gradient(155deg, rgba(30,41,59,0.95), rgba(15,23,42,0.98))',
          border: '1.5px solid rgba(16,185,129,0.4)',
          boxShadow: '0 10px 28px rgba(0,0,0,0.35)',
          color: '#f8fafc',
          minWidth: 0,
          boxSizing: 'border-box',
        }}
      >
        {/* Top Row: Title + Turn Progress */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.35rem',
          }}
        >
          <span
            style={{
              fontSize: '0.8rem',
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: '#34d399',
            }}
          >
            Atlas
          </span>
          <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#94a3b8' }}>
            Turn {v.turnsPlayed}/{v.maxTurns} · {v.usedPlaces.length} named
          </span>
        </div>

        {/* Target Letter + Last Named Place */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.6rem',
            padding: 'clamp(0.65rem, 1.8vh, 1rem)',
            borderRadius: '12px',
            background: 'rgba(15,23,42,0.75)',
            border: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', minWidth: 0 }}>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: '#94a3b8',
              }}
            >
              Last Named Place
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}>
              <span
                data-testid="atlas-last-place"
                style={{
                  fontSize: 'clamp(1rem, 2.6vw, 1.35rem)',
                  fontWeight: 800,
                  color: '#ffffff',
                  wordBreak: 'break-word',
                }}
              >
                {v.currentPlace}
              </span>
              <span
                data-testid="atlas-last-category"
                style={{
                  padding: '0.14rem 0.5rem',
                  borderRadius: '999px',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  background: catStyle.bg,
                  color: catStyle.fg,
                  border: `1px solid ${catStyle.border}`,
                }}
              >
                {v.currentCategory}
              </span>
            </div>
          </div>

          <div
            data-testid="atlas-target-letter"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.45rem 0.85rem',
              borderRadius: '12px',
              background: 'rgba(245,158,11,0.18)',
              border: '1.5px solid #fbbf24',
              color: '#fde68a',
              fontWeight: 900,
              fontSize: 'clamp(0.92rem, 2.4vw, 1.15rem)',
              whiteSpace: 'nowrap',
            }}
          >
            Starts With: {v.requiredLetter}
          </div>
        </div>

        {/* Turn / Outcome Status */}
        <div
          style={{
            fontSize: '0.8rem',
            color: v.done ? '#6ee7b7' : isMyTurn ? '#fbbf24' : '#94a3b8',
            fontWeight: 600,
            wordBreak: 'break-word',
          }}
        >
          {formatOutcomeWithNames(lobby, v.lastAction)}
        </div>

        {/* Action Controls */}
        {!v.done && (
          <form
            onSubmit={(e: React.FormEvent) => {
              e.preventDefault();
              if (!canSubmit) return;
              if (onSendMove({ type: 'submit_place', place: cleaned } satisfies AtlasMove)) {
                setPlaceInput('');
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
              data-testid="atlas-input"
              value={placeInput}
              disabled={!isMyTurn || !canAct || movePending}
              placeholder={
                isMyTurn
                  ? `Name a place starting with "${v.requiredLetter}"...`
                  : `Waiting for ${playerLabel(lobby, v.currentPlayerId)}...`
              }
              onChange={(e) => {
                const tgt = e.target as unknown as { value?: string };
                setPlaceInput(tgt.value ?? '');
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
              data-action="atlas-submit"
              data-testid="atlas-submit"
              disabled={!canSubmit}
              onClick={() => {
                if (!canSubmit) return;
                if (onSendMove({ type: 'submit_place', place: cleaned } satisfies AtlasMove)) {
                  setPlaceInput('');
                }
              }}
              style={{
                minHeight: '44px',
                padding: '0.45rem 0.85rem',
                borderRadius: '10px',
                border: '1.5px solid #34d399',
                background: canSubmit ? '#10b981' : 'rgba(51,65,85,0.45)',
                color: canSubmit ? '#062e24' : '#94a3b8',
                fontWeight: 800,
                fontSize: '0.86rem',
                cursor: canSubmit ? 'pointer' : 'not-allowed',
              }}
            >
              Submit Place
            </button>
            <button
              type="button"
              data-action="atlas-pass"
              data-testid="atlas-pass"
              disabled={!canPass}
              onClick={() => onSendMove({ type: 'pass_turn' } satisfies AtlasMove)}
              style={{
                minHeight: '44px',
                padding: '0.45rem 0.8rem',
                borderRadius: '10px',
                border: '1px solid rgba(251,113,133,0.45)',
                background: canPass ? 'rgba(225,29,72,0.85)' : 'rgba(51,65,85,0.45)',
                color: canPass ? '#ffffff' : '#94a3b8',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: canPass ? 'pointer' : 'not-allowed',
              }}
            >
              Pass (-1 life)
            </button>
          </form>
        )}

        {/* Recent Chain Pills */}
        <div
          data-testid="atlas-chain"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.3rem',
            paddingTop: '0.2rem',
          }}
        >
          {recentChain.map((item, idx) => {
            const c = CATEGORY_COLORS[item.category] ?? CATEGORY_COLORS.City;
            return (
              <span
                key={`${item.place}-${idx}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  padding: '0.2rem 0.5rem',
                  borderRadius: '999px',
                  background: 'rgba(15,23,42,0.75)',
                  border: `1px solid ${c.border}`,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: '#e2e8f0',
                }}
              >
                <span>{item.place}</span>
                <span style={{ color: c.fg, fontSize: '0.66rem' }}>{item.category}</span>
                {item.player && (
                  <span style={{ color: '#94a3b8', fontSize: '0.66rem' }}>
                    · {playerLabel(lobby, item.player)}
                  </span>
                )}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

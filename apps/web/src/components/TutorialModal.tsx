import { useState } from 'react';
import type { GameMetadata } from '@ngl/engines';
import { GAME_RULES_SUMMARY } from '@ngl/games/rulesSummary';
import { playGameSfx, vibrateGame } from '@ngl/games/shared/sfx';

export interface TutorialModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly gameMeta: GameMetadata | null;
}

export function TutorialModal({ open, onClose, gameMeta }: TutorialModalProps) {
  const [practiceMark, setPracticeMark] = useState<'A' | 'B' | 'C' | 'D' | null>(null);
  const [practiceConfirmed, setPracticeConfirmed] = useState(false);

  if (!open || !gameMeta) return null;

  const summary = GAME_RULES_SUMMARY[gameMeta.slug] ?? {
    goal: `Play ${gameMeta.name} together with up to ${gameMeta.maxPlayers} players.`,
    controls: 'Tap highlighted board targets, cards, or controls on your turn.',
    scoring: 'Winner earns Night Points (1st = +2, 2nd = +1, others = +0).',
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`How to play ${gameMeta.name}`}
    >
      <div className="modal-panel">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
              {gameMeta.name} — Rules & Controls
            </h2>
            <span className="badge">
              {gameMeta.minPlayers === gameMeta.maxPlayers
                ? `${gameMeta.minPlayers}p`
                : `${gameMeta.minPlayers}–${gameMeta.maxPlayers}p`}
            </span>
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={onClose}
            aria-label="Close tutorial"
          >
            ✕
          </button>
        </div>

        <div className="stack" style={{ display: 'grid', gap: '0.6rem' }}>
          <div className="card" style={{ padding: '0.65rem 0.8rem' }}>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--accent-gold)', marginBottom: '0.2rem' }}>
              GOAL & SETUP
            </div>
            <p style={{ margin: 0, fontSize: 'var(--text-sm)', lineHeight: 1.4 }}>{summary.goal}</p>
          </div>

          <div className="card" style={{ padding: '0.65rem 0.8rem' }}>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--accent-teal)', marginBottom: '0.2rem' }}>
              CONTROLS & TURN FLOW
            </div>
            <p style={{ margin: 0, fontSize: 'var(--text-sm)', lineHeight: 1.4 }}>{summary.controls}</p>
          </div>

          <div className="card" style={{ padding: '0.65rem 0.8rem' }}>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--accent-coral)', marginBottom: '0.2rem' }}>
              SCORING & RECONNECT
            </div>
            <p style={{ margin: 0, fontSize: 'var(--text-sm)', lineHeight: 1.4 }}>
              {summary.scoring} If your phone locks or drops, reconnect within 2 minutes to resume seamlessly.
            </p>
          </div>
        </div>

        <div
          className="card"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.5rem',
            }}
          >
            <strong style={{ fontSize: 'var(--text-sm)' }}>
              Quick Tap Test (Practice before playing)
            </strong>
            {practiceConfirmed && <span className="badge badge-ok">Ready!</span>}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              gap: '0.45rem',
              marginBottom: '0.6rem',
            }}
          >
            {(['A', 'B', 'C', 'D'] as const).map((tile) => (
              <button
                key={tile}
                type="button"
                className={practiceMark === tile ? 'btn-teal' : ''}
                onClick={() => {
                  setPracticeMark(tile);
                  setPracticeConfirmed(false);
                  playGameSfx('tap');
                  vibrateGame(12);
                }}
              >
                {tile}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%' }}
            disabled={!practiceMark}
            onClick={() => {
              setPracticeConfirmed(true);
              playGameSfx('score');
              vibrateGame([15, 25, 15]);
            }}
          >
            {practiceMark
              ? practiceConfirmed
                ? `Confirmed "${practiceMark}" — Let’s Play!`
                : `Confirm Pick "${practiceMark}"`
              : 'Tap any tile above to test response'}
          </button>
        </div>

        <button type="button" onClick={onClose} style={{ width: '100%' }}>
          Back to Match
        </button>
      </div>
    </div>
  );
}

import { useState } from 'react';
import type { EngineId, GameMetadata } from '@ngl/engines';

interface TutorialCard {
  readonly title: string;
  readonly summary: string;
  readonly visualLabel: string;
}

function getTutorialCards(meta?: GameMetadata | null): readonly TutorialCard[] {
  const name = meta?.name ?? 'Night Game';
  const engine: EngineId = meta?.engine ?? 'turn';

  switch (engine) {
    case 'cards':
      return [
        {
          title: `1. Private Hand (${name})`,
          summary:
            'Your cards stay strictly on your screen. Opponents only see how many cards you hold.',
          visualLabel: '🂡 Hidden Hand · Tap a card to select, tap again or Play to place.',
        },
        {
          title: '2. Server-Verified Turns',
          summary:
            'Shuffles and draws run on the server. When the turn timer ends, a safe fallback move keeps play moving.',
          visualLabel: '⏱️ Watch the turn timer in the top bar.',
        },
        {
          title: '3. Scoring & Night Points',
          summary:
            'First to finish or top score wins Night Points (N for 1st, N-1 for 2nd). Practice a quick tap below!',
          visualLabel: '🏆 Ready for a practice turn.',
        },
      ];
    case 'prompts':
      return [
        {
          title: `1. Draw & Respect Filters (${name})`,
          summary:
            'Cards never repeat for you. Non-veg only turns on if every player in the lobby opted in privately.',
          visualLabel: '🎴 Veg / Non-veg gate is always private.',
        },
        {
          title: '2. Ask to Skip Anytime',
          summary:
            'Tap "Ask to Skip" if a prompt feels off. If the group accepts, you draw a fresh replacement and keep your turn.',
          visualLabel: '🤝 Nobody is ever forced to answer or perform.',
        },
        {
          title: '3. Talk on Your Call',
          summary:
            'Use your phone or WhatsApp call for voices, and drop quick reactions in the chat drawer.',
          visualLabel: '💬 Practice tapping an answer below.',
        },
      ];
    case 'secret':
      return [
        {
          title: `1. Secret Choices (${name})`,
          summary:
            'Everyone picks or writes in private. Other players only see a "Submitted" check until all lock in.',
          visualLabel: '🔒 Hidden until simultaneous reveal.',
        },
        {
          title: '2. Reveal & Score',
          summary:
            'Once everyone submits (or the deadline expires), answers reveal together and points are awarded.',
          visualLabel: '✨ Bluff, deduce, or match your friends.',
        },
        {
          title: '3. Reconnect Safe',
          summary:
            'If your phone locks or drops briefly, you have 2 minutes to rejoin and restore your secret state.',
          visualLabel: '🔄 Try a practice secret pick below.',
        },
      ];
    case 'draw':
      return [
        {
          title: `1. Draw on Any Screen (${name})`,
          summary:
            'Strokes use normalized coordinates so your drawing looks identical on phones, tablets, and laptops.',
          visualLabel: '🎨 Touch or mouse draws smoothly.',
        },
        {
          title: '2. Undo & Clear',
          summary:
            'Use Undo to step back your stroke. Guessers type guesses right in the match input or chat.',
          visualLabel: '↩️ Crisp strokes, zero lag.',
        },
        {
          title: '3. Rotate Phone Safely',
          summary:
            'Phone landscape gives the canvas maximum vertical height with controls tucked neatly on the left.',
          visualLabel: '📱 Try a practice stroke below.',
        },
      ];
    case 'word':
      return [
        {
          title: `1. Shared Word Arena (${name})`,
          summary:
            'The server checks words against the bundled dictionary and tracks everyone’s progress.',
          visualLabel: '🔤 Tap letters or type cleanly.',
        },
        {
          title: '2. Fast Clues & Guesses',
          summary:
            'Keep answers concise. The server timer advances rounds automatically if someone stalls.',
          visualLabel: '⏱️ Speed and accuracy earn top Night Points.',
        },
        {
          title: '3. Practice Turn',
          summary:
            'Test placing a sample move below before jumping back to the live match.',
          visualLabel: '✅ Instant local practice.',
        },
      ];
    case 'physics':
    case 'live':
      return [
        {
          title: `1. Server-Authoritative Physics (${name})`,
          summary:
            'The server runs 20 Hz ticks and checks every hit. Your screen smoothly interpolates movement.',
          visualLabel: '🕹️ Left thumbstick moves · Right buttons fire/skill.',
        },
        {
          title: '2. Phone & Desktop Controls',
          summary:
            'On mobile, use the virtual thumbstick + Fire/Skill buttons. On laptop, use WASD/Arrows + Space.',
          visualLabel: '📱 Rotate to landscape for widest view!',
        },
        {
          title: '3. Practice Turn',
          summary:
            'Try the practice control pad below to feel how taps respond.',
          visualLabel: '⚡ Zero latency local practice.',
        },
      ];
    default:
      return [
        {
          title: `1. Tap to Select & Place (${name})`,
          summary:
            'All boards scale cleanly via SVG viewBox. Tap a piece or cell to select, then tap where you want to play.',
          visualLabel: '♟️ 44×44 px touch targets everywhere.',
        },
        {
          title: '2. Turn Timer & Reconnect',
          summary:
            'Server deadlines keep turns moving. If Wi-Fi drops, you have 2 minutes to jump right back in.',
          visualLabel: '⏱️ Server timer never drifts.',
        },
        {
          title: '3. Try a Practice Turn',
          summary:
            'Test a quick offline move on the mini practice board below—no live state affected.',
          visualLabel: '🎯 Tap any tile to practice.',
        },
      ];
  }
}

export interface TutorialModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly gameMeta?: GameMetadata | null;
}

export function TutorialModal({ open, onClose, gameMeta }: TutorialModalProps) {
  const [step, setStep] = useState(0);
  const [practiceCells, setPracticeCells] = useState<string[]>([
    '',
    '',
    '',
    '',
  ]);
  const [practiceMsg, setPracticeMsg] = useState<string>(
    'Tap any square to try an offline practice turn!'
  );

  if (!open) return null;

  const cards = getTutorialCards(gameMeta);
  const current = cards[Math.min(step, cards.length - 1)]!;

  const handlePracticeTap = (idx: number) => {
    setPracticeCells((prev) => {
      const next = prev.slice();
      next[idx] = next[idx] === '★' ? '' : '★';
      return next;
    });
    setPracticeMsg(`Practice move placed on slot #${idx + 1} (offline only).`);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="How to Play Tutorial"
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
          <h2 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
            How to Play {gameMeta ? `— ${gameMeta.name}` : ''}
          </h2>
          <button
            type="button"
            className="btn-ghost"
            onClick={onClose}
            aria-label="Close tutorial"
          >
            ✕
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.4rem' }}>
          {cards.map((c, i) => (
            <button
              key={c.title}
              type="button"
              className={i === step ? 'btn-primary btn-compact' : 'btn-compact'}
              style={{ flex: 1 }}
              onClick={() => setStep(i)}
            >
              Card {i + 1}
            </button>
          ))}
        </div>

        <div
          className="card"
          style={{
            background: 'var(--bg-elevated)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
          }}
        >
          <strong style={{ fontSize: 'var(--text-base)' }}>{current.title}</strong>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
            {current.summary}
          </p>
          <div
            style={{
              padding: '0.6rem',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-input)',
              border: '1px dashed var(--border-strong)',
              fontSize: 'var(--text-xs)',
              color: 'var(--accent-primary)',
            }}
          >
            {current.visualLabel}
          </div>
        </div>

        <div
          className="card"
          style={{
            background: 'var(--bg-input)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
            }}
          >
            <strong style={{ fontSize: 'var(--text-sm)' }}>
              Offline Practice Turn
            </strong>
            <button
              type="button"
              className="btn-compact"
              onClick={() => {
                setPracticeCells(['', '', '', '']);
                setPracticeMsg('Practice board reset.');
              }}
            >
              Reset
            </button>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(44px, 1fr))',
              gap: '0.45rem',
            }}
          >
            {practiceCells.map((val, idx) => (
              <button
                key={idx}
                type="button"
                className={val ? 'btn-teal' : ''}
                onClick={() => handlePracticeTap(idx)}
                aria-label={`Practice slot ${idx + 1}`}
              >
                {val || idx + 1}
              </button>
            ))}
          </div>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
            {practiceMsg}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            Previous
          </button>
          {step < cards.length - 1 ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => setStep((s) => Math.min(cards.length - 1, s + 1))}
            >
              Next Card
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={onClose}>
              Got It, Back to Game
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

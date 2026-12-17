import React, { useEffect, useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { playerLabel } from '../shared/ScorePodium';
import {
  NPAT_CATEGORIES,
  type NpatCategory,
  type NpatEntries,
  type NpatMove,
  type NpatViewState,
} from './rules';

const CATEGORY_LABELS: Record<NpatCategory, string> = {
  name: 'Name',
  place: 'Place',
  animal: 'Animal',
  thing: 'Thing',
};

const SAMPLE_BY_LETTER: Record<string, NpatEntries> = {
  A: { name: 'Alice', place: 'Athens', animal: 'Antelope', thing: 'Anchor' },
  B: { name: 'Brian', place: 'Berlin', animal: 'Bear', thing: 'Backpack' },
  C: { name: 'Clara', place: 'Cairo', animal: 'Camel', thing: 'Compass' },
  D: { name: 'David', place: 'Delhi', animal: 'Dolphin', thing: 'Drum' },
  E: { name: 'Elena', place: 'Edinburgh', animal: 'Elephant', thing: 'Envelope' },
  F: { name: 'Frank', place: 'Florence', animal: 'Falcon', thing: 'Flashlight' },
  G: { name: 'Grace', place: 'Geneva', animal: 'Giraffe', thing: 'Guitar' },
  H: { name: 'Henry', place: 'Havana', animal: 'Hedgehog', thing: 'Hammer' },
  I: { name: 'Iris', place: 'Istanbul', animal: 'Iguana', thing: 'Icicle' },
  J: { name: 'Julian', place: 'Jakarta', animal: 'Jaguar', thing: 'Jacket' },
  K: { name: 'Kavya', place: 'Kyoto', animal: 'Kangaroo', thing: 'Kettle' },
  L: { name: 'Liam', place: 'Lisbon', animal: 'Leopard', thing: 'Lantern' },
  M: { name: 'Maya', place: 'Madrid', animal: 'Monkey', thing: 'Mirror' },
  N: { name: 'Noah', place: 'Nairobi', animal: 'Narwhal', thing: 'Notebook' },
  O: { name: 'Olivia', place: 'Oslo', animal: 'Octopus', thing: 'Oar' },
  P: { name: 'Priya', place: 'Paris', animal: 'Penguin', thing: 'Pillow' },
  R: { name: 'Rohan', place: 'Rome', animal: 'Rabbit', thing: 'Rocket' },
  S: { name: 'Sofia', place: 'Sydney', animal: 'Salmon', thing: 'Suitcase' },
  T: { name: 'Tariq', place: 'Tokyo', animal: 'Tiger', thing: 'Telescope' },
  U: { name: 'Uma', place: 'Utrecht', animal: 'Urchin', thing: 'Umbrella' },
  V: { name: 'Victor', place: 'Venice', animal: 'Vulture', thing: 'Violin' },
  W: { name: 'Wendy', place: 'Warsaw', animal: 'Walrus', thing: 'Whistle' },
};

const EMPTY_FORM: NpatEntries = { name: '', place: '', animal: '', thing: '' };

function pointsBadgeColor(points: 0 | 5 | 10): { bg: string; color: string } {
  if (points === 10) return { bg: 'rgba(16,185,129,0.2)', color: '#10b981' };
  if (points === 5) return { bg: 'rgba(245,158,11,0.2)', color: '#d97706' };
  return { bg: 'rgba(239,68,68,0.16)', color: '#ef4444' };
}

export function NpatView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as NpatViewState;
  const [form, setForm] = useState<NpatEntries>(EMPTY_FORM);

  useEffect(() => {
    setForm(EMPTY_FORM);
  }, [v.round, v.letter]);

  const isAnswering = v.phase === 'answering' && !v.done;
  const isRevealOrDone = v.phase === 'reveal' || v.done;
  const ownEntry = v.entries[userId];

  const handleFillSample = () => {
    const sample = SAMPLE_BY_LETTER[v.letter] ?? {
      name: `${v.letter}lex`,
      place: `${v.letter}tlanta`,
      animal: `${v.letter}nt`,
      thing: `${v.letter}pple`,
    };
    setForm({ ...sample });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAnswering || !canAct || movePending || v.ownSubmitted) return;
    onSendMove({
      type: 'submit_entries',
      name: form.name,
      place: form.place,
      animal: form.animal,
      thing: form.thing,
    } satisfies NpatMove);
  };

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
      {/* Header: Round + Target Letter Badge + Score Pills */}
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.35rem',
          padding: '0.45rem 0.6rem',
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
            gap: '0.4rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
            <div
              data-testid="npat-letter"
              aria-label={`Target letter ${v.letter}`}
              style={{
                width: '2.5rem',
                height: '2.5rem',
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.35rem',
                fontWeight: 900,
                background: 'var(--accent-primary)',
                color: '#ffffff',
                flexShrink: 0,
                boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
              }}
            >
              {v.letter}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-primary)' }}>
                Name · Place · Animal · Thing
              </span>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                Round {v.round}/{v.maxRounds} ·{' '}
                {isAnswering
                  ? `${v.submittedPlayers.length}/${v.players.length} submitted`
                  : v.done
                    ? 'Match Complete'
                    : 'Round Reveal'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
            {v.players.map((p) => {
              const submitted = isAnswering && v.submittedPlayers.includes(p);
              const isWinner = v.winnerIds?.includes(p) ?? false;
              return (
                <span
                  key={p}
                  style={{
                    padding: '0.18rem 0.48rem',
                    borderRadius: '999px',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 600,
                    background: isWinner
                      ? 'rgba(16,185,129,0.2)'
                      : submitted
                        ? 'rgba(59,130,246,0.18)'
                        : 'var(--bg-elevated)',
                    border: `1px solid ${isWinner ? '#10b981' : 'var(--border-subtle)'}`,
                    color: 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {playerLabel(lobby, p)}: {v.scores[p] ?? 0}
                  {submitted ? ' (Done)' : ''}
                  {isWinner ? ' (Win)' : ''}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Scrollable Body */}
      <div
        style={{
          flex: '1 1 auto',
          minHeight: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
          padding: '0.1rem',
        }}
      >
        {isAnswering && !v.ownSubmitted && (
          <form
            onSubmit={handleSubmit}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
              padding: '0.6rem',
              borderRadius: '10px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              Enter one word per category starting with <strong>{v.letter}</strong> (Unique: +10, Shared: +5).
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '0.45rem',
              }}
            >
              {NPAT_CATEGORIES.map((cat) => (
                <label
                  key={cat}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.2rem',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                  }}
                >
                  <span>{CATEGORY_LABELS[cat]}</span>
                  <input
                    type="text"
                    className="input"
                    data-npat={cat}
                    value={form[cat]}
                    disabled={!canAct || movePending}
                    placeholder={`${CATEGORY_LABELS[cat]} starting with ${v.letter}...`}
                    onChange={(e) => {
                      const tgt = e.target as unknown as { value?: string };
                      const val = tgt.value ?? '';
                      setForm((prev) => ({ ...prev, [cat]: val }));
                    }}
                    style={{ width: '100%', boxSizing: 'border-box' }}
                  />
                </label>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn-compact"
                data-action="npat-sample"
                disabled={!canAct || movePending}
                onClick={handleFillSample}
              >
                Fill Sample
              </button>
              <button
                type="submit"
                className="btn-primary btn-compact"
                data-action="npat-submit"
                disabled={!canAct || movePending}
              >
                Submit
              </button>
            </div>
          </form>
        )}

        {isAnswering && v.ownSubmitted && (
          <div
            style={{
              padding: '0.75rem',
              borderRadius: '10px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem',
            }}
          >
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--accent-primary)' }}>
              Locked In! Waiting for other players ({v.submittedPlayers.length}/{v.players.length})
            </div>
            {ownEntry && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                  gap: '0.35rem',
                }}
              >
                {NPAT_CATEGORIES.map((cat) => (
                  <div
                    key={cat}
                    style={{
                      padding: '0.35rem 0.5rem',
                      borderRadius: '8px',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 'var(--text-xs)',
                    }}
                  >
                    <div style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {CATEGORY_LABELS[cat]}
                    </div>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', wordBreak: 'break-word' }}>
                      {ownEntry[cat] || '—'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {isRevealOrDone && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
              padding: '0.55rem',
              borderRadius: '10px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: 'var(--text-xs)',
                  textAlign: 'left',
                }}
              >
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '0.3rem 0.4rem' }}>Player</th>
                    {NPAT_CATEGORIES.map((cat) => (
                      <th key={cat} style={{ padding: '0.3rem 0.4rem' }}>
                        {CATEGORY_LABELS[cat]}
                      </th>
                    ))}
                    <th style={{ padding: '0.3rem 0.4rem', textAlign: 'right' }}>Round</th>
                  </tr>
                </thead>
                <tbody>
                  {v.players.map((p) => {
                    const row = v.roundBreakdown?.[p];
                    const rawEntry = v.entries[p];
                    return (
                      <tr key={p} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '0.35rem 0.4rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                          {playerLabel(lobby, p)}
                        </td>
                        {NPAT_CATEGORIES.map((cat) => {
                          const cell = row?.[cat];
                          const txt = cell?.raw || rawEntry?.[cat] || '—';
                          const pts = cell?.points ?? 0;
                          const badge = pointsBadgeColor(pts);
                          return (
                            <td key={cat} style={{ padding: '0.35rem 0.4rem', wordBreak: 'break-word' }}>
                              <span>{txt}</span>{' '}
                              {cell && (
                                <span
                                  style={{
                                    display: 'inline-block',
                                    padding: '0.05rem 0.3rem',
                                    borderRadius: '999px',
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    background: badge.bg,
                                    color: badge.color,
                                  }}
                                >
                                  +{pts}
                                </span>
                              )}
                            </td>
                          );
                        })}
                        <td
                          style={{
                            padding: '0.35rem 0.4rem',
                            textAlign: 'right',
                            fontWeight: 700,
                            color: 'var(--accent-primary)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          +{row?.roundTotal ?? 0}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {v.phase === 'reveal' && !v.done && (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn-primary btn-compact"
                  data-action="npat-next"
                  disabled={!canAct || movePending}
                  onClick={() => onSendMove({ type: 'next_round' } satisfies NpatMove)}
                >
                  {v.round >= v.maxRounds ? 'Finish Match' : 'Next Round'}
                </button>
              </div>
            )}

            {v.done && v.winnerIds && v.winnerIds.length > 0 && (
              <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--accent-primary)' }}>
                Winner{v.winnerIds.length > 1 ? 's' : ''}:{' '}
                {v.winnerIds.map((id) => playerLabel(lobby, id)).join(', ')}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

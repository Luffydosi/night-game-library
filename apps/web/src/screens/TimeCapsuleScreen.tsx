import { useEffect, useState } from 'react';
import type { AuthUserDto, TimeCapsuleDto } from '@ngl/engines';
import {
  addCapsuleEntry,
  createCapsule,
  fetchCapsules,
  judgeCapsuleEntry,
  voteDeleteCapsule,
} from '../net/api';

function defaultUnlockDateString(): string {
  const d = new Date(Date.now() + 2 * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export interface TimeCapsuleScreenProps {
  readonly user: AuthUserDto;
  readonly onBack: () => void;
}

export function TimeCapsuleScreen({ user, onBack }: TimeCapsuleScreenProps) {
  const [capsules, setCapsules] = useState<TimeCapsuleDto[]>([]);
  const [serverNow, setServerNow] = useState<number>(Date.now());
  const [title, setTitle] = useState('');
  const [unlockDate, setUnlockDate] = useState(defaultUnlockDateString);
  const [selectedCapsuleId, setSelectedCapsuleId] = useState<string>('');
  const [entryKind, setEntryKind] = useState<'letter' | 'prediction'>('letter');
  const [letterText, setLetterText] = useState('');
  const [predictions, setPredictions] = useState<string[]>(['']);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await fetchCapsules();
      setCapsules(res.capsules ?? []);
      if (typeof res.serverNow === 'number') setServerNow(res.serverNow);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load capsules');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    const unlockAt = new Date(`${unlockDate}T12:00:00Z`).getTime();
    if (!Number.isFinite(unlockAt) || unlockAt < Date.now() + 86_400_000) {
      setErrorMsg('Unlock date must be at least 1 full day in the future.');
      return;
    }
    try {
      const res = await createCapsule({ title: title.trim(), unlockAt });
      setTitle('');
      setSelectedCapsuleId(res.capsule.id);
      setStatusMsg('Time capsule created and sealed.');
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create capsule');
    }
  };

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCapsuleId) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const content =
      entryKind === 'letter'
        ? { text: letterText.trim() }
        : {
            predictions: predictions
              .map((p) => p.trim())
              .filter(Boolean)
              .slice(0, 5),
          };
    try {
      await addCapsuleEntry(selectedCapsuleId, { kind: entryKind, content });
      setLetterText('');
      setPredictions(['']);
      setStatusMsg('Entry sealed! Hidden until unlock date.');
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add entry');
    }
  };

  return (
    <div className="app-scroll-main">
      <div
        style={{
          width: '100%',
          maxWidth: '920px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-3)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" onClick={onBack}>
            ← Lobby
          </button>
          <h1 style={{ margin: 0, fontSize: 'var(--text-xl)' }}>
            ★ Time Capsule
          </h1>
        </div>

        {errorMsg && <div className="banner banner-danger">{errorMsg}</div>}
        {statusMsg && <div className="banner badge-ok">{statusMsg}</div>}

        <section className="card">
          <h2 style={{ margin: '0 0 0.5rem', fontSize: 'var(--text-base)' }}>
            Seal a New Capsule
          </h2>
          <form
            onSubmit={handleCreate}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.5rem',
              alignItems: 'end',
            }}
          >
            <label className="field">
              <span className="field-label">Capsule Title</span>
              <input
                className="input"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. New Year Predictions"
              />
            </label>
            <label className="field">
              <span className="field-label">Unlock Date ({'>='} +1 day)</span>
              <input
                className="input"
                type="date"
                required
                value={unlockDate}
                onChange={(e) => setUnlockDate(e.target.value)}
              />
            </label>
            <button type="submit" className="btn-primary">
              Create Capsule
            </button>
          </form>
        </section>

        <section className="card">
          <h2 style={{ margin: '0 0 0.5rem', fontSize: 'var(--text-base)' }}>
            Add Letter or Up to 5 Predictions
          </h2>
          <form
            onSubmit={handleAddEntry}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '0.5rem',
              }}
            >
              <label className="field">
                <span className="field-label">Capsule</span>
                <select
                  className="select"
                  required
                  value={selectedCapsuleId}
                  onChange={(e) => setSelectedCapsuleId(e.target.value)}
                >
                  <option value="">Choose a capsule…</option>
                  {capsules
                    .filter((c) => c.status === 'locked')
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                </select>
              </label>

              <label className="field">
                <span className="field-label">Entry Kind</span>
                <select
                  className="select"
                  value={entryKind}
                  onChange={(e) =>
                    setEntryKind(e.target.value as 'letter' | 'prediction')
                  }
                >
                  <option value="letter">Letter</option>
                  <option value="prediction">Predictions (max 5)</option>
                </select>
              </label>
            </div>

            {entryKind === 'letter' ? (
              <label className="field">
                <span className="field-label">Letter (hidden until unlock)</span>
                <textarea
                  className="textarea"
                  required
                  value={letterText}
                  onChange={(e) => setLetterText(e.target.value)}
                  placeholder="Write something to your future selves..."
                />
              </label>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {predictions.map((pred, i) => (
                  <input
                    key={i}
                    className="input"
                    value={pred}
                    onChange={(e) => {
                      const next = predictions.slice();
                      next[i] = e.target.value;
                      setPredictions(next);
                    }}
                    placeholder={`Prediction #${i + 1}`}
                  />
                ))}
                {predictions.length < 5 && (
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => setPredictions((p) => [...p, ''])}
                  >
                    + Add Prediction Slot ({predictions.length}/5)
                  </button>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn-primary" disabled={!selectedCapsuleId}>
                Seal Entry
              </button>
            </div>
          </form>
        </section>

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <strong style={{ fontSize: 'var(--text-base)' }}>
            Capsules ({capsules.length})
          </strong>
          {capsules.map((c) => {
            const isUnlocked = serverNow >= c.unlockAt || c.status === 'opened';
            const userVotedDelete = c.deleteVotes.includes(user.id);
            return (
              <div
                key={c.id}
                style={{
                  padding: '0.7rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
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
                  <div>
                    <strong>{c.title}</strong>{' '}
                    <span className={`badge ${isUnlocked ? 'badge-ok' : 'badge-warn'}`}>
                      {isUnlocked ? 'Unlocked' : 'Locked until ' + new Date(c.unlockAt).toLocaleDateString()}
                    </span>
                  </div>
                  {!isUnlocked && (
                    <button
                      type="button"
                      className="btn-danger btn-compact"
                      disabled={userVotedDelete}
                      onClick={() =>
                        void voteDeleteCapsule(c.id).then(() => load())
                      }
                    >
                      {userVotedDelete
                        ? `Voted Delete (${c.deleteVotes.length})`
                        : `Vote Delete (${c.deleteVotes.length})`}
                    </button>
                  )}
                </div>

                {(c.entries ?? []).map((entry) => (
                  <div
                    key={entry.id}
                    style={{
                      padding: '0.5rem',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-input)',
                      fontSize: 'var(--text-sm)',
                    }}
                  >
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                      {entry.kind.toUpperCase()} · Author: {entry.authorId}
                    </div>
                    {entry.locked || entry.content === null ? (
                      <div style={{ color: 'var(--text-secondary)' }}>
                        🔒 Sealed by server until unlock date
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        <pre
                          style={{
                            margin: 0,
                            whiteSpace: 'pre-wrap',
                            fontFamily: 'inherit',
                          }}
                        >
                          {typeof entry.content === 'string'
                            ? entry.content
                            : JSON.stringify(entry.content, null, 2)}
                        </pre>
                        {entry.kind === 'prediction' && (
                          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn-primary btn-compact"
                              onClick={() =>
                                void judgeCapsuleEntry(c.id, {
                                  entryId: entry.id,
                                  verdict: true,
                                }).then(() => load())
                              }
                            >
                              Came True (+2)
                            </button>
                            <button
                              type="button"
                              className="btn-danger btn-compact"
                              onClick={() =>
                                void judgeCapsuleEntry(c.id, {
                                  entryId: entry.id,
                                  verdict: false,
                                }).then(() => load())
                              }
                            >
                              Did Not Happen
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}

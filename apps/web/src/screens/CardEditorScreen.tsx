import { useEffect, useMemo, useState } from 'react';
import {
  LOW_CARD_WARNING_THRESHOLD,
  type CardDto,
  type CardKind,
  type CardLevel,
  type CardMode,
} from '@ngl/engines';
import { normalizeCardText } from '@ngl/content/utils';
import {
  ApiError,
  createCard,
  deleteCard,
  fetchCards,
  updateCard,
} from '../net/api';

const QUESTION_GAMES = [
  'truth-or-dare',
  'never-have-i-ever',
  'would-you-rather',
  'most-likely-to',
  'how-well-do-you-know-me',
  'two-truths-one-lie',
  'hot-seat',
  'fibbage',
  'yes-or-no',
  'this-or-that',
  'paranoia',
  'cards-against-humanity',
  'heads-up',
  'hot-takes',
  '20-questions',
  'compliment-roulette',
  'memory-lane',
] as const;

export interface CardEditorScreenProps {
  readonly onBack: () => void;
}

export function CardEditorScreen({ onBack }: CardEditorScreenProps) {
  const [game, setGame] = useState<string>('truth-or-dare');
  const [level, setLevel] = useState<CardLevel>('easy');
  const [mode, setMode] = useState<CardMode>('veg');
  const [kind, setKind] = useState<CardKind>('truth');
  const [search, setSearch] = useState('');
  const [cards, setCards] = useState<CardDto[]>([]);
  const [loading, setLoading] = useState(false);

  const [newText, setNewText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadCards = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchCards({ game, level, mode });
      setCards(res.cards ?? []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load cards');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCards();
  }, [game, level, mode]);

  const handleLevelChange = (next: CardLevel) => {
    setLevel(next);
    if (next === 'wild') {
      setMode('nonveg');
    }
  };

  const handleModeChange = (next: CardMode) => {
    if (level === 'wild' && next === 'veg') return;
    setMode(next);
  };

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards.filter((c) => {
      if (c.kind !== kind && game === 'truth-or-dare') {
        return false;
      }
      if (!q) return true;
      return c.text.toLowerCase().includes(q);
    });
  }, [cards, kind, game, search]);

  const isDuplicateDraft = useMemo(() => {
    const norm = normalizeCardText(newText);
    if (!norm) return false;
    return cards.some(
      (c) =>
        c.game === game &&
        c.level === level &&
        c.mode === mode &&
        c.kind === kind &&
        c.normText === norm
    );
  }, [cards, newText, game, level, mode, kind]);

  const bucketCount = filteredCards.length;
  const lowBank = bucketCount < LOW_CARD_WARNING_THRESHOLD;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    const trimmed = newText.trim();
    if (!trimmed) return;
    if (isDuplicateDraft) {
      setErrorMsg('Duplicate card: that exact prompt already exists in this bucket.');
      return;
    }

    try {
      await createCard({ game, level, mode, kind, text: trimmed });
      setNewText('');
      setStatusMsg('Card added to bank.');
      await loadCards();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setErrorMsg('Duplicate card rejected by server.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to create card');
      }
    }
  };

  const handleSaveEdit = async (id: string) => {
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await updateCard(id, { text: editingText.trim() });
      setEditingId(null);
      setEditingText('');
      setStatusMsg('Card updated.');
      await loadCards();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update card');
    }
  };

  const handleDelete = async (id: string) => {
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await deleteCard(id);
      setStatusMsg('Card removed.');
      await loadCards();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete card');
    }
  };

  return (
    <div className="app-scroll-main">
      <div
        style={{
          width: '100%',
          maxWidth: '960px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-3)',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button type="button" onClick={onBack}>
              ← Lobby
            </button>
            <h1 style={{ margin: 0, fontSize: 'var(--text-xl)' }}>
              Question Card Editor
            </h1>
          </div>
          <span
            className={`badge ${lowBank ? 'badge-warn' : 'badge-ok'}`}
            data-testid="low-card-badge"
          >
            {bucketCount} cards in bucket {lowBank ? '(< 30 low bank!)' : ''}
          </span>
        </div>

        <section className="card">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '0.5rem',
            }}
          >
            <label className="field">
              <span className="field-label">Game</span>
              <select
                className="select"
                value={game}
                onChange={(e) => {
                  const next = e.target.value;
                  setGame(next);
                  setKind(next === 'truth-or-dare' ? 'truth' : 'prompt');
                }}
              >
                {QUESTION_GAMES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span className="field-label">Level</span>
              <select
                className="select"
                value={level}
                onChange={(e) => handleLevelChange(e.target.value as CardLevel)}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
                <option value="wild">Wild (Non-veg only)</option>
              </select>
            </label>

            <label className="field">
              <span className="field-label">Filter</span>
              <select
                className="select"
                value={mode}
                onChange={(e) => handleModeChange(e.target.value as CardMode)}
              >
                <option value="veg" disabled={level === 'wild'}>
                  Veg
                </option>
                <option value="nonveg">Non-veg</option>
              </select>
            </label>

            <label className="field">
              <span className="field-label">Kind</span>
              <select
                className="select"
                value={kind}
                onChange={(e) => setKind(e.target.value as CardKind)}
              >
                <option value="truth">Truth</option>
                <option value="dare">Dare</option>
                <option value="prompt">Prompt</option>
              </select>
            </label>

            <label className="field">
              <span className="field-label">Search</span>
              <input
                className="input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search text..."
              />
            </label>
          </div>
        </section>

        <section className="card">
          <form
            onSubmit={handleAdd}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}
          >
            <label className="field">
              <span className="field-label">Add New Card</span>
              <textarea
                className="textarea"
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="Write a unique card prompt..."
              />
            </label>

            {isDuplicateDraft && (
              <div className="banner banner-warn">
                Duplicate detected: this card already exists in this bucket.
              </div>
            )}
            {errorMsg && <div className="banner banner-danger">{errorMsg}</div>}
            {statusMsg && <div className="banner badge-ok">{statusMsg}</div>}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="submit"
                className="btn-primary"
                disabled={!newText.trim() || isDuplicateDraft}
              >
                Add Card
              </button>
            </div>
          </form>
        </section>

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <strong style={{ fontSize: 'var(--text-base)' }}>
            Cards ({loading ? 'Loading…' : filteredCards.length})
          </strong>
          {filteredCards.map((c) => (
            <div
              key={c.id}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                padding: '0.55rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-elevated)',
              }}
            >
              {editingId === c.id ? (
                <div style={{ flex: '1 1 100%', display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <input
                    className="input"
                    style={{ flex: '1 1 220px' }}
                    value={editingText}
                    onChange={(e) => setEditingText(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-primary btn-compact"
                    onClick={() => void handleSaveEdit(c.id)}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => setEditingId(null)}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                    <div>{c.text}</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                      {c.kind} · {c.level} · {c.mode}
                      {c.isReserve ? ' · reserve' : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    <button
                      type="button"
                      className="btn-compact"
                      onClick={() => {
                        setEditingId(c.id);
                        setEditingText(c.text);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-danger btn-compact"
                      onClick={() => void handleDelete(c.id)}
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

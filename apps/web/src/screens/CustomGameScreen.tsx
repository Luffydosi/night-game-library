import { useEffect, useState } from 'react';
import type { CustomGameDto, CustomGameSettingsDto } from '@ngl/engines';
import {
  createCustomGame,
  deleteCustomGame,
  fetchCustomGames,
  updateCustomGame,
} from '../net/api';

export interface CustomGameScreenProps {
  readonly onBack: () => void;
  readonly onLaunchGame: (
    slug: string,
    settings: Readonly<Record<string, unknown>>
  ) => void;
}

export function CustomGameScreen({
  onBack,
  onLaunchGame,
}: CustomGameScreenProps) {
  const [games, setGames] = useState<CustomGameDto[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [rulesText, setRulesText] = useState('');
  const [deckType, setDeckType] = useState<CustomGameSettingsDto['deckType']>(
    'standard-52'
  );
  const [handSize, setHandSize] = useState(5);
  const [visibility, setVisibility] = useState<'hidden' | 'open'>('hidden');
  const [turnOrder, setTurnOrder] = useState<'clockwise' | 'free'>('clockwise');
  const [customCardsRaw, setCustomCardsRaw] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await fetchCustomGames();
      setGames(res.games ?? []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load custom games');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setRulesText('');
    setDeckType('standard-52');
    setHandSize(5);
    setVisibility('hidden');
    setTurnOrder('clockwise');
    setCustomCardsRaw('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    const customCards =
      deckType === 'custom-text'
        ? customCardsRaw
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
        : undefined;

    const settings: CustomGameSettingsDto = {
      deckType,
      handSize: Math.max(1, Math.min(26, handSize)),
      visibility,
      turnOrder,
      ...(customCards ? { customCards } : {}),
    };

    try {
      if (editingId) {
        await updateCustomGame(editingId, {
          name: name.trim(),
          rulesText: rulesText.trim(),
          settings,
        });
        setStatusMsg('Custom game updated.');
      } else {
        await createCustomGame({
          name: name.trim(),
          rulesText: rulesText.trim(),
          settings,
        });
        setStatusMsg('Custom game saved for the group.');
      }
      resetForm();
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save custom game');
    }
  };

  const handleEdit = (g: CustomGameDto) => {
    setEditingId(g.id);
    setName(g.name);
    setRulesText(g.rulesText);
    setDeckType(g.settings.deckType);
    setHandSize(g.settings.handSize);
    setVisibility(g.settings.visibility);
    setTurnOrder(g.settings.turnOrder);
    setCustomCardsRaw((g.settings.customCards ?? []).join('\n'));
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCustomGame(id);
      if (editingId === id) resetForm();
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete');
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
            Make Your Own Card Game
          </h1>
        </div>

        <section className="card">
          <form
            onSubmit={handleSave}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}
          >
            <label className="field">
              <span className="field-label">Game Name</span>
              <input
                className="input"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Friday House Bluff"
              />
            </label>

            <label className="field">
              <span className="field-label">
                Rules Page (players enforce together with Undo by Vote)
              </span>
              <textarea
                className="textarea"
                required
                value={rulesText}
                onChange={(e) => setRulesText(e.target.value)}
                placeholder="Explain setup, play actions, and how someone wins..."
              />
            </label>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '0.5rem',
              }}
            >
              <label className="field">
                <span className="field-label">Deck Type</span>
                <select
                  className="select"
                  value={deckType}
                  onChange={(e) =>
                    setDeckType(
                      e.target.value as CustomGameSettingsDto['deckType']
                    )
                  }
                >
                  <option value="standard-52">Standard 52</option>
                  <option value="double-52">Double 52 (104)</option>
                  <option value="custom-text">Custom Text Cards</option>
                </select>
              </label>

              <label className="field">
                <span className="field-label">Cards per Hand</span>
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={26}
                  value={handSize}
                  onChange={(e) => setHandSize(Number(e.target.value) || 1)}
                />
              </label>

              <label className="field">
                <span className="field-label">Hands Visibility</span>
                <select
                  className="select"
                  value={visibility}
                  onChange={(e) =>
                    setVisibility(e.target.value as 'hidden' | 'open')
                  }
                >
                  <option value="hidden">Hidden Hands</option>
                  <option value="open">Open Hands</option>
                </select>
              </label>

              <label className="field">
                <span className="field-label">Turn Order</span>
                <select
                  className="select"
                  value={turnOrder}
                  onChange={(e) =>
                    setTurnOrder(e.target.value as 'clockwise' | 'free')
                  }
                >
                  <option value="clockwise">Clockwise</option>
                  <option value="free">Free / Any Player</option>
                </select>
              </label>
            </div>

            {deckType === 'custom-text' && (
              <label className="field">
                <span className="field-label">
                  Custom Cards (one card per line)
                </span>
                <textarea
                  className="textarea"
                  value={customCardsRaw}
                  onChange={(e) => setCustomCardsRaw(e.target.value)}
                  placeholder={'Wild Swap\nSkip Next\nDouble Points'}
                />
              </label>
            )}

            {errorMsg && <div className="banner banner-danger">{errorMsg}</div>}
            {statusMsg && <div className="banner badge-ok">{statusMsg}</div>}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              {editingId && (
                <button type="button" onClick={resetForm}>
                  Cancel Edit
                </button>
              )}
              <button type="submit" className="btn-primary">
                {editingId ? 'Save Changes' : 'Save Custom Game'}
              </button>
            </div>
          </form>
        </section>

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <strong style={{ fontSize: 'var(--text-base)' }}>
            Saved Group Games ({games.length})
          </strong>
          {games.length === 0 ? (
            <span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
              No custom games yet. Create one above!
            </span>
          ) : (
            games.map((g) => (
              <div
                key={g.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                  padding: '0.65rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                }}
              >
                <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                  <strong>{g.name}</strong>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                    {g.settings.deckType} · {g.settings.handSize} cards ·{' '}
                    {g.settings.visibility} · {g.settings.turnOrder}
                  </div>
                  <p style={{ margin: '0.3rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    {g.rulesText}
                  </p>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  <button
                    type="button"
                    className="btn-primary btn-compact"
                    onClick={() =>
                      onLaunchGame(
                        `custom:${g.id}`,
                        g.settings as unknown as Record<string, unknown>
                      )
                    }
                  >
                    Select in Lobby
                  </button>
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => handleEdit(g)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-danger btn-compact"
                    onClick={() => void handleDelete(g.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}

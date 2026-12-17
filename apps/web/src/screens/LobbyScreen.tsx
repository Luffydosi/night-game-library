import { useEffect, useMemo, useState } from 'react';
import {
  type AuthUserDto,
  type CustomGameDto,
  type DifficultyLevel,
  type LeaderboardEntryDto,
} from '@ngl/engines';
import { listGamesForPlayerCount } from '@ngl/games/registry';
import { createInviteCode, fetchCustomGames, fetchLeaderboard, fetchQuotaStatus, type QuotaStatusDto } from '../net/api';
import type { RoomClientState } from '../net/roomClient';
import { PlayerBadge } from '../components/PlayerBadge';

export type LobbySubView =
  | 'lobby'
  | 'cards'
  | 'custom'
  | 'capsules'
  | 'physical';

export interface LobbyScreenProps {
  readonly user: AuthUserDto;
  readonly room: RoomClientState;
  readonly onSelectGame: (
    game: string | null,
    settings?: Readonly<Record<string, unknown>>
  ) => void;
  readonly onSetReady: (ready: boolean) => void;
  readonly onSetNonveg: (nonvegOk: boolean) => void;
  readonly onStartMatch: (
    game?: string,
    settings?: Readonly<Record<string, unknown>>
  ) => void;
  readonly onOpenSubView: (view: LobbySubView) => void;
  readonly onLogout: () => void;
  readonly onLogoutAll?: () => void;
}

export function LobbyScreen({
  user,
  room,
  onSelectGame,
  onSetReady,
  onSetNonveg,
  onStartMatch,
  onOpenSubView,
  onLogout,
  onLogoutAll,
}: LobbyScreenProps) {
  const [quota, setQuota] = useState<QuotaStatusDto | null>(null);
  const [showBeta, setShowBeta] = useState(false);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [questionMode, setQuestionMode] = useState<'veg' | 'nonveg'>('veg');
  const [questionLevel, setQuestionLevel] = useState<
    'easy' | 'medium' | 'hard' | 'wild'
  >('easy');
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntryDto[]>([]);
  const [customGames, setCustomGames] = useState<CustomGameDto[]>([]);

  useEffect(() => {
    fetchLeaderboard()
      .then((res) => setLeaderboard(res.leaderboard ?? []))
      .catch(() => {});
    fetchCustomGames()
      .then((res) => setCustomGames(res.games ?? []))
      .catch(() => {});
  }, []);

  const lobby = room.lobby;
  const players = lobby?.players ?? [];
  const connectedCount = players.filter((p) => p.connected).length;
  const effectivePlayerCount = Math.max(2, connectedCount);
  useEffect(() => {
    void fetchQuotaStatus()
      .then((q) => setQuota(q))
      .catch(() => {});
  }, [lobby?.sessionGamesPlayed]);

  const selfPlayer = players.find((p) => p.userId === user.id);
  const isHost = lobby?.hostUserId === user.id;

  const visibleGames = useMemo(() => {
    const statuses: ('ready' | 'beta')[] = showBeta ? ['ready', 'beta'] : ['ready'];
    const filtered = listGamesForPlayerCount(effectivePlayerCount, {
      includeWinnerStays: true,
      statuses,
    });
    const q = search.trim().toLowerCase();
    if (!q) return filtered;
    return filtered.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q) ||
        g.engine.toLowerCase().includes(q)
    );
  }, [effectivePlayerCount, showBeta, search]);

  const handleGenerateInvite = async () => {
    setInviteError(null);
    try {
      const res = await createInviteCode();
      setInviteCode(res.inviteCode);
    } catch (err) {
      setInviteError(
        err instanceof Error ? err.message : 'Unable to generate invite code'
      );
    }
  };

  const currentSettings = useMemo(
    () => ({
      difficulty,
      mode: questionMode,
      level: questionLevel,
    }),
    [difficulty, questionMode, questionLevel]
  );

  const selectedGame = lobby?.selectedGame ?? null;

  return (
    <div className="app-scroll-main">
      <div className="lobby-grid">
        {/* Left Main Column: Players, Settings, Catalog */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', minWidth: 0 }}>
          {/* Online Player Strip + Controls */}
          <section className="card" aria-label="Online players">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                marginBottom: '0.6rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 'var(--text-lg)' }}>
                  Room ({connectedCount}/5 online)
                </strong>
                <span
                  className={`badge ${lobby?.effectiveNonvegActive ? 'badge-warn' : 'badge-ok'}`}
                  data-testid="nonveg-aggregate-status"
                >
                  {lobby?.effectiveNonvegActive ? 'Non-veg active' : 'Veg fallback'}
                </span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                <button
                  type="button"
                  className={selfPlayer?.ready ? 'btn-teal' : 'btn-primary'}
                  disabled={!room.canAct}
                  onClick={() => onSetReady(!(selfPlayer?.ready ?? false))}
                >
                  {selfPlayer?.ready ? '✓ Ready (Tap to Unready)' : 'Tap Ready'}
                </button>
                <button
                  type="button"
                  className={room.selfNonvegOk ? 'btn-warn' : ''}
                  disabled={!room.canAct}
                  onClick={() => onSetNonveg(!room.selfNonvegOk)}
                  aria-pressed={room.selfNonvegOk}
                >
                  {room.selfNonvegOk ? 'My Non-veg: Opted In' : 'My Non-veg: Off'}
                </button>
              </div>
            </div>

            {quota && quota.nearLimit && (
              <div className="banner banner-warn" style={{ marginBottom: '0.65rem' }}>
                Free-plan room usage is high today ({quota.requestsToday.toLocaleString()} /{' '}
                {quota.dailyLimit.toLocaleString()} requests). Consider saving exports or pacing rapid live rounds.
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {players.length === 0 ? (
                <span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
                  Connecting to room…
                </span>
              ) : (
                players.map((p, idx) => (
                  <PlayerBadge
                    key={p.userId}
                    displayName={p.displayName}
                    avatar={p.avatar}
                    fallbackIndex={idx}
                    connected={p.connected}
                    ready={p.ready}
                    isHost={p.userId === lobby?.hostUserId}
                    isChampion={p.userId === lobby?.sessionFiveGameLeaderId}
                  />
                ))
              )}
            </div>

            {lobby?.winnerStaysQueue && (
              <div
                style={{
                  marginTop: '0.65rem',
                  padding: '0.5rem 0.65rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  fontSize: 'var(--text-xs)',
                }}
              >
                <strong>Winner-Stays Queue (Round {lobby.winnerStaysQueue.round}):</strong>{' '}
                Seated: {lobby.winnerStaysQueue.activePlayers.length} · Waiting:{' '}
                {lobby.winnerStaysQueue.waitingQueue.length}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '0.5rem',
                marginTop: '0.75rem',
              }}
            >
              <button type="button" onClick={handleGenerateInvite}>
                Generate One-Time Invite
              </button>
              <button
                type="button"
                className="btn-teal"
                onClick={() => onOpenSubView('physical')}
              >
                Same room, physical
              </button>
              <button type="button" onClick={() => onOpenSubView('cards')}>
                Card Editor
              </button>
              <button type="button" onClick={() => onOpenSubView('custom')}>
                Custom Games
              </button>
              <button type="button" onClick={() => onOpenSubView('capsules')}>
                ★ Time Capsules
              </button>
            </div>

            {inviteCode && (
              <div
                className="banner badge-ok"
                style={{ marginTop: '0.6rem' }}
                data-testid="generated-invite-banner"
              >
                <span>
                  One-time invite code: <strong>{inviteCode}</strong>
                </span>
                <button
                  type="button"
                  className="btn-compact"
                  onClick={() => navigator.clipboard?.writeText(inviteCode).catch(() => {})}
                >
                  Copy
                </button>
              </div>
            )}
            {inviteError && (
              <div className="banner banner-danger" style={{ marginTop: '0.6rem' }}>
                <span>{inviteError}</span>
              </div>
            )}
          </section>

          {/* Host Match Settings & Launch */}
          <section className="card" aria-label="Game picker">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                marginBottom: '0.65rem',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
                  Game Library
                </h2>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                  Showing games compatible with {effectivePlayerCount} players
                </span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                <button
                  type="button"
                  className={showBeta ? 'btn-primary btn-compact' : 'btn-compact'}
                  onClick={() => setShowBeta((v) => !v)}
                  aria-pressed={showBeta}
                >
                  {showBeta ? '✓ Beta Shown' : 'Show Beta'}
                </button>
                {selectedGame && (
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={!room.canAct || connectedCount < 2 || !isHost}
                    onClick={() => onStartMatch(selectedGame, currentSettings)}
                  >
                    {isHost ? `Start ${selectedGame}` : `Host starts ${selectedGame}`}
                  </button>
                )}
              </div>
            </div>
            {room.lastError && (
              <div role="alert" style={{ color: '#ffb4b4', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                {room.lastError}
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: '0.5rem',
                marginBottom: '0.75rem',
              }}
            >
              <label className="field">
                <span className="field-label">Search Games</span>
                <input
                  className="input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by name or engine"
                />
              </label>

              <label className="field">
                <span className="field-label">Timer / Difficulty</span>
                <select
                  className="select"
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as DifficultyLevel)
                  }
                >
                  <option value="easy">Easy (60s)</option>
                  <option value="medium">Medium (30s)</option>
                  <option value="hard">Hard (12s)</option>
                </select>
              </label>

              <label className="field">
                <span className="field-label">Card Level</span>
                <select
                  className="select"
                  value={questionLevel}
                  onChange={(e) =>
                    setQuestionLevel(
                      e.target.value as 'easy' | 'medium' | 'hard' | 'wild'
                    )
                  }
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                  <option value="wild">Wild (Non-veg only)</option>
                </select>
              </label>

              <label className="field">
                <span className="field-label">Card Mode</span>
                <select
                  className="select"
                  value={questionMode}
                  onChange={(e) =>
                    setQuestionMode(e.target.value as 'veg' | 'nonveg')
                  }
                >
                  <option value="veg">Veg</option>
                  <option value="nonveg">Non-veg (70/30 if all opt in)</option>
                </select>
              </label>
            </div>

            {visibleGames.length === 0 ? (
              <div
                style={{
                  padding: '1rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-secondary)',
                  fontSize: 'var(--text-sm)',
                }}
              >
                No <strong>ready</strong> games match this filter yet. Toggle{' '}
                <strong>Show Beta</strong> or try <strong>Custom Games</strong> or{' '}
                <strong>Same room, physical</strong> while games roll out in Phases (b)–(e).
              </div>
            ) : (
              <div className="catalog-grid">
                {visibleGames.map((g) => {
                  const isSelected = selectedGame === g.slug;
                  return (
                    <button
                      key={g.slug}
                      type="button"
                      data-game-slug={g.slug}
                      className={isSelected ? 'btn-primary' : ''}
                      style={{
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        textAlign: 'left',
                        padding: '0.65rem 0.75rem',
                      }}
                      disabled={!isHost || !room.canAct}
                      onClick={() => onSelectGame(g.slug, currentSettings)}
                    >
                      <span style={{ fontWeight: 700 }}>{g.name}</span>
                      <span style={{ fontSize: 'var(--text-xs)', opacity: 0.85 }}>
                        {g.engine} · {g.minPlayers}–{g.maxPlayers}p ·{' '}
                        {g.adaptationMode} · {g.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {customGames.length > 0 && (
              <div style={{ marginTop: '0.85rem' }}>
                <strong style={{ fontSize: 'var(--text-sm)' }}>
                  Group Custom Card Games
                </strong>
                <div className="catalog-grid" style={{ marginTop: '0.45rem' }}>
                  {customGames.map((cg) => {
                    const slug = `custom:${cg.id}`;
                    const isSelected = selectedGame === slug;
                    return (
                      <button
                        key={cg.id}
                        type="button"
                        className={isSelected ? 'btn-primary' : ''}
                        style={{
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          textAlign: 'left',
                        }}
                        disabled={!isHost || !room.canAct}
                        onClick={() => onSelectGame(slug, cg.settings as unknown as Record<string, unknown>)}
                      >
                        <strong>{cg.name}</strong>
                        <span style={{ fontSize: 'var(--text-xs)', opacity: 0.85 }}>
                          {cg.settings.deckType} · {cg.settings.handSize} cards ·{' '}
                          {cg.settings.visibility}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar: Leaderboard, 5-Game Champion, Export */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', minWidth: 0 }}>
          <section className="card" aria-label="Night Points Leaderboard">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                marginBottom: '0.5rem',
              }}
            >
              <h2 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
                Night Points
              </h2>
              <span className="badge">
                Session {lobby?.sessionGamesPlayed ?? 0}/5
              </span>
            </div>

            {lobby?.sessionFiveGameLeaderId && (
              <div className="banner badge-ok" style={{ marginBottom: '0.6rem' }}>
                <span>
                  👑 5-Game Champion:{' '}
                  <strong>
                    {players.find(
                      (p) => p.userId === lobby.sessionFiveGameLeaderId
                    )?.displayName ?? lobby.sessionFiveGameLeaderId}
                  </strong>{' '}
                  picks next!
                </span>
              </div>
            )}

            {leaderboard.length === 0 ? (
              <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                Finish a match to record average Night Points per game.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {leaderboard.map((entry, idx) => (
                  <div
                    key={entry.userId}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      padding: '0.45rem 0.6rem',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-elevated)',
                    }}
                  >
                    <PlayerBadge
                      displayName={entry.displayName}
                      avatar={entry.avatar}
                      fallbackIndex={idx}
                      isChampion={entry.userId === lobby?.sessionFiveGameLeaderId}
                      compact
                    />
                    <div style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      <div style={{ fontWeight: 700, fontSize: 'var(--text-sm)' }}>
                        {entry.avgNightPoints.toFixed(2)} avg
                      </div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                        {entry.totalNightPoints} pts · {entry.gamesPlayed}g
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card" aria-label="Account and backup">
            <h2 style={{ margin: '0 0 0.5rem', fontSize: 'var(--text-base)' }}>
              Group Backup & Account
            </h2>
            <p style={{ margin: '0 0 0.7rem', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              Signed in as <strong>@{user.username}</strong>. Download a weekly JSON
              backup of matches, cards, capsules, and reports.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
              <a
                className="btn"
                href="/api/admin/export"
                download="night-game-library-export.json"
              >
                Weekly DB Export
              </a>
              {quota && (
                <span className="badge" title={`UTC Date: ${quota.dateKey}`}>
                  Quota: {quota.requestsToday.toLocaleString()}/{quota.dailyLimit.toLocaleString()}
                </span>
              )}
              <button type="button" className="btn-danger" onClick={onLogout}>
                Log Out
              </button>
              {onLogoutAll && (
                <button type="button" className="btn-compact" onClick={onLogoutAll}>
                  Log Out All Devices
                </button>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

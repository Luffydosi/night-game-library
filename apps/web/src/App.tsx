import { useEffect, useMemo, useRef, useState } from 'react';
import type { AuthUserDto } from '@ngl/engines';
import { fetchAuthStatus, logoutAccount, logoutAllDevices } from './net/api';
import {
  createInitialRoomState,
  RoomWsClient,
  type RoomClientState,
} from './net/roomClient';
import { useVisualViewport, useWakeLock } from './utils/viewport';
import { AuthScreen } from './screens/AuthScreen';
import { LobbyScreen, type LobbySubView } from './screens/LobbyScreen';
import { CardEditorScreen } from './screens/CardEditorScreen';
import { CustomGameScreen } from './screens/CustomGameScreen';
import { TimeCapsuleScreen } from './screens/TimeCapsuleScreen';
import { PhysicalScorePadScreen } from './screens/PhysicalScorePadScreen';
import { GameShell } from './components/GameShell';
import { getGameView, preloadGameView } from './games/registry';

export function App() {
  useVisualViewport();

  const clientRef = useRef<RoomWsClient | null>(null);
  if (!clientRef.current) {
    clientRef.current = new RoomWsClient();
  }
  const client = clientRef.current;

  const [authLoading, setAuthLoading] = useState(true);
  const [initialized, setInitialized] = useState(true);
  const [user, setUser] = useState<AuthUserDto | null>(null);
  const [room, setRoom] = useState<RoomClientState>(() =>
    createInitialRoomState()
  );
  const [subView, setSubView] = useState<LobbySubView>('lobby');
  const [loadedGameSlug, setLoadedGameSlug] = useState<string | null>(null);

  const inActiveMatch = Boolean(user && room.matchId && room.game);
  useWakeLock(inActiveMatch);

  useEffect(() => {
    const selected = room.lobby?.selectedGame;
    if (selected) {
      void preloadGameView(selected).catch(() => {});
    }
  }, [room.lobby?.selectedGame]);

  useEffect(() => {
    const slug = room.game;
    if (!slug) {
      setLoadedGameSlug(null);
      return;
    }
    let active = true;
    void preloadGameView(slug)
      .catch(() => {})
      .finally(() => {
        if (active) setLoadedGameSlug(slug);
      });
    return () => {
      active = false;
    };
  }, [room.game]);

  useEffect(() => {
    const unsubscribe = client.subscribe(setRoom);
    return () => {
      unsubscribe();
      client.disconnect();
    };
  }, [client]);

  useEffect(() => {
    let active = true;
    fetchAuthStatus()
      .then((res) => {
        if (!active) return;
        setInitialized(res.initialized);
        setUser(res.user);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      client.connect();
    } else {
      client.disconnect();
    }
  }, [user, client]);

  const handleLogout = async () => {
    client.disconnect();
    await logoutAccount().catch(() => {});
    setUser(null);
    setSubView('lobby');
  };

  const handleLogoutAll = async () => {
    client.disconnect();
    await logoutAllDevices().catch(() => {});
    setUser(null);
    setSubView('lobby');
  };

  const viewRecord = useMemo(() => {
    if (!room.view || typeof room.view !== 'object') return null;
    return room.view as Record<string, unknown>;
  }, [room.view]);

  const activeTurnPlayerId =
    viewRecord && typeof viewRecord.currentPlayerId === 'string'
      ? viewRecord.currentPlayerId
      : viewRecord && typeof viewRecord.activePlayerId === 'string'
        ? viewRecord.activePlayerId
        : null;

  const matchScores =
    viewRecord &&
    viewRecord.scores &&
    typeof viewRecord.scores === 'object' &&
    !Array.isArray(viewRecord.scores)
      ? (viewRecord.scores as Record<string, number>)
      : null;

  const supportsSkip = Boolean(
    room.game &&
      [
        'truth-or-dare',
        'spin-the-bottle',
        'never-have-i-ever',
        'would-you-rather',
        'most-likely-to',
        'hot-seat',
        'yes-or-no',
        'this-or-that',
        'paranoia',
        'hot-takes',
        'compliment-roulette',
        'memory-lane',
        'two-truths-one-lie',
        'how-well-do-you-know-me',
        'heads-up',
      ].includes(room.game)
  );
  const supportsUndoVote = Boolean(
    room.game && (room.game.startsWith('custom:') || room.lobby?.selectedSettings?.allowUndo === true)
  );

  if (authLoading) {
    return (
      <div
        className="app-container"
        style={{ alignItems: 'center', justifyContent: 'center' }}
      >
        <div className="card">Loading Night Game Library…</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="app-container">
        <AuthScreen
          initialized={initialized}
          onAuthenticated={(authedUser) => {
            setInitialized(true);
            setUser(authedUser);
          }}
        />
      </div>
    );
  }

  const matchViewReady = Boolean(inActiveMatch && room.game && loadedGameSlug === room.game);
  const ActiveGameView = matchViewReady && room.game ? getGameView(room.game) : null;

  return (
    <div className="app-container">
      {/* Global Protocol / Safety Banners */}
      {room.versionMismatch && (
        <div className="banner banner-warn" role="alert">
          <span>
            New app update available (server v{room.versionMismatch}). Reload to
            stay in sync.
          </span>
          <button
            type="button"
            className="btn-primary btn-compact"
            onClick={() => window.location.reload()}
          >
            Reload App
          </button>
        </div>
      )}

      {room.supersededByDevice && (
        <div className="banner banner-warn" role="status">
          <span>
            View-only mode: your newest device ({room.supersededByDevice}) is
            currently active.
          </span>
          <button
            type="button"
            className="btn-compact"
            onClick={() => client.requestResync()}
          >
            Make This Device Active
          </button>
        </div>
      )}

      {room.quotaExceededMessage && (
        <div className="banner banner-danger" role="alert">
          <span>{room.quotaExceededMessage}</span>
        </div>
      )}

      {(room.connectionStatus === 'reconnecting' ||
        room.connectionStatus === 'disconnected') && (
        <div className="banner banner-warn" role="status">
          <span>
            {room.connectionStatus === 'reconnecting'
              ? `Reconnecting to room (attempt ${room.reconnectAttempt})…`
              : 'Disconnected from room.'}
          </span>
          <button
            type="button"
            className="btn-compact"
            onClick={() => client.requestResync()}
          >
            Reconnect Now
          </button>
        </div>
      )}

      {/* Header bar shown in lobby & utility screens */}
      {!inActiveMatch && (
        <header className="app-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <strong style={{ fontSize: 'var(--text-lg)' }}>
              Night Game Library
            </strong>
            <span
              className={`badge ${room.connectionStatus === 'connected' ? 'badge-ok' : 'badge-warn'}`}
            >
              {room.connectionStatus}
            </span>
          </div>

          <nav className="app-nav" aria-label="Workspace navigation">
            <button
              type="button"
              className={subView === 'lobby' ? 'btn-primary btn-compact' : 'btn-compact'}
              onClick={() => setSubView('lobby')}
            >
              Lobby
            </button>
            <button
              type="button"
              className={subView === 'cards' ? 'btn-primary btn-compact' : 'btn-compact'}
              onClick={() => setSubView('cards')}
            >
              Cards
            </button>
            <button
              type="button"
              className={subView === 'custom' ? 'btn-primary btn-compact' : 'btn-compact'}
              onClick={() => setSubView('custom')}
            >
              Custom
            </button>
            <button
              type="button"
              className={subView === 'capsules' ? 'btn-primary btn-compact' : 'btn-compact'}
              onClick={() => setSubView('capsules')}
            >
              Capsules
            </button>
            <button
              type="button"
              className={subView === 'physical' ? 'btn-primary btn-compact' : 'btn-compact'}
              onClick={() => setSubView('physical')}
            >
              Physical
            </button>
          </nav>
        </header>
      )}

      {inActiveMatch && room.matchId && room.game ? (
        ActiveGameView ? (
          <GameShell
          room={room}
          currentUserId={user.id}
          activeTurnPlayerId={activeTurnPlayerId}
          scores={matchScores}
          supportsSkip={supportsSkip}
          supportsUndoVote={supportsUndoVote}
          onSendChat={(kind, body) => client.sendChat(kind, body)}
          onProposeSkip={() => client.proposeSkip()}
          onVoteSkip={(accept) => client.voteSkip(accept)}
          onProposeUndo={() => client.proposeUndo()}
          onVoteUndo={(accept) => client.voteUndo(accept)}
          onTogglePause={(paused) => client.pauseMatch(paused)}
          onAbortMatch={() => client.abortMatch()}
          onRematch={() => {
            const gameSlug = room.game ?? room.lobby?.selectedGame;
            if (gameSlug) {
              client.startMatch(gameSlug, room.lobby?.selectedSettings);
            }
          }}
          onLeaveToLobby={() => client.leaveEndedMatch()}
        >
          <ActiveGameView
            game={room.game}
            matchId={room.matchId}
            userId={user.id}
            view={room.view}
            canAct={room.canAct}
            movePending={room.movePending}
            lobby={room.lobby}
            onSendMove={(move) => client.sendMove(move)}
            onLiveInput={(frame) => client.sendLiveInput(frame)}
            onProposeSkip={() => client.proposeSkip()}
            onProposeUndo={() => client.proposeUndo()}
          />
        </GameShell>
        ) : (
          <div className="loading-stage" role="status" style={{ padding: '1rem', textAlign: 'center' }}>
            Preparing game board…
          </div>
        )
      ) : subView === 'cards' ? (
        <CardEditorScreen onBack={() => setSubView('lobby')} />
      ) : subView === 'custom' ? (
        <CustomGameScreen
          onBack={() => setSubView('lobby')}
          onLaunchGame={(slug, settings) => {
            client.selectGame(slug, settings);
            setSubView('lobby');
          }}
        />
      ) : subView === 'capsules' ? (
        <TimeCapsuleScreen user={user} onBack={() => setSubView('lobby')} />
      ) : subView === 'physical' ? (
        <PhysicalScorePadScreen
          room={room}
          onUpdatePhysicalScore={(payload) => client.updatePhysicalScore(payload)}
          onBack={() => setSubView('lobby')}
        />
      ) : (
        <LobbyScreen
          user={user}
          room={room}
          onSelectGame={(game, settings) => client.selectGame(game, settings)}
          onSetReady={(ready) => client.setReady(ready)}
          onSetNonveg={(nonvegOk) => client.setNonveg(nonvegOk)}
          onStartMatch={(game, settings) => client.startMatch(game, settings)}
          onOpenSubView={setSubView}
          onLogout={() => void handleLogout()}
          onLogoutAll={() => void handleLogoutAll()}
        />
      )}
    </div>
  );
}

import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { getGameMetadata } from '@ngl/games/registry';
import { computeServerRemainingSeconds, type RoomClientState } from '../net/roomClient';
import {
  getAudioPrefs,
  playSfx,
  setSoundEnabled,
  setVibrationEnabled,
  subscribeAudioPrefs,
  vibrate,
} from '../utils/audio';
import { PlayerBadge } from './PlayerBadge';
import { ChatDrawer, ChatPanel } from './ChatDrawer';
import { TutorialModal } from './TutorialModal';
import { ReportProblemModal } from './ReportProblemModal';

export interface GameShellProps {
  readonly room: RoomClientState;
  readonly currentUserId: string;
  readonly activeTurnPlayerId?: string | null;
  readonly scores?: Readonly<Record<string, number>> | null;
  readonly supportsSkip?: boolean;
  readonly supportsUndoVote?: boolean;
  readonly actionsBar?: ReactNode;
  readonly children: ReactNode;
  readonly onSendChat: (kind: 'text' | 'reaction', body: string) => void;
  readonly onProposeSkip: () => void;
  readonly onVoteSkip: (accept: boolean) => void;
  readonly onProposeUndo: () => void;
  readonly onVoteUndo: (accept: boolean) => void;
  readonly onTogglePause?: (paused: boolean) => void;
  readonly onAbortMatch?: () => void;
  readonly onRematch?: () => void;
  readonly onLeaveToLobby?: () => void;
}

export function GameShell({
  room,
  currentUserId,
  activeTurnPlayerId,
  scores,
  supportsSkip = false,
  supportsUndoVote = false,
  actionsBar,
  children,
  onSendChat,
  onProposeSkip,
  onVoteSkip,
  onProposeUndo,
  onVoteUndo,
  onTogglePause,
  onAbortMatch,
  onRematch,
  onLeaveToLobby,
}: GameShellProps) {
  const [chatOpen, setChatOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [audioPrefs, setAudioPrefs] = useState(() => getAudioPrefs());
  const lastOutcomeSoundRef = useRef<string | null>(null);
  const [remainingSec, setRemainingSec] = useState<number | null>(() =>
    computeServerRemainingSeconds(room.turnDeadline, room.serverClockOffsetMs)
  );

  useEffect(() => subscribeAudioPrefs(() => setAudioPrefs(getAudioPrefs())), []);

  useEffect(() => {
    if (!room.matchEnded) {
      lastOutcomeSoundRef.current = null;
      return;
    }
    if (lastOutcomeSoundRef.current === room.matchEnded.matchId) return;
    lastOutcomeSoundRef.current = room.matchEnded.matchId;
    const winners = room.matchEnded.result.winnerIds ?? [];
    const didWin =
      room.matchEnded.result.coopWin === true || winners.includes(currentUserId);
    playSfx(didWin ? 'win' : 'lose');
    vibrate(didWin ? [25, 40, 25] : 30);
  }, [room.matchEnded, currentUserId]);

  useEffect(() => {
    const update = () => {
      setRemainingSec(
        computeServerRemainingSeconds(room.turnDeadline, room.serverClockOffsetMs)
      );
    };
    update();
    if (room.turnDeadline === null) return;
    const id = window.setInterval(update, 500);
    const hasActionsBar = Boolean(
    actionsBar ||
      supportsSkip ||
      supportsUndoVote ||
      (room.matchEnded && (onRematch || onLeaveToLobby))
  );

  return () => window.clearInterval(id);
  }, [room.turnDeadline, room.serverClockOffsetMs]);

  const meta = room.game ? getGameMetadata(room.game) : undefined;
  const players = room.lobby?.players ?? [];
  const activePlayerObj = players.find((p) => p.userId === activeTurnPlayerId);

  const unreadBadge = room.chatHistory.length;

  const hasActionsBar = Boolean(
    actionsBar ||
      supportsSkip ||
      supportsUndoVote ||
      (room.matchEnded && (onRematch || onLeaveToLobby))
  );

  return (
    <div className="game-shell" data-testid="game-shell">
      <div className="gs-landscape-rail">
        <header className="gs-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minWidth: 0 }}>
            <strong
              style={{
                fontSize: 'var(--text-sm)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {meta?.name ?? room.game ?? 'Active Match'}
            </strong>
            {remainingSec !== null && (
              <span
                className={`badge ${remainingSec <= 5 ? 'badge-danger' : 'badge-warn'}`}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                ⏱ {remainingSec}s
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
            {activePlayerObj && (
              <span className="badge">
                Turn: {activePlayerObj.displayName}
              </span>
            )}
            <button
              type="button"
              className="btn-compact"
              aria-pressed={audioPrefs.soundEnabled}
              onClick={() => setSoundEnabled(!audioPrefs.soundEnabled)}
              title={audioPrefs.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            >
              {audioPrefs.soundEnabled ? 'Sound On' : 'Muted'}
            </button>
            <button
              type="button"
              className="btn-compact"
              aria-pressed={audioPrefs.vibrationEnabled}
              onClick={() => setVibrationEnabled(!audioPrefs.vibrationEnabled)}
              title={audioPrefs.vibrationEnabled ? 'Disable vibration' : 'Enable vibration'}
            >
              {audioPrefs.vibrationEnabled ? 'Vibe On' : 'Vibe Off'}
            </button>
            {onTogglePause && !room.matchEnded && (
              <button
                type="button"
                className={room.pausedBy ? 'btn-warn btn-compact' : 'btn-compact'}
                disabled={!room.canAct}
                onClick={() => onTogglePause(!room.pausedBy)}
              >
                {room.pausedBy ? 'Resume' : 'Pause'}
              </button>
            )}
            <button
              type="button"
              className="btn-compact"
              onClick={() => setTutorialOpen(true)}
            >
              How to Play
            </button>
            <button
              type="button"
              className="btn-compact"
              onClick={() => setReportOpen(true)}
            >
              Report a problem
            </button>
            {onAbortMatch && !room.matchEnded && (
              confirmQuit ? (
                <span style={{ display: 'inline-flex', gap: '0.25rem' }}>
                  <button
                    type="button"
                    className="btn-danger btn-compact"
                    onClick={() => {
                      setConfirmQuit(false);
                      onAbortMatch();
                    }}
                  >
                    Confirm Quit
                  </button>
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => setConfirmQuit(false)}
                  >
                    Stay
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="btn-compact"
                  disabled={!room.canAct}
                  onClick={() => setConfirmQuit(true)}
                >
                  Quit
                </button>
              )
            )}
            {onLeaveToLobby && (
              <button
                type="button"
                className="btn-compact"
                onClick={onLeaveToLobby}
              >
                Lobby
              </button>
            )}
          </div>
        </header>

        <section className="gs-players" aria-label="Match players">
          {players.map((p, idx) => (
            <PlayerBadge
              key={p.userId}
              displayName={p.displayName}
              avatar={p.avatar}
              fallbackIndex={idx}
              score={scores ? scores[p.userId] : undefined}
              connected={p.connected}
              isActiveTurn={p.userId === activeTurnPlayerId}
              isHost={p.userId === room.lobby?.hostUserId}
              isChampion={p.userId === room.lobby?.sessionFiveGameLeaderId}
              compact
            />
          ))}
        </section>

        {hasActionsBar && (
          <section className="gs-actions" aria-label="Match controls">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', width: '100%' }}>
              {actionsBar}
              {supportsSkip && (
                <button
                  type="button"
                  className="btn-compact"
                  disabled={!room.canAct || Boolean(room.skipProposal)}
                  onClick={onProposeSkip}
                >
                  Ask to Skip
                </button>
              )}
              {supportsUndoVote && (
                <button
                  type="button"
                  className="btn-compact"
                  disabled={!room.canAct || Boolean(room.undoProposal)}
                  onClick={onProposeUndo}
                >
                  Undo by Vote
                </button>
              )}
              {room.matchEnded && (onRematch || onLeaveToLobby) && (
                <div style={{ marginLeft: 'auto', display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {onRematch && room.lobby?.hostUserId === currentUserId && (
                    <button
                      type="button"
                      className="btn-teal"
                      style={{ minHeight: '44px' }}
                      onClick={onRematch}
                    >
                      Rematch
                    </button>
                  )}
                  {onLeaveToLobby && (
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ minHeight: '44px' }}
                      onClick={onLeaveToLobby}
                    >
                      Back to Lobby
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      <main className="gs-board" aria-label="Game board">
        {room.lastError && (
          <div
            className="banner banner-danger"
            style={{ width: '100%', marginBottom: '0.4rem' }}
          >
            <span>{room.lastError}</span>
          </div>
        )}

        {room.skipProposal && room.skipProposal.status === 'pending' && (
          <div
            className="banner banner-warn"
            style={{ width: '100%', marginBottom: '0.4rem' }}
          >
            <span>
              Skip requested! Accept to draw a replacement card for the same player?
            </span>
            {room.skipProposal.requesterId !== currentUserId &&
            room.skipProposal.votes[currentUserId] === undefined ? (
              <div style={{ display: 'flex', gap: '0.35rem' }}>
                <button
                  type="button"
                  className="btn-primary btn-compact"
                  onClick={() => onVoteSkip(true)}
                >
                  Accept
                </button>
                <button
                  type="button"
                  className="btn-danger btn-compact"
                  onClick={() => onVoteSkip(false)}
                >
                  Decline
                </button>
              </div>
            ) : (
              <span className="badge">Waiting on group vote…</span>
            )}
          </div>
        )}

        {room.undoProposal && room.undoProposal.status === 'pending' && (
          <div
            className="banner banner-warn"
            style={{ width: '100%', marginBottom: '0.4rem' }}
          >
            <span>Undo last move proposed (seq #{room.undoProposal.targetSeq}).</span>
            {room.undoProposal.votes[currentUserId] === undefined ? (
              <div style={{ display: 'flex', gap: '0.35rem' }}>
                <button
                  type="button"
                  className="btn-primary btn-compact"
                  onClick={() => onVoteUndo(true)}
                >
                  Approve Undo
                </button>
                <button
                  type="button"
                  className="btn-danger btn-compact"
                  onClick={() => onVoteUndo(false)}
                >
                  Reject
                </button>
              </div>
            ) : (
              <span className="badge">Vote recorded</span>
            )}
          </div>
        )}

        {room.matchEnded && (
          <div
            className="card"
            style={{
              width: '100%',
              flexShrink: 0,
              marginBottom: '0.5rem',
              borderColor: 'var(--accent-primary)',
              background: 'var(--bg-elevated)',
              position: 'relative',
              zIndex: 2,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <strong>Match Complete — Night Points Awarded</strong>
              <span className="badge badge-ok">
                Session Game {room.matchEnded.sessionGamesPlayed}/5
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.45rem' }}>
              {players.map((p, idx) => (
                <PlayerBadge
                  key={p.userId}
                  displayName={p.displayName}
                  avatar={p.avatar}
                  fallbackIndex={idx}
                  score={`+${room.matchEnded?.nightPoints[p.userId] ?? 0} NP`}
                  isChampion={p.userId === room.matchEnded?.sessionFiveGameLeaderId}
                  compact
                />
              ))}
            </div>
          </div>
        )}

        <div
          style={{
            flex: '1 1 auto',
            width: '100%',
            minHeight: 0,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: room.matchEnded ? 'flex-start' : 'center',
            overflowY: 'auto',
          }}
        >
          <div
            className="play-surface"
            style={{
              width: '100%',
              flex: '1 1 auto',
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: room.matchEnded ? 'flex-start' : 'center',
            }}
          >
            {room.pausedBy && !room.matchEnded && (
              <div className="pause-overlay" role="dialog" aria-label="Match paused">
                <strong style={{ fontSize: 'var(--text-lg)' }}>Match Paused</strong>
                <span style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
                  Timers and movement are frozen for everyone.
                </span>
                {onTogglePause && room.canAct && (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => onTogglePause(false)}
                  >
                    Resume Match
                  </button>
                )}
              </div>
            )}
            <Suspense fallback={<div className="empty-state">Loading game board…</div>}>
              {children}
            </Suspense>
          </div>
        </div>
      </main>

      <div className="gs-chatbar">
        <button
          type="button"
          className="btn-teal gs-chat-toggle-btn"
          style={{ width: '100%' }}
          onClick={() => setChatOpen(true)}
        >
          <span>Chat ({unreadBadge})</span>
        </button>
      </div>

      <aside className="gs-desktop-chat" aria-label="Room chat">
        <ChatPanel
          messages={room.chatHistory}
          onSendChat={onSendChat}
          currentUserId={currentUserId}
        />
      </aside>

      <ChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        messages={room.chatHistory}
        onSendChat={onSendChat}
        currentUserId={currentUserId}
      />

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        gameMeta={meta ?? null}
      />

      <ReportProblemModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        game={room.game ?? 'unknown'}
        matchId={room.matchId}
        seq={room.seq}
        recentLog={room.recentLog}
      />
    </div>
  );
}

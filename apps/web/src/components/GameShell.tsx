import { useEffect, useState, type ReactNode } from 'react';
import { getGameMetadata } from '@ngl/games/registry';
import { computeServerRemainingSeconds, type RoomClientState } from '../net/roomClient';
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
  onLeaveToLobby,
}: GameShellProps) {
  const [chatOpen, setChatOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [remainingSec, setRemainingSec] = useState<number | null>(() =>
    computeServerRemainingSeconds(room.turnDeadline, room.serverClockOffsetMs)
  );

  useEffect(() => {
    const update = () => {
      setRemainingSec(
        computeServerRemainingSeconds(room.turnDeadline, room.serverClockOffsetMs)
      );
    };
    update();
    if (room.turnDeadline === null) return;
    const id = window.setInterval(update, 500);
    return () => window.clearInterval(id);
  }, [room.turnDeadline, room.serverClockOffsetMs]);

  const meta = room.game ? getGameMetadata(room.game) : undefined;
  const players = room.lobby?.players ?? [];
  const activePlayerObj = players.find((p) => p.userId === activeTurnPlayerId);

  const unreadBadge = room.chatHistory.length;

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

        <section className="gs-actions" aria-label="Match controls">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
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
          </div>
        </section>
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
            {onLeaveToLobby && (
              <div style={{ marginTop: '0.6rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ minHeight: '44px' }}
                  onClick={onLeaveToLobby}
                >
                  Back to Lobby
                </button>
              </div>
            )}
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
          {children}
        </div>
      </main>

      <div className="gs-chatbar">
        <button
          type="button"
          className="btn-teal gs-chat-toggle-btn"
          style={{ width: '100%' }}
          onClick={() => setChatOpen(true)}
        >
          💬 Chat ({unreadBadge})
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
        gameMeta={meta}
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

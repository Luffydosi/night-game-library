import React, { useState } from 'react';
import type { GameViewProps } from '../views';
import { formatOutcomeWithNames, playerLabel, ScorePodium } from '../shared/ScorePodium';
import {
  ANTAKSHARI_SONGS,
  type AntakshariMove,
  type AntakshariViewState,
} from './rules';

export function AntakshariView({
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as AntakshariViewState;
  const [title, setTitle] = useState('');
  const [ideaIndex, setIdeaIndex] = useState(0);

  const activeName = playerLabel(lobby, v.activePlayerId);
  const ideas = ANTAKSHARI_SONGS[v.currentLetter] ?? [];
  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (p === v.activePlayerId && !v.done) {
      badges[p] = v.phase === 'singing' ? 'SINGING' : 'JUDGED';
    }
  }

  const handleIdea = () => {
    if (ideas.length === 0) return;
    const suggestion = ideas[ideaIndex % ideas.length]!;
    setTitle(suggestion);
    setIdeaIndex((prev) => prev + 1);
  };

  const handleSubmit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length < 2 || !canAct || movePending) return;
    const sent = onSendMove({
      type: 'submit_song',
      title: trimmed,
    } satisfies AntakshariMove);
    if (sent) {
      setTitle('');
    }
  };

  return (
    <div
      style={{
        height: '100%',
        width: '100%',
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.45rem',
        overflow: 'hidden',
        padding: '0.2rem',
        boxSizing: 'border-box',
      }}
    >
      {/* Top Podium / Scores */}
      <div style={{ flexShrink: 0 }}>
        <ScorePodium
          players={v.players}
          scores={v.scores}
          lobby={lobby}
          activePlayerId={v.done ? null : v.activePlayerId}
          highlightMap={badges}
          winnerId={v.winnerIds?.[0] ?? null}
        />
      </div>

      {/* Current Letter Card */}
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.6rem',
          padding: '0.6rem 0.75rem',
          borderRadius: '12px',
          background: 'var(--bg-surface)',
          border: '1.5px solid var(--border-strong)',
          minWidth: 0,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', minWidth: 0 }}>
          <span
            style={{
              fontSize: 'var(--text-xs)',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--text-secondary)',
            }}
          >
            Turn {v.turn}/{v.totalTurns} · {v.done ? 'Finished' : `${activeName}'s turn`}
          </span>
          <span
            style={{
              fontSize: 'var(--text-sm)',
              fontWeight: 600,
              color: 'var(--text-primary)',
              overflowWrap: 'anywhere',
            }}
          >
            {v.done
              ? 'Match complete!'
              : v.phase === 'singing'
                ? `Sing a song starting with "${v.currentLetter}"`
                : `Judge "${v.pendingSong?.title ?? ''}" → Next "${v.pendingSong?.nextLetter ?? v.currentLetter}"`}
          </span>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', overflowWrap: 'anywhere' }}>
            {formatOutcomeWithNames(lobby, v.lastAction)}
          </span>
        </div>

        <div
          data-testid="ant-current-letter"
          aria-label={`Current letter ${v.currentLetter}`}
          style={{
            flexShrink: 0,
            width: 'clamp(48px, 12vw, 68px)',
            height: 'clamp(48px, 12vw, 68px)',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 'clamp(1.6rem, 6vw, 2.4rem)',
            fontWeight: 900,
            background: 'var(--accent-primary)',
            color: '#ffffff',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
          }}
        >
          {v.currentLetter}
        </div>
      </div>

      {/* Controls & Song Log */}
      <div
        style={{
          flex: '1 1 0%',
          minHeight: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
          padding: '0.55rem',
          borderRadius: '10px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {!v.done && v.phase === 'singing' && v.isMyTurn && (
          <form
            onSubmit={handleSubmit}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.45rem',
              flexShrink: 0,
            }}
          >
            <input
              type="text"
              className="input"
              data-testid="ant-title"
              value={title}
              disabled={!canAct || movePending}
              placeholder={`Song starting with ${v.currentLetter}...`}
              onChange={(e) => {
                const tgt = e.target as unknown as { value?: string };
                setTitle(tgt.value ?? '');
              }}
              style={{ width: '100%', minWidth: 0, minHeight: 44, boxSizing: 'border-box' }}
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              <button
                type="button"
                data-action="ant-idea"
                className="btn-compact"
                disabled={!canAct || movePending || ideas.length === 0}
                onClick={handleIdea}
                style={{ minHeight: 44 }}
              >
                Song Idea
              </button>
              <button
                type="submit"
                data-action="ant-submit"
                className="btn-primary btn-compact"
                disabled={!canAct || movePending || title.trim().length < 2}
                style={{ minHeight: 44 }}
              >
                Submit Song
              </button>
              <button
                type="button"
                data-action="ant-skip"
                className="btn-danger btn-compact"
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'skip_turn' } satisfies AntakshariMove)}
                style={{ minHeight: 44 }}
              >
                Skip Turn
              </button>
            </div>
          </form>
        )}

        {!v.done && v.phase === 'singing' && !v.isMyTurn && (
          <div
            style={{
              padding: '0.55rem 0.7rem',
              borderRadius: '8px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              fontSize: 'var(--text-sm)',
              color: 'var(--text-secondary)',
            }}
          >
            Listening to <strong>{activeName}</strong> sing a song starting with{' '}
            <strong>{v.currentLetter}</strong>...
          </div>
        )}

        {!v.done && v.phase === 'judging' && v.pendingSong && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.45rem',
              padding: '0.55rem 0.7rem',
              borderRadius: '8px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-strong)',
              flexShrink: 0,
            }}
          >
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-primary)' }}>
              {activeName}: &ldquo;{v.pendingSong.title}&rdquo;
            </div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              Next letter will become <strong>{v.pendingSong.nextLetter}</strong> if accepted (+2 pts).
            </div>
            {!v.isMyTurn ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                <button
                  type="button"
                  data-action="ant-accept"
                  className="btn-primary btn-compact"
                  disabled={!canAct || movePending || v.hasVoted}
                  onClick={() =>
                    onSendMove({ type: 'vote_valid', accept: true } satisfies AntakshariMove)
                  }
                  style={{ minHeight: 44 }}
                >
                  Accept Song (+2)
                </button>
                <button
                  type="button"
                  data-action="ant-reject"
                  className="btn-danger btn-compact"
                  disabled={!canAct || movePending || v.hasVoted}
                  onClick={() =>
                    onSendMove({ type: 'vote_valid', accept: false } satisfies AntakshariMove)
                  }
                  style={{ minHeight: 44 }}
                >
                  {v.hasVoted ? 'Challenged' : 'Challenge'}
                </button>
              </div>
            ) : (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                Waiting for other players to judge your song...
              </div>
            )}
          </div>
        )}

        {/* Song Log */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', minWidth: 0 }}>
          <span
            style={{
              fontSize: 'var(--text-xs)',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--text-secondary)',
            }}
          >
            Song Log ({v.history.length})
          </span>
          {v.history.length === 0 ? (
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              No songs logged yet.
            </span>
          ) : (
            v.history
              .slice()
              .reverse()
              .map((entry) => (
                <div
                  key={`${entry.turn}-${entry.player}`}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.35rem',
                    padding: '0.35rem 0.5rem',
                    borderRadius: '8px',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 'var(--text-xs)',
                  }}
                >
                  <span style={{ color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>
                    <strong>[{entry.letter}]</strong> {playerLabel(lobby, entry.player)}:{' '}
                    {entry.title ? `“${entry.title}”` : <em>Skipped</em>}
                  </span>
                  <span
                    style={{
                      fontWeight: 700,
                      color: entry.accepted ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    {entry.accepted ? `+2 → ${entry.nextLetter}` : entry.outcome}
                  </span>
                </div>
              ))
          )}
        </div>
      </div>
    </div>
  );
}

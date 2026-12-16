import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import type { MafiaElimination, MafiaInvestigation, MafiaRole } from './rules';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { formatOutcomeWithNames, playerLabel } from '../shared/ScorePodium';

interface MafiaViewData {
  players: string[];
  alive: Record<string, boolean>;
  cycle: number;
  phase: 'night' | 'day_vote' | 'finished';
  myRole: MafiaRole | null;
  myAlive: boolean;
  ownNightTarget: string | null;
  waitingNightCount: number;
  ownDayVote: string | null;
  votedPlayers: string[];
  investigations: MafiaInvestigation[];
  eliminated: MafiaElimination[];
  revealedRoles: Record<string, MafiaRole> | null;
  lastAnnouncement: string;
  winnerSide: 'town' | 'mafia' | null;
  done: boolean;
  winnerIds: string[] | null;
}

const ROLE_COLORS: Record<MafiaRole, string> = {
  mafia: '#ef4444',
  doctor: '#22c55e',
  detective: '#38bdf8',
  villager: '#eab308',
};

const ROLE_INSTRUCTIONS: Record<MafiaRole, string> = {
  mafia: 'Pick one living townsfolk to eliminate tonight.',
  doctor: 'Pick any living player (including yourself) to protect tonight.',
  detective: 'Investigate one living player to learn whether they are Mafia.',
  villager: 'Sleep tight until Dawn — spot the Mafia during Day voting!',
};

export function MafiaView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as MafiaViewData;
  const [maskRole, setMaskRole] = useState(false);
  const myRole = v.myRole;
  const isNight = v.phase === 'night';
  const specialRole = myRole && myRole !== 'villager';
  const livingTargets = v.players.filter((p) => v.alive[p]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <PromptStage
        title={isNight ? `Mafia · Night ${v.cycle}` : v.phase === 'day_vote' ? `Mafia · Day ${v.cycle}` : 'Mafia · Over'}
        badge={
          myRole
            ? maskRole
              ? 'Role Hidden'
              : `Role: ${myRole.toUpperCase()}${v.myAlive ? '' : ' (OUT)'}`
            : 'Observer'
        }
        promptText={
          v.phase === 'finished'
            ? v.winnerSide === 'town'
              ? 'TOWN WINS! The Mafia was eliminated!'
              : 'MAFIA WINS! Town has been overrun!'
            : isNight
            ? `Night ${v.cycle}: Secret Night Actions`
            : `Day ${v.cycle}: Town Council Vote`
        }
        subText={formatOutcomeWithNames(lobby, v.lastAnnouncement)}
        accentColor={isNight ? '#818cf8' : '#f59e0b'}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
            {myRole && !maskRole ? ROLE_INSTRUCTIONS[myRole] : 'Tap Peek Role to check your dossier privately.'}
          </span>
          <button
            type="button"
            data-testid="mafia-toggle-mask"
            onClick={() => setMaskRole((m) => !m)}
            style={{
              minHeight: '44px',
              minWidth: '44px',
              padding: '0.35rem 0.75rem',
              borderRadius: '8px',
              border: '1px solid rgba(148,163,184,0.35)',
              background: 'rgba(15,23,42,0.75)',
              color: '#e2e8f0',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {maskRole ? 'Peek Role' : 'Hide Role'}
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(112px, 1fr))',
            gap: '0.45rem',
            width: '100%',
            minWidth: 0,
          }}
        >
          {v.players.map((p) => {
            const isAlive = Boolean(v.alive[p]);
            const elimInfo = v.eliminated.find((e) => e.playerId === p);
            const revRole = v.revealedRoles?.[p] ?? elimInfo?.role ?? (p === userId && !maskRole ? myRole : null);
            const voted = v.votedPlayers.includes(p);
            return (
              <div
                key={p}
                style={{
                  padding: '0.5rem 0.6rem',
                  borderRadius: '12px',
                  opacity: isAlive ? 1 : 0.62,
                  background: isAlive ? 'rgba(30,41,59,0.85)' : 'rgba(15,23,42,0.55)',
                  border: `1.5px solid ${
                    revRole ? ROLE_COLORS[revRole] : isAlive ? 'rgba(148,163,184,0.3)' : '#475569'
                  }`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.2rem',
                  minWidth: 0,
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '0.82rem', overflowWrap: 'anywhere' }}>
                  {playerLabel(lobby, p)} {p === userId ? '(You)' : ''}
                </span>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    color: isAlive ? '#a7f3d0' : '#fca5a5',
                  }}
                >
                  {isAlive ? 'Alive' : 'Eliminated'}
                  {revRole ? ` · ${revRole.toUpperCase()}` : ''}
                </span>
                {v.phase === 'day_vote' && isAlive && (
                  <span style={{ fontSize: '0.7rem', color: voted ? '#38bdf8' : '#94a3b8' }}>
                    {voted ? 'Voted' : 'Thinking...'}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {v.investigations.length > 0 && (
          <div
            style={{
              padding: '0.5rem 0.65rem',
              borderRadius: '10px',
              background: 'rgba(14,165,233,0.14)',
              border: '1px solid rgba(56,189,248,0.45)',
              fontSize: '0.78rem',
              color: '#e0f2fe',
            }}
          >
            <strong>Detective Dossier:</strong>{' '}
            {v.investigations
              .map(
                (inv) =>
                  `N${inv.cycle} ${playerLabel(lobby, inv.targetId)} = ${inv.alignment.toUpperCase()}`
              )
              .join(' · ')}
          </div>
        )}

        {isNight && v.myAlive && specialRole && !v.ownNightTarget && !v.done && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {livingTargets
              .filter((p) => (myRole === 'doctor' ? true : p !== userId))
              .map((tid) => (
                <ActionButton
                  key={tid}
                  testId={`mafia-night-${tid}`}
                  disabled={!canAct || movePending}
                  onClick={() => onSendMove({ type: 'night_action', targetId: tid })}
                  variant={myRole === 'mafia' ? 'danger' : myRole === 'doctor' ? 'success' : 'primary'}
                  label={`${
                    myRole === 'mafia' ? 'Target' : myRole === 'doctor' ? 'Protect' : 'Investigate'
                  } ${playerLabel(lobby, tid)}`}
                />
              ))}
          </div>
        )}

        {isNight && (!v.myAlive || !specialRole || v.ownNightTarget) && !v.done && (
          <div style={{ fontSize: '0.82rem', color: '#c7d2fe', textAlign: 'center', fontWeight: 600 }}>
            Waiting for {v.waitingNightCount} night role(s) to act...
          </div>
        )}

        {v.phase === 'day_vote' && v.myAlive && !v.ownDayVote && !v.done && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {livingTargets.map((tid) => (
              <ActionButton
                key={tid}
                testId={`mafia-vote-${tid}`}
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'day_vote', targetId: tid })}
                variant="danger"
                label={`Eliminate ${playerLabel(lobby, tid)}`}
              />
            ))}
            <ActionButton
              testId="mafia-vote-skip"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'day_vote', targetId: 'skip' })}
              variant="secondary"
              label="Skip Vote"
            />
          </div>
        )}
      </PromptStage>
    </div>
  );
}

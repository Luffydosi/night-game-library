import React from 'react';
import type { GameViewProps } from '../viewTypes';
import type { ChitRole, RajaRoundResult } from './rules';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface RajaViewData {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'hunt' | 'reveal' | 'finished';
  myRole: ChitRole | null;
  myPoints: number | null;
  publicRajaId: string | null;
  guesserId: string;
  guesserRole: ChitRole;
  suspects: string[];
  revealedRoles: Record<string, ChitRole> | null;
  lastResult: RajaRoundResult | null;
  done: boolean;
  winnerIds: string[] | null;
}

const ROLE_ICON: Record<ChitRole, string> = {
  Raja: 'Raja (1000)',
  Mantri: 'Mantri (800)',
  Rani: 'Rani (500)',
  Sipahi: 'Sipahi (500)',
  Chor: 'Chor (0)',
};

const ROLE_COLOR: Record<ChitRole, string> = {
  Raja: '#f59e0b',
  Mantri: '#38bdf8',
  Rani: '#ec4899',
  Sipahi: '#22c55e',
  Chor: '#ef4444',
};

export function RajaChorSipahiView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as RajaViewData;
  const isGuesser = v.guesserId === userId;
  const guesserName = playerLabel(lobby, v.guesserId);
  const myRole = v.myRole;
  const last = v.lastResult;

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (v.revealedRoles && v.revealedRoles[p]) {
      badges[p] = v.revealedRoles[p]!;
    } else if (v.publicRajaId === p) {
      badges[p] = 'Raja';
    } else if (v.guesserId === p) {
      badges[p] = v.guesserRole;
    } else {
      badges[p] = p === userId && myRole ? myRole : 'Secret Chit';
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.guesserId}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Raja, Chor, Sipahi"
        badge={myRole ? `Your Chit: ${ROLE_ICON[myRole]}` : 'Chits Dealt'}
        roundText={`Round ${v.round}/${v.maxRounds}`}
        promptText={
          v.phase === 'hunt'
            ? isGuesser
              ? `You are ${v.guesserRole}! Catch the Chor!`
              : v.publicRajaId
              ? `${playerLabel(lobby, v.publicRajaId)} (Raja) calls court — ${guesserName} (${v.guesserRole}) is hunting the Chor!`
              : `${guesserName} (${v.guesserRole}) is hunting the hidden Chor!`
            : last?.caught
            ? `${playerLabel(lobby, last.guesserId)} caught ${playerLabel(lobby, last.chorId)} (Chor)!`
            : last
            ? `${playerLabel(lobby, last.guesserId)} missed! ${playerLabel(lobby, last.chorId)} (Chor) stole ${v.guesserRole}'s points!`
            : 'Match complete!'
        }
        subText={
          v.phase === 'hunt'
            ? isGuesser
              ? 'Tap the player you suspect holds the Chor chit.'
              : 'Keep a straight face — only you can see your chit.'
            : 'All chits revealed for this round.'
        }
        accentColor={myRole ? ROLE_COLOR[myRole] : '#f59e0b'}
      >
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
            const revealed = v.revealedRoles?.[p] ?? null;
            const visibleRole =
              revealed ??
              (p === userId ? myRole : v.publicRajaId === p ? 'Raja' : v.guesserId === p ? v.guesserRole : null);
            const roleColor = visibleRole ? ROLE_COLOR[visibleRole] : '#64748b';
            const roundDelta = last?.roundScores[p];
            return (
              <div
                key={p}
                style={{
                  padding: '0.5rem 0.6rem',
                  borderRadius: '12px',
                  background: p === userId ? `${roleColor}1f` : 'rgba(15,23,42,0.7)',
                  border: `1.5px solid ${p === userId ? roleColor : 'rgba(148,163,184,0.28)'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.2rem',
                  minWidth: 0,
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '0.82rem', overflowWrap: 'anywhere' }}>
                  {playerLabel(lobby, p)} {p === userId ? '(You)' : ''}
                </span>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: roleColor }}>
                  {visibleRole ? ROLE_ICON[visibleRole] : 'Folded Chit'}
                </span>
                {roundDelta !== undefined && (
                  <span style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>+{roundDelta} pts</span>
                )}
              </div>
            );
          })}
        </div>

        {v.phase === 'hunt' && isGuesser && !v.done && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginTop: '0.25rem' }}>
            {v.suspects.map((sid) => (
              <ActionButton
                key={sid}
                testId={`rcs-suspect-${sid}`}
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'guess_chor', suspectId: sid })}
                variant="danger"
                label={`Accuse ${playerLabel(lobby, sid)}`}
              />
            ))}
          </div>
        )}

        {v.phase === 'reveal' && !v.done && (
          <ActionButton
            testId="rcs-next"
            disabled={!canAct || movePending}
            onClick={() => onSendMove({ type: 'next_round' })}
            variant="primary"
            label="Deal Next Round Chits"
          />
        )}
      </PromptStage>
    </div>
  );
}

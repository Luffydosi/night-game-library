import React from 'react';
import type { GameViewProps } from '../viewTypes';
import type { BallChoice, SplitOrStealRoundResult } from './rules';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface SplitStealViewData {
  players: [string, string];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  pot: number;
  phase: 'decide' | 'reveal' | 'finished';
  ownChoice: BallChoice | null;
  lockedPlayers: string[];
  revealedChoices: Record<string, BallChoice> | null;
  lastResult: SplitOrStealRoundResult | null;
  done: boolean;
  winnerIds: string[] | null;
}

export function SplitOrStealView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as SplitStealViewData;
  const isParticipant = v.players.includes(userId);
  const last = v.lastResult;

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (v.revealedChoices && v.revealedChoices[p]) {
      badges[p] = v.revealedChoices[p] === 'split' ? 'SPLIT' : 'STEAL';
    } else {
      badges[p] = v.lockedPlayers.includes(p) ? 'Ball Locked' : 'Deciding...';
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Split or Steal"
        badge={`Jackpot: ${v.pot} pts`}
        roundText={`Round ${v.round}/${v.maxRounds}`}
        promptText={
          v.phase === 'decide'
            ? isParticipant
              ? `Negotiate the ${v.pot}-point pot, then secretly pick your Golden Ball!`
              : `Active duel for ${v.pot} pts (${v.lockedPlayers.length}/2 locked)`
            : last?.outcome === 'both_split'
            ? `Both SPLIT! Each takes +${Math.floor(last.pot / 2)} pts!`
            : last?.outcome === 'stolen' && last.stealerId
            ? `${playerLabel(lobby, last.stealerId)} STOLE the entire ${last.pot}-point jackpot!`
            : `GREED COLLISION! Both picked STEAL and get 0 pts!`
        }
        subText={
          v.phase === 'decide'
            ? isParticipant
              ? v.ownChoice
                ? `You secretly locked ${v.ownChoice.toUpperCase()}. Waiting for opponent...`
                : 'Your choice stays strictly hidden until both players lock in.'
              : 'Spectating active pair (Winner Stays).'
            : 'Open the next Golden Ball pot when ready.'
        }
        accentColor="#eab308"
      >
        <svg
          viewBox="0 0 360 112"
          style={{ width: '100%', maxWidth: '380px', height: 'auto', display: 'block', margin: '0 auto' }}
          aria-label="Golden Balls showcase"
        >
          <defs>
            <radialGradient id="goldBall" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#854d0e" />
            </radialGradient>
          </defs>
          {v.players.map((pid, i) => {
            const cx = i === 0 ? 96 : 264;
            const locked = v.lockedPlayers.includes(pid);
            const revealed = v.revealedChoices?.[pid] ?? null;
            const label = revealed
              ? revealed.toUpperCase()
              : pid === userId && v.ownChoice
              ? `${v.ownChoice.toUpperCase()}`
              : locked
              ? 'LOCKED'
              : '?';
            const ringColor =
              revealed === 'split'
                ? '#22c55e'
                : revealed === 'steal'
                ? '#ef4444'
                : locked
                ? '#facc15'
                : '#64748b';
            return (
              <g key={pid}>
                <circle cx={cx} cy={52} r={34} fill="url(#goldBall)" stroke={ringColor} strokeWidth={4} />
                <text
                  x={cx}
                  y={56}
                  textAnchor="middle"
                  fill="#0f172a"
                  fontSize={12}
                  fontWeight={900}
                >
                  {label}
                </text>
                <text x={cx} y={103} textAnchor="middle" fill="#e2e8f0" fontSize={11} fontWeight={700}>
                  {playerLabel(lobby, pid).slice(0, 14)}
                </text>
              </g>
            );
          })}
          <text x={180} y={56} textAnchor="middle" fill="#fde047" fontSize={15} fontWeight={900}>
            {v.pot}
          </text>
          <text x={180} y={71} textAnchor="middle" fill="#94a3b8" fontSize={10} fontWeight={700}>
            PTS POT
          </text>
        </svg>

        {v.phase === 'decide' && isParticipant && !v.ownChoice && !v.done && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', justifyContent: 'center' }}>
            <ActionButton
              testId="sos-split"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'choose_ball', choice: 'split' })}
              variant="success"
              label="Split (Share 50/50)"
            />
            <ActionButton
              testId="sos-steal"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'choose_ball', choice: 'steal' })}
              variant="danger"
              label="Steal (Take 100%)"
            />
          </div>
        )}

        {v.phase === 'reveal' && !v.done && (
          <ActionButton
            testId="sos-next"
            disabled={!canAct || movePending}
            onClick={() => onSendMove({ type: 'next_round' })}
            variant="primary"
            label="Next Golden Ball Round"
          />
        )}
      </PromptStage>
    </div>
  );
}

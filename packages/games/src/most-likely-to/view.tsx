import React from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface MostLikelyViewData {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'vote' | 'reveal' | 'finished';
  currentCard: { id: string; level: string; mode: string; text: string } | null;
  ownVote: string | null;
  votedPlayers: string[];
  votes: Record<string, string> | null;
  roundWinners: string[];
  effectiveLevel: string;
  effectiveMode: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function MostLikelyToView({
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as MostLikelyViewData;
  const hasVoted = v.ownVote !== null;

  const tallies: Record<string, number> = {};
  if (v.votes) {
    for (const target of Object.values(v.votes)) {
      tallies[target] = (tallies[target] ?? 0) + 1;
    }
  }

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    badges[p] =
      v.phase === 'vote'
        ? v.votedPlayers.includes(p)
          ? 'Voted'
          : '...'
        : `${tallies[p] ?? 0}v`;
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
        title="Most Likely To"
        badge={v.phase === 'vote' ? 'SECRET VOTE' : 'REVEALED'}
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Round ${v.round}/${v.maxRounds}`}
        promptText={v.currentCard?.text ?? 'Match complete!'}
        subText={
          v.phase === 'vote'
            ? hasVoted
              ? `You voted for ${playerLabel(lobby, v.ownVote)} (${v.votedPlayers.length}/${v.players.length})`
              : `Tap who fits best (${v.votedPlayers.length}/${v.players.length} voted)`
            : v.roundWinners.length > 0
            ? `Most votes: ${v.roundWinners.map((id) => playerLabel(lobby, id)).join(', ')} (+1)`
            : 'No majority'
        }
        accentColor="#8b5cf6"
      >
        {v.phase === 'vote' && !v.done && (
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {v.players.map((target) => {
              const label = playerLabel(lobby, target);
              return (
                <ActionButton
                  key={target}
                  testId={`mlt-vote-${target}`}
                  label={v.ownVote === target ? `Voted: ${label}` : label}
                  variant={v.ownVote === target ? 'success' : 'primary'}
                  disabled={!canAct || movePending || hasVoted}
                  onClick={() => onSendMove({ type: 'vote', targetId: target })}
                />
              );
            })}
            {onProposeSkip && (
              <ActionButton
                testId="mlt-skip"
                label="Ask Skip"
                variant="secondary"
                disabled={movePending}
                onClick={onProposeSkip}
              />
            )}
          </div>
        )}

        {v.phase === 'reveal' && !v.done && (
          <ActionButton
            testId="mlt-next"
            label="Next Question"
            variant="primary"
            disabled={!canAct || movePending}
            onClick={() => onSendMove({ type: 'next_round' })}
          />
        )}
      </PromptStage>
    </div>
  );
}

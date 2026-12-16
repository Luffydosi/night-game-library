import React from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface HotTakesViewData {
  players: string[];
  scores: Record<string, number>;
  championId: string | null;
  round: number;
  maxRounds: number;
  phase: 'vote' | 'reveal' | 'finished';
  currentCard: { id: string; level: string; mode: string; text: string } | null;
  ownVote: 'agree' | 'spicy' | 'disagree' | null;
  votedPlayers: string[];
  votes: Record<string, string> | null;
  lastSummary: string | null;
  effectiveLevel: string;
  effectiveMode: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function HotTakesView({
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as HotTakesViewData;
  const hasVoted = v.ownVote !== null;
  const badges: Record<string, string> = {};
  for (const p of v.players) {
    badges[p] =
      v.phase === 'vote'
        ? v.votedPlayers.includes(p)
          ? 'Locked'
          : '...'
        : (v.votes?.[p] ?? '-').toUpperCase();
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.championId}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Hot Takes"
        badge={`Host: ${playerLabel(lobby, v.championId)}`}
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Take ${v.round}/${v.maxRounds}`}
        promptText={v.currentCard?.text ?? 'Match complete!'}
        subText={v.lastSummary ?? `Secret vote (${v.votedPlayers.length}/${v.players.length})`}
        accentColor="#ef4444"
      >
        {v.phase === 'vote' && !v.done && (
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <ActionButton
              testId="ht-agree"
              label="Agree"
              variant="success"
              disabled={!canAct || movePending || hasVoted}
              onClick={() => onSendMove({ type: 'vote', stance: 'agree' })}
            />
            <ActionButton
              testId="ht-spicy"
              label="Spicy / Split"
              variant="primary"
              disabled={!canAct || movePending || hasVoted}
              onClick={() => onSendMove({ type: 'vote', stance: 'spicy' })}
            />
            <ActionButton
              testId="ht-disagree"
              label="Disagree"
              variant="danger"
              disabled={!canAct || movePending || hasVoted}
              onClick={() => onSendMove({ type: 'vote', stance: 'disagree' })}
            />
            {onProposeSkip && (
              <ActionButton
                testId="ht-skip"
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
            testId="ht-next"
            label="Next Hot Take"
            variant="primary"
            disabled={!canAct || movePending}
            onClick={() => onSendMove({ type: 'next_round' })}
          />
        )}
      </PromptStage>
    </div>
  );
}

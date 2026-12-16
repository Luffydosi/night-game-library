import React from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface YesNoViewData {
  players: string[];
  scores: Record<string, number>;
  leadPlayerId: string | null;
  round: number;
  maxRounds: number;
  phase: 'answer' | 'reveal' | 'finished';
  currentCard: { id: string; level: string; mode: string; text: string } | null;
  ownAnswer: 'yes' | 'no' | null;
  submittedPlayers: string[];
  answers: Record<string, 'yes' | 'no'> | null;
  effectiveLevel: string;
  effectiveMode: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function YesOrNoView({
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as YesNoViewData;
  const hasAnswered = v.ownAnswer !== null;
  const badges: Record<string, string> = {};
  for (const p of v.players) {
    badges[p] =
      v.phase === 'answer'
        ? v.submittedPlayers.includes(p)
          ? 'Locked'
          : '...'
        : (v.answers?.[p] ?? '-').toUpperCase();
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.leadPlayerId}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Yes or No"
        badge={v.phase === 'answer' ? 'STRICTLY YES/NO' : 'REVEALED'}
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Round ${v.round}/${v.maxRounds}`}
        promptText={v.currentCard?.text ?? 'Match complete!'}
        subText={
          v.phase === 'answer'
            ? `Tie-breaker lead: ${playerLabel(lobby, v.leadPlayerId)}`
            : 'Room answers revealed!'
        }
        accentColor="#10b981"
      >
        {v.phase === 'answer' && !v.done && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <ActionButton
              testId="yn-yes"
              label="YES"
              variant="success"
              disabled={!canAct || movePending || hasAnswered}
              onClick={() => onSendMove({ type: 'answer', value: 'yes' })}
            />
            <ActionButton
              testId="yn-no"
              label="NO"
              variant="danger"
              disabled={!canAct || movePending || hasAnswered}
              onClick={() => onSendMove({ type: 'answer', value: 'no' })}
            />
            {onProposeSkip && (
              <ActionButton
                testId="yn-skip"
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
            testId="yn-next"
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

import React from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { ScorePodium } from '../shared/ScorePodium';

interface WyrViewData {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'vote' | 'reveal' | 'finished';
  currentCard: { id: string; level: string; mode: string; text: string } | null;
  optionA: string;
  optionB: string;
  ownChoice: 'A' | 'B' | null;
  submittedPlayers: string[];
  choices: Record<string, 'A' | 'B'> | null;
  effectiveLevel: string;
  effectiveMode: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function WouldYouRatherView({
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as WyrViewData;
  const hasChosen = v.ownChoice !== null;
  const badges: Record<string, string> = {};
  for (const p of v.players) {
    badges[p] =
      v.phase === 'vote'
        ? v.submittedPlayers.includes(p)
          ? 'Locked'
          : '...'
        : v.choices?.[p] ?? '-';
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
        title="Would You Rather"
        badge={v.phase === 'vote' ? 'CHOOSE A/B' : 'RESULTS'}
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Round ${v.round}/${v.maxRounds}`}
        promptText={v.currentCard?.text ?? 'Match complete!'}
        subText={
          v.phase === 'vote'
            ? hasChosen
              ? `Locked Option ${v.ownChoice} (${v.submittedPlayers.length}/${v.players.length})`
              : `Pick secretly (${v.submittedPlayers.length}/${v.players.length} ready)`
            : 'Room split revealed!'
        }
        accentColor="#06b6d4"
      >
        {v.phase === 'vote' && !v.done && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <ActionButton
              testId="wyr-a"
              label={`A: ${v.optionA}`}
              variant={v.ownChoice === 'A' ? 'success' : 'primary'}
              disabled={!canAct || movePending || hasChosen}
              onClick={() => onSendMove({ type: 'choose', choice: 'A' })}
            />
            <ActionButton
              testId="wyr-b"
              label={`B: ${v.optionB}`}
              variant={v.ownChoice === 'B' ? 'success' : 'danger'}
              disabled={!canAct || movePending || hasChosen}
              onClick={() => onSendMove({ type: 'choose', choice: 'B' })}
            />
            {onProposeSkip && (
              <ActionButton
                testId="wyr-skip"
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
            testId="wyr-next"
            label="Next Dilemma"
            variant="primary"
            disabled={!canAct || movePending}
            onClick={() => onSendMove({ type: 'next_round' })}
          />
        )}
      </PromptStage>
    </div>
  );
}

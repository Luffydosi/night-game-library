import React from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { ScorePodium } from '../shared/ScorePodium';

interface ThisThatViewData {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'choose' | 'reveal' | 'finished';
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

export function ThisOrThatView({
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as ThisThatViewData;
  const hasPicked = v.ownChoice !== null;
  const badges: Record<string, string> = {};
  for (const p of v.players) {
    badges[p] =
      v.phase === 'choose'
        ? v.submittedPlayers.includes(p)
          ? 'Locked'
          : '...'
        : v.choices?.[p] === 'A'
        ? 'THIS'
        : 'THAT';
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
        title="This or That"
        badge={v.phase === 'choose' ? 'QUICK PICK' : 'REVEALED'}
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Round ${v.round}/${v.maxRounds}`}
        promptText={v.currentCard?.text ?? 'Match complete!'}
        subText={
          v.phase === 'choose'
            ? `Lock secretly (${v.submittedPlayers.length}/${v.players.length})`
            : 'Room picks revealed!'
        }
        accentColor="#3b82f6"
      >
        {v.phase === 'choose' && !v.done && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <ActionButton
              testId="tot-a"
              label={v.optionA}
              variant={v.ownChoice === 'A' ? 'success' : 'primary'}
              disabled={!canAct || movePending || hasPicked}
              onClick={() => onSendMove({ type: 'pick', choice: 'A' })}
            />
            <ActionButton
              testId="tot-b"
              label={v.optionB}
              variant={v.ownChoice === 'B' ? 'success' : 'danger'}
              disabled={!canAct || movePending || hasPicked}
              onClick={() => onSendMove({ type: 'pick', choice: 'B' })}
            />
            {onProposeSkip && (
              <ActionButton
                testId="tot-skip"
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
            testId="tot-next"
            label="Next Pair"
            variant="primary"
            disabled={!canAct || movePending}
            onClick={() => onSendMove({ type: 'next_round' })}
          />
        )}
      </PromptStage>
    </div>
  );
}

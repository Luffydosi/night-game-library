import React from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface NhieViewData {
  players: string[];
  fingers: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'answer' | 'reveal' | 'finished';
  currentCard: { id: string; level: string; mode: string; text: string } | null;
  ownAnswer: boolean | null;
  submittedPlayers: string[];
  responses: Record<string, boolean> | null;
  effectiveLevel: string;
  effectiveMode: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function NeverHaveIEverView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as NhieViewData;
  const hasAnswered = v.ownAnswer !== null;
  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (v.phase === 'answer') {
      badges[p] = v.submittedPlayers.includes(p) ? 'Locked' : '...';
    } else if (v.responses) {
      badges[p] = v.responses[p] ? 'I Have (-1)' : 'Never';
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.fingers}
        lobby={lobby}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Never Have I Ever"
        badge={`${v.fingers[userId] ?? 0} FINGERS`}
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Card ${v.round}/${v.maxRounds}`}
        promptText={v.currentCard?.text ?? 'Match complete!'}
        subText={
          v.phase === 'answer'
            ? hasAnswered
              ? `Locked: ${v.ownAnswer ? 'I Have' : 'Never'} (${v.submittedPlayers.length}/${v.players.length})`
              : `Secret answer (${v.submittedPlayers.length}/${v.players.length} locked)`
            : v.done
            ? `Winner: ${(v.winnerIds ?? []).map((id) => playerLabel(lobby, id)).join(', ')}`
            : 'Fingers updated!'
        }
        accentColor="#ec4899"
      >
        {v.phase === 'answer' && !v.done && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <ActionButton
              testId="nhie-have"
              label="I Have (-1 finger)"
              variant="danger"
              disabled={!canAct || movePending || hasAnswered}
              onClick={() => onSendMove({ type: 'answer', haveDone: true })}
            />
            <ActionButton
              testId="nhie-never"
              label="Never"
              variant="success"
              disabled={!canAct || movePending || hasAnswered}
              onClick={() => onSendMove({ type: 'answer', haveDone: false })}
            />
            {onProposeSkip && (
              <ActionButton
                testId="nhie-skip"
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
            testId="nhie-next"
            label="Next Card"
            variant="primary"
            disabled={!canAct || movePending}
            onClick={() => onSendMove({ type: 'next_card' })}
          />
        )}
      </PromptStage>
    </div>
  );
}

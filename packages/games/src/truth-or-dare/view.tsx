import React from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { formatOutcomeWithNames, playerLabel, ScorePodium } from '../shared/ScorePodium';

interface TruthOrDareViewData {
  players: string[];
  activePlayerId: string | null;
  round: number;
  maxRounds: number;
  phase: 'choose_type' | 'perform' | 'finished';
  chosenKind: 'truth' | 'dare' | null;
  currentCard: { id: string; kind: string; level: string; mode: string; text: string } | null;
  scores: Record<string, number>;
  effectiveLevel: string;
  effectiveMode: string;
  lowCardWarning: string | null;
  lastOutcome: string | null;
  done: boolean;
  winnerIds: string[] | null;
}

export function TruthOrDareView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as TruthOrDareViewData;
  const isTurn = v.activePlayerId === userId && canAct && !movePending;
  const activeName = playerLabel(lobby, v.activePlayerId);
  const promptText =
    v.phase === 'choose_type'
      ? `${activeName}'s turn — choose Truth or Dare!`
      : v.currentCard?.text ?? formatOutcomeWithNames(lobby, v.lastOutcome) ?? 'Match complete!';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.activePlayerId}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Truth or Dare"
        badge={v.chosenKind ? v.chosenKind.toUpperCase() : v.phase === 'finished' ? 'FINAL' : 'PICK'}
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Round ${v.round}/${v.maxRounds}`}
        promptText={promptText}
        subText={formatOutcomeWithNames(lobby, v.lastOutcome)}
        accentColor={v.chosenKind === 'dare' ? '#f43f5e' : '#f59e0b'}
      >
        {v.phase === 'choose_type' && !v.done && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <ActionButton
              testId="tod-pick-truth"
              label="Truth"
              variant="primary"
              disabled={!isTurn}
              onClick={() => onSendMove({ type: 'pick_kind', kind: 'truth' })}
            />
            <ActionButton
              testId="tod-pick-dare"
              label="Dare"
              variant="danger"
              disabled={!isTurn}
              onClick={() => onSendMove({ type: 'pick_kind', kind: 'dare' })}
            />
          </div>
        )}

        {v.phase === 'perform' && !v.done && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <ActionButton
              testId="tod-complete"
              label="Done (+1)"
              variant="success"
              disabled={!isTurn}
              onClick={() => onSendMove({ type: 'complete' })}
            />
            <ActionButton
              testId="tod-forfeit"
              label="Pass (0)"
              variant="secondary"
              disabled={!isTurn}
              onClick={() => onSendMove({ type: 'forfeit' })}
            />
            {onProposeSkip && (
              <ActionButton
                testId="tod-skip"
                label="Ask Skip"
                variant="secondary"
                disabled={movePending}
                onClick={onProposeSkip}
              />
            )}
          </div>
        )}

        {v.lowCardWarning && (
          <div style={{ fontSize: '0.75rem', color: '#fcd34d', textAlign: 'center' }}>{v.lowCardWarning}</div>
        )}
      </PromptStage>
    </div>
  );
}

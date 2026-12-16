import React from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface ParanoiaViewData {
  players: string[];
  scores: Record<string, number>;
  askerId: string | null;
  responderId: string | null;
  phase: 'point' | 'flip' | 'result' | 'finished';
  pointedTargetId: string | null;
  coinResult: 'heads' | 'tails' | null;
  questionRevealed: boolean;
  canSeeQuestion: boolean;
  currentCard: { id: string; level: string; mode: string; text: string | null } | null;
  turn: number;
  maxTurns: number;
  effectiveLevel: string;
  effectiveMode: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function ParanoiaView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as ParanoiaViewData;
  const isResponder = v.responderId === userId && canAct && !movePending;
  const canFlip = (v.responderId === userId || v.askerId === userId) && canAct && !movePending;
  const askerName = playerLabel(lobby, v.askerId);
  const responderName = playerLabel(lobby, v.responderId);
  const pointedName = playerLabel(lobby, v.pointedTargetId);
  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (p === v.pointedTargetId) badges[p] = 'POINTED!';
    else if (p === v.responderId && !v.done) badges[p] = 'Answering';
    else if (p === v.askerId && !v.done) badges[p] = 'Whisperer';
  }

  let subText = `Whisperer: ${askerName} -> Responder: ${responderName}`;
  if (v.phase === 'flip') {
    subText = `${responderName} pointed at ${pointedName}! Flip coin: Heads reveals, Tails hides forever!`;
  } else if (v.phase === 'result' || v.done) {
    subText =
      v.coinResult === 'heads'
        ? `HEADS! Secret question revealed (${pointedName} was picked!)`
        : `TAILS! Secret stays hidden forever (${pointedName} must wonder why!)`;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.responderId}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Paranoia"
        badge={
          v.coinResult
            ? v.coinResult.toUpperCase()
            : v.phase === 'point'
            ? 'WHISPER'
            : 'COIN FLIP'
        }
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Turn ${v.turn}/${v.maxTurns}`}
        promptText={v.currentCard?.text ?? 'Secret question whispered between Whisperer and Responder.'}
        hiddenSecret={!v.canSeeQuestion}
        hiddenLabel={`Secret whispered from ${askerName} to ${responderName} — only coin flip Heads can expose it!`}
        subText={subText}
        accentColor="#a855f7"
      >
        {v.phase === 'point' && !v.done && (
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {v.players.map((target) => (
              <ActionButton
                key={target}
                testId={`para-point-${target}`}
                label={`Point: ${playerLabel(lobby, target)}`}
                variant="primary"
                disabled={!isResponder}
                onClick={() => onSendMove({ type: 'point', targetId: target })}
              />
            ))}
            {onProposeSkip && (
              <ActionButton
                testId="para-skip"
                label="Ask Skip"
                variant="secondary"
                disabled={movePending}
                onClick={onProposeSkip}
              />
            )}
          </div>
        )}

        {v.phase === 'flip' && !v.done && (
          <ActionButton
            testId="para-flip"
            label="Flip Paranoia Coin!"
            variant="danger"
            disabled={!canFlip}
            onClick={() => onSendMove({ type: 'flip_coin' })}
          />
        )}

        {v.phase === 'result' && !v.done && (
          <ActionButton
            testId="para-next"
            label="Next Whisper"
            variant="primary"
            disabled={!canAct || movePending}
            onClick={() => onSendMove({ type: 'next_turn' })}
          />
        )}
      </PromptStage>
    </div>
  );
}

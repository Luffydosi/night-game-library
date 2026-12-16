import React from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { formatOutcomeWithNames, playerLabel, ScorePodium } from '../shared/ScorePodium';

interface HotSeatViewData {
  players: string[];
  scores: Record<string, number>;
  seatedPlayerId: string | null;
  cardInSeat: number;
  cardsPerSeat: number;
  seatRound: number;
  totalSeats: number;
  currentCard: { id: string; level: string; mode: string; text: string } | null;
  effectiveLevel: string;
  effectiveMode: string;
  lastOutcome: string | null;
  done: boolean;
  winnerIds: string[] | null;
}

export function HotSeatView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as HotSeatViewData;
  const isSeated = v.seatedPlayerId === userId && canAct && !movePending;
  const map: Record<string, string> = {};
  for (const p of v.players) {
    if (p === v.seatedPlayerId && !v.done) map[p] = 'HOT SEAT';
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.seatedPlayerId}
        highlightMap={map}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Hot Seat"
        badge={v.done ? 'FINAL' : `${playerLabel(lobby, v.seatedPlayerId)} (${v.cardInSeat}/${v.cardsPerSeat})`}
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Seat ${v.seatRound}/${v.totalSeats}`}
        promptText={v.currentCard?.text ?? formatOutcomeWithNames(lobby, v.lastOutcome) ?? 'Match complete!'}
        subText={formatOutcomeWithNames(lobby, v.lastOutcome)}
        accentColor="#f97316"
      >
        {!v.done && (
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <ActionButton
              testId="hs-answer"
              label="Answered (+1)"
              variant="success"
              disabled={!isSeated}
              onClick={() => onSendMove({ type: 'answer' })}
            />
            <ActionButton
              testId="hs-pass"
              label="Pass (0)"
              variant="secondary"
              disabled={!isSeated}
              onClick={() => onSendMove({ type: 'pass' })}
            />
            {onProposeSkip && (
              <ActionButton
                testId="hs-skip"
                label="Ask Skip"
                variant="secondary"
                disabled={movePending}
                onClick={onProposeSkip}
              />
            )}
          </div>
        )}
      </PromptStage>
    </div>
  );
}

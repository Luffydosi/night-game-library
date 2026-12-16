import React from 'react';
import type { Rank, Suit } from '@ngl/engines';
import type { GameViewProps } from '../viewTypes';
import { PlayingCardSvg } from '../shared/CardSvg';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface MemorySlotView {
  index: number;
  matchedBy: string | null;
  flipped: boolean;
  card: { id: string; suit: Suit; rank: Rank } | null;
}

interface MemoryViewData {
  players: string[];
  activePlayerId: string | null;
  phase: 'pick' | 'mismatch' | 'finished';
  scores: Record<string, number>;
  turnsTaken: number;
  lastMatchPlayer: string | null;
  flippedIndices: number[];
  slots: MemorySlotView[];
  done: boolean;
  winnerIds: string[] | null;
}

export function MemoryMatchView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as MemoryViewData;
  const isTurn = v.activePlayerId === userId;
  const activeName = playerLabel(lobby, v.activePlayerId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.activePlayerId}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Memory Match"
        badge={isTurn ? 'Your Flip' : `${activeName}'s Turn`}
        promptText={
          v.done
            ? `Grid cleared! ${
                v.winnerIds?.length === 1
                  ? `${playerLabel(lobby, v.winnerIds[0])} wins with most pairs!`
                  : 'Shared memory crown!'
              }`
            : v.phase === 'mismatch'
            ? `No match — memorize these cards and tap Next Turn`
            : v.lastMatchPlayer
            ? `${playerLabel(lobby, v.lastMatchPlayer)} claimed a pair and goes again!`
            : isTurn
            ? `Flip ${v.flippedIndices.length === 0 ? '2' : '1 more'} matching rank + color card`
            : `${activeName} is flipping cards...`
        }
        accentColor="#22c55e"
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '0.3rem',
            width: '100%',
            minWidth: 0,
          }}
        >
          {v.slots.map((slot) => {
            const isMatched = slot.matchedBy !== null;
            const clickable =
              v.phase === 'pick' &&
              isTurn &&
              !isMatched &&
              !slot.flipped &&
              !v.done &&
              canAct &&
              !movePending;
            return (
              <div
                key={slot.index}
                data-testid={`mm-slot-${slot.index}`}
                style={{
                  opacity: isMatched ? 0.55 : 1,
                  borderRadius: '8px',
                }}
              >
                <PlayingCardSvg
                  faceDown={!slot.card}
                  suit={slot.card?.suit}
                  rank={slot.card?.rank}
                  selected={slot.flipped}
                  disabled={!clickable}
                  width={48}
                  height={66}
                  backColor="navy"
                  onClick={clickable ? () => onSendMove({ type: 'flip', index: slot.index }) : undefined}
                  ariaLabel={slot.card ? `${slot.card.rank} of ${slot.card.suit}` : `Memory card ${slot.index + 1}`}
                />
              </div>
            );
          })}
        </div>

        {v.phase === 'mismatch' && !v.done && (
          <ActionButton
            testId="mm-next"
            disabled={!canAct || movePending}
            onClick={() => onSendMove({ type: 'ack_mismatch' })}
            variant="primary"
            label="Hide Mismatch · Next Turn"
          />
        )}
      </PromptStage>
    </div>
  );
}

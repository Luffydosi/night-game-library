import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptInput, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface HeadsUpViewData {
  players: string[];
  scores: Record<string, number>;
  holderId: string | null;
  isHolder: boolean;
  cardInTurn: number;
  cardsPerTurn: number;
  turnCount: number;
  maxTurns: number;
  currentCard: { id: string; level: string; mode: string; text: string | null } | null;
  lastResolvedText: string | null;
  clues: Array<{ from: string; text: string }>;
  effectiveLevel: string;
  effectiveMode: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function HeadsUpView({
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as HeadsUpViewData;
  const [clueInput, setClueInput] = useState('');
  const holderName = playerLabel(lobby, v.holderId);
  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (p === v.holderId && !v.done) badges[p] = 'HOLDER';
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.holderId}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Heads Up!"
        badge={v.done ? 'FINAL' : `${holderName} · ${v.cardInTurn}/${v.cardsPerTurn}`}
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Turn ${v.turnCount}/${v.maxTurns}`}
        promptText={
          v.done
            ? 'Match complete!'
            : v.isHolder
            ? 'FOREHEAD CARD — GUESS FROM CLUES!'
            : v.currentCard?.text ?? ''
        }
        hiddenSecret={!v.done && v.isHolder}
        hiddenLabel="Secret card on your forehead — friends are giving clues!"
        subText={
          v.clues.length > 0
            ? v.clues.map((c) => `${playerLabel(lobby, c.from)}: ${c.text}`).join(' · ')
            : v.lastResolvedText
            ? `Previous card: ${v.lastResolvedText}`
            : undefined
        }
        accentColor="#3b82f6"
      >
        {!v.done && v.isHolder && (
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <ActionButton
              testId="hu-got-it"
              label="Got It! (+1)"
              variant="success"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'got_it' })}
            />
            <ActionButton
              testId="hu-pass"
              label="Pass (0)"
              variant="secondary"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'pass' })}
            />
            {onProposeSkip && (
              <ActionButton
                testId="hu-skip"
                label="Ask Skip"
                variant="secondary"
                disabled={movePending}
                onClick={onProposeSkip}
              />
            )}
          </div>
        )}

        {!v.done && !v.isHolder && (
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <PromptInput
              testId="hu-clue-input"
              value={clueInput}
              onChange={setClueInput}
              placeholder={`Type a hint for ${holderName}...`}
            />
            <ActionButton
              testId="hu-send-clue"
              label="Send Hint"
              variant="primary"
              disabled={!canAct || movePending || clueInput.trim().length === 0}
              onClick={() => {
                if (onSendMove({ type: 'clue', text: clueInput.trim() })) setClueInput('');
              }}
            />
          </div>
        )}
      </PromptStage>
    </div>
  );
}

import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptInput, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface ComplimentViewData {
  players: string[];
  scores: Record<string, number>;
  giverId: string | null;
  targetPlayerId: string | null;
  activePlayerId: string | null;
  wheelAngle: number;
  turn: number;
  maxTurns: number;
  phase: 'spin' | 'deliver' | 'thank' | 'finished';
  currentCard: { id: string; level: string; mode: string; text: string } | null;
  complimentNote: string | null;
  effectiveLevel: string;
  effectiveMode: string;
  done: boolean;
}

export function ComplimentRouletteView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as ComplimentViewData;
  const [note, setNote] = useState('');
  const isTurn = v.activePlayerId === userId && canAct && !movePending;
  const giverName = playerLabel(lobby, v.giverId);
  const targetName = playerLabel(lobby, v.targetPlayerId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium players={v.players} scores={v.scores} lobby={lobby} activePlayerId={v.activePlayerId} />

      <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
        <svg viewBox="0 0 220 220" role="img" aria-label="Compliment wheel" style={{ width: '100%', maxWidth: '175px', height: 'auto' }}>
          <circle cx="110" cy="110" r="96" fill="#0f172a" stroke="#f59e0b" strokeWidth="3" />
          {v.players.map((p, idx) => {
            const rad = ((idx * 360) / Math.max(2, v.players.length) - 90) * (Math.PI / 180);
            const px = 110 + Math.cos(rad) * 72;
            const py = 110 + Math.sin(rad) * 72;
            const hi = p === v.targetPlayerId;
            return (
              <g key={p}>
                <circle cx={px} cy={py} r="17" fill={hi ? '#ec4899' : '#1e293b'} stroke="#f472b6" strokeWidth="1.8" />
                <text x={px} y={py + 4} textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight="700">
                  {playerLabel(lobby, p).slice(0, 6)}
                </text>
              </g>
            );
          })}
          <g transform={`translate(110,110) rotate(${v.wheelAngle})`} style={{ transition: 'transform 0.8s ease-out' }}>
            <polygon points="0,-48 -6,12 6,12" fill="#fbbf24" />
            <circle cx="0" cy="0" r="8" fill="#f59e0b" />
          </g>
        </svg>
      </div>

      <PromptStage
        title="Compliment Roulette"
        badge={v.done ? 'COZY COMPLETE' : v.targetPlayerId ? `For ${targetName}` : 'SPIN'}
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Turn ${v.turn}/${v.maxTurns}`}
        promptText={
          v.done
            ? 'Warmth shared across the whole room!'
            : v.phase === 'spin'
            ? `${giverName}, spin the wheel to pick someone to hype up!`
            : v.phase === 'deliver'
            ? v.currentCard?.text ?? ''
            : `“${v.complimentNote ?? ''}”`
        }
        subText={
          v.phase === 'thank'
            ? `${targetName}, tap a heart to appreciate ${giverName}!`
            : undefined
        }
        accentColor="#f472b6"
      >
        {v.phase === 'spin' && !v.done && (
          <ActionButton
            testId="cr-spin"
            label="Spin Roulette!"
            variant="primary"
            disabled={!isTurn}
            onClick={() => onSendMove({ type: 'spin' })}
          />
        )}

        {v.phase === 'deliver' && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <PromptInput
              testId="cr-note-input"
              value={note}
              disabled={!isTurn}
              onChange={setNote}
              placeholder={`Write a compliment for ${targetName}...`}
            />
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <ActionButton
                testId="cr-send"
                label="Send Compliment"
                variant="success"
                disabled={!isTurn || note.trim().length === 0}
                onClick={() => {
                  if (onSendMove({ type: 'deliver', note: note.trim() })) setNote('');
                }}
              />
              {onProposeSkip && (
                <ActionButton testId="cr-skip" label="Ask Skip" variant="secondary" disabled={movePending} onClick={onProposeSkip} />
              )}
            </div>
          </div>
        )}

        {v.phase === 'thank' && !v.done && (
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <ActionButton testId="cr-thank" label="Appreciate (+1)" variant="success" disabled={!isTurn} onClick={() => onSendMove({ type: 'thank', reaction: 'heart' })} />
            <ActionButton testId="cr-thank-hug" label="Made My Night" variant="primary" disabled={!isTurn} onClick={() => onSendMove({ type: 'thank', reaction: 'sparkle' })} />
          </div>
        )}
      </PromptStage>
    </div>
  );
}

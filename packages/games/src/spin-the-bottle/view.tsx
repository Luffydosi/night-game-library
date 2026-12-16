import React from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { formatOutcomeWithNames, playerLabel, ScorePodium } from '../shared/ScorePodium';

interface SpinViewData {
  players: string[];
  spinnerId: string | null;
  targetPlayerId: string | null;
  activePlayerId: string | null;
  bottleAngle: number;
  round: number;
  maxRounds: number;
  phase: 'spin' | 'perform' | 'finished';
  chosenKind: 'truth' | 'dare' | null;
  currentCard: { id: string; kind: string; level: string; mode: string; text: string } | null;
  scores: Record<string, number>;
  effectiveLevel: string;
  effectiveMode: string;
  lastOutcome: string | null;
  done: boolean;
  winnerIds: string[] | null;
}

export function SpinTheBottleView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as SpinViewData;
  const isTurn = v.activePlayerId === userId && canAct && !movePending;
  const n = Math.max(2, v.players.length);
  const cx = 130;
  const cy = 130;
  const ringR = 92;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.activePlayerId}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <div style={{ display: 'flex', justifyContent: 'center', width: '100%', maxHeight: '220px' }}>
        <svg
          viewBox="0 0 260 260"
          role="img"
          aria-label="Spin the Bottle table"
          style={{ width: '100%', maxWidth: '220px', maxHeight: '210px', height: 'auto' }}
        >
          <circle cx={cx} cy={cy} r={116} fill="#0f172a" stroke="#334155" strokeWidth="3" />
          <circle cx={cx} cy={cy} r={86} fill="none" stroke="rgba(245,158,11,0.22)" strokeDasharray="5 5" strokeWidth="1.5" />
          {v.players.map((p, idx) => {
            const rad = ((idx * 360) / n - 90) * (Math.PI / 180);
            const px = cx + Math.cos(rad) * ringR;
            const py = cy + Math.sin(rad) * ringR;
            const isTarget = v.targetPlayerId === p;
            const isSpinner = v.spinnerId === p && v.phase === 'spin';
            return (
              <g key={p}>
                <circle
                  cx={px}
                  cy={py}
                  r={18}
                  fill={isTarget ? '#f43f5e' : isSpinner ? '#f59e0b' : '#1e293b'}
                  stroke={isTarget ? '#fda4af' : '#64748b'}
                  strokeWidth="2"
                />
                <text
                  x={px}
                  y={py + 4}
                  textAnchor="middle"
                  fill={isTarget || isSpinner ? '#0f172a' : '#f8fafc'}
                  fontSize="10"
                  fontWeight="800"
                >
                  {playerLabel(lobby, p).slice(0, 6)}
                </text>
              </g>
            );
          })}
          <g
            transform={`translate(${cx}, ${cy}) rotate(${v.bottleAngle})`}
            style={{ transition: 'transform 0.9s cubic-bezier(0.22, 1, 0.36, 1)' }}
          >
            <rect x="-8" y="-12" width="16" height="44" rx="6" fill="#10b981" stroke="#6ee7b7" strokeWidth="1.5" />
            <rect x="-4" y="-42" width="8" height="32" rx="3" fill="#34d399" stroke="#a7f3d0" strokeWidth="1.2" />
            <circle cx="0" cy="-42" r="5" fill="#fbbf24" />
            <polygon points="0,-54 -5,-44 5,-44" fill="#fbbf24" />
          </g>
        </svg>
      </div>

      <PromptStage
        title="Spin the Bottle"
        badge={v.chosenKind ? v.chosenKind.toUpperCase() : 'SPIN'}
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Round ${v.round}/${v.maxRounds}`}
        promptText={
          v.phase === 'spin'
            ? `${playerLabel(lobby, v.spinnerId)}'s turn to spin!`
            : v.currentCard?.text ?? formatOutcomeWithNames(lobby, v.lastOutcome) ?? 'Finished!'
        }
        subText={formatOutcomeWithNames(lobby, v.lastOutcome)}
      >
        {v.phase === 'spin' && !v.done && (
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <ActionButton
              testId="spin-random"
              label="Spin Bottle!"
              variant="primary"
              disabled={!isTurn}
              onClick={() => onSendMove({ type: 'spin', kind: 'random' })}
            />
            <ActionButton
              testId="spin-truth"
              label="Spin Truth"
              variant="secondary"
              disabled={!isTurn}
              onClick={() => onSendMove({ type: 'spin', kind: 'truth' })}
            />
            <ActionButton
              testId="spin-dare"
              label="Spin Dare"
              variant="danger"
              disabled={!isTurn}
              onClick={() => onSendMove({ type: 'spin', kind: 'dare' })}
            />
          </div>
        )}

        {v.phase === 'perform' && !v.done && (
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <ActionButton
              testId="spin-complete"
              label="Done (+1)"
              variant="success"
              disabled={!isTurn}
              onClick={() => onSendMove({ type: 'complete' })}
            />
            <ActionButton
              testId="spin-forfeit"
              label="Pass (0)"
              variant="secondary"
              disabled={!isTurn}
              onClick={() => onSendMove({ type: 'forfeit' })}
            />
            {onProposeSkip && (
              <ActionButton
                testId="spin-skip"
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

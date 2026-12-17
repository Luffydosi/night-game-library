import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptInput, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface FibbageViewData {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  roundPointValue: number;
  phase: 'lie' | 'pick' | 'reveal' | 'finished';
  promptText: string;
  realAnswer: string | null;
  ownLie: string | null;
  liedPlayers: string[];
  options: Array<{
    id: string;
    text: string;
    isOwn: boolean;
    isTruth?: boolean;
    authors?: string[];
  }>;
  ownPick: string | null;
  pickedPlayers: string[];
  effectiveLevel: string;
  effectiveMode: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function FibbageView({
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as FibbageViewData;
  const [lieInput, setLieInput] = useState('');
  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (v.phase === 'lie') badges[p] = v.liedPlayers.includes(p) ? 'Bluffed' : '...';
    else if (v.phase === 'pick') badges[p] = v.pickedPlayers.includes(p) ? 'Picked' : '...';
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
        title={v.round >= 3 ? 'Final Fibbage' : 'Fibbage'}
        badge={`${v.roundPointValue} PTS`}
        level={v.effectiveLevel}
        mode={v.effectiveMode}
        roundText={`Round ${v.round}/${v.maxRounds}`}
        promptText={v.promptText || 'Match complete!'}
        subText={
          v.phase === 'lie'
            ? v.ownLie
              ? `Your bluff "${v.ownLie}" is locked! (${v.liedPlayers.length}/${v.players.length})`
              : 'Write a believable bluff to fool your friends!'
            : v.phase === 'pick'
            ? v.ownPick
              ? `Locked pick (${v.pickedPlayers.length}/${v.players.length})`
              : 'Find the REAL truth (you cannot pick your own bluff)!'
            : `Real truth: "${v.realAnswer ?? ''}"`
        }
        accentColor="#a855f7"
      >
        {v.phase === 'lie' && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <PromptInput
              testId="fib-lie-input"
              value={lieInput}
              disabled={v.ownLie !== null}
              onChange={setLieInput}
              placeholder="Write your bluff..."
            />
            <ActionButton
              testId="fib-submit-lie"
              label={v.ownLie ? 'Bluff Locked' : 'Submit Lie'}
              variant="primary"
              disabled={!canAct || movePending || v.ownLie !== null || lieInput.trim().length === 0}
              onClick={() => {
                if (onSendMove({ type: 'submit_lie', lie: lieInput.trim() })) setLieInput('');
              }}
            />
          </div>
        )}

        {(v.phase === 'pick' || v.phase === 'reveal' || v.done) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {v.options.map((opt) => {
              const authorsLabel =
                opt.isTruth
                  ? 'TRUTH!'
                  : opt.authors && opt.authors.length > 0
                  ? `Lie by ${opt.authors.map((a) => playerLabel(lobby, a)).join(', ')}`
                  : '';
              const label = authorsLabel ? `${opt.text} — ${authorsLabel}` : opt.isOwn ? `${opt.text} (Yours)` : opt.text;
              return (
                <ActionButton
                  key={opt.id}
                  testId={`fib-opt-${opt.id}`}
                  label={v.ownPick === opt.id ? `${label} (Picked)` : label}
                  variant={
                    opt.isTruth
                      ? 'success'
                      : opt.authors && opt.authors.length > 0
                      ? 'danger'
                      : v.ownPick === opt.id
                      ? 'primary'
                      : 'secondary'
                  }
                  disabled={
                    v.phase !== 'pick' ||
                    opt.isOwn ||
                    !canAct ||
                    movePending ||
                    v.ownPick !== null
                  }
                  onClick={() => onSendMove({ type: 'pick_option', optionId: opt.id })}
                />
              );
            })}

            {v.phase === 'reveal' && !v.done && (
              <ActionButton
                testId="fib-next"
                label="Next Fibbage"
                variant="primary"
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'next_round' })}
              />
            )}
          </div>
        )}
      </PromptStage>
    </div>
  );
}

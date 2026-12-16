import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptInput, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface TimeCapsuleViewData {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'seal' | 'reveal' | 'finished';
  prompt: string;
  unlockLabel: string;
  ownEntry: string | null;
  sealedPlayers: string[];
  entries: Record<string, string> | null;
  done: boolean;
}

export function TimeCapsuleView({
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as TimeCapsuleViewData;
  const [msg, setMsg] = useState('');
  const badges: Record<string, string> = {};
  for (const p of v.players) {
    badges[p] = v.sealedPlayers.includes(p) ? 'Sealed' : '...';
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium players={v.players} scores={v.scores} lobby={lobby} highlightMap={badges} />

      <PromptStage
        title="Time Capsule"
        badge={v.done ? 'VAULT SEALED' : `Unlock: ${v.unlockLabel}`}
        roundText={`Capsule ${v.round}/${v.maxRounds}`}
        promptText={v.prompt}
        subText={
          v.phase === 'seal'
            ? v.ownEntry
              ? `Sealed (${v.sealedPlayers.length}/${v.players.length})`
              : `Write privately — revealed once all seal (${v.sealedPlayers.length}/${v.players.length})`
            : 'Capsule predictions opened!'
        }
        accentColor="#6366f1"
      >
        {v.phase === 'seal' && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <PromptInput
              testId="tc-input"
              value={msg}
              disabled={v.ownEntry !== null}
              onChange={setMsg}
              placeholder="Write your sealed capsule message..."
            />
            <ActionButton
              testId="tc-seal"
              label={v.ownEntry ? 'Sealed ✓' : 'Seal Into Capsule'}
              variant="primary"
              disabled={!canAct || movePending || v.ownEntry !== null || msg.trim().length === 0}
              onClick={() => {
                if (onSendMove({ type: 'seal_message', message: msg.trim() })) setMsg('');
              }}
            />
          </div>
        )}

        {(v.phase === 'reveal' || v.done) && v.entries && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {v.players.map((p) => (
              <div
                key={p}
                style={{
                  padding: '0.45rem 0.65rem',
                  borderRadius: '10px',
                  background: 'rgba(15,23,42,0.75)',
                  border: '1px solid rgba(99,102,241,0.35)',
                  fontSize: '0.86rem',
                }}
              >
                <strong>{playerLabel(lobby, p)}:</strong> {v.entries![p] ?? ''}
              </div>
            ))}
            {v.phase === 'reveal' && !v.done && (
              <ActionButton testId="tc-next" label="Next Capsule" variant="primary" disabled={!canAct || movePending} onClick={() => onSendMove({ type: 'next_capsule' })} />
            )}
          </div>
        )}
      </PromptStage>
    </div>
  );
}

import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptInput, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface MemoryLaneViewData {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'share' | 'reveal' | 'finished';
  currentCard: { id: string; level: string; mode: string; text: string } | null;
  ownSubmission: string | null;
  submittedPlayers: string[];
  submissions: Record<string, string> | null;
  album: Array<{ round: number; prompt: string; memories: Record<string, string> }>;
  effectiveLevel: string;
  effectiveMode: string;
  done: boolean;
}

export function MemoryLaneView({
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as MemoryLaneViewData;
  const [text, setText] = useState('');
  const badges: Record<string, string> = {};
  for (const p of v.players) {
    badges[p] = v.submittedPlayers.includes(p) ? 'Shared' : '...';
  }

  const exportAlbum = () => {
    const payload = JSON.stringify({ album: v.album, exportedAt: new Date().toISOString() }, null, 2);
    const g = globalThis as unknown as {
      document?: { createElement: (t: string) => { href: string; download: string; click: () => void } };
    };
    if (!g.document) return;
    const a = g.document.createElement('a');
    a.href = `data:application/json;charset=utf-8,${encodeURIComponent(payload)}`;
    a.download = `memory-lane-album-${Date.now()}.json`;
    a.click();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium players={v.players} scores={v.scores} lobby={lobby} highlightMap={badges} />

      <PromptStage
        title="Memory Lane"
        badge={v.done ? 'MEMORY ALBUM' : 'COZY SHARE'}
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Memory ${v.round}/${v.maxRounds}`}
        promptText={v.currentCard?.text ?? 'Memory Album Complete!'}
        subText={
          v.phase === 'share'
            ? v.ownSubmission
              ? `Shared secretly (${v.submittedPlayers.length}/${v.players.length})`
              : `Write a memory (${v.submittedPlayers.length}/${v.players.length} in)`
            : 'Everyone’s memories revealed!'
        }
        accentColor="#eab308"
      >
        {v.phase === 'share' && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <PromptInput
              testId="ml-input"
              value={text}
              disabled={v.ownSubmission !== null}
              onChange={setText}
              placeholder="Write your memory..."
            />
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <ActionButton
                testId="ml-submit"
                label={v.ownSubmission ? 'Shared ✓' : 'Seal Memory'}
                variant="primary"
                disabled={!canAct || movePending || v.ownSubmission !== null || text.trim().length === 0}
                onClick={() => {
                  if (onSendMove({ type: 'share_memory', text: text.trim() })) setText('');
                }}
              />
              {onProposeSkip && (
                <ActionButton testId="ml-skip" label="Ask Skip" variant="secondary" disabled={movePending} onClick={onProposeSkip} />
              )}
            </div>
          </div>
        )}

        {(v.phase === 'reveal' || v.done) && v.submissions && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {v.players.map((p) => (
              <div
                key={p}
                style={{
                  padding: '0.45rem 0.65rem',
                  borderRadius: '10px',
                  background: 'rgba(15,23,42,0.75)',
                  border: '1px solid rgba(234,179,8,0.3)',
                  fontSize: '0.86rem',
                }}
              >
                <strong>{playerLabel(lobby, p)}:</strong> {v.submissions![p] ?? ''}
              </div>
            ))}
            {v.phase === 'reveal' && !v.done && (
              <ActionButton testId="ml-next" label="Next Memory" variant="primary" disabled={!canAct || movePending} onClick={() => onSendMove({ type: 'next_memory' })} />
            )}
            {v.done && v.album.length > 0 && (
              <ActionButton testId="ml-export" label="Export Memory Album (.json)" variant="success" onClick={exportAlbum} />
            )}
          </div>
        )}
      </PromptStage>
    </div>
  );
}

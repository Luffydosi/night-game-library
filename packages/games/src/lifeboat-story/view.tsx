import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptInput, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface LifeboatViewData {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'pitch' | 'vote' | 'reveal' | 'finished';
  disaster: string;
  items: Record<string, string>;
  ownPitch: string | null;
  pitchedPlayers: string[];
  pitches: Record<string, string> | null;
  ownVote: string | null;
  votedPlayers: string[];
  votes: Record<string, string> | null;
  roundSurvivors: string[];
  level: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function LifeboatStoryView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as LifeboatViewData;
  const [pitch, setPitch] = useState('');
  const myItem = v.items[userId] ?? 'Survival Item';
  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (v.phase === 'pitch') badges[p] = v.pitchedPlayers.includes(p) ? 'Pitched' : '...';
    else if (v.phase === 'vote') badges[p] = v.votedPlayers.includes(p) ? 'Voted' : '...';
    else if (v.roundSurvivors.includes(p)) badges[p] = 'SAVED';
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
        title="Lifeboat Story"
        badge={`Your Item: ${myItem}`}
        level={v.level}
        roundText={`Crisis ${v.round}/${v.maxRounds}`}
        promptText={v.disaster}
        subText={
          v.phase === 'pitch'
            ? `Only ${Math.max(1, v.players.length - 1)} seat(s) left! Pitch how your ${myItem} saves the group.`
            : v.phase === 'vote'
            ? 'Vote who earned a lifeboat seat!'
            : `Saved: ${v.roundSurvivors.map((s) => playerLabel(lobby, s)).join(', ') || 'Tie'}`
        }
        accentColor="#0ea5e9"
      >
        {v.phase === 'pitch' && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <PromptInput
              testId="lb-pitch-input"
              value={pitch}
              disabled={v.ownPitch !== null}
              onChange={setPitch}
              placeholder={`How does ${myItem} save us?`}
            />
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <ActionButton
                testId="lb-submit-pitch"
                label={v.ownPitch ? 'Pitch Locked' : 'Submit Survival Pitch'}
                variant="primary"
                disabled={!canAct || movePending || v.ownPitch !== null || pitch.trim().length === 0}
                onClick={() => {
                  if (onSendMove({ type: 'submit_pitch', pitch: pitch.trim() })) setPitch('');
                }}
              />
              {v.ownPitch === null && (
                <ActionButton
                  testId="lb-quick-pitch"
                  label="Quick Pitch"
                  variant="secondary"
                  disabled={!canAct || movePending}
                  onClick={() =>
                    onSendMove({
                      type: 'submit_pitch',
                      pitch: `My ${myItem} keeps everyone alive until rescue!`,
                    })
                  }
                />
              )}
            </div>
          </div>
        )}

        {(v.phase === 'vote' || v.phase === 'reveal' || v.done) && v.pitches && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {v.players.map((p) => {
              const name = playerLabel(lobby, p);
              const disabledVote =
                v.phase !== 'vote' ||
                (v.players.length >= 3 && p === userId) ||
                !canAct ||
                movePending ||
                v.ownVote !== null;
              return (
                <div
                  key={p}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    padding: '0.45rem 0.65rem',
                    borderRadius: '10px',
                    background: 'rgba(15,23,42,0.75)',
                    border: v.roundSurvivors.includes(p)
                      ? '1.5px solid #34d399'
                      : '1px solid rgba(148,163,184,0.25)',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                      {name} — <span style={{ color: '#38bdf8' }}>{v.items[p]}</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#cbd5e1', wordBreak: 'break-word' }}>
                      “{v.pitches![p] ?? ''}”
                    </div>
                  </div>
                  {v.phase === 'vote' && !v.done && (
                    <button
                      type="button"
                      data-testid={`lb-vote-${p}`}
                      disabled={disabledVote}
                      onClick={() => onSendMove({ type: 'vote_save', targetId: p })}
                      style={{
                        minHeight: '44px',
                        minWidth: '72px',
                        borderRadius: '10px',
                        border: 'none',
                        background: v.ownVote === p ? '#10b981' : '#f59e0b',
                        color: '#0f172a',
                        fontWeight: 800,
                        cursor: disabledVote ? 'not-allowed' : 'pointer',
                        opacity: disabledVote ? 0.55 : 1,
                      }}
                    >
                      {v.ownVote === p ? 'Saved ✓' : 'Save'}
                    </button>
                  )}
                </div>
              );
            })}
            {v.phase === 'reveal' && !v.done && (
              <ActionButton
                testId="lb-next"
                label="Next Crisis"
                variant="primary"
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'next_disaster' })}
              />
            )}
          </div>
        )}
      </PromptStage>
    </div>
  );
}

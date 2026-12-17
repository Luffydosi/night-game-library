import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptInput, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface TwoTruthsViewData {
  players: string[];
  scores: Record<string, number>;
  speakerId: string | null;
  round: number;
  maxRounds: number;
  phase: 'compose' | 'vote' | 'reveal' | 'finished';
  currentCard: { id: string; level: string; mode: string; text: string } | null;
  statements: [string, string, string] | null;
  lieIndex: 0 | 1 | 2 | null;
  ownVote: 0 | 1 | 2 | null;
  votedPlayers: string[];
  votes: Record<string, 0 | 1 | 2> | null;
  effectiveLevel: string;
  effectiveMode: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function TwoTruthsView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onProposeSkip,
}: GameViewProps): React.ReactElement {
  const v = view as TwoTruthsViewData;
  const [s0, setS0] = useState('');
  const [s1, setS1] = useState('');
  const [s2, setS2] = useState('');
  const [lieIdx, setLieIdx] = useState<0 | 1 | 2>(1);
  const isSpeaker = v.speakerId === userId;
  const speakerName = playerLabel(lobby, v.speakerId);

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (p === v.speakerId) badges[p] = 'Storyteller';
    else if (v.phase === 'vote') badges[p] = v.votedPlayers.includes(p) ? 'Locked' : '...';
    else if (v.votes && v.lieIndex !== null) {
      badges[p] = v.votes[p] === v.lieIndex ? 'Spotted (+2)' : 'Fooled!';
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.speakerId}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Two Truths, One Lie"
        badge={`Speaker: ${speakerName}`}
        level={v.currentCard?.level ?? v.effectiveLevel}
        mode={v.currentCard?.mode ?? v.effectiveMode}
        roundText={`Round ${v.round}/${v.maxRounds}`}
        promptText={v.currentCard?.text ?? 'Match complete!'}
        subText={
          v.phase === 'compose'
            ? isSpeaker
              ? 'Write 2 truths + 1 lie and mark which statement is the lie.'
              : `${speakerName} is writing 2 truths and 1 lie...`
            : v.phase === 'vote'
            ? isSpeaker
              ? `Wait while friends spot your lie (${v.votedPlayers.length}/${v.players.length - 1})`
              : 'Spot which statement is the LIE!'
            : `Statement #${(v.lieIndex ?? 0) + 1} was the LIE!`
        }
        accentColor="#ec4899"
      >
        {v.phase === 'compose' && isSpeaker && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {([0, 1, 2] as const).map((idx) => {
              const val = idx === 0 ? s0 : idx === 1 ? s1 : s2;
              const setter = idx === 0 ? setS0 : idx === 1 ? setS1 : setS2;
              return (
                <div key={idx} style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                  <PromptInput
                    testId={`ttol-stmt-${idx}`}
                    value={val}
                    onChange={setter}
                    placeholder={`Statement ${idx + 1}`}
                  />
                  <button
                    type="button"
                    data-testid={`ttol-mark-lie-${idx}`}
                    onClick={() => setLieIdx(idx)}
                    style={{
                      minHeight: '44px',
                      minWidth: '64px',
                      borderRadius: '10px',
                      border: lieIdx === idx ? '2px solid #fb7185' : '1px solid rgba(148,163,184,0.35)',
                      background: lieIdx === idx ? '#e11d48' : '#1e293b',
                      color: '#ffffff',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {lieIdx === idx ? 'LIE' : 'Truth'}
                  </button>
                </div>
              );
            })}
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <ActionButton
                testId="ttol-submit"
                label="Submit Trio"
                variant="primary"
                disabled={!canAct || movePending || !s0.trim() || !s1.trim() || !s2.trim()}
                onClick={() => {
                  if (
                    onSendMove({
                      type: 'submit_trio',
                      statements: [s0.trim(), s1.trim(), s2.trim()],
                      lieIndex: lieIdx,
                    })
                  ) {
                    setS0('');
                    setS1('');
                    setS2('');
                  }
                }}
              />
              {onProposeSkip && (
                <ActionButton testId="ttol-skip" label="Ask Skip" variant="secondary" disabled={movePending} onClick={onProposeSkip} />
              )}
            </div>
          </div>
        )}

        {(v.phase === 'vote' || v.phase === 'reveal' || v.done) && v.statements && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {v.statements.map((stmt, idx) => {
              const i = idx as 0 | 1 | 2;
              const isActualLie = (v.phase === 'reveal' || v.done) && v.lieIndex === i;
              const label = isActualLie ? `LIE: ${stmt}` : `${i + 1}. ${stmt}`;
              return (
                <ActionButton
                  key={i}
                  testId={`ttol-vote-${i}`}
                  label={v.ownVote === i ? `Picked: ${label}` : label}
                  variant={isActualLie ? 'danger' : v.ownVote === i ? 'success' : 'secondary'}
                  disabled={v.phase !== 'vote' || isSpeaker || !canAct || movePending || v.ownVote !== null}
                  onClick={() => onSendMove({ type: 'vote_lie', index: i })}
                />
              );
            })}
            {v.phase === 'reveal' && !v.done && (
              <ActionButton
                testId="ttol-next"
                label="Next Storyteller"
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

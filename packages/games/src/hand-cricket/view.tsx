import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import type { Fingers, HandCricketBall } from './rules';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface HandCricketViewData {
  players: [string, string];
  phase: 'toss' | 'choose_role' | 'play' | 'innings_break' | 'finished';
  tossCallerId: string;
  tossCall: 'odd' | 'even' | null;
  tossWinnerId: string | null;
  tossLockedPlayers: string[];
  ownTossThrow: Fingers | null;
  innings: 1 | 2;
  batterId: string | null;
  bowlerId: string | null;
  maxWickets: number;
  maxBalls: number;
  runsByPlayer: Record<string, number>;
  wicketsLost: [number, number];
  ballsBowled: [number, number];
  target: number | null;
  lockedPlayers: string[];
  ownThrow: Fingers | null;
  lastBall: HandCricketBall | null;
  done: boolean;
  winnerIds: string[] | null;
}

const FINGER_CHOICES: Fingers[] = [1, 2, 3, 4, 5, 6];

export function HandCricketView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as HandCricketViewData;
  const [tossParity, setTossParity] = useState<'odd' | 'even'>('odd');
  const isParticipant = v.players.includes(userId);
  const isCaller = v.tossCallerId === userId;
  const innIdx = v.innings - 1;
  const curWickets = v.wicketsLost[innIdx] ?? 0;
  const curBalls = v.ballsBowled[innIdx] ?? 0;

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (v.phase === 'toss') {
      badges[p] = v.tossLockedPlayers.includes(p) ? 'Toss Locked' : 'Throwing';
    } else if (v.phase === 'choose_role') {
      badges[p] = p === v.tossWinnerId ? 'Toss Winner' : 'Waiting';
    } else {
      badges[p] = p === v.batterId ? 'Batting' : 'Bowling';
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.runsByPlayer}
        lobby={lobby}
        activePlayerId={v.batterId}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Hand Cricket"
        badge={
          v.phase === 'play' || v.phase === 'innings_break'
            ? `Innings ${v.innings}/2 · ${curWickets}/${v.maxWickets} Wkt · ${curBalls}/${v.maxBalls} Balls`
            : v.phase === 'toss'
            ? 'Finger Toss'
            : v.phase === 'choose_role'
            ? 'Toss Won'
            : 'Full Time'
        }
        roundText={v.target ? `Target: ${v.target}` : undefined}
        promptText={
          v.phase === 'toss'
            ? isCaller
              ? `Call Odd or Even (${tossParity.toUpperCase()}) & throw 1–6 fingers`
              : `${playerLabel(lobby, v.tossCallerId)} calls Odd/Even — throw 1–6 fingers!`
            : v.phase === 'choose_role'
            ? `${playerLabel(lobby, v.tossWinnerId)} won the toss! Bat or Bowl first?`
            : v.phase === 'innings_break'
            ? `Innings 1 complete! Target set to ${v.target} runs.`
            : v.phase === 'play'
            ? `${playerLabel(lobby, v.batterId)} batting vs ${playerLabel(lobby, v.bowlerId)}`
            : `Match Over! ${
                v.winnerIds && v.winnerIds.length === 1
                  ? `${playerLabel(lobby, v.winnerIds[0])} wins!`
                  : 'Match Tied!'
              }`
        }
        subText={
          v.lastBall
            ? v.lastBall.outcome === 'out'
              ? `Last ball: Both threw ${v.lastBall.batterThrow} — OUT!`
              : `Last ball: Bat ${v.lastBall.batterThrow} vs Bowl ${v.lastBall.bowlerThrow} (+${v.lastBall.runsAdded} runs)`
            : isParticipant
            ? 'Same finger = OUT · Different finger = Batter scores their throw!'
            : 'Spectating active match (Winner Stays).'
        }
        accentColor="#10b981"
      >
        {v.phase === 'toss' && isParticipant && v.ownTossThrow === null && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {isCaller && (
              <div style={{ display: 'flex', gap: '0.45rem', justifyContent: 'center' }}>
                {(['odd', 'even'] as const).map((parity) => (
                  <button
                    key={parity}
                    type="button"
                    data-testid={`hc-call-${parity}`}
                    onClick={() => setTossParity(parity)}
                    style={{
                      minHeight: '44px',
                      padding: '0.45rem 0.9rem',
                      borderRadius: '10px',
                      border: `2px solid ${tossParity === parity ? '#facc15' : 'rgba(148,163,184,0.3)'}`,
                      background: tossParity === parity ? 'rgba(250,204,21,0.18)' : 'rgba(15,23,42,0.7)',
                      color: '#f8fafc',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                    }}
                  >
                    Call {parity}
                  </button>
                ))}
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(64px, 1fr))', gap: '0.4rem' }}>
              {FINGER_CHOICES.map((f) => (
              <ActionButton
                key={f}
                testId={`hc-toss-${f}`}
                disabled={!canAct || movePending}
                onClick={() =>
                  onSendMove({ type: 'toss_throw', fingers: f, call: isCaller ? tossParity : undefined })
                }
                variant="success"
                label={`${f} ${f === 1 ? 'Finger' : 'Fingers'}`}
              />
              ))}
            </div>
          </div>
        )}

        {v.phase === 'choose_role' && userId === v.tossWinnerId && !v.done && (
          <div style={{ display: 'flex', gap: '0.55rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <ActionButton
              testId="hc-role-bat"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'choose_role', role: 'bat' })}
              variant="primary"
              label="Bat First"
            />
            <ActionButton
              testId="hc-role-bowl"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'choose_role', role: 'bowl' })}
              variant="secondary"
              label="Bowl First"
            />
          </div>
        )}

        {v.phase === 'play' && isParticipant && v.ownThrow === null && !v.done && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(64px, 1fr))', gap: '0.4rem' }}>
            {FINGER_CHOICES.map((f) => (
              <ActionButton
                key={f}
                testId={`hc-finger-${f}`}
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'throw_fingers', fingers: f })}
                variant={userId === v.batterId ? 'primary' : 'secondary'}
                label={`Throw ${f}`}
              />
            ))}
          </div>
        )}

        {v.phase === 'play' && isParticipant && v.ownThrow !== null && !v.done && (
          <div style={{ textAlign: 'center', fontWeight: 700, color: '#a7f3d0', fontSize: '0.88rem' }}>
            Locked in: {v.ownThrow} fingers — waiting for opponent...
          </div>
        )}

        {v.phase === 'innings_break' && !v.done && (
          <ActionButton
            testId="hc-start-chase"
            disabled={!canAct || movePending}
            onClick={() => onSendMove({ type: 'start_chase' })}
            variant="success"
            label="Start 2nd Innings Chase"
          />
        )}
      </PromptStage>
    </div>
  );
}

import React from 'react';
import type { PlayingCard } from '@ngl/engines';
import type { GameViewProps } from '../viewTypes';
import type { WarBattleRecord } from './rules';
import { PlayingCardSvg } from '../shared/CardSvg';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface WarViewData {
  players: [string, string];
  deckCounts: Record<string, number>;
  potCount: number;
  faceUp: Record<string, PlayingCard | null>;
  flippedPlayers: string[];
  phase: 'flip' | 'war' | 'finished';
  battles: number;
  maxBattles: number;
  warDepth: number;
  lastBattle: WarBattleRecord | null;
  done: boolean;
  winnerIds: string[] | null;
}

export function WarView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as WarViewData;
  const isParticipant = v.players.includes(userId);
  const alreadyFlipped = v.flippedPlayers.includes(userId);
  const last = v.lastBattle;

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    badges[p] = v.flippedPlayers.includes(p) ? 'Ready' : v.done ? 'Final' : 'Flip';
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.deckCounts}
        lobby={lobby}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title={v.phase === 'war' ? 'WAR! Battle' : 'War'}
        badge={v.phase === 'war' ? `WAR DEPTH ${v.warDepth} · Pot ${v.potCount}` : `Battle ${v.battles}`}
        promptText={
          v.done
            ? v.winnerIds && v.winnerIds.length === 1
              ? `${playerLabel(lobby, v.winnerIds[0])} claims victory!`
              : 'War ended in a tie!'
            : v.phase === 'war'
            ? 'TIE! Both burn 3 face-down and flip 1 face-up for the pot!'
            : last?.winnerId
            ? `${playerLabel(lobby, last.winnerId)} won ${last.potWon} cards!`
            : 'Flip top cards simultaneously — Ace high takes the battle!'
        }
        accentColor={v.phase === 'war' ? '#ef4444' : '#38bdf8'}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-around',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.6rem',
            width: '100%',
            padding: '0.35rem 0',
          }}
        >
          {v.players.map((pid, idx) => {
            const card = v.faceUp[pid];
            return (
              <div
                key={pid}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                  {playerLabel(lobby, pid)} ({v.deckCounts[pid] ?? 0} left)
                </span>
                <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                  <PlayingCardSvg
                    faceDown
                    backColor={idx === 0 ? 'crimson' : 'navy'}
                    width={52}
                    height={72}
                  />
                  {card ? (
                    <PlayingCardSvg suit={card.suit} rank={card.rank} width={60} height={84} />
                  ) : (
                    <div
                      style={{
                        width: 60,
                        height: 84,
                        borderRadius: '8px',
                        border: '1.5px dashed rgba(148,163,184,0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.75rem',
                        color: '#64748b',
                      }}
                    >
                      Wait
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {isParticipant && !alreadyFlipped && !v.done && (
          <ActionButton
            testId="war-flip"
            disabled={!canAct || movePending}
            onClick={() => onSendMove({ type: 'flip' })}
            variant={v.phase === 'war' ? 'danger' : 'primary'}
            label={v.phase === 'war' ? 'Flip War Cards!' : 'Flip Top Card'}
          />
        )}

        {isParticipant && alreadyFlipped && !v.done && (
          <div style={{ textAlign: 'center', fontSize: '0.84rem', color: '#94a3b8', fontWeight: 600 }}>
            Card ready — waiting for opponent...
          </div>
        )}
      </PromptStage>
    </div>
  );
}

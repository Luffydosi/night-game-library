import React, { useState } from 'react';
import type { PlayingCard, Suit } from '@ngl/engines';
import type { GameViewProps } from '../viewTypes';
import { isLegalHeartsCard, type HeartsTrickPlay, type PassDirection } from './rules';
import { PlayingCardSvg } from '../shared/CardSvg';
import { HandRail } from '../shared/HandRail';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { formatOutcomeWithNames, playerLabel, ScorePodium } from '../shared/ScorePodium';

interface HeartsViewData {
  players: string[];
  activePlayerId: string | null;
  dealNumber: number;
  targetScore: number;
  passDirection: PassDirection;
  phase: 'pass' | 'play' | 'finished';
  hands: Record<string, PlayingCard[] | { count: number }>;
  passedPlayers: string[];
  ownPassedIds: string[];
  trickNumber: number;
  totalTricksInDeal: number;
  currentTrick: HeartsTrickPlay[];
  ledSuit: Suit | null;
  heartsBroken: boolean;
  dealPoints: Record<string, number>;
  scores: Record<string, number>;
  lastDealSummary: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function HeartsView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as HeartsViewData;
  const [passSel, setPassSel] = useState<string[]>([]);
  const isTurn = v.activePlayerId === userId;
  const rawHand = v.hands[userId];
  const ownHand = Array.isArray(rawHand) ? rawHand : [];
  const hasPassed = v.passedPlayers.includes(userId);

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    badges[p] =
      v.phase === 'pass'
        ? v.passedPlayers.includes(p)
          ? 'Passed'
          : 'Picking 3'
        : `Deal: +${v.dealPoints[p] ?? 0}`;
  }

  const togglePass = (id: string) => {
    setPassSel((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.phase === 'play' ? v.activePlayerId : null}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Hearts"
        badge={`Deal #${v.dealNumber} · Goal <${v.targetScore}`}
        roundText={
          v.phase === 'pass'
            ? `Pass 3 ${v.passDirection.toUpperCase()}`
            : `Trick ${v.trickNumber}/${v.totalTricksInDeal} · ${v.heartsBroken ? 'Hearts Broken' : 'Hearts Safe'}`
        }
        promptText={
          v.done
            ? `Match Complete! ${
                v.winnerIds?.length === 1
                  ? `${playerLabel(lobby, v.winnerIds[0])} wins with lowest points!`
                  : 'Shared lowest score!'
              }`
            : v.phase === 'pass'
            ? hasPassed
              ? `Passed 3 cards ${v.passDirection}. Waiting for friends...`
              : `Select 3 cards to pass ${v.passDirection.toUpperCase()}`
            : isTurn
            ? 'Your lead / follow turn!'
            : `Waiting for ${playerLabel(lobby, v.activePlayerId)}...`
        }
        subText={formatOutcomeWithNames(lobby, v.lastDealSummary)}
        accentColor="#f43f5e"
      >
        {v.phase === 'play' && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: '0.55rem',
              minHeight: '86px',
              alignItems: 'center',
            }}
          >
            {v.currentTrick.length === 0 ? (
              <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Trick table clear — lead a card.</span>
            ) : (
              v.currentTrick.map((tp) => (
                <div key={tp.playerId} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.15rem' }}>
                  <PlayingCardSvg suit={tp.card.suit} rank={tp.card.rank} width={54} height={76} />
                  <span style={{ fontSize: '0.68rem', color: '#cbd5e1' }}>{playerLabel(lobby, tp.playerId)}</span>
                </div>
              ))
            )}
          </div>
        )}

        {v.phase === 'pass' && !hasPassed && !v.done && (
          <ActionButton
            testId="hearts-pass"
            disabled={!canAct || movePending || passSel.length !== 3}
            onClick={() => {
              onSendMove({ type: 'pass_cards', cardIds: passSel });
              setPassSel([]);
            }}
            variant="danger"
            label={`Pass ${passSel.length}/3 Cards (${v.passDirection.toUpperCase()})`}
          />
        )}

        {ownHand.length > 0 && (
          <HandRail title={`Your Hand (${ownHand.length})`}>
            {ownHand.map((c) => {
              const legalPlay =
                v.phase === 'play' &&
                isTurn &&
                !v.done &&
                isLegalHeartsCard(c, ownHand, {
                  trickNumber: v.trickNumber,
                  currentTrick: v.currentTrick,
                  ledSuit: v.ledSuit,
                  heartsBroken: v.heartsBroken,
                  starterCardId: v.players.length === 5 ? '0:clubs:3' : '0:clubs:2',
                });
              const pickablePass = v.phase === 'pass' && !hasPassed && !v.done;
              const selected = passSel.includes(c.id);
              const enabled = (pickablePass || legalPlay) && canAct && !movePending;
              return (
                <div
                  key={c.id}
                  data-testid={
                    pickablePass
                      ? `hearts-passcard-${c.id}`
                      : legalPlay
                      ? `hearts-play-${c.id}`
                      : `hearts-card-${c.id}`
                  }
                >
                  <PlayingCardSvg
                    suit={c.suit}
                    rank={c.rank}
                    width={50}
                    height={70}
                    selected={selected}
                    disabled={!enabled}
                    onClick={
                      enabled
                        ? () => {
                            if (pickablePass) togglePass(c.id);
                            else onSendMove({ type: 'play_card', cardId: c.id });
                          }
                        : undefined
                    }
                  />
                </div>
              );
            })}
          </HandRail>
        )}
      </PromptStage>
    </div>
  );
}

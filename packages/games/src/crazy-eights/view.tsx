import React, { useState } from 'react';
import { SUITS, type PlayingCard, type Suit } from '@ngl/engines';
import type { GameViewProps } from '../viewTypes';
import { isPlayableCrazyEight } from './rules';
import { PlayingCardSvg } from '../shared/CardSvg';
import { HandRail } from '../shared/HandRail';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { formatOutcomeWithNames, playerLabel, ScorePodium } from '../shared/ScorePodium';

interface CrazyEightsViewData {
  players: string[];
  activePlayerId: string | null;
  dealNumber: number;
  targetScore: number;
  scores: Record<string, number>;
  hands: Record<string, PlayingCard[] | { count: number }>;
  topDiscard: PlayingCard | null;
  activeSuit: Suit;
  stockCount: number;
  discardCount: number;
  canDraw: boolean;
  lastAction: string;
  done: boolean;
  winnerIds: string[] | null;
}

const SUIT_LABEL: Record<Suit, string> = {
  spades: 'Spades (S)',
  hearts: 'Hearts (H)',
  diamonds: 'Diamonds (D)',
  clubs: 'Clubs (C)',
};

export function CrazyEightsView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as CrazyEightsViewData;
  const [pendingEightId, setPendingEightId] = useState<string | null>(null);
  const isTurn = v.activePlayerId === userId;
  const rawHand = v.hands[userId];
  const ownHand = Array.isArray(rawHand) ? rawHand : [];
  const top = v.topDiscard;
  const hasPlayable = Boolean(top && ownHand.some((c) => isPlayableCrazyEight(c, top, v.activeSuit)));

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    const h = v.hands[p];
    const cnt = Array.isArray(h) ? h.length : h?.count ?? 0;
    badges[p] = `${cnt} cards`;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.scores}
        lobby={lobby}
        activePlayerId={v.activePlayerId}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Crazy Eights"
        badge={`Deal #${v.dealNumber} · Goal ${v.targetScore}`}
        promptText={`Active Suit: ${SUIT_LABEL[v.activeSuit]}`}
        subText={formatOutcomeWithNames(lobby, v.lastAction)}
        accentColor="#f59e0b"
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '0.9rem',
            flexWrap: 'wrap',
            padding: '0.25rem 0',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem' }}>
            <PlayingCardSvg
              faceDown
              backColor="crimson"
              width={64}
              height={90}
              disabled={!isTurn || hasPlayable || !v.canDraw || v.done || !canAct || movePending}
              onClick={
                isTurn && !hasPlayable && v.canDraw && !v.done
                  ? () => onSendMove({ type: 'draw_card' })
                  : undefined
              }
              ariaLabel={`Draw stock (${v.stockCount} cards)`}
            />
            <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Stock ({v.stockCount})</span>
          </div>

          {top && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem' }}>
              <PlayingCardSvg suit={top.suit} rank={top.rank} width={68} height={96} />
              <span style={{ fontSize: '0.72rem', color: '#fcd34d', fontWeight: 700 }}>Top Discard</span>
            </div>
          )}
        </div>

        {pendingEightId && isTurn && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#fde047' }}>
              Pick new suit for your Wild 8:
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', justifyContent: 'center' }}>
              {SUITS.map((suit) => (
                <ActionButton
                  key={suit}
                  testId={`c8-suit-${suit}`}
                  disabled={!canAct || movePending}
                  onClick={() => {
                    onSendMove({ type: 'play_card', cardId: pendingEightId, chosenSuit: suit });
                    setPendingEightId(null);
                  }}
                  variant={suit === 'hearts' || suit === 'diamonds' ? 'danger' : 'secondary'}
                  label={SUIT_LABEL[suit]}
                />
              ))}
            </div>
          </div>
        )}

        {isTurn && !hasPlayable && !v.done && (
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            {v.canDraw ? (
              <ActionButton
                testId="c8-draw"
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'draw_card' })}
                variant="primary"
                label="Draw Until Playable"
              />
            ) : (
              <ActionButton
                testId="c8-pass"
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'pass_turn' })}
                variant="secondary"
                label="Pass Turn (Deck Empty)"
              />
            )}
          </div>
        )}

        {!isTurn && !v.done && (
          <div style={{ textAlign: 'center', fontSize: '0.82rem', color: '#94a3b8' }}>
            Waiting for {playerLabel(lobby, v.activePlayerId)}...
          </div>
        )}

        {ownHand.length > 0 && (
          <HandRail title={`Your Hand (${ownHand.length})`}>
            {ownHand.map((c) => {
              const playable = Boolean(top && isTurn && !v.done && isPlayableCrazyEight(c, top, v.activeSuit));
              return (
                <div key={c.id} data-testid={playable ? `c8-play-${c.id}` : `c8-card-${c.id}`}>
                  <PlayingCardSvg
                    suit={c.suit}
                    rank={c.rank}
                    width={54}
                    height={76}
                    selected={pendingEightId === c.id}
                    disabled={!playable || !canAct || movePending}
                    onClick={
                      playable
                        ? () => {
                            if (c.rank === '8') {
                              setPendingEightId(c.id);
                            } else {
                              setPendingEightId(null);
                              onSendMove({ type: 'play_card', cardId: c.id });
                            }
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

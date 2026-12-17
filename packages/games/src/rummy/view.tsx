import React, { useState } from 'react';
import type { Rank } from '@ngl/engines';
import type { GameViewProps } from '../viewTypes';
import type { RummyCard } from './rules';
import { PlayingCardSvg } from '../shared/CardSvg';
import { HandRail } from '../shared/HandRail';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { formatOutcomeWithNames, playerLabel, ScorePodium } from '../shared/ScorePodium';

interface RummyViewData {
  players: string[];
  activePlayerId: string | null;
  phase: 'draw' | 'discard' | 'finished';
  hands: Record<string, RummyCard[] | { count: number }>;
  topDiscard: RummyCard | null;
  stockCount: number;
  discardCount: number;
  wildJokerCard: RummyCard;
  wildRank: Rank;
  winningDiscardId: string | null;
  scores: Record<string, number>;
  winnerId: string | null;
  lastAction: string;
  done: boolean;
  winnerIds: string[] | null;
}

function PrintedJokerCard({
  selected,
  disabled,
  onClick,
  width = 50,
  height = 70,
}: {
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  width?: number;
  height?: number;
}) {
  const svg = (
    <svg viewBox="0 0 100 140" width={width} height={height} style={{ display: 'block', flexShrink: 0 }}>
      <rect
        x="2"
        y="2"
        width="96"
        height="136"
        rx="8"
        fill="#fef9c3"
        stroke={selected ? '#e09f3e' : '#eab308'}
        strokeWidth={selected ? 3.5 : 2}
      />
      <text x="14" y="24" fontSize="14" fontWeight="900" fill="#b45309">
        JKR
      </text>
      <circle cx="50" cy="70" r="22" fill="#f59e0b" />
      <polygon points="50,53 54.5,64 66,65 57.5,73 59.5,84.5 50,79 40.5,84.5 42.5,73 34,65 45.5,64" fill="#ffffff" />
      <text x="50" y="118" textAnchor="middle" fontSize="13" fontWeight="800" fill="#92400e">
        JOKER
      </text>
    </svg>
  );
  if (!onClick) return svg;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        minWidth: 44,
        minHeight: 44,
        padding: 2,
        border: 'none',
        background: 'transparent',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        transform: selected ? 'translateY(-6px)' : undefined,
      }}
    >
      {svg}
    </button>
  );
}

export function RummyView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as RummyViewData;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const isTurn = v.activePlayerId === userId;
  const rawHand = v.hands[userId];
  const ownHand = Array.isArray(rawHand) ? rawHand : [];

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
        title="Rummy (Indian 13-card)"
        badge={`Wild Rank: ${v.wildRank}`}
        promptText={
          v.done
            ? `Match Finished! ${
                v.winnerId ? `${playerLabel(lobby, v.winnerId)} wins!` : 'Rummy concluded.'
              }`
            : isTurn
            ? v.phase === 'draw'
              ? 'Your turn: Draw from Stock or Open Discard'
              : 'Your turn: Discard 1 card (or Declare valid 13-card hand!)'
            : `Waiting for ${playerLabel(lobby, v.activePlayerId)}...`
        }
        subText={formatOutcomeWithNames(lobby, v.lastAction)}
        accentColor="#10b981"
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '0.8rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem' }}>
            {v.wildJokerCard.isPrintedJoker ? (
              <PrintedJokerCard width={52} height={74} />
            ) : (
              <PlayingCardSvg suit={v.wildJokerCard.suit} rank={v.wildJokerCard.rank} width={52} height={74} />
            )}
            <span style={{ fontSize: '0.68rem', color: '#fde047', fontWeight: 700 }}>Cut Wild ({v.wildRank})</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem' }}>
            <PlayingCardSvg
              faceDown
              backColor="crimson"
              width={56}
              height={78}
              disabled={!isTurn || v.phase !== 'draw' || v.done || !canAct || movePending}
              onClick={
                isTurn && v.phase === 'draw' && !v.done
                  ? () => onSendMove({ type: 'draw_stock' })
                  : undefined
              }
              ariaLabel={`Draw from stock (${v.stockCount})`}
            />
            <span style={{ fontSize: '0.68rem', color: '#94a3b8' }}>Stock ({v.stockCount})</span>
          </div>

          {v.topDiscard && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem' }}>
              {v.topDiscard.isPrintedJoker ? (
                <PrintedJokerCard
                  width={56}
                  height={78}
                  disabled={!isTurn || v.phase !== 'draw' || v.done || !canAct || movePending}
                  onClick={
                    isTurn && v.phase === 'draw' && !v.done
                      ? () => onSendMove({ type: 'draw_discard' })
                      : undefined
                  }
                />
              ) : (
                <PlayingCardSvg
                  suit={v.topDiscard.suit}
                  rank={v.topDiscard.rank}
                  width={56}
                  height={78}
                  disabled={!isTurn || v.phase !== 'draw' || v.done || !canAct || movePending}
                  onClick={
                    isTurn && v.phase === 'draw' && !v.done
                      ? () => onSendMove({ type: 'draw_discard' })
                      : undefined
                  }
                  ariaLabel="Pick top discard card"
                />
              )}
              <span style={{ fontSize: '0.68rem', color: '#a7f3d0' }}>Discard ({v.discardCount})</span>
            </div>
          )}
        </div>

        {isTurn && v.phase === 'draw' && !v.done && (
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <ActionButton
              testId="rummy-draw-stock"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'draw_stock' })}
              variant="primary"
              label="Draw Stock"
            />
            <ActionButton
              testId="rummy-draw-discard"
              disabled={!canAct || movePending || !v.topDiscard}
              onClick={() => onSendMove({ type: 'draw_discard' })}
              variant="secondary"
              label="Take Discard"
            />
          </div>
        )}

        {isTurn && v.phase === 'discard' && !v.done && (
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {v.winningDiscardId && (
              <ActionButton
                testId="rummy-declare-auto"
                disabled={!canAct || movePending}
                onClick={() => {
                  onSendMove({ type: 'declare', discardId: v.winningDiscardId! });
                  setSelectedId(null);
                }}
                variant="success"
                label="VALID RUMMY! Declare & Show"
              />
            )}
            <ActionButton
              testId="rummy-discard"
              disabled={!canAct || movePending || !selectedId}
              onClick={() => {
                if (selectedId) {
                  onSendMove({ type: 'discard', cardId: selectedId });
                  setSelectedId(null);
                }
              }}
              variant="primary"
              label={selectedId ? 'Discard Selected Card' : 'Tap 1 Card to Discard'}
            />
          </div>
        )}

        {ownHand.length > 0 && (
          <HandRail title={`Your Hand (${ownHand.length}) · Cut Wild: ${v.wildRank}`}>
            {ownHand.map((c) => {
              const sel = selectedId === c.id;
              const canPick = isTurn && v.phase === 'discard' && !v.done;
              return (
                <div key={c.id} data-testid={`rummy-card-${c.id}`}>
                  {c.isPrintedJoker ? (
                    <PrintedJokerCard
                      selected={sel}
                      disabled={!canPick}
                      onClick={canPick ? () => setSelectedId((cur) => (cur === c.id ? null : c.id)) : undefined}
                    />
                  ) : (
                    <PlayingCardSvg
                      suit={c.suit}
                      rank={c.rank}
                      width={50}
                      height={70}
                      selected={sel}
                      disabled={!canPick && !sel}
                      onClick={canPick ? () => setSelectedId((cur) => (cur === c.id ? null : c.id)) : undefined}
                    />
                  )}
                </div>
              );
            })}
          </HandRail>
        )}
      </PromptStage>
    </div>
  );
}

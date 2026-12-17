import React from 'react';
import { SUITS, type PlayingCard, type Suit } from '@ngl/engines';
import type { GameViewProps } from '../viewTypes';
import { isLegalSatteCard, type SuitBounds } from './rules';
import { SuitIcon } from '../shared/BoardArt';
import { PlayingCardSvg } from '../shared/CardSvg';
import { HandRail } from '../shared/HandRail';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { formatOutcomeWithNames, playerLabel, ScorePodium } from '../shared/ScorePodium';

interface SatteViewData {
  players: string[];
  activePlayerId: string | null;
  hands: Record<string, PlayingCard[] | { count: number }>;
  layout: SuitBounds;
  lastMove: string;
  winnerId: string | null;
  done: boolean;
  winnerIds: string[] | null;
}

const RANK_BY_VAL = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const SUIT_META: Record<Suit, { symbol: string; color: string }> = {
  hearts: { symbol: 'H', color: '#f43f5e' },
  spades: { symbol: 'S', color: '#cbd5e1' },
  diamonds: { symbol: 'D', color: '#fb7185' },
  clubs: { symbol: 'C', color: '#94a3b8' },
};

export function SattePeSattaView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as SatteViewData;
  const isTurn = v.activePlayerId === userId;
  const rawHand = v.hands[userId];
  const ownHand = Array.isArray(rawHand) ? rawHand : [];
  const hasLegal = ownHand.some((c) => isLegalSatteCard(c, v.layout));

  const counts: Record<string, number> = {};
  const badges: Record<string, string> = {};
  for (const p of v.players) {
    const h = v.hands[p];
    const cnt = Array.isArray(h) ? h.length : h?.count ?? 0;
    counts[p] = cnt;
    badges[p] = `${cnt} cards`;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={counts}
        lobby={lobby}
        activePlayerId={v.activePlayerId}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Satte pe Satta"
        badge="7 Hearts Opens"
        promptText={
          v.done && v.winnerId
            ? `${playerLabel(lobby, v.winnerId)} laid every card and wins!`
            : isTurn
            ? hasLegal
              ? 'Your turn: lay a legal 7 or ±1 card!'
              : 'No legal card — you must Pass!'
            : `Waiting for ${playerLabel(lobby, v.activePlayerId)}...`
        }
        subText={formatOutcomeWithNames(lobby, v.lastMove)}
        accentColor="#38bdf8"
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
            gap: '0.4rem',
            width: '100%',
            minWidth: 0,
          }}
        >
          {SUITS.map((suit) => {
            const b = v.layout[suit];
            const meta = SUIT_META[suit];
            return (
              <div
                key={suit}
                style={{
                  padding: '0.45rem 0.6rem',
                  borderRadius: '10px',
                  background: b ? 'rgba(30,41,59,0.9)' : 'rgba(15,23,42,0.55)',
                  border: `1.5px solid ${b ? meta.color : 'rgba(148,163,184,0.2)'}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.84rem',
                  fontWeight: 800,
                  color: meta.color,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <SuitIcon suit={suit} size={14} />
                  <span style={{ textTransform: 'capitalize', fontSize: '0.72rem' }}>{suit}</span>
                </span>
                <span>{b ? `${RANK_BY_VAL[b.low]} — 7 — ${RANK_BY_VAL[b.high]}` : 'Needs 7'}</span>
              </div>
            );
          })}
        </div>

        {isTurn && !hasLegal && !v.done && (
          <ActionButton
            testId="sps-pass"
            disabled={!canAct || movePending}
            onClick={() => onSendMove({ type: 'pass_turn' })}
            variant="secondary"
            label="Pass Turn (No Legal Plays)"
          />
        )}

        {ownHand.length > 0 && (
          <HandRail title={`Your Hand (${ownHand.length})`}>
            {ownHand.map((c) => {
              const legal = isTurn && !v.done && isLegalSatteCard(c, v.layout);
              return (
                <div key={c.id} data-testid={legal ? `sps-play-${c.id}` : `sps-card-${c.id}`}>
                  <PlayingCardSvg
                    suit={c.suit}
                    rank={c.rank}
                    width={48}
                    height={68}
                    disabled={!legal || !canAct || movePending}
                    onClick={legal ? () => onSendMove({ type: 'play_card', cardId: c.id }) : undefined}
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

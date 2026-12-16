import React from 'react';
import type { PlayingCard, Suit } from '@ngl/engines';
import type { GameViewProps } from '../viewTypes';
import { isLegalMendicotCard, type MendicotPlay, type MendicotTrickSummary } from './rules';
import { PlayingCardSvg } from '../shared/CardSvg';
import { HandRail } from '../shared/HandRail';
import { PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface MendicotViewData {
  players: [string, string, string, string];
  activePlayerId: string | null;
  hands: Record<string, PlayingCard[] | { count: number }>;
  currentTrick: MendicotPlay[];
  ledSuit: Suit | null;
  trumpSuit: Suit | null;
  trumpSetterId: string | null;
  tricksWon: [number, number];
  mendisWon: [number, number];
  lastTrick: MendicotTrickSummary | null;
  winningTeam: 0 | 1 | null;
  isMendikotWhitewash: boolean;
  done: boolean;
  winnerIds: string[] | null;
}

const SUIT_LABEL: Record<Suit, string> = {
  spades: 'Spades ♠',
  hearts: 'Hearts ♥',
  diamonds: 'Diamonds ♦',
  clubs: 'Clubs ♣',
};

export function MendicotView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as MendicotViewData;
  const isTurn = v.activePlayerId === userId;
  const rawHand = v.hands[userId];
  const ownHand = Array.isArray(rawHand) ? rawHand : [];

  const seatScores: Record<string, number> = {};
  const badges: Record<string, string> = {};
  for (let i = 0; i < 4; i++) {
    const p = v.players[i]!;
    const team = i % 2 === 0 ? 0 : 1;
    seatScores[p] = v.mendisWon[team]!;
    badges[p] = `Team ${team === 0 ? 'A' : 'B'} (${v.tricksWon[team]}T)`;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={seatScores}
        lobby={lobby}
        activePlayerId={v.activePlayerId}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Mendicot (2v2)"
        badge={v.trumpSuit ? `Hukum: ${SUIT_LABEL[v.trumpSuit]}` : 'Hukum: Unset (First Void Sets)'}
        roundText={`Team A ${v.mendisWon[0]}–${v.mendisWon[1]} Team B (10s)`}
        promptText={
          v.done && v.winningTeam !== null
            ? `${v.isMendikotWhitewash ? 'MENDIKOT WHITEWASH! ' : ''}Team ${v.winningTeam === 0 ? 'A' : 'B'} wins (${
                v.mendisWon[v.winningTeam]
              } Mendis, ${v.tricksWon[v.winningTeam]} Tricks)!`
            : isTurn
            ? `Your turn${v.ledSuit ? ` (Follow ${SUIT_LABEL[v.ledSuit]})` : ' (Lead any card)'}`
            : `Waiting for ${playerLabel(lobby, v.activePlayerId)}...`
        }
        subText={
          v.lastTrick
            ? `Last trick won by ${playerLabel(lobby, v.lastTrick.winnerId)}${
                v.lastTrick.mendisWon > 0 ? ` (+${v.lastTrick.mendisWon} Mendi 10!)` : ''
              }`
            : 'Capture 3+ Tens (or 2 Tens + 7 Tricks) with your diagonal partner.'
        }
        accentColor="#a855f7"
      >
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
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Center table ready for lead card.</span>
          ) : (
            v.currentTrick.map((play) => (
              <div key={play.playerId} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.15rem' }}>
                <PlayingCardSvg suit={play.card.suit} rank={play.card.rank} width={54} height={76} />
                <span style={{ fontSize: '0.68rem', color: '#cbd5e1' }}>{playerLabel(lobby, play.playerId)}</span>
              </div>
            ))
          )}
        </div>

        {ownHand.length > 0 && (
          <HandRail title={`Your Hand (${ownHand.length})`}>
            {ownHand.map((c) => {
              const legal = isTurn && !v.done && isLegalMendicotCard(c, ownHand, v.ledSuit);
              return (
                <div key={c.id} data-testid={legal ? `mendicot-play-${c.id}` : `mendicot-card-${c.id}`}>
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

import React from 'react';
import type { PlayingCard } from '@ngl/engines';
import type { GameViewProps } from '../viewTypes';
import { evaluateTeenPattiHand } from './rules';
import { PlayingCardSvg } from '../shared/CardSvg';
import { HandRail } from '../shared/HandRail';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { formatOutcomeWithNames, playerLabel, ScorePodium } from '../shared/ScorePodium';

interface TeenPattiViewData {
  players: string[];
  activePlayerId: string | null;
  chips: Record<string, number>;
  pot: number;
  currentStake: number;
  deal: number;
  maxDeals: number;
  phase: 'betting' | 'showdown' | 'finished';
  seen: Record<string, boolean>;
  folded: Record<string, boolean>;
  activeCount: number;
  canSideshow: boolean;
  canShow: boolean;
  ownCards: PlayingCard[] | null;
  revealedHands: Record<string, PlayingCard[]> | null;
  lastWinnerId: string | null;
  lastWinningHandName: string | null;
  lastAction: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function TeenPattiView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as TeenPattiViewData;
  const isTurn = v.activePlayerId === userId && !v.folded[userId];
  const isSeen = Boolean(v.seen[userId]);
  const myCost = isSeen ? v.currentStake * 2 : v.currentStake;
  const myRank = v.ownCards && v.ownCards.length === 3 ? evaluateTeenPattiHand(v.ownCards).name : null;

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    badges[p] = v.folded[p] ? 'Packed' : v.seen[p] ? 'Seen (2×)' : 'Blind (1×)';
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', width: '100%', minWidth: 0 }}>
      <ScorePodium
        players={v.players}
        scores={v.chips}
        lobby={lobby}
        activePlayerId={v.phase === 'betting' ? v.activePlayerId : null}
        highlightMap={badges}
        winnerId={v.winnerIds?.[0] ?? null}
      />

      <PromptStage
        title="Teen Patti"
        badge={`Deal ${v.deal}/${v.maxDeals} · Pot ${v.pot} chips`}
        roundText={`Stake ${v.currentStake}`}
        promptText={
          v.done
            ? `Table Complete! ${
                v.winnerIds?.length === 1 ? `${playerLabel(lobby, v.winnerIds[0])} leads the chips!` : 'Tie!'
              }`
            : v.phase === 'showdown'
            ? `${playerLabel(lobby, v.lastWinnerId)} won pot (${v.lastWinningHandName ?? ''})!`
            : isTurn
            ? `Your action (${isSeen ? 'Seen Chaal' : 'Blind'} ${myCost} chips)`
            : `${playerLabel(lobby, v.activePlayerId)} is thinking...`
        }
        subText={formatOutcomeWithNames(lobby, v.lastAction)}
        accentColor="#f59e0b"
      >
        <HandRail title={myRank ? `Your Cards — ${myRank}` : 'Your Cards (Blind — Face Down)'}>
          {v.ownCards ? (
            v.ownCards.map((c) => <PlayingCardSvg key={c.id} suit={c.suit} rank={c.rank} width={56} height={78} />)
          ) : (
            [0, 1, 2].map((idx) => (
              <PlayingCardSvg key={idx} faceDown backColor="crimson" width={56} height={78} />
            ))
          )}
        </HandRail>

        {v.phase === 'betting' && isTurn && !v.done && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', justifyContent: 'center' }}>
            {!isSeen && (
              <ActionButton
                testId="tp-see"
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'see_cards' })}
                variant="secondary"
                label="See Cards"
              />
            )}
            <ActionButton
              testId="tp-bet"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'bet', raise: false })}
              variant="primary"
              label={isSeen ? `Chaal (${myCost})` : `Blind (${myCost})`}
            />
            <ActionButton
              testId="tp-raise"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'bet', raise: true })}
              variant="success"
              label={`Raise (${myCost * 2})`}
            />
            {v.canSideshow && (
              <ActionButton
                testId="tp-sideshow"
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'sideshow' })}
                variant="secondary"
                label="Sideshow"
              />
            )}
            {v.canShow && (
              <ActionButton
                testId="tp-show"
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'show' })}
                variant="success"
                label={`Show (${myCost})`}
              />
            )}
            <ActionButton
              testId="tp-pack"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'pack' })}
              variant="danger"
              label="Pack"
            />
          </div>
        )}

        {v.phase === 'showdown' && !v.done && (
          <ActionButton
            testId="tp-next"
            disabled={!canAct || movePending}
            onClick={() => onSendMove({ type: 'next_deal' })}
            variant="primary"
            label="Deal Next Hand"
          />
        )}
      </PromptStage>
    </div>
  );
}

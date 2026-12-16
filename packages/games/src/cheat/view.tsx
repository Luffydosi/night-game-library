import React, { useState } from 'react';
import type { PlayingCard, Rank } from '@ngl/engines';
import type { GameViewProps } from '../viewTypes';
import type { CheatChallengeOutcome } from './rules';
import { PlayingCardSvg } from '../shared/CardSvg';
import { HandRail } from '../shared/HandRail';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';

interface CheatViewData {
  players: string[];
  activePlayerId: string | null;
  expectedRank: Rank;
  phase: 'play' | 'challenge_window' | 'finished';
  hands: Record<string, PlayingCard[] | { count: number }>;
  pileCount: number;
  pendingClaim: { claimerId: string; claimedRank: Rank; count: number } | null;
  passedChallenge: string[];
  lastOutcome: CheatChallengeOutcome | null;
  winnerId: string | null;
  done: boolean;
  winnerIds: string[] | null;
}

export function CheatView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as CheatViewData;
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const isTurn = v.activePlayerId === userId;
  const rawHand = v.hands[userId];
  const ownHand = Array.isArray(rawHand) ? rawHand : [];

  const counts: Record<string, number> = {};
  const badges: Record<string, string> = {};
  for (const p of v.players) {
    const h = v.hands[p];
    const cnt = Array.isArray(h) ? h.length : h?.count ?? 0;
    counts[p] = cnt;
    badges[p] = `${cnt} cards`;
  }

  const toggleCard = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const canChallenge =
    v.phase === 'challenge_window' &&
    v.pendingClaim !== null &&
    v.pendingClaim.claimerId !== userId &&
    v.players.includes(userId) &&
    !v.done;

  const alreadyPassed = v.passedChallenge.includes(userId);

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
        title="Cheat"
        badge={`Pile: ${v.pileCount} cards`}
        promptText={
          v.done && v.winnerId
            ? `${playerLabel(lobby, v.winnerId)} emptied their hand and wins!`
            : v.phase === 'challenge_window' && v.pendingClaim
            ? `${playerLabel(lobby, v.pendingClaim.claimerId)} claims ${v.pendingClaim.count}× "${v.pendingClaim.claimedRank}" face-down!`
            : isTurn
            ? `Your turn: play 1–4 cards calling "${v.expectedRank}"`
            : `${playerLabel(lobby, v.activePlayerId)} is playing "${v.expectedRank}"...`
        }
        subText={
          v.lastOutcome
            ? v.lastOutcome.challengerId
              ? v.lastOutcome.wasCheat
                ? `CAUGHT! ${playerLabel(lobby, v.lastOutcome.challengerId)} called Cheat on ${playerLabel(lobby, v.lastOutcome.claimerId)} (+${v.lastOutcome.pickedUpCount} pile!)`
                : `TRUTHFUL! ${playerLabel(lobby, v.lastOutcome.challengerId)} falsely challenged and took ${v.lastOutcome.pickedUpCount} cards!`
              : `${playerLabel(lobby, v.lastOutcome.claimerId)}'s "${v.lastOutcome.claimedRank}" claim passed.`
            : 'Lowest remaining cards wins when first hand empties.'
        }
        accentColor="#ec4899"
      >
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.7rem' }}>
          <PlayingCardSvg faceDown backColor="navy" width={58} height={82} />
          <div style={{ fontSize: '0.82rem', color: '#e2e8f0', fontWeight: 700 }}>
            <div>Next Call Rank: {v.expectedRank}</div>
            <div style={{ color: '#94a3b8', fontWeight: 500 }}>Center Stack: {v.pileCount}</div>
          </div>
        </div>

        {v.phase === 'play' && isTurn && !v.done && (
          <ActionButton
            testId="cheat-play"
            disabled={!canAct || movePending || selectedIds.length < 1 || selectedIds.length > 4}
            onClick={() => {
              onSendMove({ type: 'play_claim', cardIds: selectedIds });
              setSelectedIds([]);
            }}
            variant="primary"
            label={
              selectedIds.length > 0
                ? `Play ${selectedIds.length}× as "${v.expectedRank}"`
                : `Tap 1–4 cards below to claim "${v.expectedRank}"`
            }
          />
        )}

        {canChallenge && !alreadyPassed && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <ActionButton
              testId="cheat-call"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'call_cheat' })}
              variant="danger"
              label="Call CHEAT!"
            />
            <ActionButton
              testId="cheat-accept"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'accept_claim' })}
              variant="secondary"
              label="Accept Claim"
            />
          </div>
        )}

        {ownHand.length > 0 && (
          <HandRail title={`Your Hand (${ownHand.length})`}>
            {ownHand.map((c) => {
              const sel = selectedIds.includes(c.id);
              const canPick = v.phase === 'play' && isTurn && !v.done;
              return (
                <div key={c.id} data-testid={`cheat-card-${c.id}`}>
                  <PlayingCardSvg
                    suit={c.suit}
                    rank={c.rank}
                    width={50}
                    height={70}
                    selected={sel}
                    disabled={!canPick && !sel}
                    onClick={canPick ? () => toggleCard(c.id) : undefined}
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

import {
  createStandard52Deck,
  RANKS,
  sanitizeHandsForViewer,
  type Game,
  type PlayingCard,
  type Rank,
  type Rng,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface CheatClaim {
  claimerId: string;
  claimedRank: Rank;
  cards: PlayingCard[];
}

export interface CheatChallengeOutcome {
  claimerId: string;
  challengerId: string | null;
  claimedRank: Rank;
  wasCheat: boolean;
  revealedCards: PlayingCard[];
  pickedUpBy: string | null;
  pickedUpCount: number;
}

export interface CheatState {
  players: string[];
  turnIndex: number;
  rankIndex: number;
  hands: Record<string, PlayingCard[]>;
  pile: PlayingCard[];
  phase: 'play' | 'challenge_window' | 'finished';
  lastClaim: CheatClaim | null;
  passedChallenge: string[];
  lastOutcome: CheatChallengeOutcome | null;
  winnerId: string | null;
  done: boolean;
}

export type CheatMove =
  | { type: 'play_claim'; cardIds: string[] }
  | { type: 'call_cheat' }
  | { type: 'accept_claim' };

function dealAll52(players: string[], rng: Rng): Record<string, PlayingCard[]> {
  const deck = rng.shuffle(createStandard52Deck({ aceHigh: false }));
  const hands: Record<string, PlayingCard[]> = Object.fromEntries(players.map((p) => [p, []]));
  for (let i = 0; i < deck.length; i++) {
    const p = players[i % players.length]!;
    hands[p]!.push(deck[i]!);
  }
  return hands;
}

function advanceTurn(state: CheatState): Pick<CheatState, 'turnIndex' | 'rankIndex'> {
  return {
    turnIndex: (state.turnIndex + 1) % state.players.length,
    rankIndex: (state.rankIndex + 1) % RANKS.length,
  };
}

export const cheatGame: Game<CheatState, CheatMove, Record<string, unknown>> = {
  setup(players, _settings, rng) {
    const seated = players.slice(0, 5);
    return {
      players: seated,
      turnIndex: 0,
      rankIndex: 0,
      hands: dealAll52(seated, rng),
      pile: [],
      phase: 'play',
      lastClaim: null,
      passedChallenge: [],
      lastOutcome: null,
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (state.phase === 'play') {
      const active = state.players[state.turnIndex];
      if (player !== active) return 'Wait for your turn';
      if (move.type !== 'play_claim') return 'Select 1 to 4 cards to play face-down';
      if (!Array.isArray(move.cardIds) || move.cardIds.length < 1 || move.cardIds.length > 4) {
        return 'Play between 1 and 4 cards';
      }
      const unique = new Set(move.cardIds);
      if (unique.size !== move.cardIds.length) return 'Duplicate card ID';
      const hand = state.hands[player] ?? [];
      for (const cid of move.cardIds) {
        if (!hand.some((c) => c.id === cid)) return 'Card not in your hand';
      }
      return null;
    }

    if (state.phase === 'challenge_window') {
      if (!state.players.includes(player)) return 'Not a seated player';
      if (player === state.lastClaim?.claimerId) return 'Claimer waits for opponents';
      if (move.type !== 'call_cheat' && move.type !== 'accept_claim') {
        return 'Call Cheat or Accept claim';
      }
      if (move.type === 'accept_claim' && state.passedChallenge.includes(player)) {
        return 'Already accepted claim';
      }
      return null;
    }

    return 'Invalid phase';
  },

  apply(state, player, move) {
    if (move.type === 'play_claim') {
      const hand = state.hands[player]!;
      const pickedSet = new Set(move.cardIds);
      const played = hand.filter((c) => pickedSet.has(c.id));
      const remaining = hand.filter((c) => !pickedSet.has(c.id));
      const claimedRank = RANKS[state.rankIndex]!;
      return {
        ...state,
        hands: { ...state.hands, [player]: remaining },
        pile: [...state.pile, ...played],
        phase: 'challenge_window',
        lastClaim: {
          claimerId: player,
          claimedRank,
          cards: played,
        },
        passedChallenge: [],
      };
    }

    const claim = state.lastClaim!;
    if (move.type === 'call_cheat') {
      const isTruthful = claim.cards.every((c) => c.rank === claim.claimedRank);
      const wasCheat = !isTruthful;
      const victim = wasCheat ? claim.claimerId : player;
      const pileCount = state.pile.length;
      const nextHands = {
        ...state.hands,
        [victim]: [...(state.hands[victim] ?? []), ...state.pile],
      };
      const outcome: CheatChallengeOutcome = {
        claimerId: claim.claimerId,
        challengerId: player,
        claimedRank: claim.claimedRank,
        wasCheat,
        revealedCards: claim.cards,
        pickedUpBy: victim,
        pickedUpCount: pileCount,
      };
      // If claimer had played their last card truthfully and challenger accused wrong, claimer wins!
      if (!wasCheat && (nextHands[claim.claimerId]?.length ?? 0) === 0) {
        return {
          ...state,
          hands: nextHands,
          pile: [],
          lastClaim: null,
          passedChallenge: [],
          lastOutcome: outcome,
          phase: 'finished',
          winnerId: claim.claimerId,
          done: true,
        };
      }
      return {
        ...state,
        hands: nextHands,
        pile: [],
        lastClaim: null,
        passedChallenge: [],
        lastOutcome: outcome,
        phase: 'play',
        ...advanceTurn(state),
      };
    }

    // accept_claim
    const passed = [...state.passedChallenge, player];
    const allAccepted = passed.length >= state.players.length - 1;
    if (!allAccepted) {
      return { ...state, passedChallenge: passed };
    }

    const outcome: CheatChallengeOutcome = {
      claimerId: claim.claimerId,
      challengerId: null,
      claimedRank: claim.claimedRank,
      wasCheat: false,
      revealedCards: [],
      pickedUpBy: null,
      pickedUpCount: 0,
    };

    if ((state.hands[claim.claimerId]?.length ?? 0) === 0) {
      return {
        ...state,
        lastClaim: null,
        passedChallenge: [],
        lastOutcome: outcome,
        phase: 'finished',
        winnerId: claim.claimerId,
        done: true,
      };
    }

    return {
      ...state,
      lastClaim: null,
      passedChallenge: [],
      lastOutcome: outcome,
      phase: 'play',
      ...advanceTurn(state),
    };
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;
    if (state.phase === 'challenge_window') {
      let next = state;
      for (const p of state.players) {
        if (
          !next.done &&
          next.phase === 'challenge_window' &&
          p !== next.lastClaim?.claimerId &&
          !next.passedChallenge.includes(p)
        ) {
          next = cheatGame.apply(next, p, { type: 'accept_claim' }, rng);
        }
      }
      return next;
    }
    const active = state.players[state.turnIndex]!;
    const hand = state.hands[active] ?? [];
    if (hand.length === 0) return state;
    const rank = RANKS[state.rankIndex]!;
    const match = hand.find((c) => c.rank === rank) ?? hand[0]!;
    return cheatGame.apply(state, active, { type: 'play_claim', cardIds: [match.id] }, rng);
  },

  view(state, player) {
    const result = state.done ? cheatGame.result(state) : null;
    return {
      players: state.players,
      activePlayerId: state.players[state.turnIndex] ?? null,
      expectedRank: RANKS[state.rankIndex]!,
      phase: state.phase,
      hands: sanitizeHandsForViewer(state.hands, player),
      pileCount: state.pile.length,
      pendingClaim: state.lastClaim
        ? {
            claimerId: state.lastClaim.claimerId,
            claimedRank: state.lastClaim.claimedRank,
            count: state.lastClaim.cards.length,
          }
        : null,
      passedChallenge: state.passedChallenge,
      lastOutcome: state.lastOutcome,
      winnerId: state.winnerId,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done || !state.winnerId) return null;
    // Lower remaining card count ranks better (`rankOrder: 'asc'`), winner has 0 cards
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      scores[p] = (state.hands[p] ?? []).length;
    }
    return buildScoreResult(state.players, scores, { rankOrder: 'asc' });
  },
};

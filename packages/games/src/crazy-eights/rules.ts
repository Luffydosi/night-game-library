import {
  createStandard52Deck,
  dealCards,
  discardCard,
  drawFromPile,
  sanitizeHandsForViewer,
  SUITS,
  type DeckPileState,
  type Game,
  type PlayingCard,
  type Rng,
  type Suit,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface CrazyEightsState {
  players: string[];
  turnIndex: number;
  dealNumber: number;
  targetScore: number;
  hands: Record<string, PlayingCard[]>;
  pile: DeckPileState<PlayingCard>;
  activeSuit: Suit;
  scores: Record<string, number>;
  consecutivePasses: number;
  lastAction: string;
  done: boolean;
}

export type CrazyEightsMove =
  | { type: 'play_card'; cardId: string; chosenSuit?: Suit }
  | { type: 'draw_card' }
  | { type: 'pass_turn' };

export interface CrazyEightsSettings {
  targetScore?: number;
}

function cardPoints(card: PlayingCard): number {
  if (card.rank === '8') return 50;
  if (card.rank === 'K' || card.rank === 'Q' || card.rank === 'J' || card.rank === '10') return 10;
  if (card.rank === 'A') return 1;
  return Number(card.rank);
}

function handPoints(cards: readonly PlayingCard[]): number {
  return cards.reduce((sum, c) => sum + cardPoints(c), 0);
}

export function isPlayableCrazyEight(
  card: PlayingCard,
  topDiscard: PlayingCard,
  activeSuit: Suit
): boolean {
  return card.rank === '8' || card.suit === activeSuit || card.rank === topDiscard.rank;
}

function setupDeal(
  players: string[],
  scores: Record<string, number>,
  dealNumber: number,
  targetScore: number,
  lastAction: string,
  rng: Rng
): CrazyEightsState {
  const handSize = players.length === 2 ? 7 : 5;
  const dealt = dealCards(createStandard52Deck(), players, handSize, rng);
  let stock = dealt.stock.slice();
  // Ensure opening discard is not an 8 if another card exists
  let starterIdx = stock.findIndex((c) => c.rank !== '8');
  if (starterIdx < 0) starterIdx = 0;
  const starter = stock.splice(starterIdx, 1)[0]!;
  return {
    players: players.slice(),
    turnIndex: (dealNumber - 1) % players.length,
    dealNumber,
    targetScore,
    hands: dealt.hands,
    pile: { stock, discard: [starter] },
    activeSuit: starter.suit,
    scores: { ...scores },
    consecutivePasses: 0,
    lastAction,
    done: false,
  };
}

function hasPlayableCard(state: CrazyEightsState, player: string): boolean {
  const top = state.pile.discard[state.pile.discard.length - 1]!;
  return (state.hands[player] ?? []).some((c) => isPlayableCrazyEight(c, top, state.activeSuit));
}

function canDrawFromStockOrDiscard(state: CrazyEightsState): boolean {
  return state.pile.stock.length > 0 || state.pile.discard.length > 1;
}

export const crazyEightsGame: Game<CrazyEightsState, CrazyEightsMove, CrazyEightsSettings> = {
  setup(players, settings, rng) {
    const seated = players.slice(0, 5);
    const targetScore = Math.min(300, Math.max(20, settings?.targetScore ?? 100));
    const initScores = Object.fromEntries(seated.map((p) => [p, 0]));
    return setupDeal(seated, initScores, 1, targetScore, 'New Crazy Eights deal started.', rng);
  },

  validate(state, player, move) {
    if (state.done) return 'Match is finished';
    const current = state.players[state.turnIndex];
    if (player !== current) return 'Wait for your turn';
    const hand = state.hands[player] ?? [];
    const top = state.pile.discard[state.pile.discard.length - 1]!;

    if (move.type === 'play_card') {
      const card = hand.find((c) => c.id === move.cardId);
      if (!card) return 'Card is not in your hand';
      if (!isPlayableCrazyEight(card, top, state.activeSuit)) {
        return `Play ${state.activeSuit}, rank ${top.rank}, or a wild 8`;
      }
      if (card.rank === '8' && (!move.chosenSuit || !SUITS.includes(move.chosenSuit))) {
        return 'Declare a suit when playing an 8';
      }
      return null;
    }

    if (move.type === 'draw_card') {
      if (hasPlayableCard(state, player)) return 'You already hold a playable card';
      if (!canDrawFromStockOrDiscard(state)) return 'No cards left to draw — pass turn';
      return null;
    }

    if (move.type === 'pass_turn') {
      if (hasPlayableCard(state, player)) return 'You hold a playable card';
      if (canDrawFromStockOrDiscard(state)) return 'Draw from stock until playable or empty';
      return null;
    }

    return 'Invalid move';
  },

  apply(state, player, move, rng) {
    if (move.type === 'draw_card') {
      const drawRes = drawFromPile(state.pile, 1, rng, true);
      const nextHand = [...(state.hands[player] ?? []), ...drawRes.drawn];
      return {
        ...state,
        hands: { ...state.hands, [player]: nextHand },
        pile: drawRes.pile,
        consecutivePasses: 0,
        lastAction: `${player} drew 1 card.`,
      };
    }

    if (move.type === 'pass_turn') {
      const passes = state.consecutivePasses + 1;
      if (passes >= state.players.length) {
        // Stalemate deal: lowest hand points collects difference from others
        const totals = state.players.map((p) => ({ p, pts: handPoints(state.hands[p] ?? []) }));
        totals.sort((a, b) => a.pts - b.pts);
        const dealWinner = totals[0]!.p;
        const gain = totals.slice(1).reduce((sum, x) => sum + (x.pts - totals[0]!.pts), 0);
        const nextScores = { ...state.scores, [dealWinner]: (state.scores[dealWinner] ?? 0) + gain };
        const reached = nextScores[dealWinner]! >= state.targetScore || state.dealNumber >= 10;
        if (reached) {
          return {
            ...state,
            scores: nextScores,
            lastAction: `Stalemate resolved: ${dealWinner} won the deal (+${gain} pts)!`,
            done: true,
          };
        }
        return setupDeal(
          state.players,
          nextScores,
          state.dealNumber + 1,
          state.targetScore,
          `Stalemate deal to ${dealWinner} (+${gain} pts). Deal #${state.dealNumber + 1}!`,
          rng
        );
      }
      return {
        ...state,
        turnIndex: (state.turnIndex + 1) % state.players.length,
        consecutivePasses: passes,
        lastAction: `${player} passed (stock empty).`,
      };
    }

    const hand = state.hands[player]!;
    const card = hand.find((c) => c.id === move.cardId)!;
    const nextHand = hand.filter((c) => c.id !== card.id);
    const nextPile = discardCard(state.pile, card);
    const nextSuit: Suit = card.rank === '8' ? move.chosenSuit! : card.suit;
    const nextHands = { ...state.hands, [player]: nextHand };

    if (nextHand.length === 0) {
      let gained = 0;
      for (const opp of state.players) {
        if (opp !== player) gained += handPoints(nextHands[opp] ?? []);
      }
      const nextScores = { ...state.scores, [player]: (state.scores[player] ?? 0) + gained };
      const wonMatch = nextScores[player]! >= state.targetScore || state.dealNumber >= 12;
      if (wonMatch) {
        return {
          ...state,
          hands: nextHands,
          pile: nextPile,
          activeSuit: nextSuit,
          scores: nextScores,
          lastAction: `${player} went out (+${gained} pts) and won the match!`,
          done: true,
        };
      }
      return setupDeal(
        state.players,
        nextScores,
        state.dealNumber + 1,
        state.targetScore,
        `${player} won Deal #${state.dealNumber} (+${gained} pts)! Next deal begins.`,
        rng
      );
    }

    return {
      ...state,
      hands: nextHands,
      pile: nextPile,
      activeSuit: nextSuit,
      turnIndex: (state.turnIndex + 1) % state.players.length,
      consecutivePasses: 0,
      lastAction:
        card.rank === '8'
          ? `${player} played ${card.rank} and switched suit to ${nextSuit.toUpperCase()}!`
          : `${player} played ${card.rank} of ${card.suit}.`,
    };
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const player = state.players[state.turnIndex]!;
    const hand = state.hands[player] ?? [];
    const top = state.pile.discard[state.pile.discard.length - 1]!;
    const playable = hand.find((c) => isPlayableCrazyEight(c, top, state.activeSuit));
    if (playable) {
      return crazyEightsGame.apply(
        state,
        player,
        { type: 'play_card', cardId: playable.id, chosenSuit: playable.rank === '8' ? 'hearts' : undefined },
        rng
      );
    }
    if (canDrawFromStockOrDiscard(state)) {
      return crazyEightsGame.apply(state, player, { type: 'draw_card' }, rng);
    }
    return crazyEightsGame.apply(state, player, { type: 'pass_turn' }, rng);
  },

  view(state, player) {
    const topDiscard = state.pile.discard[state.pile.discard.length - 1] ?? null;
    const result = state.done ? crazyEightsGame.result(state) : null;
    return {
      players: state.players,
      activePlayerId: state.players[state.turnIndex] ?? null,
      dealNumber: state.dealNumber,
      targetScore: state.targetScore,
      scores: state.scores,
      hands: sanitizeHandsForViewer(state.hands, player),
      topDiscard,
      activeSuit: state.activeSuit,
      stockCount: state.pile.stock.length,
      discardCount: state.pile.discard.length,
      canDraw: canDrawFromStockOrDiscard(state),
      lastAction: state.lastAction,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores, { rankOrder: 'desc' });
  },
};

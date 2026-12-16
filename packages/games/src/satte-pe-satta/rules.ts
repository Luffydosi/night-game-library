import {
  createStandard52Deck,
  sanitizeHandsForViewer,
  SUITS,
  type Game,
  type PlayingCard,
  type Rng,
  type Suit,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type SuitBounds = Partial<Record<Suit, { low: number; high: number }>>;

export interface SatteState {
  players: string[];
  turnIndex: number;
  hands: Record<string, PlayingCard[]>;
  layout: SuitBounds;
  lastMove: string;
  winnerId: string | null;
  done: boolean;
}

export type SatteMove =
  | { type: 'play_card'; cardId: string }
  | { type: 'pass_turn' };

export function isLegalSatteCard(card: PlayingCard, layout: SuitBounds): boolean {
  const anyOpen = SUITS.some((s) => Boolean(layout[s]));
  if (!anyOpen) {
    return card.suit === 'hearts' && card.rank === '7';
  }
  const bound = layout[card.suit];
  if (!bound) {
    return card.rank === '7';
  }
  return card.value === bound.low - 1 || card.value === bound.high + 1;
}

export const sattePeSattaGame: Game<SatteState, SatteMove, Record<string, unknown>> = {
  setup(players, _settings, rng) {
    const seated = players.slice(0, 5);
    const deck = rng.shuffle(createStandard52Deck({ aceHigh: false }));
    const hands: Record<string, PlayingCard[]> = Object.fromEntries(seated.map((p) => [p, []]));
    let startIdx = 0;
    for (let i = 0; i < deck.length; i++) {
      const pIdx = i % seated.length;
      const card = deck[i]!;
      hands[seated[pIdx]!]!.push(card);
      if (card.suit === 'hearts' && card.rank === '7') {
        startIdx = pIdx;
      }
    }
    return {
      players: seated,
      turnIndex: startIdx,
      hands,
      layout: {},
      lastMove: `${seated[startIdx]} holds 7♥ and starts the table!`,
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is finished';
    const active = state.players[state.turnIndex];
    if (player !== active) return 'Wait for your turn';
    const hand = state.hands[player] ?? [];

    if (move.type === 'play_card') {
      const card = hand.find((c) => c.id === move.cardId);
      if (!card) return 'Card not in your hand';
      if (!isLegalSatteCard(card, state.layout)) {
        return SUITS.some((s) => Boolean(state.layout[s]))
          ? 'Play a 7 or extend an open suit by ±1 rank'
          : 'First play must be 7♥';
      }
      return null;
    }

    if (move.type === 'pass_turn') {
      if (hand.some((c) => isLegalSatteCard(c, state.layout))) {
        return 'Cannot pass while holding a legal play';
      }
      return null;
    }

    return 'Invalid move';
  },

  apply(state, player, move) {
    if (move.type === 'pass_turn') {
      return {
        ...state,
        turnIndex: (state.turnIndex + 1) % state.players.length,
        lastMove: `${player} had no legal cards and passed.`,
      };
    }

    const hand = state.hands[player]!;
    const card = hand.find((c) => c.id === move.cardId)!;
    const nextHand = hand.filter((c) => c.id !== card.id);
    const cur = state.layout[card.suit];
    const nextLayout: SuitBounds = {
      ...state.layout,
      [card.suit]: cur
        ? { low: Math.min(cur.low, card.value), high: Math.max(cur.high, card.value) }
        : { low: 7, high: 7 },
    };

    const done = nextHand.length === 0;
    return {
      ...state,
      hands: { ...state.hands, [player]: nextHand },
      layout: nextLayout,
      turnIndex: done ? state.turnIndex : (state.turnIndex + 1) % state.players.length,
      lastMove: `${player} laid ${card.rank} of ${card.suit}.`,
      winnerId: done ? player : null,
      done,
    };
  },

  onTimeout(state, rng: Rng) {
    if (state.done) return state;
    const active = state.players[state.turnIndex]!;
    const hand = state.hands[active] ?? [];
    const legal = hand.find((c) => isLegalSatteCard(c, state.layout));
    return legal
      ? sattePeSattaGame.apply(state, active, { type: 'play_card', cardId: legal.id }, rng)
      : sattePeSattaGame.apply(state, active, { type: 'pass_turn' }, rng);
  },

  view(state, player) {
    const result = state.done ? sattePeSattaGame.result(state) : null;
    return {
      players: state.players,
      activePlayerId: state.players[state.turnIndex] ?? null,
      hands: sanitizeHandsForViewer(state.hands, player),
      layout: state.layout,
      lastMove: state.lastMove,
      winnerId: state.winnerId,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      scores[p] = (state.hands[p] ?? []).length;
    }
    return buildScoreResult(state.players, scores, { rankOrder: 'asc' });
  },
};

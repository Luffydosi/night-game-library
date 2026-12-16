import {
  createCustomDeck,
  createDoubleDeck,
  createStandard52Deck,
  dealCards,
  drawFromPile,
  sanitizeHandsForViewer,
  type CustomCardSpec,
  type DeckPileState,
} from '@ngl/engines';
import type { CustomGameSettingsDto, Game, GameResult, Rng } from '@ngl/engines';

export interface CustomCardItem {
  readonly id: string;
  readonly label: string;
  readonly suit?: string;
  readonly rank?: string;
}

export interface CustomGameRuntimeSettings extends CustomGameSettingsDto {
  readonly gameId: string;
  readonly name: string;
  readonly rulesText: string;
}

export interface CustomGameState {
  readonly gameId: string;
  readonly name: string;
  readonly rulesText: string;
  readonly settings: CustomGameSettingsDto;
  readonly players: readonly string[];
  readonly turnIndex: number;
  readonly hands: Readonly<Record<string, readonly CustomCardItem[]>>;
  readonly pile: DeckPileState<CustomCardItem>;
  readonly revealedCards: readonly {
    readonly playerId: string;
    readonly card: CustomCardItem;
  }[];
  readonly scores: Readonly<Record<string, number>>;
  readonly finished: boolean;
  readonly lastAction: string | null;
}

export type CustomGameMove =
  | { readonly action: 'draw'; readonly count?: number }
  | { readonly action: 'play'; readonly cardId: string }
  | { readonly action: 'pass' }
  | { readonly action: 'give'; readonly cardId: string; readonly targetPlayerId: string }
  | { readonly action: 'reveal'; readonly cardId: string }
  | { readonly action: 'shuffle' }
  | { readonly action: 'score'; readonly targetPlayerId?: string; readonly delta: number }
  | { readonly action: 'finish' };

function buildCustomDeckItems(settings: CustomGameSettingsDto): CustomCardItem[] {
  if (settings.deckType === 'standard-52') {
    return createStandard52Deck().map((c) => ({
      id: c.id,
      label: `${c.rank} of ${c.suit}`,
      suit: c.suit,
      rank: c.rank,
    }));
  }
  if (settings.deckType === 'double-52') {
    return createDoubleDeck().map((c) => ({
      id: c.id,
      label: `${c.rank} of ${c.suit}`,
      suit: c.suit,
      rank: c.rank,
    }));
  }
  const specs: CustomCardSpec[] = (settings.customCards ?? []).map((text, idx) => ({
    key: `card-${idx}`,
    label: text,
    count: 1,
  }));
  return createCustomDeck(specs).map((c) => ({
    id: c.id,
    label: c.label,
  }));
}

function advanceTurnIdx(state: CustomGameState): number {
  if (state.settings.turnOrder === 'free' || state.players.length === 0) {
    return state.turnIndex;
  }
  return (state.turnIndex + 1) % state.players.length;
}

export const CustomCardGame: Game<
  CustomGameState,
  CustomGameMove,
  CustomGameRuntimeSettings
> = {
  setup(players, s, rng) {
    const deck = buildCustomDeckItems(s);
    const { hands, stock } = dealCards(deck, players, s.handSize, rng);
    const scores: Record<string, number> = {};
    for (const p of players) {
      scores[p] = 0;
    }
    return {
      gameId: s.gameId,
      name: s.name,
      rulesText: s.rulesText,
      settings: {
        deckType: s.deckType,
        handSize: s.handSize,
        visibility: s.visibility,
        turnOrder: s.turnOrder,
        ...(s.customCards ? { customCards: s.customCards } : {}),
      },
      players: players.slice(),
      turnIndex: 0,
      hands,
      pile: { stock, discard: [] },
      revealedCards: [],
      scores,
      finished: false,
      lastAction: null,
    };
  },

  validate(state, player, move) {
    if (state.finished) return 'Match is already finished';
    if (!state.players.includes(player)) return 'Not an active player';
    if (typeof move !== 'object' || move === null) return 'Invalid move payload';

    const isTurnRestricted =
      state.settings.turnOrder === 'clockwise' &&
      move.action !== 'score' &&
      move.action !== 'finish';
    if (isTurnRestricted && state.players[state.turnIndex] !== player) {
      return `Not your turn (waiting for ${state.players[state.turnIndex]})`;
    }

    const hand = state.hands[player] ?? [];

    switch (move.action) {
      case 'draw': {
        const count = move.count ?? 1;
        if (!Number.isInteger(count) || count < 1 || count > 10) {
          return 'Draw count must be between 1 and 10';
        }
        if (state.pile.stock.length === 0 && state.pile.discard.length <= 1) {
          return 'No cards remaining to draw';
        }
        return null;
      }
      case 'play':
      case 'reveal': {
        if (!hand.some((c) => c.id === move.cardId)) {
          return 'Card is not in your hand';
        }
        return null;
      }
      case 'give': {
        if (!hand.some((c) => c.id === move.cardId)) {
          return 'Card is not in your hand';
        }
        if (!state.players.includes(move.targetPlayerId)) {
          return 'Target player is not in this match';
        }
        if (move.targetPlayerId === player) {
          return 'Cannot give card to yourself';
        }
        return null;
      }
      case 'pass':
      case 'shuffle':
      case 'finish':
        return null;
      case 'score': {
        if (typeof move.delta !== 'number' || !Number.isFinite(move.delta)) {
          return 'Score delta must be a finite number';
        }
        const target = move.targetPlayerId ?? player;
        if (!state.players.includes(target)) {
          return 'Target player not in match';
        }
        return null;
      }
      default:
        return 'Unknown custom game action';
    }
  },

  apply(state, player, move, rng) {
    const hand = state.hands[player] ?? [];

    switch (move.action) {
      case 'draw': {
        const count = move.count ?? 1;
        const { drawn, pile } = drawFromPile(state.pile, count, rng, true);
        return {
          ...state,
          hands: {
            ...state.hands,
            [player]: [...hand, ...drawn],
          },
          pile,
          turnIndex: advanceTurnIdx(state),
          lastAction: `${player} drew ${drawn.length} card(s)`,
        };
      }
      case 'play': {
        const card = hand.find((c) => c.id === move.cardId)!;
        const nextHand = hand.filter((c) => c.id !== move.cardId);
        return {
          ...state,
          hands: { ...state.hands, [player]: nextHand },
          pile: {
            stock: state.pile.stock,
            discard: [...state.pile.discard, card],
          },
          turnIndex: advanceTurnIdx(state),
          lastAction: `${player} played ${card.label}`,
        };
      }
      case 'reveal': {
        const card = hand.find((c) => c.id === move.cardId)!;
        const nextHand = hand.filter((c) => c.id !== move.cardId);
        return {
          ...state,
          hands: { ...state.hands, [player]: nextHand },
          revealedCards: [...state.revealedCards, { playerId: player, card }],
          turnIndex: advanceTurnIdx(state),
          lastAction: `${player} revealed ${card.label}`,
        };
      }
      case 'give': {
        const card = hand.find((c) => c.id === move.cardId)!;
        const nextHand = hand.filter((c) => c.id !== move.cardId);
        const targetHand = state.hands[move.targetPlayerId] ?? [];
        return {
          ...state,
          hands: {
            ...state.hands,
            [player]: nextHand,
            [move.targetPlayerId]: [...targetHand, card],
          },
          turnIndex: advanceTurnIdx(state),
          lastAction: `${player} gave a card to ${move.targetPlayerId}`,
        };
      }
      case 'pass':
        return {
          ...state,
          turnIndex: advanceTurnIdx(state),
          lastAction: `${player} passed`,
        };
      case 'shuffle':
        return {
          ...state,
          pile: {
            stock: rng.shuffle(state.pile.stock),
            discard: state.pile.discard,
          },
          lastAction: `${player} shuffled the stock`,
        };
      case 'score': {
        const target = move.targetPlayerId ?? player;
        return {
          ...state,
          scores: {
            ...state.scores,
            [target]: (state.scores[target] ?? 0) + move.delta,
          },
          lastAction: `${target} score ${move.delta >= 0 ? '+' : ''}${move.delta}`,
        };
      }
      case 'finish':
        return {
          ...state,
          finished: true,
          lastAction: `${player} ended the match`,
        };
    }
  },

  view(state, player) {
    const hands =
      state.settings.visibility === 'open'
        ? state.hands
        : sanitizeHandsForViewer(state.hands, player);

    return {
      gameId: state.gameId,
      name: state.name,
      rulesText: state.rulesText,
      settings: state.settings,
      players: state.players,
      currentPlayerId: state.players[state.turnIndex] ?? null,
      hands,
      stockCount: state.pile.stock.length,
      topDiscard:
        state.pile.discard.length > 0
          ? state.pile.discard[state.pile.discard.length - 1]
          : null,
      discardCount: state.pile.discard.length,
      revealedCards: state.revealedCards,
      scores: state.scores,
      finished: state.finished,
      lastAction: state.lastAction,
    };
  },

  result(state): GameResult | null {
    if (!state.finished) return null;
    return {
      scores: { ...state.scores },
      rankOrder: 'desc',
    };
  },
};

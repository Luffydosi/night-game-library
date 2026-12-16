import type { Rng } from '../core/types';

export const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'] as const;
export type Suit = (typeof SUITS)[number];

export const RANKS = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
] as const;
export type Rank = (typeof RANKS)[number];

export interface PlayingCard {
  readonly id: string;
  readonly suit: Suit;
  readonly rank: Rank;
  readonly value: number;
  readonly deckIndex: number;
}

function rankValue(rank: Rank, aceHigh: boolean): number {
  switch (rank) {
    case 'A':
      return aceHigh ? 14 : 1;
    case 'J':
      return 11;
    case 'Q':
      return 12;
    case 'K':
      return 13;
    default:
      return Number(rank);
  }
}

export function createStandard52Deck(options?: {
  deckIndex?: number;
  aceHigh?: boolean;
}): PlayingCard[] {
  const deckIndex = options?.deckIndex ?? 0;
  const aceHigh = options?.aceHigh ?? true;
  const cards: PlayingCard[] = [];

  for (const suit of SUITS) {
    for (const rank of RANKS) {
      cards.push({
        id: `${deckIndex}:${suit}:${rank}`,
        suit,
        rank,
        value: rankValue(rank, aceHigh),
        deckIndex,
      });
    }
  }
  return cards;
}

export function createDoubleDeck(options?: { aceHigh?: boolean }): PlayingCard[] {
  return [
    ...createStandard52Deck({ deckIndex: 0, aceHigh: options?.aceHigh }),
    ...createStandard52Deck({ deckIndex: 1, aceHigh: options?.aceHigh }),
  ];
}

export const UNO_COLORS = ['red', 'yellow', 'green', 'blue'] as const;
export type UnoColor = (typeof UNO_COLORS)[number] | 'wild';
export type UnoValue =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4';

export interface UnoCard {
  readonly id: string;
  readonly color: UnoColor;
  readonly value: UnoValue;
}

const UNO_DUPLICATED_VALUES: readonly UnoValue[] = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  'skip',
  'reverse',
  'draw2',
];

/**
 * Official 108-card Uno deck:
 * - For each of 4 colors: one '0', two each of 1..9, skip, reverse, draw2 (25 * 4 = 100)
 * - 4 Wild, 4 Wild Draw Four (8)
 */
export function createUnoDeck(): UnoCard[] {
  const deck: UnoCard[] = [];

  for (const color of UNO_COLORS) {
    deck.push({ id: `uno:${color}:0:0`, color, value: '0' });
    for (const value of UNO_DUPLICATED_VALUES) {
      deck.push({ id: `uno:${color}:${value}:0`, color, value });
      deck.push({ id: `uno:${color}:${value}:1`, color, value });
    }
  }

  for (let i = 0; i < 4; i++) {
    deck.push({ id: `uno:wild:wild:${i}`, color: 'wild', value: 'wild' });
    deck.push({ id: `uno:wild:wild4:${i}`, color: 'wild', value: 'wild4' });
  }

  return deck;
}

export const SET_SHAPES = ['oval', 'squiggle', 'diamond'] as const;
export const SET_COLORS = ['red', 'green', 'purple'] as const;
export const SET_SHADINGS = ['solid', 'striped', 'open'] as const;
export const SET_COUNTS = [1, 2, 3] as const;

export type SetShape = (typeof SET_SHAPES)[number];
export type SetColor = (typeof SET_COLORS)[number];
export type SetShading = (typeof SET_SHADINGS)[number];
export type SetCount = (typeof SET_COUNTS)[number];

export interface SetCard {
  readonly id: string;
  readonly shape: SetShape;
  readonly color: SetColor;
  readonly shading: SetShading;
  readonly count: SetCount;
}

/**
 * Official 81-card Set deck (3 x 3 x 3 x 3).
 */
export function createSetDeck(): SetCard[] {
  const deck: SetCard[] = [];
  for (const shape of SET_SHAPES) {
    for (const color of SET_COLORS) {
      for (const shading of SET_SHADINGS) {
        for (const count of SET_COUNTS) {
          deck.push({
            id: `set:${shape}:${color}:${shading}:${count}`,
            shape,
            color,
            shading,
            count,
          });
        }
      }
    }
  }
  return deck;
}

function allSameOrAllDifferent<T>(a: T, b: T, c: T): boolean {
  const allSame = a === b && b === c;
  const allDiff = a !== b && b !== c && a !== c;
  return allSame || allDiff;
}

export function isValidSet(a: SetCard, b: SetCard, c: SetCard): boolean {
  if (a.id === b.id || b.id === c.id || a.id === c.id) return false;
  return (
    allSameOrAllDifferent(a.shape, b.shape, c.shape) &&
    allSameOrAllDifferent(a.color, b.color, c.color) &&
    allSameOrAllDifferent(a.shading, b.shading, c.shading) &&
    allSameOrAllDifferent(a.count, b.count, c.count)
  );
}

export interface DominoTile {
  readonly id: string;
  readonly left: number;
  readonly right: number;
}

/**
 * Standard double-6 Dominoes set (28 tiles from 0|0 to 6|6).
 */
export function createDouble6Dominoes(): DominoTile[] {
  const tiles: DominoTile[] = [];
  for (let left = 0; left <= 6; left++) {
    for (let right = left; right <= 6; right++) {
      tiles.push({
        id: `domino:${left}-${right}`,
        left,
        right,
      });
    }
  }
  return tiles;
}

export interface CustomCardSpec<M = Record<string, unknown>> {
  readonly key: string;
  readonly label: string;
  readonly count?: number;
  readonly meta?: M;
}

export interface CustomDeckCard<M = Record<string, unknown>> {
  readonly id: string;
  readonly key: string;
  readonly label: string;
  readonly copyIndex: number;
  readonly meta?: M;
}

export function createCustomDeck<M = Record<string, unknown>>(
  specs: readonly CustomCardSpec<M>[]
): CustomDeckCard<M>[] {
  const deck: CustomDeckCard<M>[] = [];
  for (const spec of specs) {
    const count = spec.count ?? 1;
    if (!Number.isInteger(count) || count < 0) {
      throw new RangeError(`Custom card "${spec.key}" count must be a non-negative integer`);
    }
    for (let i = 0; i < count; i++) {
      deck.push({
        id: `custom:${spec.key}:${i}`,
        key: spec.key,
        label: spec.label,
        copyIndex: i,
        ...(spec.meta !== undefined ? { meta: spec.meta } : {}),
      });
    }
  }
  return deck;
}

export interface DeckPileState<T> {
  readonly stock: readonly T[];
  readonly discard: readonly T[];
}

export function dealCards<T>(
  deck: readonly T[],
  players: readonly string[],
  handSize: number,
  rng?: Rng
): { hands: Record<string, T[]>; stock: T[] } {
  if (!Number.isInteger(handSize) || handSize < 0) {
    throw new RangeError(`handSize must be a non-negative integer, got ${handSize}`);
  }
  const source = rng ? rng.shuffle(deck) : deck.slice();
  const hands: Record<string, T[]> = {};
  for (const p of players) {
    hands[p] = [];
  }

  let cursor = 0;
  for (let round = 0; round < handSize; round++) {
    for (const p of players) {
      if (cursor >= source.length) break;
      hands[p]!.push(source[cursor++]!);
    }
  }

  return {
    hands,
    stock: source.slice(cursor),
  };
}

export function reshuffleDiscardIntoStock<T>(
  pile: DeckPileState<T>,
  rng: Rng,
  keepTopDiscard = true
): DeckPileState<T> {
  if (pile.discard.length === 0) {
    return { stock: pile.stock.slice(), discard: [] };
  }
  if (keepTopDiscard && pile.discard.length === 1) {
    return {
      stock: pile.stock.slice(),
      discard: pile.discard.slice(),
    };
  }

  const top = keepTopDiscard ? [pile.discard[pile.discard.length - 1]!] : [];
  const recyclable = keepTopDiscard
    ? pile.discard.slice(0, pile.discard.length - 1)
    : pile.discard.slice();

  const combined = [...pile.stock, ...rng.shuffle(recyclable)];
  return {
    stock: combined,
    discard: top,
  };
}

export function drawFromPile<T>(
  pile: DeckPileState<T>,
  count: number,
  rng?: Rng,
  keepTopDiscard = true
): { drawn: T[]; pile: DeckPileState<T> } {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`count must be a non-negative integer, got ${count}`);
  }
  let currentStock = pile.stock.slice();
  let currentDiscard = pile.discard.slice();
  const drawn: T[] = [];

  for (let i = 0; i < count; i++) {
    if (currentStock.length === 0 && rng) {
      const minRecyclable = keepTopDiscard ? 2 : 1;
      if (currentDiscard.length >= minRecyclable) {
        const reshuffled = reshuffleDiscardIntoStock(
          { stock: currentStock, discard: currentDiscard },
          rng,
          keepTopDiscard
        );
        currentStock = reshuffled.stock.slice();
        currentDiscard = reshuffled.discard.slice();
      }
    }

    if (currentStock.length === 0) break;
    drawn.push(currentStock.shift()!);
  }

  return {
    drawn,
    pile: {
      stock: currentStock,
      discard: currentDiscard,
    },
  };
}

export function discardCard<T>(pile: DeckPileState<T>, card: T): DeckPileState<T> {
  return {
    stock: pile.stock.slice(),
    discard: [...pile.discard, card],
  };
}

export type SanitizedHands<T> = Record<string, T[] | { count: number }>;

/**
 * Strips all other players' card details, replacing them strictly with `{ count }`.
 * Spectators (not in `hands`) receive `{ count }` for every player.
 */
export function sanitizeHandsForViewer<T>(
  hands: Readonly<Record<string, readonly T[]>>,
  viewerId: string
): SanitizedHands<T> {
  const sanitized: SanitizedHands<T> = {};
  for (const [playerId, cards] of Object.entries(hands)) {
    if (playerId === viewerId) {
      sanitized[playerId] = cards.slice();
    } else {
      sanitized[playerId] = { count: cards.length };
    }
  }
  return sanitized;
}

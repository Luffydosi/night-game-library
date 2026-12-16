import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../core/rng';
import {
  createCustomDeck,
  createDouble6Dominoes,
  createDoubleDeck,
  createSetDeck,
  createStandard52Deck,
  createUnoDeck,
  dealCards,
  discardCard,
  drawFromPile,
  isValidSet,
  sanitizeHandsForViewer,
  type DeckPileState,
  type PlayingCard,
} from './index';

describe('cards engine', () => {
  it('builds exact standard 52, double 104, 108 Uno, 81 Set, 28 Dominoes, and custom decks', () => {
    const deck52 = createStandard52Deck();
    expect(deck52).toHaveLength(52);
    expect(new Set(deck52.map((c) => c.id)).size).toBe(52);

    expect(createDoubleDeck()).toHaveLength(104);

    const uno = createUnoDeck();
    expect(uno).toHaveLength(108);
    expect(uno.filter((c) => c.value === 'wild')).toHaveLength(4);
    expect(uno.filter((c) => c.value === 'wild4')).toHaveLength(4);
    expect(uno.filter((c) => c.value === '0')).toHaveLength(4);

    const setDeck = createSetDeck();
    expect(setDeck).toHaveLength(81);
    expect(
      isValidSet(
        { id: '1', shape: 'oval', color: 'red', shading: 'solid', count: 1 },
        { id: '2', shape: 'squiggle', color: 'green', shading: 'solid', count: 2 },
        { id: '3', shape: 'diamond', color: 'purple', shading: 'solid', count: 3 }
      )
    ).toBe(true);
    expect(
      isValidSet(
        { id: '1', shape: 'oval', color: 'red', shading: 'solid', count: 1 },
        { id: '2', shape: 'oval', color: 'green', shading: 'solid', count: 2 },
        { id: '3', shape: 'diamond', color: 'purple', shading: 'solid', count: 3 }
      )
    ).toBe(false);

    const dominoes = createDouble6Dominoes();
    expect(dominoes).toHaveLength(28);

    const custom = createCustomDeck([
      { key: 'strike', label: 'Strike', count: 5 },
      { key: 'shield', label: 'Shield', count: 3 },
    ]);
    expect(custom).toHaveLength(8);
  });

  it('deals, draws, discards, and reshuffles discard pile into stock', () => {
    const rng = createSeededRng('cards-deal');
    const deck = createStandard52Deck();
    const { hands, stock } = dealCards(deck, ['p1', 'p2', 'p3'], 7, rng);

    expect(hands.p1).toHaveLength(7);
    expect(hands.p2).toHaveLength(7);
    expect(hands.p3).toHaveLength(7);
    expect(stock).toHaveLength(52 - 21);

    let pile: DeckPileState<PlayingCard> = {
      stock: stock.slice(0, 1),
      discard: stock.slice(1, 5),
    };
    pile = discardCard(pile, hands.p1![0]!);
    const drawRes = drawFromPile(pile, 3, rng);
    expect(drawRes.drawn).toHaveLength(3);
    expect(drawRes.pile.discard).toHaveLength(1);
    expect(drawRes.pile.discard[0]!.id).toBe(hands.p1![0]!.id);
  });

  it('sanitizes hands so viewers see only their own cards and { count } for others', () => {
    const hands = {
      p1: [{ id: 'secret-p1-card-1' }, { id: 'secret-p1-card-2' }],
      p2: [{ id: 'secret-p2-card-1' }],
    };

    const viewP1 = sanitizeHandsForViewer(hands, 'p1');
    expect(viewP1.p1).toEqual(hands.p1);
    expect(viewP1.p2).toEqual({ count: 1 });
    expect(JSON.stringify(viewP1)).not.toContain('secret-p2-card-1');

    const spectatorView = sanitizeHandsForViewer(hands, 'spectator');
    expect(spectatorView.p1).toEqual({ count: 2 });
    expect(spectatorView.p2).toEqual({ count: 1 });
    expect(JSON.stringify(spectatorView)).not.toContain('secret-');
  });
});

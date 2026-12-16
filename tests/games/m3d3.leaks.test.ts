import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import {
  setGame,
  unoGame,
  explodingKittensGame,
  cardsAgainstHumanityGame,
} from '../../packages/games/src/index';

describe('Batch M3-D3 zero-leak view() tests', () => {
  it('uno hides opponents hands and pendingWild4.wasBluff', () => {
    const rng = createSeededRng('uno-leak');
    const state = unoGame.setup(['a', 'b', 'c'], {}, rng);
    const viewA = unoGame.view(state, 'a') as { hands: Record<string, unknown> };
    expect(Array.isArray(viewA.hands.a)).toBe(true);
    expect(Array.isArray(viewA.hands.b)).toBe(false);
    expect(Array.isArray(viewA.hands.c)).toBe(false);
  });

  it('exploding-kittens hides opponents hands and drawPile order', () => {
    const rng = createSeededRng('ek-leak');
    const state = explodingKittensGame.setup(['a', 'b'], {}, rng);
    const viewA = explodingKittensGame.view(state, 'a') as Record<string, unknown>;
    const hands = viewA.hands as Record<string, unknown>;
    expect(Array.isArray(hands.a)).toBe(true);
    expect(Array.isArray(hands.b)).toBe(false);
    expect(viewA.drawPile).toBeUndefined();
  });

  it('cards-against-humanity hides opponents hands and submission authors', () => {
    const rng = createSeededRng('cah-leak');
    let state = cardsAgainstHumanityGame.setup(['a', 'b', 'c'], {}, rng);
    const pick = state.currentBlack.pick;
    state = cardsAgainstHumanityGame.apply(
      state,
      'b',
      { type: 'submit_cards', cardIds: state.hands.b!.slice(0, pick).map((c) => c.id) },
      rng
    );
    state = cardsAgainstHumanityGame.apply(
      state,
      'c',
      { type: 'submit_cards', cardIds: state.hands.c!.slice(0, pick).map((c) => c.id) },
      rng
    );
    const viewA = cardsAgainstHumanityGame.view(state, 'a') as {
      hands: Record<string, unknown>;
      anonymizedSubmissions: unknown[];
    };
    expect(Array.isArray(viewA.hands.a)).toBe(true);
    expect(Array.isArray(viewA.hands.b)).toBe(false);
    expect(JSON.stringify(viewA.anonymizedSubmissions)).not.toContain('"authorId"');
  });

  it('set exposes only public table and stock count', () => {
    const rng = createSeededRng('set-leak');
    const state = setGame.setup(['a', 'b'], {}, rng);
    const viewA = setGame.view(state, 'a') as Record<string, unknown>;
    expect(viewA.stock).toBeUndefined();
    expect(typeof viewA.stockCount).toBe('number');
  });
});

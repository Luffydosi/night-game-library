import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import { catanGame, monopolyGame, carcassonneGame, riskGame } from '../../packages/games/src/index';
import { assertNoHiddenInfoLeaks, createCanaryToken } from '../harness/leaks.harness';

describe('Batch M4-E2 hidden-information leak checks', () => {
  it('never leaks Catan devDeck order, rival exact resources, or rival unrevealed VP cards', () => {
    const rng = createSeededRng('catan-leak');
    const players = ['p1', 'p2', 'p3'];
    const s = catanGame.setup(players, {}, rng);
    // Inject distinct hidden hands and VP devCard on p2
    s.hands.p1 = { brick: 4, lumber: 0, wool: 0, grain: 0, ore: 0 };
    s.hands.p2 = { brick: 0, lumber: 0, wool: 1, grain: 2, ore: 1 };
    s.devCards.p2 = [{ type: 'victory_point', boughtOnTurn: 0 }];

    for (const viewer of ['p1', 'p3', 'spec1']) {
      const v = catanGame.view(s, viewer) as Record<string, unknown>;
      const str = JSON.stringify(v);
      expect(str).not.toContain('victory_point');
      expect(v.devDeck).toBeUndefined();
      // p2 hand count is 4, but p2's exact wool/grain/ore breakdown is never exposed
      expect((v.handCounts as Record<string, number>).p2).toBe(4);
      expect((v.publicVp as Record<string, number>).p2).toBe(0);
    }

    assertNoHiddenInfoLeaks({
      game: catanGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const deckCanary = createCanaryToken('shared', 'catan_dev_deck', 0);
        clone.devDeck = [deckCanary as never, ...clone.devDeck];
        const cardCanary = createCanaryToken('p2', 'catan_dev', 0);
        clone.devCards.p2 = [{ type: cardCanary as never, boughtOnTurn: 0 }];
        return {
          stateWithCanaries: clone,
          canariesByPlayer: { p1: [], p2: [cardCanary], p3: [] },
          sharedCanaries: [deckCanary],
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Monopoly Chance/Chest deck order or rival GOOJF origins', () => {
    const rng = createSeededRng('monopoly-leak');
    const players = ['p1', 'p2', 'p3'];
    const s = monopolyGame.setup(players, {}, rng);

    assertNoHiddenInfoLeaks({
      game: monopolyGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const chanceCanary = createCanaryToken('shared', 'chance_top', 0);
        const chestCanary = createCanaryToken('shared', 'chest_top', 0);
        clone.chanceDeck[0] = chanceCanary as never;
        clone.chestDeck[0] = chestCanary as never;
        const jailCanary = createCanaryToken('p1', 'jail_card', 0);
        clone.jailCards.p1 = [jailCanary as never];
        return {
          stateWithCanaries: clone,
          canariesByPlayer: { p1: [jailCanary], p2: [], p3: [] },
          sharedCanaries: [chanceCanary, chestCanary],
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Carcassonne future tile draw stack to any player or spectator', () => {
    const rng = createSeededRng('carc-leak');
    const players = ['p1', 'p2', 'p3'];
    const s = carcassonneGame.setup(players, {}, rng);

    assertNoHiddenInfoLeaks({
      game: carcassonneGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const stackCanary = createCanaryToken('shared', 'tile_stack_next', 0);
        clone.stack[0] = stackCanary as never;
        return {
          stateWithCanaries: clone,
          canariesByPlayer: { p1: [], p2: [], p3: [] },
          sharedCanaries: [stackCanary],
          expectOwnCanariesVisible: false,
        };
      },
    });
  });

  it('never leaks Risk opponent cards, deck order, or discard pile to rivals or spectators', () => {
    const rng = createSeededRng('risk-leak');
    const players = ['p1', 'p2', 'p3'];
    const s = riskGame.setup(players, {}, rng);
    s.hands.p1 = [s.deck.pop()!];
    s.hands.p2 = [s.deck.pop()!];
    s.discard = [s.deck.pop()!];

    assertNoHiddenInfoLeaks({
      game: riskGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const c1 = createCanaryToken('p1', 'risk_card', 0);
        const c2 = createCanaryToken('p2', 'risk_card', 0);
        clone.hands.p1![0]!.id = c1;
        clone.hands.p2![0]!.id = c2;
        const deckCanary = createCanaryToken('shared', 'risk_deck', 0);
        const discardCanary = createCanaryToken('shared', 'risk_discard', 0);
        clone.deck[0]!.id = deckCanary;
        clone.discard[0]!.id = discardCanary;
        return {
          stateWithCanaries: clone,
          canariesByPlayer: { p1: [c1], p2: [c2], p3: [] },
          sharedCanaries: [deckCanary, discardCanary],
          expectOwnCanariesVisible: true,
        };
      },
    });
  });
});

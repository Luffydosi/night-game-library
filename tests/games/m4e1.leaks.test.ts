import { describe, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import { splendorGame, cluedoGame, ticketToRideGame } from '../../packages/games/src/index';
import { assertNoHiddenInfoLeaks, createCanaryToken } from '../harness/leaks.harness';

describe('Batch M4-E1 hidden-information leak checks', () => {
  it('never leaks Splendor blind-reserved cards to opponents or spectators', () => {
    const rng = createSeededRng('splendor-leak');
    const players = ['p1', 'p2', 'p3'];
    let s = splendorGame.setup(players, {}, rng);
    s = splendorGame.apply(s, 'p1', { type: 'reserve_deck', tier: 2 }, rng);
    s = splendorGame.apply(s, 'p2', { type: 'reserve_deck', tier: 1 }, rng);

    assertNoHiddenInfoLeaks({
      game: splendorGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const canariesByPlayer: Record<string, string[]> = { p1: [], p2: [], p3: [] };
        for (const p of ['p1', 'p2']) {
          const canary = createCanaryToken(p, 'blind_res', 0);
          clone.playerStates[p]!.reserved[0]!.card.id = canary;
          canariesByPlayer[p]!.push(canary);
        }
        const deckCanary = createCanaryToken('shared', 'deck_top', 0);
        clone.decks[1][0]!.id = deckCanary;
        return {
          stateWithCanaries: clone,
          canariesByPlayer,
          sharedCanaries: [deckCanary],
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Cluedo Case File, rival hands, or secret refutations', () => {
    const rng = createSeededRng('cluedo-leak');
    const players = ['p1', 'p2', 'p3'];
    let s = cluedoGame.setup(players, {}, rng);
    s = cluedoGame.apply(s, 'p1', { type: 'roll_move', room: 'Kitchen' }, rng);

    assertNoHiddenInfoLeaks({
      game: cluedoGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const canariesByPlayer: Record<string, string[]> = {};
        for (const p of players) {
          const canary = createCanaryToken(p, 'hand', 0);
          clone.hands[p] = [canary, ...(clone.hands[p]?.slice(1) ?? [])];
          canariesByPlayer[p] = [canary];
        }
        const caseSuspect = createCanaryToken('shared', 'case_suspect', 0);
        clone.caseFile.suspect = caseSuspect as never;
        return {
          stateWithCanaries: clone,
          canariesByPlayer,
          sharedCanaries: [caseSuspect],
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Ticket to Ride hands, tickets, or deck order to rivals or spectators', () => {
    const rng = createSeededRng('ttr-leak');
    const players = ['p1', 'p2', 'p3'];
    const s0 = ticketToRideGame.setup(players, {}, rng);
    const s1 = ticketToRideGame.apply(
      s0,
      'p1',
      { type: 'keep_tickets', keepIds: s0.pendingTickets.p1!.slice(0, 2).map((t) => t.id) },
      rng,
    );

    assertNoHiddenInfoLeaks({
      game: ticketToRideGame,
      players,
      spectators: ['spec1'],
      states: [s0, s1],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const canariesByPlayer: Record<string, string[]> = {};
        for (const p of players) {
          const list: string[] = [];
          if (clone.tickets[p]!.length > 0) {
            const c = createCanaryToken(p, 'ticket', 0);
            clone.tickets[p]![0]!.id = c;
            list.push(c);
          }
          if (clone.pendingTickets[p]!.length > 0) {
            const c = createCanaryToken(p, 'pending_ticket', 0);
            clone.pendingTickets[p]![0]!.id = c;
            list.push(c);
          }
          const cardC = createCanaryToken(p, 'hand_card', 0);
          clone.hands[p]![0] = cardC as never;
          list.push(cardC);
          canariesByPlayer[p] = list;
        }
        const deckC = createCanaryToken('shared', 'ticket_deck', 0);
        clone.ticketDeck[0]!.id = deckC;
        return {
          stateWithCanaries: clone,
          canariesByPlayer,
          sharedCanaries: [deckC],
          expectOwnCanariesVisible: true,
        };
      },
    });
  });
});

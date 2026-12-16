import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import {
  ktaneGame,
  codenamesGame,
  wavelengthGame,
  scrabbleGame,
  tabooGame,
} from '../../packages/games/src/index';
import { assertNoHiddenInfoLeaks, createCanaryToken } from '../harness/leaks.harness';

describe('Batch M5-C hidden-information leak checks', () => {
  it('never leaks KTANE bomb edgework/modules to Experts or Spectators', () => {
    const rng = createSeededRng('ktane-leak');
    const players = ['p1', 'p2', 'p3'];
    const s = ktaneGame.setup(players, {}, rng);

    assertNoHiddenInfoLeaks({
      game: ktaneGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const serialCanary = createCanaryToken(clone.defuserId, 'ktane_serial', 0);
        clone.edgework.serial = serialCanary;
        return {
          stateWithCanaries: clone,
          canariesByPlayer: {
            p1: clone.defuserId === 'p1' ? [serialCanary] : [],
            p2: clone.defuserId === 'p2' ? [serialCanary] : [],
            p3: clone.defuserId === 'p3' ? [serialCanary] : [],
          },
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Codenames Classic key or Duet partner key', () => {
    const rng = createSeededRng('cn-leak');
    // Classic 4p: Spymasters see key, Operatives/Spectators NEVER see classicKey or unrevealed colors
    const p4 = ['p1', 'p2', 'p3', 'p4'];
    const sC = codenamesGame.setup(p4, {}, rng);
    const keyCanary = createCanaryToken('spymasters', 'cn_classic_key', 0);
    const cloneC = structuredClone(sC);
    cloneC.classicKey = {
      startingTeam: cloneC.classicKey!.startingTeam,
      board: [keyCanary as never, ...cloneC.classicKey!.board.slice(1)],
    };
    for (const viewer of [...p4, 'spec1']) {
      const json = JSON.stringify(codenamesGame.view(cloneC, viewer));
      if (viewer === cloneC.redSpymaster || viewer === cloneC.blueSpymaster) {
        expect(json).toContain(keyCanary);
      } else {
        expect(json).not.toContain(keyCanary);
      }
    }

    // Duet 2p: Side A sees sideA only, Side B sees sideB only
    const p2 = ['p1', 'p2'];
    const sD = codenamesGame.setup(p2, {}, rng);
    assertNoHiddenInfoLeaks({
      game: codenamesGame,
      players: p2,
      spectators: ['spec1'],
      states: [sD],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const cA = createCanaryToken('sideA', 'duet_a', 0);
        const cB = createCanaryToken('sideB', 'duet_b', 0);
        clone.duetKey = {
          sideA: [cA as never, ...clone.duetKey!.sideA.slice(1)],
          sideB: [cB as never, ...clone.duetKey!.sideB.slice(1)],
        };
        return {
          stateWithCanaries: clone,
          canariesByPlayer: { p1: [cA], p2: [cB] },
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Wavelength target dial position to guessers/opponents/spectators before reveal', () => {
    const rng = createSeededRng('wl-leak');
    const players = ['p1', 'p2', 'p3', 'p4'];
    const s = wavelengthGame.setup(players, {}, rng);

    assertNoHiddenInfoLeaks({
      game: wavelengthGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const cTarget = createCanaryToken(clone.psychicId, 'wl_target', 0);
        clone.target = cTarget as never;
        const map: Record<string, string[]> = {};
        for (const p of players) {
          map[p] = p === clone.psychicId ? [cTarget] : [];
        }
        return {
          stateWithCanaries: clone,
          canariesByPlayer: map,
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Scrabble opponent racks or tile bag order', () => {
    const rng = createSeededRng('scr-leak');
    const players = ['p1', 'p2', 'p3'];
    const s = scrabbleGame.setup(players, {}, rng);

    assertNoHiddenInfoLeaks({
      game: scrabbleGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const map: Record<string, string[]> = {};
        for (const p of players) {
          const c = createCanaryToken(p, 'rack', 0);
          clone.racks = {
            ...clone.racks,
            [p]: [{ ...clone.racks[p]![0]!, id: c }, ...clone.racks[p]!.slice(1)],
          };
          map[p] = [c];
        }
        const bagCanary = createCanaryToken('shared', 'scr_bag', 0);
        clone.bag = [{ ...clone.bag[0]!, id: bagCanary }, ...clone.bag.slice(1)];
        return {
          stateWithCanaries: clone,
          canariesByPlayer: map,
          sharedCanaries: [bagCanary],
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Taboo target/forbidden words to eligible guessers or spectators during cluing', () => {
    const rng = createSeededRng('taboo-leak');
    const players = ['p1', 'p2', 'p3'];
    const s = tabooGame.setup(players, {}, rng);
    expect(JSON.stringify(tabooGame.view(s, 'spec1'))).not.toContain(s.currentCard.target);

    assertNoHiddenInfoLeaks({
      game: tabooGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const cardCanary = createCanaryToken(clone.clueGiverId, 'tab_target', 0);
        clone.currentCard = { ...clone.currentCard, target: cardCanary };
        return {
          stateWithCanaries: clone,
          canariesByPlayer: {
            p1: clone.clueGiverId === 'p1' ? [cardCanary] : [],
            p2: clone.clueGiverId === 'p2' ? [cardCanary] : [],
            p3: clone.clueGiverId === 'p3' ? [cardCanary] : [],
          },
          expectOwnCanariesVisible: true,
        };
      },
    });
  });
});

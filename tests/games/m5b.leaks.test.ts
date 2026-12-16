import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import {
  namePlaceAnimalThingGame,
  emojiRiddleGame,
  mindMeldGame,
  dumbCharadesGame,
  twentyQuestionsGame,
} from '../../packages/games/src/index';
import { assertNoHiddenInfoLeaks, createCanaryToken } from '../harness/leaks.harness';

describe('Batch M5-B hidden-information leak checks', () => {
  it('never leaks NPAT entries from other players while answering', () => {
    const rng = createSeededRng('npat-leak');
    const players = ['p1', 'p2', 'p3'];
    let s = namePlaceAnimalThingGame.setup(players, {}, rng);
    s = namePlaceAnimalThingGame.apply(
      s,
      'p1',
      { type: 'submit_entries', name: `${s.letter}mit`, place: `${s.letter}gra`, animal: `${s.letter}nt`, thing: `${s.letter}xe` },
      rng,
    );

    assertNoHiddenInfoLeaks({
      game: namePlaceAnimalThingGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const c1 = createCanaryToken('p1', 'npat_name', 0);
        clone.entries.p1 = { name: c1, place: 'Agra', animal: 'Ant', thing: 'Axe' };
        return {
          stateWithCanaries: clone,
          canariesByPlayer: { p1: [c1], p2: [], p3: [] },
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Emoji Riddle answer or deck while guessing', () => {
    const rng = createSeededRng('er-leak');
    const players = ['p1', 'p2', 'p3'];
    const s = emojiRiddleGame.setup(players, {}, rng);

    assertNoHiddenInfoLeaks({
      game: emojiRiddleGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const ansCanary = createCanaryToken('shared', 'er_ans', 0);
        const deckCanary = createCanaryToken('shared', 'er_deck', 0);
        clone.current.answer = ansCanary;
        clone.deck[0] = { id: 'x', category: 'Test', emojis: '🧪', answer: deckCanary };
        return {
          stateWithCanaries: clone,
          canariesByPlayer: { p1: [], p2: [], p3: [] },
          sharedCanaries: [ansCanary, deckCanary],
          expectOwnCanariesVisible: false,
        };
      },
    });
  });

  it('never leaks Mind Meld other players submissions while submitting', () => {
    const rng = createSeededRng('mm-leak');
    const players = ['p1', 'p2', 'p3'];
    let s = mindMeldGame.setup(players, {}, rng);
    s = mindMeldGame.apply(s, 'p1', { type: 'submit_word', word: 'Horizon' }, rng);

    assertNoHiddenInfoLeaks({
      game: mindMeldGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const wordCanary = createCanaryToken('p1', 'mm_word', 0);
        clone.submissions.p1 = wordCanary;
        return {
          stateWithCanaries: clone,
          canariesByPlayer: { p1: [wordCanary], p2: [], p3: [] },
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Dumb Charades secretPrompt to non-actors during acting', () => {
    const rng = createSeededRng('dc-leak');
    const players = ['p1', 'p2', 'p3'];
    const s = dumbCharadesGame.setup(players, {}, rng);

    assertNoHiddenInfoLeaks({
      game: dumbCharadesGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const promptCanary = createCanaryToken(clone.actorId, 'dc_prompt', 0);
        clone.secretPrompt = { category: 'Movie', text: promptCanary };
        return {
          stateWithCanaries: clone,
          canariesByPlayer: {
            p1: clone.actorId === 'p1' ? [promptCanary] : [],
            p2: clone.actorId === 'p2' ? [promptCanary] : [],
            p3: clone.actorId === 'p3' ? [promptCanary] : [],
          },
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks 20 Questions secretThing to guessers or spectators during asking', () => {
    const rng = createSeededRng('tq-leak');
    const players = ['p1', 'p2', 'p3'];
    const s = twentyQuestionsGame.setup(players, {}, rng);
    const holder = s.players[s.holderIndex]!;

    const holderView = JSON.stringify(twentyQuestionsGame.view(s, holder));
    expect(holderView).toContain(s.currentCard!.text);

    assertNoHiddenInfoLeaks({
      game: twentyQuestionsGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const secretCanary = createCanaryToken(holder, 'tq_secret', 0);
        clone.currentCard = { ...clone.currentCard!, text: secretCanary };
        return {
          stateWithCanaries: clone,
          canariesByPlayer: {
            p1: holder === 'p1' ? [secretCanary] : [],
            p2: holder === 'p2' ? [secretCanary] : [],
            p3: holder === 'p3' ? [secretCanary] : [],
          },
          expectOwnCanariesVisible: true,
        };
      },
    });
  });
});

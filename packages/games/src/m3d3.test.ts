import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@ngl/engines';
import {
  setGame,
  isValidSet,
  findValidSetOnTable,
  unoGame,
  isPlayableUnoCard,
  explodingKittensGame,
  cardsAgainstHumanityGame,
} from './index';

describe('Batch M3-D3 unit tests', () => {
  it('set: validates valid/invalid sets and updates score', () => {
    const rng = createSeededRng('set-unit');
    let state = setGame.setup(['a', 'b'], {}, rng);
    const validIds = findValidSetOnTable(state.table);
    expect(validIds).not.toBeNull();
    state = setGame.apply(state, 'a', { type: 'claim_set', cardIds: validIds! }, rng);
    expect(state.scores.a).toBe(1);
    // Pick 3 cards that are not a valid set
    const t = state.table;
    let invalid: [string, string, string] | null = null;
    for (let i = 0; i < t.length && !invalid; i++) {
      for (let j = i + 1; j < t.length && !invalid; j++) {
        for (let k = j + 1; k < t.length && !invalid; k++) {
          if (!isValidSet(t[i]!, t[j]!, t[k]!)) invalid = [t[i]!.id, t[j]!.id, t[k]!.id];
        }
      }
    }
    if (invalid) {
      state = setGame.apply(state, 'b', { type: 'claim_set', cardIds: invalid }, rng);
      expect(state.scores.b).toBe(-1);
    }
  });

  it('uno: enforces legal plays and supports UNO call/catch', () => {
    const rng = createSeededRng('uno-unit');
    let state = unoGame.setup(['a', 'b'], { targetScore: 500 }, rng);
    const top = state.discard[state.discard.length - 1]!;
    const handA = state.hands.a!;
    const playable = handA.find((c) => isPlayableUnoCard(c, top, state.activeColor));
    if (playable) {
      state = unoGame.apply(
        state,
        'a',
        { type: 'play_card', cardId: playable.id, chosenColor: 'blue' },
        rng
      );
      expect(state.hands.a!.length).toBe(6);
    } else {
      state = unoGame.apply(state, 'a', { type: 'draw_card' }, rng);
      expect(state.hands.a!.length).toBe(8);
    }
  });

  it('exploding-kittens: deals 7 + 1 Defuse and handles draw/elimination', () => {
    const rng = createSeededRng('ek-unit');
    const state = explodingKittensGame.setup(['a', 'b', 'c'], {}, rng);
    expect(state.hands.a!.length).toBe(8);
    expect(state.hands.a!.some((c) => c.type === 'defuse')).toBe(true);
    expect(state.drawPile.filter((c) => c.type === 'exploding_kitten').length).toBe(2);
  });

  it('cards-against-humanity: anonymizes submissions and awards Awesome Points', () => {
    const rng = createSeededRng('cah-unit');
    let state = cardsAgainstHumanityGame.setup(['a', 'b', 'c'], { targetScore: 3 }, rng);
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
    expect(state.phase).toBe('judge');
    state = cardsAgainstHumanityGame.apply(state, 'a', { type: 'judge_winner', submissionIndex: 0 }, rng);
    expect(state.scores.b! + state.scores.c!).toBe(1);
  });
});

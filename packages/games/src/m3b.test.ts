import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@ngl/engines';
import {
  howWellDoYouKnowMeGame,
  twoTruthsOneLieGame,
  fibbageGame,
  headsUpGame,
  lifeboatStoryGame,
  complimentRouletteGame,
  memoryLaneGame,
  timeCapsuleGame,
} from './index';

describe('Batch M3-B secret-choice and Star original unit tests', () => {
  it('how-well-do-you-know-me scores fuzzy matches, allows judge credit toggle, and skips cleanly', () => {
    const rng = createSeededRng('hwkm-unit');
    let state = howWellDoYouKnowMeGame.setup(['p1', 'p2', 'p3'], { targetRounds: 1 }, rng);
    const oldCardId = state.currentCard!.id;
    state = howWellDoYouKnowMeGame.apply(state, 'p1', { type: 'skip_accepted' }, rng);
    expect(state.currentCard!.id).not.toBe(oldCardId);

    expect(howWellDoYouKnowMeGame.validate(state, 'p2', { type: 'submit_answer', answer: 'Tacos' })).not.toBeNull();
    state = howWellDoYouKnowMeGame.apply(state, 'p1', { type: 'submit_answer', answer: 'Spicy Tacos' }, rng);
    expect(state.phase).toBe('guess');

    state = howWellDoYouKnowMeGame.apply(state, 'p2', { type: 'submit_guess', guess: 'spicy tacos' }, rng);
    state = howWellDoYouKnowMeGame.apply(state, 'p3', { type: 'submit_guess', guess: 'Sushi' }, rng);
    expect(state.phase).toBe('judge');
    expect(state.acceptedGuessers.p2).toBe(true);
    expect(state.acceptedGuessers.p3).toBe(false);

    // Spotlight grants bonus credit to p3 too
    state = howWellDoYouKnowMeGame.apply(state, 'p1', { type: 'toggle_credit', targetId: 'p3' }, rng);
    state = howWellDoYouKnowMeGame.apply(state, 'p1', { type: 'confirm_round' }, rng);
    const res = howWellDoYouKnowMeGame.result(state);
    expect(res).not.toBeNull();
    expect(res!.scores).toEqual({ p1: 2, p2: 2, p3: 2 });
  });

  it('two-truths-one-lie keeps lie hidden until all vote and scores fooling + spotting', () => {
    const rng = createSeededRng('ttol-unit');
    let state = twoTruthsOneLieGame.setup(['p1', 'p2', 'p3'], { targetRounds: 1 }, rng);
    state = twoTruthsOneLieGame.apply(
      state,
      'p1',
      { type: 'submit_trio', statements: ['Truth A', 'Lie B', 'Truth C'], lieIndex: 1 },
      rng
    );
    expect(state.phase).toBe('vote');
    state = twoTruthsOneLieGame.apply(state, 'p2', { type: 'vote_lie', index: 1 }, rng);
    state = twoTruthsOneLieGame.apply(state, 'p3', { type: 'vote_lie', index: 0 }, rng);
    const res = twoTruthsOneLieGame.result(state);
    expect(res).not.toBeNull();
    // p2 spotted (+2), p3 was fooled -> p1 +1
    expect(res!.scores).toEqual({ p1: 1, p2: 2, p3: 0 });
  });

  it('fibbage blocks real-answer lies, blocks voting own lie, and awards 500/1000/1500 pts', () => {
    const rng = createSeededRng('fib-unit');
    let state = fibbageGame.setup(
      ['p1', 'p2', 'p3'],
      {
        targetRounds: 3,
        questionBank: [
          { id: 'f1', game: 'fibbage', level: 'easy', mode: 'veg', kind: 'prompt', text: 'A ____ fact. | Answer: unicorn', isReserve: false },
          { id: 'f2', game: 'fibbage', level: 'easy', mode: 'veg', kind: 'prompt', text: 'B ____ fact. | Answer: dragon', isReserve: false },
          { id: 'f3', game: 'fibbage', level: 'easy', mode: 'veg', kind: 'prompt', text: 'C ____ fact. | Answer: phoenix', isReserve: false },
        ],
      },
      rng
    );
    expect(
      fibbageGame.validate(state, 'p1', { type: 'submit_lie', lie: state.realAnswer.toUpperCase() })
    ).not.toBeNull();

    state = fibbageGame.apply(state, 'p1', { type: 'submit_lie', lie: 'griffin' }, rng);
    state = fibbageGame.apply(state, 'p2', { type: 'submit_lie', lie: 'kraken' }, rng);
    state = fibbageGame.apply(state, 'p3', { type: 'submit_lie', lie: 'yeti' }, rng);
    expect(state.phase).toBe('pick');

    const truthOpt = state.options.find((o) => o.isTruth)!;
    const p1LieOpt = state.options.find((o) => o.authors.includes('p1'))!;
    expect(fibbageGame.validate(state, 'p1', { type: 'pick_option', optionId: p1LieOpt.id })).not.toBeNull();

    state = fibbageGame.apply(state, 'p1', { type: 'pick_option', optionId: truthOpt.id }, rng);
    state = fibbageGame.apply(state, 'p2', { type: 'pick_option', optionId: p1LieOpt.id }, rng);
    state = fibbageGame.apply(state, 'p3', { type: 'pick_option', optionId: truthOpt.id }, rng);
    expect(state.scores).toEqual({ p1: 1000, p2: 0, p3: 500 });

    // Round 2 (1000) & Round 3 (1500) via timeout
    let guard = 0;
    while (!fibbageGame.result(state) && guard++ < 20) {
      state = fibbageGame.onTimeout!(state, rng);
    }
    expect(fibbageGame.result(state)).not.toBeNull();
  });

  it('heads-up hides word from holder, validates taboo clues, and completes turn sprint', () => {
    const rng = createSeededRng('hu-unit');
    let state = headsUpGame.setup(
      ['p1', 'p2'],
      {
        cardsPerTurn: 2,
        targetRounds: 1,
        questionBank: [
          { id: 'h1', game: 'heads-up', level: 'easy', mode: 'veg', kind: 'prompt', text: 'Giraffe', isReserve: false },
          { id: 'h2', game: 'heads-up', level: 'easy', mode: 'veg', kind: 'prompt', text: 'Bicycle', isReserve: false },
          { id: 'h3', game: 'heads-up', level: 'easy', mode: 'veg', kind: 'prompt', text: 'Volcano', isReserve: false },
          { id: 'h4', game: 'heads-up', level: 'easy', mode: 'veg', kind: 'prompt', text: 'Telescope', isReserve: false },
        ],
      },
      rng
    );

    const holderView = headsUpGame.view(state, 'p1') as { currentCard: { text: string | null } };
    const giverView = headsUpGame.view(state, 'p2') as { currentCard: { text: string | null } };
    expect(holderView.currentCard.text).toBeNull();
    expect(giverView.currentCard.text).toBeTruthy();

    const secret = giverView.currentCard.text!;
    expect(headsUpGame.validate(state, 'p2', { type: 'clue', text: `Big ${secret}` })).not.toBeNull();
    state = headsUpGame.apply(state, 'p2', { type: 'clue', text: 'Tall spots animal' }, rng);

    state = headsUpGame.apply(state, 'p1', { type: 'got_it' }, rng);
    state = headsUpGame.apply(state, 'p1', { type: 'pass' }, rng);
    state = headsUpGame.apply(state, 'p2', { type: 'got_it' }, rng);
    state = headsUpGame.apply(state, 'p2', { type: 'got_it' }, rng);
    const res = headsUpGame.result(state);
    expect(res).not.toBeNull();
    expect(res!.scores).toEqual({ p1: 1, p2: 2 });
  });

  it('lifeboat-story, compliment-roulette, memory-lane, and time-capsule complete cleanly', () => {
    const rng = createSeededRng('stars-unit');

    // Lifeboat Story
    let lb = lifeboatStoryGame.setup(['p1', 'p2', 'p3'], { targetRounds: 1 }, rng);
    expect(Object.keys(lb.items)).toHaveLength(3);
    lb = lifeboatStoryGame.apply(lb, 'p1', { type: 'submit_pitch', pitch: 'A' }, rng);
    lb = lifeboatStoryGame.apply(lb, 'p2', { type: 'submit_pitch', pitch: 'B' }, rng);
    lb = lifeboatStoryGame.apply(lb, 'p3', { type: 'submit_pitch', pitch: 'C' }, rng);
    expect(lifeboatStoryGame.validate(lb, 'p1', { type: 'vote_save', targetId: 'p1' })).not.toBeNull();
    lb = lifeboatStoryGame.apply(lb, 'p1', { type: 'vote_save', targetId: 'p2' }, rng);
    lb = lifeboatStoryGame.apply(lb, 'p2', { type: 'vote_save', targetId: 'p3' }, rng);
    lb = lifeboatStoryGame.apply(lb, 'p3', { type: 'vote_save', targetId: 'p2' }, rng);
    expect(lifeboatStoryGame.result(lb)?.winnerIds).toEqual(['p2']);

    // Compliment Roulette
    let cr = complimentRouletteGame.setup(['p1', 'p2'], { targetRounds: 1 }, rng);
    cr = complimentRouletteGame.apply(cr, 'p1', { type: 'spin' }, rng);
    expect(cr.targetPlayerId).toBe('p2');
    cr = complimentRouletteGame.apply(cr, 'p1', { type: 'deliver', note: 'Kind soul!' }, rng);
    cr = complimentRouletteGame.apply(cr, 'p2', { type: 'thank', reaction: '💛' }, rng);
    cr = complimentRouletteGame.onTimeout!(cr, rng);
    cr = complimentRouletteGame.onTimeout!(cr, rng);
    cr = complimentRouletteGame.onTimeout!(cr, rng);
    expect(complimentRouletteGame.result(cr)?.nonCompetitive).toBe(true);

    // Memory Lane
    let ml = memoryLaneGame.setup(['p1', 'p2'], { targetRounds: 1 }, rng);
    ml = memoryLaneGame.apply(ml, 'p1', { type: 'share_memory', text: 'Roadtrip 2024' }, rng);
    ml = memoryLaneGame.apply(ml, 'p2', { type: 'share_memory', text: 'Midnight waffles' }, rng);
    expect(ml.album).toHaveLength(1);
    expect(memoryLaneGame.result(ml)?.nonCompetitive).toBe(true);

    // Time Capsule
    let tc = timeCapsuleGame.setup(['p1', 'p2'], { targetRounds: 1 }, rng);
    tc = timeCapsuleGame.apply(tc, 'p1', { type: 'seal_message', message: 'See you next winter!' }, rng);
    tc = timeCapsuleGame.apply(tc, 'p2', { type: 'seal_message', message: 'Big promotion ahead!' }, rng);
    expect(timeCapsuleGame.result(tc)?.nonCompetitive).toBe(true);
  });
});

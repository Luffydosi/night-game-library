import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import {
  howWellDoYouKnowMeGame,
  twoTruthsOneLieGame,
  fibbageGame,
  headsUpGame,
  lifeboatStoryGame,
  memoryLaneGame,
  timeCapsuleGame,
} from '../../packages/games/src/index';

describe('Batch M3-B zero hidden-info leaks', () => {
  it('redacts Heads Up secret prompt strictly from Holder while visible to Clue-Givers', () => {
    const secretCanary = 'CANARY_HEADSUP_SECRET_XYZ';
    const rng = createSeededRng('leaks-hu');
    const state = headsUpGame.setup(
      ['p1', 'p2', 'p3'],
      {
        questionBank: [
          {
            id: 'hu-canary',
            game: 'heads-up',
            level: 'easy',
            mode: 'veg',
            kind: 'prompt',
            text: secretCanary,
            isReserve: false,
          },
        ],
      },
      rng
    );
    expect(JSON.stringify(headsUpGame.view(state, 'p1'))).not.toContain(secretCanary);
    expect(JSON.stringify(headsUpGame.view(state, 'p2'))).toContain(secretCanary);
    expect(JSON.stringify(headsUpGame.view(state, 'p3'))).toContain(secretCanary);
  });

  it('hides Fibbage truth and other players lies until reveal', () => {
    const truthCanary = 'CANARY_TRUTH_ANSWER';
    const lieCanary = 'CANARY_P1_BLUFF';
    const rng = createSeededRng('leaks-fib');
    let state = fibbageGame.setup(
      ['p1', 'p2', 'p3'],
      {
        questionBank: [
          {
            id: 'fib-canary',
            game: 'fibbage',
            level: 'easy',
            mode: 'veg',
            kind: 'prompt',
            text: `Weird ____ animal. | Answer: ${truthCanary}`,
            isReserve: false,
          },
        ],
      },
      rng
    );
    expect(JSON.stringify(fibbageGame.view(state, 'p1'))).not.toContain(truthCanary);
    expect(JSON.stringify(fibbageGame.view(state, 'p2'))).not.toContain(truthCanary);

    state = fibbageGame.apply(state, 'p1', { type: 'submit_lie', lie: lieCanary }, rng);
    expect(JSON.stringify(fibbageGame.view(state, 'p2'))).not.toContain(lieCanary);
    expect(JSON.stringify(fibbageGame.view(state, 'p1'))).toContain(lieCanary);
  });

  it('hides secret answers, lieIndex, pitches, and sealed notes until reveal', () => {
    const rng = createSeededRng('leaks-m3b-secrets');
    const players = ['p1', 'p2', 'p3'];

    // How Well Do You Know Me
    let hw = howWellDoYouKnowMeGame.setup(players, {}, rng);
    hw = howWellDoYouKnowMeGame.apply(hw, 'p1', { type: 'submit_answer', answer: 'CANARY_TRUE_ANS' }, rng);
    expect(JSON.stringify(howWellDoYouKnowMeGame.view(hw, 'p2'))).not.toContain('CANARY_TRUE_ANS');
    hw = howWellDoYouKnowMeGame.apply(hw, 'p2', { type: 'submit_guess', guess: 'CANARY_P2_GUESS' }, rng);
    expect(JSON.stringify(howWellDoYouKnowMeGame.view(hw, 'p3'))).not.toContain('CANARY_P2_GUESS');

    // Two Truths One Lie
    let ttol = twoTruthsOneLieGame.setup(players, {}, rng);
    ttol = twoTruthsOneLieGame.apply(ttol, 'p1', { type: 'submit_trio', statements: ['A', 'B', 'C'], lieIndex: 2 }, rng);
    expect((twoTruthsOneLieGame.view(ttol, 'p2') as { lieIndex: unknown }).lieIndex).toBeNull();
    expect((twoTruthsOneLieGame.view(ttol, 'p1') as { lieIndex: number }).lieIndex).toBe(2);

    // Lifeboat Story
    let lb = lifeboatStoryGame.setup(players, {}, rng);
    lb = lifeboatStoryGame.apply(lb, 'p1', { type: 'submit_pitch', pitch: 'CANARY_PITCH_P1' }, rng);
    expect(JSON.stringify(lifeboatStoryGame.view(lb, 'p2'))).not.toContain('CANARY_PITCH_P1');

    // Memory Lane
    let ml = memoryLaneGame.setup(players, {}, rng);
    ml = memoryLaneGame.apply(ml, 'p1', { type: 'share_memory', text: 'CANARY_MEMORY_P1' }, rng);
    expect(JSON.stringify(memoryLaneGame.view(ml, 'p2'))).not.toContain('CANARY_MEMORY_P1');

    // Time Capsule
    let tc = timeCapsuleGame.setup(players, {}, rng);
    tc = timeCapsuleGame.apply(tc, 'p1', { type: 'seal_message', message: 'CANARY_CAPSULE_P1' }, rng);
    expect(JSON.stringify(timeCapsuleGame.view(tc, 'p2'))).not.toContain('CANARY_CAPSULE_P1');
  });
});

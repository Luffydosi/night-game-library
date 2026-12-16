import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import {
  truthOrDareGame,
  spinTheBottleGame,
  neverHaveIEverGame,
  mostLikelyToGame,
  wouldYouRatherGame,
  yesOrNoGame,
  thisOrThatGame,
  hotTakesGame,
  hotSeatGame,
  paranoiaGame,
} from '../../packages/games/src/index';
import { assertNoHiddenInfoLeaks } from '../harness/leaks.harness';

describe('Batch M3-A zero hidden-info leaks', () => {
  it('never leaks server bank or seenByUser in single/group question games', () => {
    const rng = createSeededRng('leaks-m3a-bank');
    const seenByUser = { p1: ['CANARY_SEEN_SECRET_P1'], p2: ['CANARY_SEEN_SECRET_P2'] };
    const tod = truthOrDareGame.setup(['p1', 'p2', 'p3'], { seenByUser }, rng);
    const spin = spinTheBottleGame.setup(['p1', 'p2', 'p3'], { seenByUser }, rng);
    const seat = hotSeatGame.setup(['p1', 'p2', 'p3'], { seenByUser }, rng);

    for (const viewer of ['p1', 'p2', 'p3', 'spectator']) {
      for (const viewObj of [
        truthOrDareGame.view(tod, viewer),
        spinTheBottleGame.view(spin, viewer),
        hotSeatGame.view(seat, viewer),
      ]) {
        const vStr = JSON.stringify(viewObj);
        expect(vStr).not.toContain('CANARY_SEEN_SECRET_P1');
        expect(vStr).not.toContain('CANARY_SEEN_SECRET_P2');
      }
    }
  });

  it('hides secret votes/answers before reveal across NHIE, MostLikelyTo, WYR, YesOrNo, ThisOrThat, HotTakes', () => {
    const players = ['p1', 'p2', 'p3'];
    const rng = createSeededRng('leaks-m3a-votes');

    // Never Have I Ever
    let nhie = neverHaveIEverGame.setup(players, {}, rng);
    nhie = neverHaveIEverGame.apply(nhie, 'p1', { type: 'answer', haveDone: true }, rng);
    assertNoHiddenInfoLeaks({
      game: neverHaveIEverGame,
      players,
      spectators: ['spec'],
      states: [nhie],
      extractPlayerSecrets: (st, pid) =>
        pid in st.responses ? [JSON.stringify(st.responses[pid])] : [],
    });

    // Most Likely To: p1's vote must not leak to p2
    let mlt = mostLikelyToGame.setup(players, {}, rng);
    mlt = mostLikelyToGame.apply(mlt, 'p1', { type: 'vote', targetId: 'p3' }, rng);
    const mltP2 = JSON.stringify(mostLikelyToGame.view(mlt, 'p2'));
    expect(mltP2).not.toContain('"ownVote":"p3"');
    expect(mltP2).not.toContain('"p1":"p3"');

    // Would You Rather
    let wyr = wouldYouRatherGame.setup(players, {}, rng);
    wyr = wouldYouRatherGame.apply(wyr, 'p1', { type: 'choose', choice: 'B' }, rng);
    expect((wouldYouRatherGame.view(wyr, 'p2') as { choices: unknown }).choices).toBeNull();
    expect((wouldYouRatherGame.view(wyr, 'p1') as { ownChoice: string }).ownChoice).toBe('B');

    // Yes or No
    let yn = yesOrNoGame.setup(players, {}, rng);
    yn = yesOrNoGame.apply(yn, 'p1', { type: 'answer', value: 'no' }, rng);
    expect((yesOrNoGame.view(yn, 'p2') as { answers: unknown }).answers).toBeNull();

    // This or That
    let tot = thisOrThatGame.setup(players, {}, rng);
    tot = thisOrThatGame.apply(tot, 'p1', { type: 'pick', choice: 'B' }, rng);
    expect((thisOrThatGame.view(tot, 'p2') as { choices: unknown }).choices).toBeNull();

    // Hot Takes
    let ht = hotTakesGame.setup(players, {}, rng);
    ht = hotTakesGame.apply(ht, 'p1', { type: 'vote', stance: 'disagree' }, rng);
    expect((hotTakesGame.view(ht, 'p2') as { votes: unknown }).votes).toBeNull();
  });

  it('strictly hides Paranoia whispered question text from non-participants and on Tails coin flip', () => {
    const secretCanary = 'CANARY_WHISPER_SECRET_TOKEN_XYZ';
    const players = ['p1', 'p2', 'p3', 'p4'];
    const rng = createSeededRng('leaks-paranoia');
    const customBank = [
      {
        id: 'para-canary-1',
        game: 'paranoia',
        level: 'medium' as const,
        mode: 'veg' as const,
        kind: 'prompt' as const,
        text: secretCanary,
        isReserve: false,
      },
    ];

    let state = paranoiaGame.setup(players, { questionBank: customBank }, rng);
    expect(state.currentCard?.text).toBe(secretCanary);

    expect(JSON.stringify(paranoiaGame.view(state, 'p1'))).toContain(secretCanary);
    expect(JSON.stringify(paranoiaGame.view(state, 'p2'))).toContain(secretCanary);
    expect(JSON.stringify(paranoiaGame.view(state, 'p3'))).not.toContain(secretCanary);
    expect(JSON.stringify(paranoiaGame.view(state, 'p4'))).not.toContain(secretCanary);
    expect(JSON.stringify(paranoiaGame.view(state, 'spectator'))).not.toContain(secretCanary);

    state = paranoiaGame.apply(state, 'p2', { type: 'point', targetId: 'p3' }, rng);
    expect(JSON.stringify(paranoiaGame.view(state, 'p3'))).not.toContain(secretCanary);
    expect(JSON.stringify(paranoiaGame.view(state, 'p4'))).not.toContain(secretCanary);

    let foundTails = false;
    for (let s = 0; s < 20; s++) {
      const flipped = paranoiaGame.apply(
        state,
        'p2',
        { type: 'flip_coin' },
        createSeededRng(`tails-${s}`)
      );
      if (flipped.coinResult === 'tails') {
        foundTails = true;
        expect(JSON.stringify(paranoiaGame.view(flipped, 'p3'))).not.toContain(secretCanary);
        expect(JSON.stringify(paranoiaGame.view(flipped, 'p4'))).not.toContain(secretCanary);
        break;
      }
    }
    expect(foundTails).toBe(true);
  });
});

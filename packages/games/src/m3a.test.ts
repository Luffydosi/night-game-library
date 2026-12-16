import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@ngl/engines';
import type { QuestionCard } from '@ngl/engines';

function makeTestBank(game: string): QuestionCard[] {
  const cards: QuestionCard[] = [];
  for (const level of ['easy', 'medium', 'hard', 'wild'] as const) {
    for (const mode of ['veg', 'nonveg'] as const) {
      if (level === 'wild' && mode === 'veg') continue;
      for (const kind of ['truth', 'dare'] as const) {
        for (let i = 0; i < 6; i++) {
          cards.push({
            id: `${game}-${level}-${mode}-${kind}-${i}`,
            game,
            level,
            mode,
            kind,
            text: `${level} ${mode} ${kind} #${i}`,
            isReserve: false,
          });
        }
      }
    }
  }
  return cards;
}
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
} from './index';

describe('Batch M3-A prompt games unit tests', () => {
  it('truth-or-dare enforces turn order, veg/nonveg gate, skip_accepted, and scoring', () => {
    const rng = createSeededRng('tod-unit');
    const bank = makeTestBank('truth-or-dare');
    let state = truthOrDareGame.setup(
      ['p1', 'p2', 'p3'],
      {
        level: 'wild',
        mode: 'nonveg',
        questionBank: bank,
        questionPlayers: [
          { id: 'p1', nonvegOk: true },
          { id: 'p2', nonvegOk: false },
          { id: 'p3', nonvegOk: true },
        ],
        targetRounds: 1,
      },
      rng
    );

    // Wild downgraded because p2 opted out of nonveg
    expect(state.effectiveLevel).toBe('hard');
    expect(state.effectiveMode).toBe('veg');

    expect(truthOrDareGame.validate(state, 'p2', { type: 'pick_kind', kind: 'truth' })).not.toBeNull();
    expect(truthOrDareGame.validate(state, 'p1', { type: 'complete' })).not.toBeNull();

    state = truthOrDareGame.apply(state, 'p1', { type: 'pick_kind', kind: 'dare' }, rng);
    const firstCardId = state.currentCard!.id;
    expect(state.currentCard!.mode).toBe('veg');
    expect(state.currentCard!.kind).toBe('dare');

    state = truthOrDareGame.apply(state, 'p1', { type: 'skip_accepted' }, rng);
    expect(state.currentCard!.id).not.toBe(firstCardId);
    expect(state.players[state.activeIndex]).toBe('p1');

    state = truthOrDareGame.apply(state, 'p1', { type: 'complete' }, rng);
    expect(state.scores.p1).toBe(1);

    // Finish p2 and p3
    state = truthOrDareGame.apply(state, 'p2', { type: 'pick_kind', kind: 'truth' }, rng);
    state = truthOrDareGame.apply(state, 'p2', { type: 'forfeit' }, rng);
    state = truthOrDareGame.apply(state, 'p3', { type: 'pick_kind', kind: 'truth' }, rng);
    state = truthOrDareGame.apply(state, 'p3', { type: 'complete' }, rng);

    const res = truthOrDareGame.result(state);
    expect(res).not.toBeNull();
    expect(res!.scores).toEqual({ p1: 1, p2: 0, p3: 1 });
    expect(res!.winnerIds?.sort()).toEqual(['p1', 'p3']);
  });

  it('spin-the-bottle spins to another player and resolves completion', () => {
    const rng = createSeededRng('spin-unit');
    let state = spinTheBottleGame.setup(['p1', 'p2', 'p3'], { targetRounds: 1 }, rng);
    expect(spinTheBottleGame.validate(state, 'p2', { type: 'spin' })).not.toBeNull();

    state = spinTheBottleGame.apply(state, 'p1', { type: 'spin', kind: 'truth' }, rng);
    expect(state.targetPlayerId).not.toBe('p1');
    const target = state.targetPlayerId!;
    const cardBeforeSkip = state.currentCard!.id;

    state = spinTheBottleGame.apply(state, target, { type: 'skip_accepted' }, rng);
    expect(state.currentCard!.id).not.toBe(cardBeforeSkip);

    state = spinTheBottleGame.apply(state, target, { type: 'complete' }, rng);
    expect(state.scores[target]).toBe(1);

    // Complete remaining turns via onTimeout
    let guard = 0;
    while (!spinTheBottleGame.result(state) && guard++ < 20) {
      state = spinTheBottleGame.onTimeout!(state, rng);
    }
    expect(spinTheBottleGame.result(state)).not.toBeNull();
  });

  it('never-have-i-ever deducts fingers secretly and ends cleanly at 0 fingers', () => {
    const rng = createSeededRng('nhie-unit');
    let state = neverHaveIEverGame.setup(['p1', 'p2'], { startingFingers: 3, targetRounds: 5 }, rng);
    expect(state.fingers).toEqual({ p1: 3, p2: 3 });

    for (let i = 0; i < 3; i++) {
      state = neverHaveIEverGame.apply(state, 'p1', { type: 'answer', haveDone: true }, rng);
      expect(neverHaveIEverGame.validate(state, 'p1', { type: 'answer', haveDone: false })).not.toBeNull();
      state = neverHaveIEverGame.apply(state, 'p2', { type: 'answer', haveDone: false }, rng);
      if (!state.done) {
        state = neverHaveIEverGame.apply(state, 'p1', { type: 'next_card' }, rng);
      }
    }

    const res = neverHaveIEverGame.result(state);
    expect(res).not.toBeNull();
    expect(state.fingers.p1).toBe(0);
    expect(res!.winnerIds).toEqual(['p2']);
  });

  it('most-likely-to tallies secret plurality votes and awards points', () => {
    const rng = createSeededRng('mlt-unit');
    let state = mostLikelyToGame.setup(['p1', 'p2', 'p3'], { targetRounds: 2 }, rng);

    state = mostLikelyToGame.apply(state, 'p1', { type: 'vote', targetId: 'p2' }, rng);
    state = mostLikelyToGame.apply(state, 'p2', { type: 'vote', targetId: 'p2' }, rng);
    state = mostLikelyToGame.apply(state, 'p3', { type: 'vote', targetId: 'p1' }, rng);
    expect(state.phase).toBe('reveal');
    expect(state.scores.p2).toBe(1);

    state = mostLikelyToGame.apply(state, 'p1', { type: 'next_round' }, rng);
    state = mostLikelyToGame.onTimeout!(state, rng);
    expect(mostLikelyToGame.result(state)).not.toBeNull();
  });

  it('would-you-rather parses options and awards majority / unanimous points', () => {
    const rng = createSeededRng('wyr-unit');
    let state = wouldYouRatherGame.setup(['p1', 'p2', 'p3'], { targetRounds: 1 }, rng);
    expect(state.optionA.length).toBeGreaterThan(0);
    expect(state.optionB.length).toBeGreaterThan(0);

    state = wouldYouRatherGame.apply(state, 'p1', { type: 'choose', choice: 'A' }, rng);
    state = wouldYouRatherGame.apply(state, 'p2', { type: 'choose', choice: 'A' }, rng);
    state = wouldYouRatherGame.apply(state, 'p3', { type: 'choose', choice: 'A' }, rng);

    const res = wouldYouRatherGame.result(state);
    expect(res).not.toBeNull();
    expect(res!.scores).toEqual({ p1: 2, p2: 2, p3: 2 });
  });

  it('yes-or-no resolves strict binary answers with lead tie-break', () => {
    const rng = createSeededRng('yn-unit');
    let state = yesOrNoGame.setup(['p1', 'p2'], { targetRounds: 1 }, rng);
    state = yesOrNoGame.apply(state, 'p1', { type: 'answer', value: 'yes' }, rng);
    state = yesOrNoGame.apply(state, 'p2', { type: 'answer', value: 'no' }, rng);
    const res = yesOrNoGame.result(state);
    expect(res).not.toBeNull();
    // Lead p1 answered 'yes', so p1 gets tiebreak point
    expect(res!.scores).toEqual({ p1: 1, p2: 0 });
  });

  it('this-or-that handles skips and majority scoring', () => {
    const rng = createSeededRng('tot-unit');
    let state = thisOrThatGame.setup(['p1', 'p2', 'p3'], { targetRounds: 1 }, rng);
    const oldId = state.currentCard!.id;
    state = thisOrThatGame.apply(state, 'p1', { type: 'skip_accepted' }, rng);
    expect(state.currentCard!.id).not.toBe(oldId);

    state = thisOrThatGame.apply(state, 'p1', { type: 'pick', choice: 'B' }, rng);
    state = thisOrThatGame.apply(state, 'p2', { type: 'pick', choice: 'B' }, rng);
    state = thisOrThatGame.apply(state, 'p3', { type: 'pick', choice: 'A' }, rng);
    expect(thisOrThatGame.result(state)!.scores).toEqual({ p1: 1, p2: 1, p3: 0 });
  });

  it('hot-takes awards split debate bonus to champion and trend points', () => {
    const rng = createSeededRng('ht-unit');
    let state = hotTakesGame.setup(['p1', 'p2', 'p3'], { targetRounds: 1 }, rng);
    state = hotTakesGame.apply(state, 'p1', { type: 'vote', stance: 'agree' }, rng);
    state = hotTakesGame.apply(state, 'p2', { type: 'vote', stance: 'agree' }, rng);
    state = hotTakesGame.apply(state, 'p3', { type: 'vote', stance: 'disagree' }, rng);
    const res = hotTakesGame.result(state);
    expect(res).not.toBeNull();
    // p1 & p2 won top stance (+1), p1 champion gets split debate (+1) => p1: 2, p2: 1
    expect(res!.scores).toEqual({ p1: 2, p2: 1, p3: 0 });
  });

  it('hot-seat cycles cards per seated player cleanly', () => {
    const rng = createSeededRng('hs-unit');
    let state = hotSeatGame.setup(['p1', 'p2'], { cardsPerSeat: 2, targetRounds: 1 }, rng);
    expect(state.players[state.seatIndex]).toBe('p1');
    state = hotSeatGame.apply(state, 'p1', { type: 'answer' }, rng);
    state = hotSeatGame.apply(state, 'p1', { type: 'pass' }, rng);
    expect(state.players[state.seatIndex]).toBe('p2');
    state = hotSeatGame.apply(state, 'p2', { type: 'answer' }, rng);
    state = hotSeatGame.apply(state, 'p2', { type: 'answer' }, rng);
    const res = hotSeatGame.result(state);
    expect(res).not.toBeNull();
    expect(res!.winnerIds).toEqual(['p2']);
  });

  it('paranoia whispers question, hides on tails, reveals on heads, and ends', () => {
    const rng = createSeededRng('para-unit');
    let state = paranoiaGame.setup(['p1', 'p2', 'p3'], { targetRounds: 1 }, rng);
    // p1 whispers to p2; p3 must not see card text
    const viewP3 = paranoiaGame.view(state, 'p3') as { currentCard: { text: string | null } };
    expect(viewP3.currentCard.text).toBeNull();
    expect(paranoiaGame.validate(state, 'p3', { type: 'point', targetId: 'p1' })).not.toBeNull();

    state = paranoiaGame.apply(state, 'p2', { type: 'point', targetId: 'p1' }, rng);
    expect(state.phase).toBe('flip');
    state = paranoiaGame.apply(state, 'p2', { type: 'flip_coin' }, rng);

    const viewP3AfterFlip = paranoiaGame.view(state, 'p3') as {
      coinResult: 'heads' | 'tails';
      currentCard: { text: string | null };
    };
    if (viewP3AfterFlip.coinResult === 'tails') {
      expect(viewP3AfterFlip.currentCard.text).toBeNull();
    } else {
      expect(viewP3AfterFlip.currentCard.text).toBeTruthy();
    }

    let guard = 0;
    while (!paranoiaGame.result(state) && guard++ < 20) {
      state = paranoiaGame.onTimeout!(state, rng);
    }
    expect(paranoiaGame.result(state)).not.toBeNull();
  });
});

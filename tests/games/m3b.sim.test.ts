import { describe, expect, it } from 'vitest';
import { ALL_QUESTION_CARDS } from '../../packages/content/src/index';
import {
  howWellDoYouKnowMeGame,
  twoTruthsOneLieGame,
  fibbageGame,
  headsUpGame,
  lifeboatStoryGame,
  complimentRouletteGame,
  memoryLaneGame,
  timeCapsuleGame,
} from '../../packages/games/src/index';
import { run1000RandomMatches } from '../harness/sim.harness';

const BANKS = new Map<string, typeof ALL_QUESTION_CARDS>();
for (const card of ALL_QUESTION_CARDS) {
  let arr = BANKS.get(card.game);
  if (!arr) {
    arr = [];
    BANKS.set(card.game, arr);
  }
  arr.push(card);
}
const getBank = (slug: string) => BANKS.get(slug) ?? [];

describe('Batch M3-B 1,000-match simulations across 2-5 players', () => {
  it('simulates how-well-do-you-know-me cleanly', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: howWellDoYouKnowMeGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('how-well-do-you-know-me'), targetRounds: 2 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        const subject = s.players[s.subjectIndex];
        if (s.phase === 'subject_answer' && pid === subject) {
          return [{ type: 'submit_answer', answer: 'Mango' }];
        }
        if (s.phase === 'guess' && pid !== subject && !(pid in s.guesses)) {
          return [{ type: 'submit_guess', guess: 'Mango' }, { type: 'submit_guess', guess: 'Apple' }];
        }
        if (s.phase === 'judge' && pid === subject) {
          return [{ type: 'confirm_round' }];
        }
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates two-truths-one-lie cleanly', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: twoTruthsOneLieGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('two-truths-one-lie'), targetRounds: 2 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        const speaker = s.players[s.speakerIndex];
        if (s.phase === 'compose' && pid === speaker) {
          return [{ type: 'submit_trio', statements: ['S1', 'S2', 'S3'], lieIndex: 1 }];
        }
        if (s.phase === 'vote' && pid !== speaker && !(pid in s.votes)) {
          return [{ type: 'vote_lie', index: 0 }, { type: 'vote_lie', index: 1 }, { type: 'vote_lie', index: 2 }];
        }
        if (s.phase === 'reveal') return [{ type: 'next_round' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates fibbage cleanly', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: fibbageGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('fibbage'), targetRounds: 3 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'lie' && !(pid in s.lies)) {
          return [{ type: 'submit_lie', lie: `fake-${pid}-${s.round}` }];
        }
        if (s.phase === 'pick' && !(pid in s.picks)) {
          return s.options.filter((o) => !o.authors.includes(pid)).map((o) => ({ type: 'pick_option', optionId: o.id }));
        }
        if (s.phase === 'reveal') return [{ type: 'next_round' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates heads-up cleanly', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: headsUpGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('heads-up'), cardsPerTurn: 3, targetRounds: 1 }),
      enumerateMoves: (s, pid) => {
        if (s.done || s.players[s.holderIndex] !== pid) return [];
        return [{ type: 'got_it' }, { type: 'pass' }];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates lifeboat-story cleanly', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: lifeboatStoryGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ targetRounds: 2 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'pitch' && !(pid in s.pitches)) {
          return [{ type: 'submit_pitch', pitch: `Pitch by ${pid}` }];
        }
        if (s.phase === 'vote' && !(pid in s.votes)) {
          return s.players
            .filter((t) => s.players.length < 3 || t !== pid)
            .map((targetId) => ({ type: 'vote_save', targetId }));
        }
        if (s.phase === 'reveal') return [{ type: 'next_disaster' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates compliment-roulette cleanly', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: complimentRouletteGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('compliment-roulette'), targetRounds: 1 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        const giver = s.players[s.giverIndex];
        if (s.phase === 'spin' && pid === giver) return [{ type: 'spin' }];
        if (s.phase === 'deliver' && pid === giver) return [{ type: 'deliver', note: 'You rock!' }];
        if (s.phase === 'thank' && pid === s.targetPlayerId) return [{ type: 'thank', reaction: '💛' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates memory-lane cleanly', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: memoryLaneGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('memory-lane'), targetRounds: 2 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'share' && !(pid in s.submissions)) {
          return [{ type: 'share_memory', text: `Good times with ${pid}` }];
        }
        if (s.phase === 'reveal') return [{ type: 'next_memory' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates time-capsule cleanly', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: timeCapsuleGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ targetRounds: 2 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'seal' && !(pid in s.entries)) {
          return [{ type: 'seal_message', message: `Capsule ${pid}` }];
        }
        if (s.phase === 'reveal') return [{ type: 'next_capsule' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });
});

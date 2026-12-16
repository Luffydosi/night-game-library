import { describe, expect, it } from 'vitest';
import { ALL_QUESTION_CARDS } from '../../packages/content/src/index';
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

describe('Batch M3-A 1,000-match simulations across 2-5 players', () => {
  it('simulates truth-or-dare cleanly', { timeout: 20000 }, () => {
    const res = run1000RandomMatches({
      game: truthOrDareGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('truth-or-dare'), targetRounds: 2 }),
      enumerateMoves: (s, pid) => {
        if (s.done || s.players[s.activeIndex] !== pid) return [];
        if (s.phase === 'choose_type') {
          return [{ type: 'pick_kind', kind: 'truth' }, { type: 'pick_kind', kind: 'dare' }];
        }
        return [{ type: 'complete' }, { type: 'forfeit' }];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates spin-the-bottle cleanly', { timeout: 20000 }, () => {
    const res = run1000RandomMatches({
      game: spinTheBottleGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('spin-the-bottle'), targetRounds: 2 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'spin' && s.players[s.spinnerIndex] === pid) {
          return [{ type: 'spin', kind: 'random' }, { type: 'spin', kind: 'truth' }, { type: 'spin', kind: 'dare' }];
        }
        if (s.phase === 'perform' && s.targetPlayerId === pid) {
          return [{ type: 'complete' }, { type: 'forfeit' }];
        }
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates never-have-i-ever cleanly', { timeout: 20000 }, () => {
    const res = run1000RandomMatches({
      game: neverHaveIEverGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('never-have-i-ever'), targetRounds: 15 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'answer' && !(pid in s.responses)) {
          return [{ type: 'answer', haveDone: true }, { type: 'answer', haveDone: false }];
        }
        if (s.phase === 'reveal') return [{ type: 'next_card' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates most-likely-to cleanly', { timeout: 20000 }, () => {
    const res = run1000RandomMatches({
      game: mostLikelyToGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('most-likely-to'), targetRounds: 6 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'vote' && !(pid in s.votes)) {
          return s.players.map((targetId) => ({ type: 'vote', targetId }));
        }
        if (s.phase === 'reveal') return [{ type: 'next_round' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates would-you-rather cleanly', { timeout: 20000 }, () => {
    const res = run1000RandomMatches({
      game: wouldYouRatherGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('would-you-rather'), targetRounds: 6 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'vote' && !(pid in s.choices)) {
          return [{ type: 'choose', choice: 'A' }, { type: 'choose', choice: 'B' }];
        }
        if (s.phase === 'reveal') return [{ type: 'next_round' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates yes-or-no cleanly', { timeout: 20000 }, () => {
    const res = run1000RandomMatches({
      game: yesOrNoGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('yes-or-no'), targetRounds: 6 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'answer' && !(pid in s.answers)) {
          return [{ type: 'answer', value: 'yes' }, { type: 'answer', value: 'no' }];
        }
        if (s.phase === 'reveal') return [{ type: 'next_round' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates this-or-that cleanly', { timeout: 20000 }, () => {
    const res = run1000RandomMatches({
      game: thisOrThatGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('this-or-that'), targetRounds: 6 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'choose' && !(pid in s.choices)) {
          return [{ type: 'pick', choice: 'A' }, { type: 'pick', choice: 'B' }];
        }
        if (s.phase === 'reveal') return [{ type: 'next_round' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates hot-takes cleanly', { timeout: 20000 }, () => {
    const res = run1000RandomMatches({
      game: hotTakesGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('hot-takes'), targetRounds: 6 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'vote' && !(pid in s.votes)) {
          return [{ type: 'vote', stance: 'agree' }, { type: 'vote', stance: 'spicy' }, { type: 'vote', stance: 'disagree' }];
        }
        if (s.phase === 'reveal') return [{ type: 'next_round' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates hot-seat cleanly', { timeout: 20000 }, () => {
    const res = run1000RandomMatches({
      game: hotSeatGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('hot-seat'), cardsPerSeat: 2 }),
      enumerateMoves: (s, pid) => {
        if (s.done || s.players[s.seatIndex] !== pid) return [];
        return [{ type: 'answer' }, { type: 'pass' }];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates paranoia cleanly', { timeout: 20000 }, () => {
    const res = run1000RandomMatches({
      game: paranoiaGame,
      minPlayers: 2,
      maxPlayers: 5,
      getSettings: () => ({ questionBank: getBank('paranoia'), targetRounds: 2 }),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'point' && s.players[s.responderIndex] === pid) {
          return s.players.map((targetId) => ({ type: 'point', targetId }));
        }
        if (
          s.phase === 'flip' &&
          (s.players[s.responderIndex] === pid || s.players[s.askerIndex] === pid)
        ) {
          return [{ type: 'flip_coin' }];
        }
        if (s.phase === 'result') return [{ type: 'next_turn' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(4000);
  });
});

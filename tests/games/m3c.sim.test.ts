import { describe, expect, it } from 'vitest';
import {
  rajaChorSipahiGame,
  splitOrStealGame,
  handCricketGame,
  mafiaGame,
} from '../../packages/games/src/index';
import { run1000RandomMatches } from '../harness/sim.harness';

describe('Batch M3-C 1,000-match simulations across supported player counts', () => {
  it('simulates raja-chor-sipahi across 3-5 players', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: rajaChorSipahiGame,
      minPlayers: 3,
      maxPlayers: 5,
      getSettings: () => ({}),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'hunt' && pid === s.guesserId) {
          const suspects =
            s.players.length === 3
              ? s.players.filter((p) => p !== s.guesserId)
              : s.players.filter((p) => p !== s.guesserId && p !== s.rajaId);
          return suspects.map((suspectId) => ({ type: 'guess_chor', suspectId }));
        }
        if (s.phase === 'reveal') return [{ type: 'next_round' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(3000);
  });

  it('simulates split-or-steal for 2 active players', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: splitOrStealGame,
      minPlayers: 2,
      maxPlayers: 2,
      getSettings: () => ({}),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'decide' && s.players.includes(pid) && !(pid in s.choices)) {
          return [
            { type: 'choose_ball', choice: 'split' },
            { type: 'choose_ball', choice: 'steal' },
          ];
        }
        if (s.phase === 'reveal') return [{ type: 'next_round' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(1000);
  });

  it('simulates hand-cricket for 2 active players', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: handCricketGame,
      minPlayers: 2,
      maxPlayers: 2,
      getSettings: () => ({}),
      enumerateMoves: (s, pid) => {
        if (s.done) return [];
        if (s.phase === 'toss' && !(pid in s.tossThrows)) {
          return ([1, 2, 3, 4, 5, 6] as const).map((fingers) => ({
            type: 'toss_throw',
            fingers,
            call: pid === s.tossCallerId ? 'odd' : undefined,
          }));
        }
        if (s.phase === 'choose_role' && pid === s.tossWinnerId) {
          return [
            { type: 'choose_role', role: 'bat' },
            { type: 'choose_role', role: 'bowl' },
          ];
        }
        if (s.phase === 'play' && !(pid in s.pendingThrows)) {
          return ([1, 2, 3, 4, 5, 6] as const).map((fingers) => ({
            type: 'throw_fingers',
            fingers,
          }));
        }
        if (s.phase === 'innings_break') return [{ type: 'start_chase' }];
        return [];
      },
    });
    expect(res.totalMatches).toBe(1000);
  });

  it('simulates mafia across 1,000 5-player matches without stuck states', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: mafiaGame,
      minPlayers: 5,
      maxPlayers: 5,
      maxStepsPerMatch: 400,
      getSettings: () => ({}),
      enumerateMoves: (s, pid) => {
        if (s.done || !s.alive[pid]) return [];
        const living = s.players.filter((p) => s.alive[p]);
        if (s.phase === 'night') {
          const role = s.roles[pid];
          if (role === 'mafia' && !s.nightActions.mafiaTarget) {
            return living.filter((p) => p !== pid).map((targetId) => ({ type: 'night_action', targetId }));
          }
          if (role === 'doctor' && !s.nightActions.doctorTarget) {
            return living.map((targetId) => ({ type: 'night_action', targetId }));
          }
          if (role === 'detective' && !s.nightActions.detectiveTarget) {
            return living.filter((p) => p !== pid).map((targetId) => ({ type: 'night_action', targetId }));
          }
          return [];
        }
        if (s.phase === 'day_vote' && !(pid in s.dayVotes)) {
          return living.map((targetId) => ({ type: 'day_vote', targetId }));
        }
        return [];
      },
    });
    expect(res.totalMatches).toBe(1000);
  });
});

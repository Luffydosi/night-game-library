import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@ngl/engines';
import {
  rajaChorSipahiGame,
  splitOrStealGame,
  handCricketGame,
  mafiaGame,
} from './index';

describe('Batch M3-C secret/party role games unit tests', () => {
  it('raja-chor-sipahi deals 3p/4p/5p role sets and transfers points on missed Chor guess', () => {
    const rng = createSeededRng('rcs-unit');
    let s3 = rajaChorSipahiGame.setup(['p1', 'p2', 'p3'], { targetRounds: 2 }, rng);
    expect(Object.values(s3.roles).sort()).toEqual(['Chor', 'Raja', 'Sipahi']);
    expect(rajaChorSipahiGame.validate(s3, s3.guesserId, { type: 'guess_chor', suspectId: s3.guesserId })).not.toBeNull();
    const otherPlayer = ['p1', 'p2', 'p3'].find((p) => p !== s3.guesserId)!;
    expect(rajaChorSipahiGame.validate(s3, otherPlayer, { type: 'guess_chor', suspectId: s3.guesserId })).not.toBeNull();

    // Force wrong guess (pick Raja instead of Chor) -> Chor gets Sipahi's 500
    const chor3 = ['p1', 'p2', 'p3'].find((p) => s3.roles[p] === 'Chor')!;
    const raja3 = ['p1', 'p2', 'p3'].find((p) => s3.roles[p] === 'Raja')!;
    s3 = rajaChorSipahiGame.apply(s3, s3.guesserId, { type: 'guess_chor', suspectId: raja3 }, rng);
    expect(s3.lastResult?.caught).toBe(false);
    expect(s3.scores[chor3]).toBe(500);
    expect(s3.scores[s3.guesserId]).toBe(0);
    expect(s3.scores[raja3]).toBe(1000);

    s3 = rajaChorSipahiGame.apply(s3, 'p1', { type: 'next_round' }, rng);
    const chorNext = ['p1', 'p2', 'p3'].find((p) => s3.roles[p] === 'Chor')!;
    s3 = rajaChorSipahiGame.apply(s3, s3.guesserId, { type: 'guess_chor', suspectId: chorNext }, rng);
    expect(s3.lastResult?.caught).toBe(true);
    expect(rajaChorSipahiGame.result(s3)).not.toBeNull();

    const s4 = rajaChorSipahiGame.setup(['p1', 'p2', 'p3', 'p4'], {}, rng);
    expect(Object.values(s4.roles).sort()).toEqual(['Chor', 'Mantri', 'Raja', 'Sipahi']);
    const s5 = rajaChorSipahiGame.setup(['p1', 'p2', 'p3', 'p4', 'p5'], {}, rng);
    expect(Object.values(s5.roles).sort()).toEqual(['Chor', 'Mantri', 'Raja', 'Rani', 'Sipahi']);
  });

  it('split-or-steal resolves split/steal/both-steal payoffs accurately across 3 pots', () => {
    const rng = createSeededRng('sos-unit');
    let s = splitOrStealGame.setup(['p1', 'p2'], { targetRounds: 3 }, rng);
    expect(splitOrStealGame.validate(s, 'p3', { type: 'choose_ball', choice: 'split' })).not.toBeNull();

    // R1 pot 100: both split -> 50 / 50
    s = splitOrStealGame.apply(s, 'p1', { type: 'choose_ball', choice: 'split' }, rng);
    expect(splitOrStealGame.validate(s, 'p1', { type: 'choose_ball', choice: 'steal' })).not.toBeNull();
    s = splitOrStealGame.apply(s, 'p2', { type: 'choose_ball', choice: 'split' }, rng);
    expect(s.scores).toEqual({ p1: 50, p2: 50 });

    // R2 pot 200: p2 steals -> p1 +0, p2 +200
    s = splitOrStealGame.apply(s, 'p1', { type: 'next_round' }, rng);
    s = splitOrStealGame.apply(s, 'p1', { type: 'choose_ball', choice: 'split' }, rng);
    s = splitOrStealGame.apply(s, 'p2', { type: 'choose_ball', choice: 'steal' }, rng);
    expect(s.scores).toEqual({ p1: 50, p2: 250 });

    // R3 pot 400: both steal -> +0 / +0
    s = splitOrStealGame.apply(s, 'p1', { type: 'next_round' }, rng);
    s = splitOrStealGame.apply(s, 'p1', { type: 'choose_ball', choice: 'steal' }, rng);
    s = splitOrStealGame.apply(s, 'p2', { type: 'choose_ball', choice: 'steal' }, rng);
    const res = splitOrStealGame.result(s);
    expect(res).not.toBeNull();
    expect(res!.scores).toEqual({ p1: 50, p2: 250 });
    expect(res!.winnerIds).toEqual(['p2']);
  });

  it('hand-cricket runs toss, simultaneous throws, wicket on match, and immediate target chase win', () => {
    const rng = createSeededRng('hc-unit');
    let s = handCricketGame.setup(['p1', 'p2'], { wickets: 1, maxBalls: 20 }, rng);
    expect(handCricketGame.validate(s, 'p3', { type: 'toss_throw', fingers: 3 })).not.toBeNull();
    // 3 + 2 = 5 (odd), p1 called odd -> p1 wins toss
    s = handCricketGame.apply(s, 'p1', { type: 'toss_throw', fingers: 3, call: 'odd' }, rng);
    s = handCricketGame.apply(s, 'p2', { type: 'toss_throw', fingers: 2 }, rng);
    expect(s.phase).toBe('choose_role');
    expect(s.tossWinnerId).toBe('p1');
    expect(handCricketGame.validate(s, 'p2', { type: 'choose_role', role: 'bat' })).not.toBeNull();

    s = handCricketGame.apply(s, 'p1', { type: 'choose_role', role: 'bat' }, rng);
    expect(s.phase).toBe('play');
    expect(s.batterId).toBe('p1');

    // Ball 1: p1=6, p2=4 -> +6 runs; Ball 2: p1=5, p2=5 -> OUT (1 wicket -> innings_break)
    s = handCricketGame.apply(s, 'p1', { type: 'throw_fingers', fingers: 6 }, rng);
    s = handCricketGame.apply(s, 'p2', { type: 'throw_fingers', fingers: 4 }, rng);
    expect(s.runsByPlayer.p1).toBe(6);

    s = handCricketGame.apply(s, 'p1', { type: 'throw_fingers', fingers: 5 }, rng);
    s = handCricketGame.apply(s, 'p2', { type: 'throw_fingers', fingers: 5 }, rng);
    expect(s.phase).toBe('innings_break');
    expect(s.target).toBe(7);

    // Chase: p2 scores 6 then 2 -> 8 >= 7 wins immediately!
    s = handCricketGame.apply(s, 'p1', { type: 'start_chase' }, rng);
    s = handCricketGame.apply(s, 'p2', { type: 'throw_fingers', fingers: 6 }, rng);
    s = handCricketGame.apply(s, 'p1', { type: 'throw_fingers', fingers: 1 }, rng);
    expect(s.done).toBe(false);
    s = handCricketGame.apply(s, 'p2', { type: 'throw_fingers', fingers: 2 }, rng);
    s = handCricketGame.apply(s, 'p1', { type: 'throw_fingers', fingers: 3 }, rng);
    const res = handCricketGame.result(s);
    expect(res).not.toBeNull();
    expect(res!.winnerIds).toEqual(['p2']);
  });

  it('mafia resolves Doctor save, Detective check, Day vote, Town win, and Mafia parity win', () => {
    const rng = createSeededRng('mafia-unit');
    const players = ['p1', 'p2', 'p3', 'p4', 'p5'];
    let s = mafiaGame.setup(players, {}, rng);
    const mafia = players.find((p) => s.roles[p] === 'mafia')!;
    const doc = players.find((p) => s.roles[p] === 'doctor')!;
    const det = players.find((p) => s.roles[p] === 'detective')!;
    const villagers = players.filter((p) => s.roles[p] === 'villager');
    expect(villagers.length).toBe(2);

    // Illegal night checks
    expect(mafiaGame.validate(s, villagers[0]!, { type: 'night_action', targetId: mafia })).not.toBeNull();
    expect(mafiaGame.validate(s, mafia, { type: 'night_action', targetId: mafia })).not.toBeNull();

    // Doctor saves Mafia target -> nobody dies! Detective checks Mafia -> learns 'mafia'
    s = mafiaGame.apply(s, mafia, { type: 'night_action', targetId: villagers[0]! }, rng);
    s = mafiaGame.apply(s, doc, { type: 'night_action', targetId: villagers[0]! }, rng);
    s = mafiaGame.apply(s, det, { type: 'night_action', targetId: mafia }, rng);
    expect(s.phase).toBe('day_vote');
    expect(s.alive[villagers[0]!]).toBe(true);
    expect(s.investigations[0]?.alignment).toBe('mafia');

    // Town votes out Mafia -> Town wins!
    let townWin = s;
    for (const p of players) {
      townWin = mafiaGame.apply(townWin, p, { type: 'day_vote', targetId: mafia }, rng);
    }
    const resTown = mafiaGame.result(townWin);
    expect(resTown).not.toBeNull();
    expect(townWin.winnerSide).toBe('town');
    expect(resTown!.winnerIds).not.toContain(mafia);

    // Alternative branch from Day 1: Town mis-lynches Villager 0 -> Night 2 kills Detective -> Mafia 1 vs 2? No, 5->4->3 (1v2), Day 2 tie/skip or mis-lynch -> 1v1 Mafia parity win!
    let alt = mafiaGame.setup(players, {}, rng);
    const m2 = players.find((p) => alt.roles[p] === 'mafia')!;
    const d2 = players.find((p) => alt.roles[p] === 'doctor')!;
    const det2 = players.find((p) => alt.roles[p] === 'detective')!;
    const v2 = players.filter((p) => alt.roles[p] === 'villager');

    // N1 kills v2[0] (4 alive: m2, d2, det2, v2[1])
    alt = mafiaGame.apply(alt, m2, { type: 'night_action', targetId: v2[0]! }, rng);
    alt = mafiaGame.apply(alt, d2, { type: 'night_action', targetId: d2 }, rng);
    alt = mafiaGame.apply(alt, det2, { type: 'night_action', targetId: v2[1]! }, rng);
    expect(alt.alive[v2[0]!]).toBe(false);

    // D1 mis-lynches v2[1] (3 alive: m2, d2, det2)
    for (const p of [m2, d2, det2, v2[1]!]) {
      alt = mafiaGame.apply(alt, p, { type: 'day_vote', targetId: v2[1]! }, rng);
    }
    expect(alt.phase).toBe('night');

    // N2 kills det2 (2 alive: m2 vs d2 -> 1 >= 1 -> Mafia wins immediately!)
    alt = mafiaGame.apply(alt, m2, { type: 'night_action', targetId: det2 }, rng);
    alt = mafiaGame.apply(alt, d2, { type: 'night_action', targetId: d2 }, rng);
    alt = mafiaGame.apply(alt, det2, { type: 'night_action', targetId: m2 }, rng);
    expect(alt.done).toBe(true);
    expect(alt.winnerSide).toBe('mafia');
    expect(mafiaGame.result(alt)!.winnerIds).toEqual([m2]);
  });
});

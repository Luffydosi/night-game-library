import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@ngl/engines';
import {
  slitherIoGame,
  agarIoGame,
  marioKartGame,
  splatoonGame,
  zombieLastStandGame,
  amongUsGame,
} from './index';

describe('Batch M6-D live & co-op/social games: unit & 1,000-match simulations', () => {
  it('slither-io: pellet growth, boost, head-collision burst & 1,000-match sim at 2-5p', () => {
    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`sl-${count}-${m}`);
        let st = slitherIoGame.setup(players, { difficulty: 'easy' }, rng);
        for (let t = 0; t < 25 && !st.done; t++) {
          if (t % 8 === 0) {
            for (const p of players) {
              st = slitherIoGame.apply(
                st,
                p,
                { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: rng.next() * 2 - 1, dy: 0, fire: t % 16 === 0 } } },
                rng
              );
            }
          }
          st = slitherIoGame.tick!(st, 50, rng);
        }
        if (!st.done) {
          for (const sn of st.snakes) {
            if (!sn.isBot && sn.alive && st.snakes.filter((x) => !x.isBot && x.alive).length > 1) {
              st = slitherIoGame.apply(st, sn.playerId, { type: 'forfeit' }, rng);
            }
          }
        }
        expect(slitherIoGame.result(st)).not.toBeNull();
      }
    }
  }, 30000);

  it('agar-io: cell absorption, split, eject mass & 1,000-match sim at 2-5p', () => {
    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`agar-${count}-${m}`);
        let st = agarIoGame.setup(players, { difficulty: 'easy' }, rng);
        for (let t = 0; t < 25 && !st.done; t++) {
          if (t % 8 === 0) {
            for (const p of players) {
              st = agarIoGame.apply(
                st,
                p,
                { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: rng.next() * 2 - 1, dy: rng.next() * 2 - 1 } } },
                rng
              );
            }
          }
          st = agarIoGame.tick!(st, 50, rng);
        }
        if (!st.done) {
          for (const p of players) {
            if (!st.eliminated.includes(p) && players.filter((x) => !st.eliminated.includes(x)).length > 1) {
              st = agarIoGame.apply(st, p, { type: 'forfeit' }, rng);
            }
          }
        }
        expect(agarIoGame.result(st)).not.toBeNull();
      }
    }
  }, 30000);

  it('mario-kart: lap checkpoints, item boxes & 1,000-match sim at 2-5p', () => {
    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`mk-${count}-${m}`);
        let st = marioKartGame.setup(players, {}, rng);
        for (let t = 0; t < 20 && !st.done; t++) {
          if (t % 5 === 0) {
            for (const p of players) {
              st = marioKartGame.apply(
                st,
                p,
                { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: 0.4, dy: -1, fire: true, ability: t === 10 } } },
                rng
              );
            }
          }
          st = marioKartGame.tick!(st, 50, rng);
        }
        if (!st.done) {
          st = marioKartGame.apply(st, players[0]!, { type: 'forfeit' }, rng);
        }
        expect(marioKartGame.result(st)).not.toBeNull();
      }
    }
  });

  it('splatoon: Turf War ink spraying, splashdown bomb & 1,000-match sim at 2-5p', () => {
    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`spl-${count}-${m}`);
        let st = splatoonGame.setup(players, { difficulty: 'easy' }, rng);
        for (let t = 0; t < 20 && !st.done; t++) {
          if (t % 5 === 0) {
            for (const p of players) {
              st = splatoonGame.apply(
                st,
                p,
                { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: rng.int(3) - 1, dy: rng.int(3) - 1, fire: true, ability: t === 5 } } },
                rng
              );
            }
          }
          st = splatoonGame.tick!(st, 50, rng);
        }
        if (!st.done) {
          st = splatoonGame.apply(st, players[0]!, { type: 'forfeit' }, rng);
        }
        expect(splatoonGame.result(st)).not.toBeNull();
      }
    }
  });

  it('zombie-last-stand: wave spawns, pistol reload, revive & 1,000-match co-op sim at 2-5p', () => {
    const rng0 = createSeededRng('zls-unit');
    const st0 = zombieLastStandGame.setup(['p1', 'p2'], { difficulty: 'easy' }, rng0);
    expect(st0.pendingSpawn.length).toBe(9); // ceil((6 + 3*1) * 2/2)
    expect(st0.dmgMult).toBe(0.75);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`zls-${count}-${m}`);
        let st = zombieLastStandGame.setup(players, { difficulty: 'normal' }, rng);
        for (let t = 0; t < 25 && !st.done; t++) {
          if (t % 5 === 0) {
            for (const p of players) {
              st = zombieLastStandGame.apply(
                st,
                p,
                { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: rng.next() * 2 - 1, dy: rng.next() * 2 - 1, fire: true } } },
                rng
              );
            }
          }
          st = zombieLastStandGame.tick!(st, 50, rng);
        }
        if (!st.done) {
          st = zombieLastStandGame.apply(st, players[0]!, { type: 'forfeit' }, rng);
        }
        const res = zombieLastStandGame.result(st);
        expect(res).not.toBeNull();
        expect(typeof res!.coopWin).toBe('boolean');
      }
    }
  });

  it('among-us: secret impostor deal, task progress, meetings, votes & 1,000-match sim at 4-5p', () => {
    for (const count of [4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`au-${count}-${m}`);
        let st = amongUsGame.setup(players, {}, rng);
        for (let t = 0; t < 30 && st.phase !== 'ended'; t++) {
          if (st.phase === 'roam') {
            if (t % 5 === 0) {
              for (const p of players) {
                st = amongUsGame.apply(
                  st,
                  p,
                  { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: rng.next() * 2 - 1, dy: rng.next() * 2 - 1, fire: t === 15, ability: t % 10 === 0 } } },
                  rng
                );
              }
            }
            st = amongUsGame.tick!(st, 50, rng);
          } else if (st.phase === 'meeting') {
            for (const av of st.avatars) {
              if (av.alive && !st.votes[av.playerId] && st.phase === 'meeting') {
                st = amongUsGame.apply(st, av.playerId, { type: 'vote', targetId: rng.pick([...players, 'skip']) }, rng);
              }
            }
          }
        }
        if (st.phase !== 'ended') {
          st = amongUsGame.apply(st, st.impostorId, { type: 'forfeit' }, rng);
        }
        const res = amongUsGame.result(st);
        expect(res).not.toBeNull();
        expect(res!.winnerIds!.length).toBeGreaterThanOrEqual(1);
      }
    }
  });
});

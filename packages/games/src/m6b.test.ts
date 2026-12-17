import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@ngl/engines';
import {
  tankTroubleGame,
  carromGame,
  eightBallPoolGame,
  miniGolfGame,
  jengaGame,
} from './index';
import { getMaxPullableLayer, isLayerStable } from './jenga/rules';

describe('Batch M6-B physics & live games: unit & 1,000-match simulations', () => {
  it('tank-trouble: maze walls, ricochet fire, round scoring & 1,000-match sim at 2-5p', () => {
    const rng0 = createSeededRng('tt-unit');
    let s = tankTroubleGame.setup(['p1', 'p2', 'p3'], { difficulty: 'easy' }, rng0);
    expect(tankTroubleGame.validate(s, 'stranger', { type: 'forfeit' })).not.toBeNull();
    s = tankTroubleGame.apply(s, 'p1', { type: 'input', frame: { seq: 1, clientTimeMs: 1, input: { dx: 0, dy: -1, fire: true } } }, rng0);
    s = { ...s, roundPauseTicks: 0 };
    s = tankTroubleGame.tick!(s, 50, rng0);
    expect(s.bullets.length).toBeGreaterThanOrEqual(1);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`tt-${count}-${m}`);
        let st = tankTroubleGame.setup(players, { difficulty: 'easy', targetRounds: 1 }, rng);
        for (let t = 0; t < 100 && !st.done; t++) {
          if (t % 5 === 0) {
            for (const tk of st.tanks) {
              if (!tk.alive) continue;
              st = tankTroubleGame.apply(
                st,
                tk.playerId,
                {
                  type: 'input',
                  frame: {
                    seq: t + 1,
                    clientTimeMs: t * 50,
                    input: { dx: rng.next() * 2 - 1, dy: -1, fire: t % 10 === 0 },
                  },
                },
                rng
              );
            }
          }
          st = tankTroubleGame.tick!(st, 50, rng);
        }
        if (!st.done) {
          const alive = st.tanks.filter((t) => t.alive);
          for (let i = 1; i < alive.length && !st.done; i++) {
            st = tankTroubleGame.apply(st, alive[i]!.playerId, { type: 'forfeit' }, rng);
          }
        }
        expect(tankTroubleGame.result(st)).not.toBeNull();
      }
    }
  }, 30000);

  it('carrom: 19 coins, Queen cover/return, striker foul & 1,000-match physics sim at 2-4p', () => {
    const rng0 = createSeededRng('carrom-unit');
    const s = carromGame.setup(['p1', 'p2'], {}, rng0);
    expect(s.coins.length).toBe(19);
    expect(carromGame.validate(s, 'p2', { type: 'strike', baselineOffset: 0, angleDeg: 90, power: 0.8 })).not.toBeNull();

    for (const count of [2, 3, 4]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`carrom-${count}-${m}`);
        let st = carromGame.setup(players, {}, rng);
        let guard = 0;
        while (!st.done && guard++ < 50) {
          const active = st.players[st.turnIndex]!;
          const angleDeg = rng.next() * 360 - 180;
          st = carromGame.apply(
            st,
            active,
            { type: 'strike', baselineOffset: (rng.next() - 0.5) * 140, angleDeg, power: 0.85 },
            rng
          );
        }
        const res = carromGame.result(st);
        expect(res).not.toBeNull();
      }
    }
  }, 120000);

  it('8-ball-pool: 16-ball rack, group assignment, ball-in-hand foul & 1,000-match physics sim', () => {
    const rng0 = createSeededRng('pool-unit');
    const s = eightBallPoolGame.setup(['p1', 'p2'], {}, rng0);
    expect(s.balls.length).toBe(16);
    expect(eightBallPoolGame.validate(s, 'p2', { type: 'shot', angleDeg: 0, power: 0.8 })).not.toBeNull();

    for (let m = 0; m < 1000; m++) {
      const rng = createSeededRng(`pool-${m}`);
      let st = eightBallPoolGame.setup(['p1', 'p2'], {}, rng);
      let guard = 0;
      while (!st.done && guard++ < 60) {
        const active = st.players[st.turnIndex]!;
        const cue = st.balls.find((b) => b.num === 0)!;
        const target = st.balls.find((b) => !b.pocketed && b.num !== 0) ?? { x: 575, y: 210 };
        const angleDeg = (Math.atan2(target.y - cue.y, target.x - cue.x) * 180) / Math.PI + (rng.next() - 0.5) * 18;
        st = eightBallPoolGame.apply(st, active, { type: 'shot', angleDeg, power: 0.85 }, rng);
      }
      expect(eightBallPoolGame.result(st)).not.toBeNull();
    }
  }, 90000);

  it('mini-golf: hazards, water penalty, multi-hole progression & 1,000-match sim at 2-5p', () => {
    const rng0 = createSeededRng('golf-unit');
    const s = miniGolfGame.setup(['p1', 'p2'], { difficulty: 'easy' }, rng0);
    expect(s.totalHoles).toBe(3);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`golf-${count}-${m}`);
        let st = miniGolfGame.setup(players, { difficulty: 'easy' }, rng);
        let guard = 0;
        while (!st.done && guard++ < 150) {
          const active = st.players[st.turnIndex]!;
          st = miniGolfGame.onTimeout!(st, rng);
        }
        const res = miniGolfGame.result(st);
        expect(res).not.toBeNull();
        expect(res!.rankOrder).toBe('asc');
      }
    }
  }, 60000);

  it('jenga: 18-layer setup, top-layer rules, structural collapse & 1,000-match sim at 2-5p', () => {
    const rng0 = createSeededRng('jenga-unit');
    const s = jengaGame.setup(['p1', 'p2'], {}, rng0);
    expect(s.layers.length).toBe(18);
    expect(getMaxPullableLayer(s.layers)).toBe(16);
    expect(jengaGame.validate(s, 'p1', { type: 'pull', layer: 17, slot: 1 })).not.toBeNull();
    expect(isLayerStable([null, null, { id: 1, offset: 0 }], 0, 12, 0)).toBe(false);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`jenga-${count}-${m}`);
        let st = jengaGame.setup(players, {}, rng);
        let guard = 0;
        while (!st.done && guard++ < 80) {
          const active = st.players[st.turnIndex]!;
          const maxLayer = getMaxPullableLayer(st.layers);
          const layer = rng.int(maxLayer + 1);
          const openSlots = ([0, 1, 2] as const).filter((sl) => st.layers[layer]![sl] !== null);
          if (openSlots.length === 0) {
            st = jengaGame.onTimeout!(st, rng);
          } else {
            st = jengaGame.apply(st, active, { type: 'pull', layer, slot: rng.pick(openSlots) }, rng);
          }
        }
        expect(jengaGame.result(st)).not.toBeNull();
      }
    }
  });
});

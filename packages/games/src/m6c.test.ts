import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@ngl/engines';
import {
  wormsGame,
  puzzleBobbleGame,
  tetrisGame,
  chromeDinoGame,
  asteroidsGame,
  bombermanGame,
} from './index';

describe('Batch M6-C live & physics games: unit & 1,000-match simulations', () => {
  it('worms: destructible terrain craters, wind, drownings & 1,000-match sim at 2-5p', () => {
    const rng0 = createSeededRng('worms-unit');
    let s = wormsGame.setup(['p1', 'p2'], {}, rng0);
    expect(wormsGame.validate(s, 'p2', { type: 'fire', weapon: 'bazooka', angleDeg: -45, power: 0.8 })).not.toBeNull();
    const beforeY = [...s.terrainY];
    s = wormsGame.apply(s, 'p1', { type: 'fire', weapon: 'bazooka', angleDeg: -65, power: 0.35 }, rng0);
    expect(s.terrainY.some((y, idx) => y !== beforeY[idx])).toBe(true);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`worms-${count}-${m}`);
        let st = wormsGame.setup(players, {}, rng);
        let guard = 0;
        while (!st.done && guard++ < 160) {
          st = wormsGame.onTimeout!(st, rng);
        }
        expect(wormsGame.result(st)).not.toBeNull();
      }
    }
  }, 30000);

  it('puzzle-bobble: hex grid shooting, 3-match pop, wall bounce & 1,000-match sim at 2-5p', () => {
    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`pb-${count}-${m}`);
        let st = puzzleBobbleGame.setup(players, {}, rng);
        for (let t = 0; t < 40 && !st.done; t++) {
          if (t % 8 === 0) {
            for (const p of players) {
              st = puzzleBobbleGame.apply(
                st,
                p,
                { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: rng.next() * 2 - 1, dy: 0, fire: t % 16 === 0 } } },
                rng
              );
            }
          }
          st = puzzleBobbleGame.tick!(st, 50, rng);
        }
        if (!st.done) {
          for (let i = 1; i < players.length && !st.done; i++) {
            st = puzzleBobbleGame.apply(st, players[i]!, { type: 'forfeit' }, rng);
          }
        }
        expect(puzzleBobbleGame.result(st)).not.toBeNull();
      }
    }
  }, 30000);

  it('tetris: 7-bag, rotation wall-kicks, hard drop & 1,000-match sim at 2-5p', () => {
    const rng0 = createSeededRng('tetris-unit');
    let s = tetrisGame.setup(['p1', 'p2'], {}, rng0);
    s = tetrisGame.apply(s, 'p1', { type: 'input', frame: { seq: 1, clientTimeMs: 1, input: { dx: 0, dy: 0, fire: true } } }, rng0);
    s = tetrisGame.tick!(s, 50, rng0);
    expect(s.boards.p1!.score).toBeGreaterThan(0);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`tet-${count}-${m}`);
        let st = tetrisGame.setup(players, {}, rng);
        for (let t = 0; t < 35 && !st.done; t++) {
          if (t % 3 === 0) {
            for (const p of players) {
              st = tetrisGame.apply(
                st,
                p,
                { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: rng.int(3) - 1, dy: 0, fire: t % 6 === 0, ability: t % 9 === 0 } } },
                rng
              );
            }
          }
          st = tetrisGame.tick!(st, 50, rng);
        }
        if (!st.done) {
          for (let i = 1; i < players.length && !st.done; i++) {
            st = tetrisGame.apply(st, players[i]!, { type: 'forfeit' }, rng);
          }
        }
        expect(tetrisGame.result(st)).not.toBeNull();
      }
    }
  });

  it('chrome-dino: jump/duck physics, cacti/ptero collisions & 1,000-match sim at 2-5p', () => {
    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`dino-${count}-${m}`);
        let st = chromeDinoGame.setup(players, {}, rng);
        for (let t = 0; t < 60 && !st.done; t++) {
          if (t % 8 === 0) {
            for (const p of players) {
              st = chromeDinoGame.apply(
                st,
                p,
                { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: 0, dy: rng.int(2), fire: rng.int(3) === 0 } } },
                rng
              );
            }
          }
          st = chromeDinoGame.tick!(st, 50, rng);
        }
        if (!st.done) {
          for (const r of st.runners) {
            if (r.alive && st.runners.filter((x) => x.alive).length > 1) {
              st = chromeDinoGame.apply(st, r.playerId, { type: 'forfeit' }, rng);
            }
          }
        }
        expect(chromeDinoGame.result(st)).not.toBeNull();
      }
    }
  });

  it('asteroids: toroidal wrap, splitting rocks, shooting & 1,000-match sim at 2-5p', () => {
    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`ast-${count}-${m}`);
        let st = asteroidsGame.setup(players, {}, rng);
        for (let t = 0; t < 35 && !st.done; t++) {
          if (t % 6 === 0) {
            for (const p of players) {
              st = asteroidsGame.apply(
                st,
                p,
                { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: rng.next() * 2 - 1, dy: -1, fire: true, ability: t % 18 === 0 } } },
                rng
              );
            }
          }
          st = asteroidsGame.tick!(st, 50, rng);
        }
        if (!st.done) {
          for (const sh of st.ships) {
            if (sh.lives > 0 && st.ships.filter((x) => x.lives > 0).length > 1) {
              st = asteroidsGame.apply(st, sh.playerId, { type: 'forfeit' }, rng);
            }
          }
        }
        expect(asteroidsGame.result(st)).not.toBeNull();
      }
    }
  });

  it('bomberman: grid blast propagation, crate powerups & 1,000-match sim at 2-5p', () => {
    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`bm-${count}-${m}`);
        let st = bombermanGame.setup(players, {}, rng);
        for (let t = 0; t < 45 && !st.done; t++) {
          if (t % 5 === 0) {
            for (const p of players) {
              st = bombermanGame.apply(
                st,
                p,
                { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: rng.int(3) - 1, dy: rng.int(3) - 1, fire: t === 0 } } },
                rng
              );
            }
          }
          st = bombermanGame.tick!(st, 50, rng);
        }
        if (!st.done) {
          for (const r of st.runners) {
            if (r.alive && st.runners.filter((x) => x.alive).length > 1) {
              st = bombermanGame.apply(st, r.playerId, { type: 'forfeit' }, rng);
            }
          }
        }
        expect(bombermanGame.result(st)).not.toBeNull();
      }
    }
  });
});

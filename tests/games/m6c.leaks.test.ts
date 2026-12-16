import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import {
  wormsGame,
  puzzleBobbleGame,
  tetrisGame,
  chromeDinoGame,
  asteroidsGame,
  bombermanGame,
} from '../../packages/games/src/index';

function assertPlainJson(value: unknown, label: string) {
  const raw = JSON.stringify(value);
  expect(raw, label).toBeTypeOf('string');
  expect(JSON.parse(raw)).toEqual(value);
}

describe('Batch M6-C state serialization & view integrity checks', () => {
  it('all 6 M6-C games keep state & views strictly plain JSON-serializable', () => {
    const rng = createSeededRng('m6c-leak');
    const players = ['p1', 'p2', 'p3'];

    const w = wormsGame.apply(wormsGame.setup(players, {}, rng), 'p1', { type: 'fire', weapon: 'bazooka', angleDeg: -45, power: 0.7 }, rng);
    assertPlainJson(w, 'worms');
    expect(wormsGame.view(w, 'spec1')).toEqual(wormsGame.view(w, 'p2'));

    const pb = puzzleBobbleGame.tick!(puzzleBobbleGame.setup(players, {}, rng), 50, rng);
    assertPlainJson(pb, 'puzzle-bobble');

    const tet = tetrisGame.tick!(tetrisGame.setup(players, {}, rng), 50, rng);
    assertPlainJson(tet, 'tetris');

    const cd = chromeDinoGame.tick!(chromeDinoGame.setup(players, {}, rng), 50, rng);
    assertPlainJson(cd, 'chrome-dino');

    const ast = asteroidsGame.tick!(asteroidsGame.setup(players, {}, rng), 50, rng);
    assertPlainJson(ast, 'asteroids');

    const bm = bombermanGame.tick!(bombermanGame.setup(players, {}, rng), 50, rng);
    assertPlainJson(bm, 'bomberman');
  });
});

import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import {
  tankTroubleGame,
  carromGame,
  eightBallPoolGame,
  miniGolfGame,
  jengaGame,
} from '../../packages/games/src/index';

function assertPlainJson(value: unknown, label: string) {
  const raw = JSON.stringify(value);
  expect(raw, label).toBeTypeOf('string');
  expect(JSON.parse(raw)).toEqual(value);
}

describe('Batch M6-B state serialization & view integrity checks', () => {
  it('all 5 M6-B games preserve plain JSON-serializable state & consistent public views', () => {
    const rng = createSeededRng('m6b-leak');

    const tt = tankTroubleGame.tick!(tankTroubleGame.setup(['p1', 'p2', 'p3'], {}, rng), 50, rng);
    assertPlainJson(tt, 'tank-trouble');
    expect(tankTroubleGame.view(tt, 'spec1')).toEqual(tankTroubleGame.view(tt, 'p1'));

    let cr = carromGame.setup(['p1', 'p2', 'p3', 'p4'], {}, rng);
    cr = carromGame.apply(cr, 'p1', { type: 'strike', baselineOffset: 0, angleDeg: -90, power: 0.8 }, rng);
    assertPlainJson(cr, 'carrom');
    expect(carromGame.view(cr, 'spec1')).toEqual(carromGame.view(cr, 'p2'));

    let pool = eightBallPoolGame.setup(['p1', 'p2'], {}, rng);
    pool = eightBallPoolGame.apply(pool, 'p1', { type: 'shot', angleDeg: 0, power: 0.9 }, rng);
    assertPlainJson(pool, '8-ball-pool');
    expect(eightBallPoolGame.view(pool, 'spec1')).toEqual(eightBallPoolGame.view(pool, 'p2'));

    let golf = miniGolfGame.setup(['p1', 'p2'], {}, rng);
    golf = miniGolfGame.apply(golf, 'p1', { type: 'putt', angleDeg: 0, power: 0.6 }, rng);
    assertPlainJson(golf, 'mini-golf');
    expect(miniGolfGame.view(golf, 'spec1')).toEqual(miniGolfGame.view(golf, 'p2'));

    let jg = jengaGame.setup(['p1', 'p2'], {}, rng);
    jg = jengaGame.apply(jg, 'p1', { type: 'pull', layer: 10, slot: 1 }, rng);
    assertPlainJson(jg, 'jenga');
    expect(jengaGame.view(jg, 'spec1')).toEqual(jengaGame.view(jg, 'p2'));
  });
});

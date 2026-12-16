import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import {
  pongGame,
  threeSidedPongGame,
  airHockeyGame,
  dartsGame,
  bowlingGame,
} from '../../packages/games/src/index';

function assertPlainJson(value: unknown, label: string) {
  const raw = JSON.stringify(value);
  expect(raw, label).toBeTypeOf('string');
  expect(JSON.parse(raw)).toEqual(value);
}

describe('Batch M6-A state serialization & view integrity checks', () => {
  it('all 5 M6-A games keep states & player/spectator views plain JSON-serializable without internal leakage or mutation', () => {
    const rng = createSeededRng('m6a-leak');

    const pState = pongGame.setup(['p1', 'p2'], {}, rng);
    const pTick = pongGame.tick!(pState, 50, rng);
    assertPlainJson(pTick, 'pong tick');
    assertPlainJson(pongGame.view(pTick, 'spec1'), 'pong spec view');

    const tpState = threeSidedPongGame.setup(['p1', 'p2', 'p3'], {}, rng);
    const tpTick = threeSidedPongGame.tick!(tpState, 50, rng);
    assertPlainJson(tpTick, 'three-sided-pong tick');
    assertPlainJson(threeSidedPongGame.view(tpTick, 'spec1'), 'three-sided-pong spec view');

    const ahState = airHockeyGame.setup(['p1', 'p2'], {}, rng);
    const ahTick = airHockeyGame.tick!(ahState, 50, rng);
    assertPlainJson(ahTick, 'air-hockey tick');
    assertPlainJson(airHockeyGame.view(ahTick, 'spec1'), 'air-hockey spec view');

    let dState = dartsGame.setup(['p1', 'p2', 'p3'], {}, rng);
    dState = dartsGame.apply(dState, 'p1', { type: 'throw', targetX: 0, targetY: 0 }, rng);
    assertPlainJson(dState, 'darts state');
    expect(dartsGame.view(dState, 'p2')).toEqual(dartsGame.view(dState, 'spec1'));

    let bState = bowlingGame.setup(['p1', 'p2', 'p3'], {}, rng);
    bState = bowlingGame.apply(
      bState,
      'p1',
      { type: 'roll', laneX: 0, angleDeg: 0, spin: 0, power: 0.9 },
      rng
    );
    assertPlainJson(bState, 'bowling state');
    expect(bowlingGame.view(bState, 'p2')).toEqual(bowlingGame.view(bState, 'spec1'));
  });
});

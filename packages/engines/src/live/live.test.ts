import { describe, expect, it } from 'vitest';
import {
  advanceWaveSpawner,
  checkAabbCollision,
  checkCircleAabbCollision,
  checkCircleCollision,
  clampToArenaBounds,
  consumeNextInput,
  createInputBuffer,
  createWaveSpawner,
  LIVE_TICK_MS,
  pushPlayerInput,
  reconcileClientPrediction,
  stepFixedTicks,
} from './index';

describe('live engine', () => {
  it('runs fixed 50ms / 20Hz ticks with accumulator and maxSubsteps protection', () => {
    expect(LIVE_TICK_MS).toBe(50);

    const stepped = stepFixedTicks(
      { ticks: 0, x: 0 },
      125,
      0,
      (s, dtMs) => ({ ticks: s.ticks + 1, x: s.x + dtMs }),
      { maxSubsteps: 10 }
    );
    expect(stepped.ticksRun).toBe(2);
    expect(stepped.accumulatorMs).toBe(25);
    expect(stepped.state).toEqual({ ticks: 2, x: 100 });

    const capped = stepFixedTicks(
      { ticks: 0 },
      10_000,
      0,
      (s) => ({ ticks: s.ticks + 1 }),
      { maxSubsteps: 5 }
    );
    expect(capped.ticksRun).toBe(5);
    expect(capped.accumulatorMs).toBeLessThan(LIVE_TICK_MS);
  });

  it('orders player inputs by sequence, rejects stale seqs, and reconciles predictions', () => {
    let buf = createInputBuffer(['p1'], 4);
    buf = pushPlayerInput(buf, 'p1', {
      seq: 2,
      clientTimeMs: 100,
      input: { dx: 1, dy: 0 },
    });
    buf = pushPlayerInput(buf, 'p1', {
      seq: 1,
      clientTimeMs: 50,
      input: { dx: 0.5, dy: 0 },
    });

    const first = consumeNextInput(buf, 'p1');
    expect(first.frame?.seq).toBe(1);
    buf = first.buffer;

    // Stale seq 1 should be ignored after ack
    buf = pushPlayerInput(buf, 'p1', {
      seq: 1,
      clientTimeMs: 50,
      input: { dx: -1, dy: 0 },
    });
    expect(buf.queuesByPlayer.p1).toHaveLength(1);

    const reconciled = reconcileClientPrediction(
      { x: 10 },
      2,
      [
        { seq: 1, clientTimeMs: 50, input: { dx: 5, dy: 0 } },
        { seq: 2, clientTimeMs: 100, input: { dx: 5, dy: 0 } },
        { seq: 3, clientTimeMs: 150, input: { dx: 2, dy: 0 } },
        { seq: 4, clientTimeMs: 200, input: { dx: 3, dy: 0 } },
      ],
      (s, frame) => ({ x: s.x + frame.input.dx })
    );
    expect(reconciled.state).toEqual({ x: 15 });
    expect(reconciled.remainingInputs.map((f) => f.seq)).toEqual([3, 4]);
  });

  it('provides AABB/circle collisions, arena clamping, and wave spawning', () => {
    expect(
      checkAabbCollision(
        { x: 0, y: 0, width: 10, height: 10 },
        { x: 9, y: 9, width: 10, height: 10 }
      )
    ).toBe(true);
    expect(
      checkCircleCollision(
        { x: 0, y: 0, radius: 5 },
        { x: 8, y: 0, radius: 4 }
      )
    ).toBe(true);
    expect(
      checkCircleAabbCollision(
        { x: 15, y: 5, radius: 6 },
        { x: 0, y: 0, width: 10, height: 10 }
      )
    ).toBe(true);
    expect(clampToArenaBounds(-10, 500, 12, 100, 100)).toEqual({ x: 12, y: 88 });

    let spawner = createWaveSpawner({ baseCount: 2, countGrowth: 2, intervalMs: 100 });
    const s1 = advanceWaveSpawner(spawner, 50, 0);
    expect(s1.shouldSpawn).toBe(true);
    spawner = s1.state;
    const s2 = advanceWaveSpawner(spawner, 100, 1);
    expect(s2.shouldSpawn).toBe(true);
    spawner = s2.state;
    expect(spawner.remainingToSpawn).toBe(0);

    const nextWave = advanceWaveSpawner(spawner, 50, 0);
    expect(nextWave.state.wave).toBe(2);
    expect(nextWave.state.remainingToSpawn).toBe(4);
  });
});

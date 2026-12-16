import { describe, expect, it } from 'vitest';
import {
  applyImpulse,
  createPhysicsWorld,
  isWorldSettled,
  launchProjectile,
  PHYSICS_FIXED_DT_MS,
  stepPhysicsWorld,
  stepWithMatter,
} from './index';

function assertPlainJson(value: unknown): void {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number') {
    expect(Number.isFinite(value)).toBe(true);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) assertPlainJson(item);
    return;
  }
  expect(typeof value).toBe('object');
  const proto = Object.getPrototypeOf(value);
  expect(proto === Object.prototype || proto === null).toBe(true);
  for (const v of Object.values(value as Record<string, unknown>)) {
    assertPlainJson(v);
  }
  expect(() => JSON.parse(JSON.stringify(value))).not.toThrow();
}

describe('physics engine', () => {
  it('maintains strictly JSON-serializable state and bounces cleanly off arena walls', () => {
    let world = createPhysicsWorld({
      width: 400,
      height: 300,
      wallRestitution: 1,
      bodies: [
        {
          id: 'striker',
          shape: 'circle',
          x: 380,
          y: 150,
          vx: 300,
          vy: 0,
          angle: 0,
          angularVelocity: 0,
          radius: 15,
          mass: 1,
          restitution: 1,
          friction: 0,
          linearDamping: 0,
          isStatic: false,
        },
      ],
    });

    expect(world.dtMs).toBe(PHYSICS_FIXED_DT_MS);
    assertPlainJson(world);

    world = stepPhysicsWorld(world, 15);
    assertPlainJson(world);

    const striker = world.bodies[0]!;
    expect(striker.x).toBeLessThanOrEqual(400 - 15);
    expect(striker.vx).toBeLessThan(0);
    expect(world.events.some((e) => e.type === 'wall_hit' && e.bodyId === 'striker')).toBe(true);
  });

  it('handles circle-circle collisions, pockets, ballistic launches, and settling', () => {
    let world = createPhysicsWorld({
      width: 600,
      height: 400,
      pockets: [{ id: 'top-right', x: 580, y: 200, radius: 25 }],
      bodies: [
        {
          id: 'cue',
          shape: 'circle',
          x: 100,
          y: 200,
          vx: 0,
          vy: 0,
          angle: 0,
          angularVelocity: 0,
          radius: 12,
          mass: 1,
          restitution: 0.95,
          friction: 0.2,
          linearDamping: 0.2,
          isStatic: false,
        },
        {
          id: 'target',
          shape: 'circle',
          x: 200,
          y: 200,
          vx: 0,
          vy: 0,
          angle: 0,
          angularVelocity: 0,
          radius: 12,
          mass: 1,
          restitution: 0.95,
          friction: 0.2,
          linearDamping: 0.2,
          isStatic: false,
        },
      ],
    });

    expect(isWorldSettled(world)).toBe(true);
    world = launchProjectile(world, 'cue', 600, 0);
    expect(isWorldSettled(world)).toBe(false);

    world = stepPhysicsWorld(world, 120);
    assertPlainJson(world);
    const target = world.bodies.find((b) => b.id === 'target')!;
    expect(target.x).toBeGreaterThan(200);
    expect(target.pocketed).toBe(true);
  });

  it('supports ephemeral matter-js stepping while returning plain JSON state', () => {
    let world = createPhysicsWorld({
      width: 500,
      height: 500,
      gravity: { x: 0, y: 400 },
      bodies: [
        {
          id: 'crate',
          shape: 'box',
          x: 250,
          y: 50,
          vx: 0,
          vy: 0,
          angle: 0,
          angularVelocity: 0,
          width: 40,
          height: 40,
          mass: 2,
          restitution: 0.5,
          friction: 0.1,
          linearDamping: 0.05,
          isStatic: false,
        },
      ],
    });

    world = applyImpulse(world, 'crate', 100, 0);
    world = stepWithMatter(world, 20);
    assertPlainJson(world);

    expect(world.tickCount).toBe(20);
    expect(world.bodies[0]!.y).toBeGreaterThan(50);
    expect(world.bodies[0]!.x).toBeGreaterThan(250);
  });
});

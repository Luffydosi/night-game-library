import Matter from 'matter-js';

export const PHYSICS_FIXED_DT_MS = 1000 / 60;

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface PhysicsBody {
  readonly id: string;
  readonly shape: 'circle' | 'box';
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly angle: number;
  readonly angularVelocity: number;
  readonly radius?: number;
  readonly width?: number;
  readonly height?: number;
  readonly mass: number;
  readonly restitution: number;
  readonly friction: number;
  readonly linearDamping: number;
  readonly isStatic: boolean;
  readonly kind?: string;
  readonly ownerId?: string;
  readonly pocketed?: boolean;
}

export interface PhysicsWall {
  readonly id: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly restitution?: number;
}

export interface PhysicsPocket {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export interface PhysicsEvent {
  readonly type: 'pocket' | 'wall_hit' | 'body_hit';
  readonly tick: number;
  readonly bodyId: string;
  readonly otherId?: string;
}

export interface PhysicsWorldState {
  readonly width: number;
  readonly height: number;
  readonly gravity: Vec2;
  readonly wind: Vec2;
  readonly dtMs: number;
  readonly tickCount: number;
  readonly wallRestitution: number;
  readonly encloseBounds: boolean;
  readonly bodies: readonly PhysicsBody[];
  readonly walls: readonly PhysicsWall[];
  readonly pockets: readonly PhysicsPocket[];
  readonly events: readonly PhysicsEvent[];
}

export interface CreatePhysicsWorldOptions {
  readonly width?: number;
  readonly height?: number;
  readonly gravity?: Vec2;
  readonly wind?: Vec2;
  readonly dtMs?: number;
  readonly wallRestitution?: number;
  readonly encloseBounds?: boolean;
  readonly bodies?: readonly PhysicsBody[];
  readonly walls?: readonly PhysicsWall[];
  readonly pockets?: readonly PhysicsPocket[];
}

export function createPhysicsWorld(
  options: CreatePhysicsWorldOptions = {}
): PhysicsWorldState {
  return {
    width: options.width ?? 800,
    height: options.height ?? 600,
    gravity: options.gravity ?? { x: 0, y: 0 },
    wind: options.wind ?? { x: 0, y: 0 },
    dtMs: options.dtMs ?? PHYSICS_FIXED_DT_MS,
    tickCount: 0,
    wallRestitution: options.wallRestitution ?? 0.9,
    encloseBounds: options.encloseBounds ?? true,
    bodies: (options.bodies ?? []).map((b) => ({ ...b })),
    walls: (options.walls ?? []).map((w) => ({ ...w })),
    pockets: (options.pockets ?? []).map((p) => ({ ...p })),
    events: [],
  };
}

interface MutableBody {
  id: string;
  shape: 'circle' | 'box';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  angularVelocity: number;
  radius?: number;
  width?: number;
  height?: number;
  mass: number;
  restitution: number;
  friction: number;
  linearDamping: number;
  isStatic: boolean;
  kind?: string;
  ownerId?: string;
  pocketed?: boolean;
}

function bodyHalfExtents(body: MutableBody): { hw: number; hh: number; r: number } {
  if (body.shape === 'circle') {
    const r = body.radius ?? 10;
    return { hw: r, hh: r, r };
  }
  const hw = (body.width ?? 20) / 2;
  const hh = (body.height ?? 20) / 2;
  return { hw, hh, r: Math.hypot(hw, hh) };
}

function closestPointOnSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { cx: number; cy: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return { cx: x1, cy: y1 };
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return { cx: x1 + t * dx, cy: y1 + t * dy };
}

/**
 * Pure deterministic fixed-step 2D rigid-body & ballistic integrator.
 * All state values remain plain JSON-serializable objects (zero class instances).
 */
export function stepPhysicsWorld(
  world: PhysicsWorldState,
  steps = 1
): PhysicsWorldState {
  if (!Number.isInteger(steps) || steps < 0) {
    throw new RangeError(`steps must be a non-negative integer, got ${steps}`);
  }
  if (steps === 0) return world;

  const dtSec = world.dtMs / 1000;
  const bodies: MutableBody[] = world.bodies.map((b) => ({ ...b }));
  const events: PhysicsEvent[] = [];
  let tickCount = world.tickCount;

  for (let step = 0; step < steps; step++) {
    tickCount++;

    // 1. Integrate forces, velocities, damping, and positions
    for (const b of bodies) {
      if (b.isStatic || b.pocketed) continue;

      const invMass = b.mass > 0 ? 1 / b.mass : 1;
      b.vx += (world.gravity.x + world.wind.x * invMass) * dtSec;
      b.vy += (world.gravity.y + world.wind.y * invMass) * dtSec;

      const dampingFactor = Math.max(0, 1 - b.linearDamping * dtSec);
      const frictionFactor = Math.max(0, 1 - b.friction * dtSec);
      const factor = dampingFactor * frictionFactor;
      b.vx *= factor;
      b.vy *= factor;

      b.x += b.vx * dtSec;
      b.y += b.vy * dtSec;
      b.angle += b.angularVelocity * dtSec;
    }

    // 2. Check pockets first for circles/projectiles
    for (const b of bodies) {
      if (b.isStatic || b.pocketed) continue;
      for (const pocket of world.pockets) {
        const dist = Math.hypot(b.x - pocket.x, b.y - pocket.y);
        if (dist <= pocket.radius) {
          b.pocketed = true;
          b.vx = 0;
          b.vy = 0;
          b.angularVelocity = 0;
          events.push({
            type: 'pocket',
            tick: tickCount,
            bodyId: b.id,
            otherId: pocket.id,
          });
          break;
        }
      }
    }

    // 3. World boundary collisions
    if (world.encloseBounds) {
      for (const b of bodies) {
        if (b.isStatic || b.pocketed) continue;
        const { hw, hh } = bodyHalfExtents(b);
        const e = Math.min(b.restitution, world.wallRestitution);
        let hitWall = false;

        if (b.x - hw < 0) {
          b.x = hw;
          if (b.vx < 0) b.vx = -b.vx * e;
          hitWall = true;
        } else if (b.x + hw > world.width) {
          b.x = world.width - hw;
          if (b.vx > 0) b.vx = -b.vx * e;
          hitWall = true;
        }

        if (b.y - hh < 0) {
          b.y = hh;
          if (b.vy < 0) b.vy = -b.vy * e;
          hitWall = true;
        } else if (b.y + hh > world.height) {
          b.y = world.height - hh;
          if (b.vy > 0) b.vy = -b.vy * e;
          hitWall = true;
        }

        if (hitWall) {
          events.push({ type: 'wall_hit', tick: tickCount, bodyId: b.id });
        }
      }
    }

    // 4. Custom segment wall collisions
    for (const b of bodies) {
      if (b.isStatic || b.pocketed) continue;
      const radius = b.shape === 'circle' ? (b.radius ?? 10) : Math.min((b.width ?? 20) / 2, (b.height ?? 20) / 2);

      for (const wall of world.walls) {
        const { cx, cy } = closestPointOnSegment(
          b.x,
          b.y,
          wall.x1,
          wall.y1,
          wall.x2,
          wall.y2
        );
        const dx = b.x - cx;
        const dy = b.y - cy;
        const dist = Math.hypot(dx, dy);

        if (dist < radius && dist > 1e-9) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = radius - dist;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) {
            const e = Math.min(b.restitution, wall.restitution ?? world.wallRestitution);
            b.vx -= (1 + e) * vn * nx;
            b.vy -= (1 + e) * vn * ny;
            events.push({
              type: 'wall_hit',
              tick: tickCount,
              bodyId: b.id,
              otherId: wall.id,
            });
          }
        }
      }
    }

    // 5. Pairwise body-body collisions
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i]!;
      if (a.pocketed) continue;
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j]!;
        if (b.pocketed) continue;
        if (a.isStatic && b.isStatic) continue;

        if (a.shape === 'circle' && b.shape === 'circle') {
          const ra = a.radius ?? 10;
          const rb = b.radius ?? 10;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = ra + rb;
          const dist = Math.hypot(dx, dy);

          if (dist < minDist) {
            const nx = dist > 1e-9 ? dx / dist : 1;
            const ny = dist > 1e-9 ? dy / dist : 0;
            const overlap = minDist - dist;

            const invMassA = a.isStatic || a.mass <= 0 ? 0 : 1 / a.mass;
            const invMassB = b.isStatic || b.mass <= 0 ? 0 : 1 / b.mass;
            const invMassSum = invMassA + invMassB;
            if (invMassSum === 0) continue;

            // Positional correction
            a.x -= nx * overlap * (invMassA / invMassSum);
            a.y -= ny * overlap * (invMassA / invMassSum);
            b.x += nx * overlap * (invMassB / invMassSum);
            b.y += ny * overlap * (invMassB / invMassSum);

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const e = Math.min(a.restitution, b.restitution);
              const jImpulse = (-(1 + e) * velAlongNormal) / invMassSum;
              a.vx -= jImpulse * invMassA * nx;
              a.vy -= jImpulse * invMassA * ny;
              b.vx += jImpulse * invMassB * nx;
              b.vy += jImpulse * invMassB * ny;
              events.push({
                type: 'body_hit',
                tick: tickCount,
                bodyId: a.id,
                otherId: b.id,
              });
            }
          }
        } else {
          // AABB fallback for box-box or circle-box pairs
          const ea = bodyHalfExtents(a);
          const eb = bodyHalfExtents(b);
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const ox = ea.hw + eb.hw - Math.abs(dx);
          const oy = ea.hh + eb.hh - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            const invMassA = a.isStatic || a.mass <= 0 ? 0 : 1 / a.mass;
            const invMassB = b.isStatic || b.mass <= 0 ? 0 : 1 / b.mass;
            const invMassSum = invMassA + invMassB;
            if (invMassSum === 0) continue;

            let nx = 0;
            let ny = 0;
            let overlap = 0;
            if (ox < oy) {
              nx = dx < 0 ? -1 : 1;
              overlap = ox;
            } else {
              ny = dy < 0 ? -1 : 1;
              overlap = oy;
            }

            a.x -= nx * overlap * (invMassA / invMassSum);
            a.y -= ny * overlap * (invMassA / invMassSum);
            b.x += nx * overlap * (invMassB / invMassSum);
            b.y += ny * overlap * (invMassB / invMassSum);

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const e = Math.min(a.restitution, b.restitution);
              const jImpulse = (-(1 + e) * velAlongNormal) / invMassSum;
              a.vx -= jImpulse * invMassA * nx;
              a.vy -= jImpulse * invMassA * ny;
              b.vx += jImpulse * invMassB * nx;
              b.vy += jImpulse * invMassB * ny;
              events.push({
                type: 'body_hit',
                tick: tickCount,
                bodyId: a.id,
                otherId: b.id,
              });
            }
          }
        }
      }
    }
  }

  return {
    ...world,
    tickCount,
    bodies: bodies.map((b) => ({ ...b })),
    events,
  };
}

export function applyImpulse(
  world: PhysicsWorldState,
  bodyId: string,
  ix: number,
  iy: number
): PhysicsWorldState {
  return {
    ...world,
    bodies: world.bodies.map((b) => {
      if (b.id !== bodyId || b.isStatic || b.pocketed) return b;
      const invMass = b.mass > 0 ? 1 / b.mass : 1;
      return {
        ...b,
        vx: b.vx + ix * invMass,
        vy: b.vy + iy * invMass,
      };
    }),
  };
}

export function launchProjectile(
  world: PhysicsWorldState,
  bodyId: string,
  speed: number,
  angleRad: number
): PhysicsWorldState {
  const vx = Math.cos(angleRad) * speed;
  const vy = Math.sin(angleRad) * speed;
  return {
    ...world,
    bodies: world.bodies.map((b) =>
      b.id === bodyId ? { ...b, vx, vy, pocketed: false } : b
    ),
  };
}

export function isWorldSettled(
  world: PhysicsWorldState,
  speedThreshold = 1.0
): boolean {
  for (const b of world.bodies) {
    if (b.isStatic || b.pocketed) continue;
    if (Math.hypot(b.vx, b.vy) > speedThreshold) {
      return false;
    }
  }
  return true;
}

/**
 * Ephemeral `matter-js` rigid-body solver bridge:
 * Instantiates a transient Matter.Engine from JSON state, steps `steps` ticks,
 * and serializes positions/velocities/angles back to plain JSON `PhysicsWorldState`
 * so `Game` state never retains class instances or circular references.
 */
export function stepWithMatter(
  world: PhysicsWorldState,
  steps = 1
): PhysicsWorldState {
  if (!Number.isInteger(steps) || steps < 0) {
    throw new RangeError(`steps must be a non-negative integer, got ${steps}`);
  }
  if (steps === 0) return world;

  const engine = Matter.Engine.create({
    gravity: {
      x: world.gravity.x / 1000,
      y: world.gravity.y / 1000,
      scale: 1,
    },
  });

  const matterById = new Map<string, Matter.Body>();
  const allBodies: Matter.Body[] = [];

  for (const b of world.bodies) {
    if (b.pocketed) continue;
    const opts: Matter.IChamferableBodyDefinition = {
      isStatic: b.isStatic,
      restitution: b.restitution,
      friction: b.friction,
      frictionAir: b.linearDamping * 0.01,
      angle: b.angle,
    };

    const body =
      b.shape === 'circle'
        ? Matter.Bodies.circle(b.x, b.y, b.radius ?? 10, opts)
        : Matter.Bodies.rectangle(b.x, b.y, b.width ?? 20, b.height ?? 20, opts);

    if (!b.isStatic) {
      Matter.Body.setMass(body, Math.max(0.001, b.mass));
      const dtSec = world.dtMs / 1000;
      Matter.Body.setVelocity(body, {
        x: b.vx * dtSec,
        y: b.vy * dtSec,
      });
      Matter.Body.setAngularVelocity(body, b.angularVelocity * dtSec);
    }

    matterById.set(b.id, body);
    allBodies.push(body);
  }

  if (world.encloseBounds) {
    const t = 40;
    const wOpts: Matter.IChamferableBodyDefinition = {
      isStatic: true,
      restitution: world.wallRestitution,
      friction: 0,
    };
    allBodies.push(
      Matter.Bodies.rectangle(world.width / 2, -t / 2, world.width + t * 2, t, wOpts),
      Matter.Bodies.rectangle(
        world.width / 2,
        world.height + t / 2,
        world.width + t * 2,
        t,
        wOpts
      ),
      Matter.Bodies.rectangle(-t / 2, world.height / 2, t, world.height + t * 2, wOpts),
      Matter.Bodies.rectangle(
        world.width + t / 2,
        world.height / 2,
        t,
        world.height + t * 2,
        wOpts
      )
    );
  }

  Matter.Composite.add(engine.world, allBodies);

  for (let i = 0; i < steps; i++) {
    Matter.Engine.update(engine, world.dtMs);
  }

  const dtSec = world.dtMs / 1000;
  const invDt = dtSec > 0 ? 1 / dtSec : 60;
  const updatedBodies: PhysicsBody[] = world.bodies.map((orig) => {
    const mb = matterById.get(orig.id);
    if (!mb) return { ...orig };
    return {
      ...orig,
      x: mb.position.x,
      y: mb.position.y,
      vx: orig.isStatic ? 0 : mb.velocity.x * invDt,
      vy: orig.isStatic ? 0 : mb.velocity.y * invDt,
      angle: mb.angle,
      angularVelocity: orig.isStatic ? 0 : mb.angularVelocity * invDt,
    };
  });

  Matter.World.clear(engine.world, false);
  Matter.Engine.clear(engine);

  return {
    ...world,
    tickCount: world.tickCount + steps,
    bodies: updatedBodies,
    events: [],
  };
}

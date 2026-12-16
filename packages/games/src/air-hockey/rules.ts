import {
  createPhysicsWorld,
  stepPhysicsWorld,
  type Game,
  type GameResult,
  type LiveInputFrame,
  type PhysicsBody,
  type PhysicsWall,
  type PhysicsWorldState,
  type Rng,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const AH_WIDTH = 800;
export const AH_HEIGHT = 480;
export const AH_MALLET_R = 28;
export const AH_PUCK_R = 16;
export const AH_GOAL_HALF_H = 78;
export const AH_GOAL_TOP = AH_HEIGHT / 2 - AH_GOAL_HALF_H;
export const AH_GOAL_BOTTOM = AH_HEIGHT / 2 + AH_GOAL_HALF_H;
export const AH_TARGET_GOALS = 5;

const RINK_WALLS: readonly PhysicsWall[] = [
  { id: 'top', x1: 0, y1: 0, x2: AH_WIDTH, y2: 0, restitution: 0.94 },
  { id: 'bottom', x1: 0, y1: AH_HEIGHT, x2: AH_WIDTH, y2: AH_HEIGHT, restitution: 0.94 },
  // Left end wall segments above & below goal mouth
  { id: 'left-top', x1: 0, y1: 0, x2: 0, y2: AH_GOAL_TOP, restitution: 0.94 },
  { id: 'left-bottom', x1: 0, y1: AH_GOAL_BOTTOM, x2: 0, y2: AH_HEIGHT, restitution: 0.94 },
  // Right end wall segments above & below goal mouth
  { id: 'right-top', x1: AH_WIDTH, y1: 0, x2: AH_WIDTH, y2: AH_GOAL_TOP, restitution: 0.94 },
  { id: 'right-bottom', x1: AH_WIDTH, y1: AH_GOAL_BOTTOM, x2: AH_WIDTH, y2: AH_HEIGHT, restitution: 0.94 },
];

export interface AirHockeyInput {
  readonly dx: number;
  readonly dy: number;
  readonly aimX?: number | null;
  readonly aimY?: number | null;
}

export interface AirHockeyState {
  readonly players: string[];
  readonly world: PhysicsWorldState;
  readonly inputs: Record<string, AirHockeyInput>;
  readonly scores: Record<string, number>;
  readonly targetGoals: number;
  readonly stallTicks: number;
  readonly faceoffTicksRemaining: number;
  readonly tickCount: number;
  readonly winnerId: string | null;
  readonly done: boolean;
  readonly lastEvent: string | null;
}

export type AirHockeyMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'forfeit' };

function createInitialBodies(p0: string, p1: string, puckVx: number, puckVy: number): PhysicsBody[] {
  return [
    {
      id: `mallet-${p0}`,
      shape: 'circle',
      x: 110,
      y: AH_HEIGHT / 2,
      vx: 0,
      vy: 0,
      angle: 0,
      angularVelocity: 0,
      radius: AH_MALLET_R,
      mass: 6,
      restitution: 0.92,
      friction: 0,
      linearDamping: 0,
      isStatic: false,
      kind: 'mallet',
      ownerId: p0,
    },
    {
      id: `mallet-${p1}`,
      shape: 'circle',
      x: AH_WIDTH - 110,
      y: AH_HEIGHT / 2,
      vx: 0,
      vy: 0,
      angle: 0,
      angularVelocity: 0,
      radius: AH_MALLET_R,
      mass: 6,
      restitution: 0.92,
      friction: 0,
      linearDamping: 0,
      isStatic: false,
      kind: 'mallet',
      ownerId: p1,
    },
    {
      id: 'puck',
      shape: 'circle',
      x: AH_WIDTH / 2,
      y: AH_HEIGHT / 2,
      vx: puckVx,
      vy: puckVy,
      angle: 0,
      angularVelocity: 0,
      radius: AH_PUCK_R,
      mass: 1,
      restitution: 0.96,
      friction: 0.08,
      linearDamping: 0.08,
      isStatic: false,
      kind: 'puck',
    },
  ];
}

export const airHockeyGame: Game<AirHockeyState, AirHockeyMove, { difficulty?: string; targetGoals?: number }> = {
  setup(players, settings, rng) {
    const p0 = players[0]!;
    const p1 = players[1]!;
    const targetGoals =
      typeof settings?.targetGoals === 'number' && settings.targetGoals >= 1
        ? Math.min(9, Math.floor(settings.targetGoals))
        : settings?.difficulty === 'easy'
          ? 3
          : AH_TARGET_GOALS;
    const serveDir = rng.int(2) === 0 ? -1 : 1;
    const puckVy = (rng.next() - 0.5) * 180;
    const world = createPhysicsWorld({
      width: AH_WIDTH,
      height: AH_HEIGHT,
      dtMs: 1000 / 40,
      encloseBounds: false,
      wallRestitution: 0.94,
      walls: RINK_WALLS,
      bodies: createInitialBodies(p0, p1, serveDir * 210, puckVy),
    });
    return {
      players: [p0, p1],
      world,
      inputs: {
        [p0]: { dx: 0, dy: 0, aimX: null, aimY: null },
        [p1]: { dx: 0, dy: 0, aimX: null, aimY: null },
      },
      scores: { [p0]: 0, [p1]: 0 },
      targetGoals,
      stallTicks: 0,
      faceoffTicksRemaining: 5,
      tickCount: 0,
      winnerId: null,
      done: false,
      lastEvent: 'Faceoff! First to ' + targetGoals + ' wins.',
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match already ended';
    if (!state.players.includes(player)) return 'Not seated in Air Hockey';
    if (move.type === 'forfeit') return null;
    if (move.type !== 'input' || !move.frame || typeof move.frame.input !== 'object') {
      return 'Invalid live input';
    }
    return null;
  },

  apply(state, player, move) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const winnerId = state.players.find((p) => p !== player) ?? state.players[0]!;
      return { ...state, winnerId, done: true, lastEvent: 'Opponent conceded.' };
    }
    const raw = move.frame.input;
    const dx = Number.isFinite(raw.dx) ? Math.max(-1, Math.min(1, raw.dx)) : 0;
    const dy = Number.isFinite(raw.dy) ? Math.max(-1, Math.min(1, raw.dy)) : 0;
    const aimX =
      typeof raw.aimX === 'number' && Number.isFinite(raw.aimX)
        ? Math.max(0, Math.min(1, raw.aimX))
        : null;
    const aimY =
      typeof raw.aimY === 'number' && Number.isFinite(raw.aimY)
        ? Math.max(0, Math.min(1, raw.aimY))
        : null;
    return {
      ...state,
      inputs: { ...state.inputs, [player]: { dx, dy, aimX, aimY } },
    };
  },

  tick(state, _dtMs, rng) {
    if (state.done) return state;
    const [p0, p1] = state.players as [string, string];
    const maxSpeed = 480;

    // Update mallet velocities from player input & clamp each mallet cleanly to its own half
    const preparedBodies = state.world.bodies.map((b) => {
      if (b.kind !== 'mallet' || !b.ownerId) return b;
      const isLeft = b.ownerId === p0;
      const minX = isLeft ? AH_MALLET_R + 4 : AH_WIDTH / 2 + AH_MALLET_R + 2;
      const maxX = isLeft ? AH_WIDTH / 2 - AH_MALLET_R - 2 : AH_WIDTH - AH_MALLET_R - 4;
      const minY = AH_MALLET_R + 4;
      const maxY = AH_HEIGHT - AH_MALLET_R - 4;

      const clampedX = Math.max(minX, Math.min(maxX, b.x));
      const clampedY = Math.max(minY, Math.min(maxY, b.y));
      const inp = state.inputs[b.ownerId];
      let vx = (inp?.dx ?? 0) * maxSpeed;
      let vy = (inp?.dy ?? 0) * maxSpeed;
      if (inp?.aimX !== null && inp?.aimX !== undefined && inp?.aimY !== null && inp?.aimY !== undefined) {
        const tx = Math.max(minX, Math.min(maxX, inp.aimX * AH_WIDTH));
        const ty = Math.max(minY, Math.min(maxY, inp.aimY * AH_HEIGHT));
        const ddx = tx - clampedX;
        const ddy = ty - clampedY;
        const dist = Math.hypot(ddx, ddy);
        if (dist > 2) {
          const speed = Math.min(maxSpeed * 1.25, dist * 16);
          vx = (ddx / dist) * speed;
          vy = (ddy / dist) * speed;
        } else {
          vx = 0;
          vy = 0;
        }
      }
      return { ...b, x: clampedX, y: clampedY, vx, vy };
    });

    if (state.faceoffTicksRemaining > 0) {
      return {
        ...state,
        world: { ...state.world, bodies: preparedBodies },
        faceoffTicksRemaining: state.faceoffTicksRemaining - 1,
        tickCount: state.tickCount + 1,
      };
    }

    // 2 substeps at dtMs = 25ms (1/40s) covers one 50ms server tick smoothly
    const nextWorld = stepPhysicsWorld({ ...state.world, bodies: preparedBodies }, 2);

    // Clamp mallets back into halves after impulse resolution & cap puck speed
    const postBodies = nextWorld.bodies.map((b) => {
      if (b.kind === 'mallet' && b.ownerId) {
        const isLeft = b.ownerId === p0;
        const minX = isLeft ? AH_MALLET_R + 4 : AH_WIDTH / 2 + AH_MALLET_R + 2;
        const maxX = isLeft ? AH_WIDTH / 2 - AH_MALLET_R - 2 : AH_WIDTH - AH_MALLET_R - 4;
        const minY = AH_MALLET_R + 4;
        const maxY = AH_HEIGHT - AH_MALLET_R - 4;
        return {
          ...b,
          x: Math.max(minX, Math.min(maxX, b.x)),
          y: Math.max(minY, Math.min(maxY, b.y)),
          vx: 0,
          vy: 0,
        };
      }
      if (b.kind === 'puck') {
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 780) {
          return { ...b, vx: (b.vx / spd) * 780, vy: (b.vy / spd) * 780 };
        }
      }
      return b;
    });

    const puck = postBodies.find((b) => b.id === 'puck')!;

    // Goal detection when puck passes left or right baseline inside goal mouth
    if (puck.x < -AH_PUCK_R * 0.4) {
      const nextScore = (state.scores[p1] ?? 0) + 1;
      const scores = { ...state.scores, [p1]: nextScore };
      const done = nextScore >= state.targetGoals;
      const resetWorld = createPhysicsWorld({
        ...nextWorld,
        bodies: createInitialBodies(p0, p1, 200, (rng.next() - 0.5) * 160),
      });
      return {
        ...state,
        world: resetWorld,
        scores,
        stallTicks: 0,
        faceoffTicksRemaining: done ? 0 : 8,
        tickCount: state.tickCount + 1,
        winnerId: done ? p1 : null,
        done,
        lastEvent: 'Right scored a goal!',
      };
    }

    if (puck.x > AH_WIDTH + AH_PUCK_R * 0.4) {
      const nextScore = (state.scores[p0] ?? 0) + 1;
      const scores = { ...state.scores, [p0]: nextScore };
      const done = nextScore >= state.targetGoals;
      const resetWorld = createPhysicsWorld({
        ...nextWorld,
        bodies: createInitialBodies(p0, p1, -200, (rng.next() - 0.5) * 160),
      });
      return {
        ...state,
        world: resetWorld,
        scores,
        stallTicks: 0,
        faceoffTicksRemaining: done ? 0 : 8,
        tickCount: state.tickCount + 1,
        winnerId: done ? p0 : null,
        done,
        lastEvent: 'Left scored a goal!',
      };
    }

    // Bounce off corners if puck drifted past end line outside goal mouth
    let finalBodies = postBodies;
    if ((puck.x < AH_PUCK_R || puck.x > AH_WIDTH - AH_PUCK_R) && (puck.y < AH_GOAL_TOP || puck.y > AH_GOAL_BOTTOM)) {
      const clampedX = Math.max(AH_PUCK_R, Math.min(AH_WIDTH - AH_PUCK_R, puck.x));
      finalBodies = postBodies.map((b) =>
        b.id === 'puck' ? { ...b, x: clampedX, vx: -b.vx * 0.94 } : b
      );
    }

    const puckSpeed = Math.hypot(puck.vx, puck.vy);
    const stallTicks = puckSpeed < 18 ? state.stallTicks + 1 : 0;
    if (stallTicks >= 60) {
      finalBodies = finalBodies.map((b) =>
        b.id === 'puck'
          ? {
              ...b,
              x: AH_WIDTH / 2,
              y: AH_HEIGHT / 2,
              vx: (rng.int(2) === 0 ? -1 : 1) * 210,
              vy: (rng.next() - 0.5) * 160,
            }
          : b
      );
    }

    return {
      ...state,
      world: { ...nextWorld, bodies: finalBodies },
      stallTicks: stallTicks >= 60 ? 0 : stallTicks,
      tickCount: state.tickCount + 1,
      lastEvent: stallTicks >= 60 ? 'Center faceoff drop' : null,
    };
  },

  view(state) {
    return state;
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    return buildScoreResult(
      state.players,
      state.scores,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

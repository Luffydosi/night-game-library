import {
  createPhysicsWorld,
  stepPhysicsWorld,
  type Game,
  type GameResult,
  type PhysicsBody,
  type PhysicsPocket,
  type PhysicsWall,
  type Rng,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const GOLF_W = 800;
export const GOLF_H = 440;
export const GOLF_BALL_R = 10;
export const GOLF_CUP_R = 19;
export const GOLF_MAX_STROKES = 8;

export interface GolfZone {
  readonly kind: 'sand' | 'water';
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface GolfHoleSpec {
  readonly number: number;
  readonly par: number;
  readonly tee: { readonly x: number; readonly y: number };
  readonly cup: { readonly x: number; readonly y: number };
  readonly walls: readonly PhysicsWall[];
  readonly zones: readonly GolfZone[];
}

export const GOLF_HOLES: readonly GolfHoleSpec[] = [
  {
    number: 1,
    par: 2,
    tee: { x: 110, y: 220 },
    cup: { x: 690, y: 220 },
    walls: [
      { id: 'c1', x1: 370, y1: 120, x2: 370, y2: 260, restitution: 0.9 },
    ],
    zones: [{ kind: 'sand', x: 460, y: 280, w: 120, h: 90 }],
  },
  {
    number: 2,
    par: 3,
    tee: { x: 110, y: 340 },
    cup: { x: 690, y: 110 },
    walls: [
      { id: 'bank', x1: 280, y1: 180, x2: 470, y2: 340, restitution: 0.92 },
    ],
    zones: [{ kind: 'water', x: 440, y: 170, w: 110, h: 100 }],
  },
  {
    number: 3,
    par: 3,
    tee: { x: 100, y: 110 },
    cup: { x: 690, y: 340 },
    walls: [
      { id: 'g1', x1: 320, y1: 40, x2: 320, y2: 240, restitution: 0.9 },
      { id: 'g2', x1: 520, y1: 200, x2: 520, y2: 400, restitution: 0.9 },
    ],
    zones: [{ kind: 'sand', x: 370, y: 80, w: 95, h: 110 }],
  },
  {
    number: 4,
    par: 2,
    tee: { x: 100, y: 220 },
    cup: { x: 690, y: 220 },
    walls: [
      { id: 'v1', x1: 400, y1: 40, x2: 400, y2: 175, restitution: 0.92 },
      { id: 'v2', x1: 400, y1: 265, x2: 400, y2: 400, restitution: 0.92 },
    ],
    zones: [
      { kind: 'water', x: 510, y: 40, w: 100, h: 110 },
      { kind: 'water', x: 510, y: 290, w: 100, h: 110 },
    ],
  },
  {
    number: 5,
    par: 3,
    tee: { x: 120, y: 350 },
    cup: { x: 120, y: 95 },
    walls: [
      { id: 'u1', x1: 40, y1: 220, x2: 550, y2: 220, restitution: 0.9 },
      { id: 'diag', x1: 660, y1: 40, x2: 760, y2: 160, restitution: 0.92 },
    ],
    zones: [{ kind: 'sand', x: 260, y: 270, w: 140, h: 80 }],
  },
  {
    number: 6,
    par: 3,
    tee: { x: 100, y: 220 },
    cup: { x: 700, y: 220 },
    walls: [
      { id: 'd1', x1: 350, y1: 140, x2: 450, y2: 220, restitution: 0.92 },
      { id: 'd2', x1: 450, y1: 220, x2: 350, y2: 300, restitution: 0.92 },
    ],
    zones: [{ kind: 'water', x: 520, y: 160, w: 80, h: 120 }],
  },
];

export interface GolfPlayerHoleProgress {
  readonly x: number;
  readonly y: number;
  readonly holeStrokes: number;
  readonly holed: boolean;
  readonly totalStrokes: number;
}

export interface MiniGolfState {
  readonly players: string[];
  readonly turnIndex: number;
  readonly holeIndex: number;
  readonly totalHoles: number;
  readonly progress: Record<string, GolfPlayerHoleProgress>;
  readonly lastPath: ReadonlyArray<{ x: number; y: number }>;
  readonly lastMessage: string;
  readonly done: boolean;
}

export type MiniGolfMove =
  | { type: 'putt'; angleDeg: number; power: number }
  | { type: 'forfeit' };

function buildHoleProgress(players: readonly string[], hole: GolfHoleSpec, prev?: Record<string, GolfPlayerHoleProgress>): Record<string, GolfPlayerHoleProgress> {
  const res: Record<string, GolfPlayerHoleProgress> = {};
  for (const p of players) {
    res[p] = {
      x: hole.tee.x,
      y: hole.tee.y,
      holeStrokes: 0,
      holed: false,
      totalStrokes: prev?.[p]?.totalStrokes ?? 0,
    };
  }
  return res;
}

function advanceGolfTurn(state: MiniGolfState, nextProgress: Record<string, GolfPlayerHoleProgress>, path: Array<{ x: number; y: number }>, msg: string): MiniGolfState {
  const allHoled = state.players.every((p) => nextProgress[p]!.holed);
  if (allHoled) {
    if (state.holeIndex + 1 >= state.totalHoles) {
      return {
        ...state,
        progress: nextProgress,
        lastPath: path,
        lastMessage: msg + ' — Course Complete!',
        done: true,
      };
    }
    const nextHoleIdx = state.holeIndex + 1;
    const nextHole = GOLF_HOLES[nextHoleIdx]!;
    return {
      ...state,
      holeIndex: nextHoleIdx,
      turnIndex: 0,
      progress: buildHoleProgress(state.players, nextHole, nextProgress),
      lastPath: [],
      lastMessage: `Hole ${nextHole.number} (Par ${nextHole.par})`,
    };
  }

  let nextTurn = (state.turnIndex + 1) % state.players.length;
  for (let i = 0; i < state.players.length; i++) {
    const candidate = state.players[nextTurn]!;
    if (!nextProgress[candidate]!.holed) break;
    nextTurn = (nextTurn + 1) % state.players.length;
  }

  return {
    ...state,
    turnIndex: nextTurn,
    progress: nextProgress,
    lastPath: path,
    lastMessage: msg,
  };
}

export const miniGolfGame: Game<MiniGolfState, MiniGolfMove, { difficulty?: string }> = {
  setup(players, settings) {
    const totalHoles = settings?.difficulty === 'easy' ? 3 : 6;
    const hole = GOLF_HOLES[0]!;
    return {
      players: [...players],
      turnIndex: 0,
      holeIndex: 0,
      totalHoles,
      progress: buildHoleProgress(players, hole),
      lastPath: [],
      lastMessage: 'Hole 1 (Par 2) — Tee off!',
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Course already finished';
    if (!state.players.includes(player)) return 'Not in Mini Golf match';
    if (move.type === 'forfeit') return null;
    if (state.players[state.turnIndex] !== player) return 'Not your putt';
    if (move.type !== 'putt') return 'Invalid Mini Golf move';
    if (!Number.isFinite(move.angleDeg) || !Number.isFinite(move.power)) return 'Invalid shot parameters';
    return null;
  },

  apply(state, player, move, rng) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const nextProgress = {
        ...state.progress,
        [player]: {
          ...state.progress[player]!,
          holed: true,
          totalStrokes: state.progress[player]!.totalStrokes + 30,
        },
      };
      return {
        ...state,
        progress: nextProgress,
        done: true,
        lastMessage: 'Player withdrew from course.',
      };
    }

    const hole = GOLF_HOLES[state.holeIndex]!;
    const pState = state.progress[player]!;
    const power = Math.max(0.2, Math.min(1, move.power));
    const speed = 180 + power * 520;
    const rad = ((move.angleDeg + (rng.next() - 0.5) * 1.1) * Math.PI) / 180;

    const cupPocket: PhysicsPocket = { id: 'cup', x: hole.cup.x, y: hole.cup.y, radius: GOLF_CUP_R };
    const ballBody: PhysicsBody = {
      id: 'ball',
      shape: 'circle',
      x: pState.x,
      y: pState.y,
      vx: Math.cos(rad) * speed,
      vy: Math.sin(rad) * speed,
      angle: 0,
      angularVelocity: 0,
      radius: GOLF_BALL_R,
      mass: 1,
      restitution: 0.88,
      friction: 0.85,
      linearDamping: 1.5,
      isStatic: false,
      kind: 'ball',
    };

    let world = createPhysicsWorld({
      width: GOLF_W,
      height: GOLF_H,
      dtMs: 1000 / 30,
      wallRestitution: 0.88,
      encloseBounds: true,
      walls: hole.walls,
      pockets: [cupPocket],
      bodies: [ballBody],
    });

    const path: Array<{ x: number; y: number }> = [{ x: Number(pState.x.toFixed(1)), y: Number(pState.y.toFixed(1)) }];
    let holed = false;
    let hitWater = false;

    for (let step = 0; step < 32; step++) {
      world = stepPhysicsWorld(world, 1);
      const b = world.bodies[0]!;
      if (b.pocketed) {
        holed = true;
        path.push({ x: hole.cup.x, y: hole.cup.y });
        break;
      }
      if (step % 3 === 0) {
        path.push({ x: Number(b.x.toFixed(1)), y: Number(b.y.toFixed(1)) });
      }
      // Check sand / water zones
      for (const z of hole.zones) {
        if (b.x >= z.x && b.x <= z.x + z.w && b.y >= z.y && b.y <= z.y + z.h) {
          if (z.kind === 'water') {
            hitWater = true;
            break;
          }
          // Sand slows ball fast
          world = {
            ...world,
            bodies: [{ ...b, vx: b.vx * 0.68, vy: b.vy * 0.68 }],
          };
        }
      }
      if (hitWater) break;
      if (Math.hypot(b.vx, b.vy) < 12) break;
    }

    const endBody = world.bodies[0]!;
    const penalty = hitWater ? 1 : 0;
    const holeStrokes = pState.holeStrokes + 1 + penalty;
    const totalStrokes = pState.totalStrokes + 1 + penalty;
    const capped = !holed && holeStrokes >= GOLF_MAX_STROKES;
    const nextPos = hitWater
      ? { x: pState.x, y: pState.y }
      : { x: Number(endBody.x.toFixed(1)), y: Number(endBody.y.toFixed(1)) };

    const nextProgress = {
      ...state.progress,
      [player]: {
        x: holed ? hole.cup.x : nextPos.x,
        y: holed ? hole.cup.y : nextPos.y,
        holeStrokes,
        holed: holed || capped,
        totalStrokes,
      },
    };

    const msg = hitWater
      ? `Splash! Water hazard (+1 penalty -> ${holeStrokes})`
      : holed
        ? `In the cup in ${holeStrokes}!`
        : capped
          ? `Stroke cap (${GOLF_MAX_STROKES}) reached.`
          : `Stroke ${holeStrokes} on Hole ${hole.number}`;

    return advanceGolfTurn(state, nextProgress, path, msg);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const player = state.players[state.turnIndex]!;
    const hole = GOLF_HOLES[state.holeIndex]!;
    const pState = state.progress[player]!;
    const angleDeg = (Math.atan2(hole.cup.y - pState.y, hole.cup.x - pState.x) * 180) / Math.PI;
    return miniGolfGame.apply(state, player, { type: 'putt', angleDeg, power: 0.7 }, rng);
  },

  view(state) {
    return state;
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      scores[p] = state.progress[p]?.totalStrokes ?? 0;
    }
    return buildScoreResult(state.players, scores, { rankOrder: 'asc' });
  },
};

import {
  createPhysicsWorld,
  stepPhysicsWorld,
  type Game,
  type GameResult,
  type PhysicsBody,
  type Rng,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const BOWL_LANE_W = 160;
export const BOWL_LANE_H = 480;
export const BOWL_BALL_R = 12;
export const BOWL_PIN_R = 7.5;

const PIN_SPOTS: ReadonlyArray<{ num: number; x: number; y: number }> = [
  { num: 1, x: 80, y: 120 },
  { num: 2, x: 66, y: 98 },
  { num: 3, x: 94, y: 98 },
  { num: 4, x: 52, y: 76 },
  { num: 5, x: 80, y: 76 },
  { num: 6, x: 108, y: 76 },
  { num: 7, x: 38, y: 54 },
  { num: 8, x: 66, y: 54 },
  { num: 9, x: 94, y: 54 },
  { num: 10, x: 122, y: 54 },
];

export interface BowlingPlayerSheet {
  readonly rolls: number[];
  readonly totalScore: number;
  readonly frameTotals: ReadonlyArray<number | null>;
}

export interface BowlingState {
  readonly players: string[];
  readonly turnIndex: number;
  readonly frame: number; // 1..10
  readonly ballInFrame: 1 | 2 | 3;
  readonly standingPins: number[]; // Pin numbers 1..10
  readonly sheets: Record<string, BowlingPlayerSheet>;
  readonly lastRollPath: ReadonlyArray<{ x: number; y: number }>;
  readonly lastKnockedCount: number;
  readonly done: boolean;
  readonly winnerId: string | null;
}

export type BowlingMove =
  | { type: 'roll'; laneX: number; angleDeg: number; spin: number; power: number }
  | { type: 'forfeit' };

export function computeTenPinTotals(rolls: readonly number[]): {
  frameTotals: Array<number | null>;
  totalScore: number;
  finished: boolean;
} {
  const frameTotals: Array<number | null> = Array(10).fill(null);
  let idx = 0;
  let running = 0;
  let completedFrames = 0;

  for (let f = 0; f < 10; f++) {
    if (idx >= rolls.length) break;
    const r1 = rolls[idx]!;
    if (f < 9) {
      if (r1 === 10) {
        if (idx + 2 < rolls.length) {
          running += 10 + rolls[idx + 1]! + rolls[idx + 2]!;
          frameTotals[f] = running;
        }
        idx += 1;
        completedFrames++;
      } else if (idx + 1 < rolls.length) {
        const r2 = rolls[idx + 1]!;
        if (r1 + r2 === 10) {
          if (idx + 2 < rolls.length) {
            running += 10 + rolls[idx + 2]!;
            frameTotals[f] = running;
          }
        } else {
          running += r1 + r2;
          frameTotals[f] = running;
        }
        idx += 2;
        completedFrames++;
      } else {
        break;
      }
    } else {
      // 10th frame
      if (idx + 1 >= rolls.length) break;
      const r2 = rolls[idx + 1]!;
      const needsThird = r1 === 10 || r1 + r2 === 10;
      if (needsThird) {
        if (idx + 2 < rolls.length) {
          running += r1 + r2 + rolls[idx + 2]!;
          frameTotals[f] = running;
          completedFrames++;
        }
      } else {
        running += r1 + r2;
        frameTotals[f] = running;
        completedFrames++;
      }
      idx += needsThird ? 3 : 2;
    }
  }

  return { frameTotals, totalScore: running, finished: completedFrames === 10 };
}

function simulatePinKnockdown(
  standingPins: readonly number[],
  laneX: number,
  angleDeg: number,
  spin: number,
  power: number,
  rng: Rng
): { knocked: number[]; path: Array<{ x: number; y: number }> } {
  // Analytic pre-pin approach path across the oiled lane (y=440 down to y=175)
  const rad = ((angleDeg + (rng.next() - 0.5) * 1.4) * Math.PI) / 180;
  const startX = Math.max(22, Math.min(BOWL_LANE_W - 22, 80 + laneX));
  const path: Array<{ x: number; y: number }> = [
    { x: Number(startX.toFixed(1)), y: 440 },
    {
      x: Number((startX + Math.sin(rad) * 135 + spin * 6).toFixed(1)),
      y: 305,
    },
  ];
  const entryX = startX + Math.sin(rad) * 260 + spin * 20;
  // Gutter ball check if ball leaves lane bounds [12..148]
  if (entryX < 14 || entryX > BOWL_LANE_W - 14) {
    const gutterX = entryX < 14 ? 8 : BOWL_LANE_W - 8;
    path.push({ x: gutterX, y: 175 });
    path.push({ x: gutterX, y: 40 });
    return { knocked: [], path };
  }
  path.push({ x: Number(entryX.toFixed(1)), y: 175 });

  const speed = 260 + power * 240;
  const vx = (Math.sin(rad) + spin * 0.14) * speed;
  const vy = -Math.cos(rad) * speed;

  const bodies: PhysicsBody[] = [
    {
      id: 'ball',
      shape: 'circle',
      x: entryX,
      y: 175,
      vx,
      vy,
      angle: 0,
      angularVelocity: spin * 4,
      radius: BOWL_BALL_R,
      mass: 11,
      restitution: 0.72,
      friction: 0.02,
      linearDamping: 0.08,
      isStatic: false,
      kind: 'ball',
    },
    ...PIN_SPOTS.filter((s) => standingPins.includes(s.num)).map((s): PhysicsBody => ({
      id: `pin-${s.num}`,
      shape: 'circle',
      x: s.x,
      y: s.y,
      vx: 0,
      vy: 0,
      angle: 0,
      angularVelocity: 0,
      radius: BOWL_PIN_R,
      mass: 1.4,
      restitution: 0.76,
      friction: 0.15,
      linearDamping: 0.2,
      isStatic: false,
      kind: 'pin',
    })),
  ];

  let world = createPhysicsWorld({
    width: BOWL_LANE_W,
    height: BOWL_LANE_H,
    dtMs: 1000 / 30,
    encloseBounds: false,
    wallRestitution: 0.65,
    bodies,
  });

  world = stepPhysicsWorld(world, 18);

  const ballEnd = world.bodies.find((b) => b.id === 'ball')!;
  path.push({
    x: Number(Math.max(8, Math.min(BOWL_LANE_W - 8, ballEnd.x)).toFixed(1)),
    y: Number(Math.max(20, ballEnd.y).toFixed(1)),
  });

  const knocked: number[] = [];
  for (const spot of PIN_SPOTS) {
    if (!standingPins.includes(spot.num)) continue;
    const pb = world.bodies.find((b) => b.id === `pin-${spot.num}`);
    if (!pb) continue;
    const disp = Math.hypot(pb.x - spot.x, pb.y - spot.y);
    const spd = Math.hypot(pb.vx, pb.vy);
    if (disp >= 8 || spd >= 32) {
      knocked.push(spot.num);
    }
  }

  return { knocked, path };
}

function advanceBowlingTurn(state: BowlingState, nextSheets: Record<string, BowlingPlayerSheet>, remainingPins: number[], path: Array<{ x: number; y: number }>, knockedCount: number): BowlingState {
  const f = state.frame;
  const currentRollCountInFrame = state.ballInFrame;
  const activePlayer = state.players[state.turnIndex]!;
  const sheet = nextSheets[activePlayer]!;

  let frameFinished = false;
  let nextPins = remainingPins;
  let nextBall: 1 | 2 | 3 = 1;

  if (f < 10) {
    if (currentRollCountInFrame === 1 && remainingPins.length === 0) {
      frameFinished = true; // Strike
    } else if (currentRollCountInFrame === 2) {
      frameFinished = true;
    } else {
      nextBall = 2;
    }
  } else {
    // 10th frame rules
    const f10Start = sheet.rolls.length - currentRollCountInFrame;
    const r1 = sheet.rolls[f10Start] ?? 0;
    const r2 = sheet.rolls[f10Start + 1] ?? 0;
    if (currentRollCountInFrame === 1) {
      nextBall = 2;
      if (r1 === 10) nextPins = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    } else if (currentRollCountInFrame === 2) {
      if (r1 === 10 || r1 + r2 === 10) {
        nextBall = 3;
        if (remainingPins.length === 0) nextPins = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      } else {
        frameFinished = true;
      }
    } else {
      frameFinished = true;
    }
  }

  if (!frameFinished) {
    return {
      ...state,
      ballInFrame: nextBall,
      standingPins: nextPins,
      sheets: nextSheets,
      lastRollPath: path,
      lastKnockedCount: knockedCount,
    };
  }

  const nextTurn = (state.turnIndex + 1) % state.players.length;
  const nextFrame = nextTurn === 0 ? state.frame + 1 : state.frame;
  const done = nextFrame > 10;
  let winnerId: string | null = null;
  if (done) {
    const best = Math.max(...state.players.map((p) => nextSheets[p]!.totalScore));
    const top = state.players.filter((p) => nextSheets[p]!.totalScore === best);
    if (top.length === 1) winnerId = top[0]!;
  }

  return {
    ...state,
    turnIndex: nextTurn,
    frame: done ? 10 : nextFrame,
    ballInFrame: 1,
    standingPins: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    sheets: nextSheets,
    lastRollPath: path,
    lastKnockedCount: knockedCount,
    done,
    winnerId,
  };
}

export const bowlingGame: Game<BowlingState, BowlingMove, Record<string, unknown>> = {
  setup(players) {
    const sheets: Record<string, BowlingPlayerSheet> = {};
    for (const p of players) {
      sheets[p] = { rolls: [], totalScore: 0, frameTotals: Array(10).fill(null) };
    }
    return {
      players: [...players],
      turnIndex: 0,
      frame: 1,
      ballInFrame: 1,
      standingPins: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      sheets,
      lastRollPath: [],
      lastKnockedCount: 0,
      done: false,
      winnerId: null,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (!state.players.includes(player)) return 'Not a player';
    if (move.type === 'forfeit') return null;
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'roll') return 'Invalid bowling move';
    if (
      !Number.isFinite(move.laneX) ||
      !Number.isFinite(move.angleDeg) ||
      !Number.isFinite(move.spin) ||
      !Number.isFinite(move.power)
    ) {
      return 'Invalid throw parameters';
    }
    return null;
  },

  apply(state, player, move, rng) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const others = state.players.filter((p) => p !== player);
      const best = Math.max(...others.map((p) => state.sheets[p]?.totalScore ?? 0));
      const winnerId = others.find((p) => (state.sheets[p]?.totalScore ?? 0) === best) ?? others[0] ?? null;
      return {
        ...state,
        done: true,
        winnerId,
      };
    }

    const laneX = Math.max(-52, Math.min(52, move.laneX));
    const angleDeg = Math.max(-18, Math.min(18, move.angleDeg));
    const spin = Math.max(-1, Math.min(1, move.spin));
    const power = Math.max(0.45, Math.min(1, move.power));

    const { knocked, path } = simulatePinKnockdown(
      state.standingPins,
      laneX,
      angleDeg,
      spin,
      power,
      rng
    );

    const remainingPins = state.standingPins.filter((p) => !knocked.includes(p));
    const prevSheet = state.sheets[player]!;
    const nextRolls = [...prevSheet.rolls, knocked.length];
    const totals = computeTenPinTotals(nextRolls);
    const nextSheets = {
      ...state.sheets,
      [player]: {
        rolls: nextRolls,
        totalScore: totals.totalScore,
        frameTotals: totals.frameTotals,
      },
    };

    return advanceBowlingTurn(state, nextSheets, remainingPins, path, knocked.length);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const player = state.players[state.turnIndex]!;
    return bowlingGame.apply(
      state,
      player,
      { type: 'roll', laneX: 48, angleDeg: 10, spin: 0, power: 0.5 },
      rng
    );
  },

  view(state) {
    return state;
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      scores[p] = state.sheets[p]?.totalScore ?? 0;
    }
    return buildScoreResult(
      state.players,
      scores,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

import type { Game, GameResult, LiveInputFrame, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const TP_WIDTH = 800;
export const TP_HEIGHT = 700;
export const TP_CENTER_X = 400;
export const TP_CENTER_Y = 385;
export const TP_RADIUS = 300;
export const TP_BALL_R = 11;
export const TP_PADDLE_HALF_LEN = 46;
export const TP_PADDLE_THICK = 14;
export const TP_CORNER_GUARD = 0.2; // Fraction near each vertex blocked by solid bumper
export const TP_STARTING_LIVES = 5;

export interface Vec {
  readonly x: number;
  readonly y: number;
}

export interface ThreePongSideSpec {
  readonly a: Vec;
  readonly b: Vec;
  readonly inwardX: number;
  readonly inwardY: number;
  readonly tangentX: number;
  readonly tangentY: number;
  readonly length: number;
}

const VERTICES: readonly [Vec, Vec, Vec] = (() => {
  // Equilateral triangle: bottom horizontal edge (0), right edge (1), left edge (2)
  const angles = [Math.PI / 6, (5 * Math.PI) / 6, -Math.PI / 2] as const;
  return [
    { x: TP_CENTER_X + TP_RADIUS * Math.cos(angles[1]!), y: TP_CENTER_Y + TP_RADIUS * Math.sin(angles[1]!) }, // Bottom-left
    { x: TP_CENTER_X + TP_RADIUS * Math.cos(angles[0]!), y: TP_CENTER_Y + TP_RADIUS * Math.sin(angles[0]!) }, // Bottom-right
    { x: TP_CENTER_X + TP_RADIUS * Math.cos(angles[2]!), y: TP_CENTER_Y + TP_RADIUS * Math.sin(angles[2]!) }, // Top
  ] as const;
})();

function makeSide(a: Vec, b: Vec): ThreePongSideSpec {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  const tangentX = dx / length;
  const tangentY = dy / length;
  const midX = (a.x + b.x) / 2;
  const midY = (a.y + b.y) / 2;
  // Normal pointing toward triangle center
  let inwardX = -tangentY;
  let inwardY = tangentX;
  if (inwardX * (TP_CENTER_X - midX) + inwardY * (TP_CENTER_Y - midY) < 0) {
    inwardX = -inwardX;
    inwardY = -inwardY;
  }
  return { a, b, inwardX, inwardY, tangentX, tangentY, length };
}

export const THREE_PONG_SIDES: readonly [ThreePongSideSpec, ThreePongSideSpec, ThreePongSideSpec] = [
  makeSide(VERTICES[0], VERTICES[1]), // Player 0: Bottom
  makeSide(VERTICES[1], VERTICES[2]), // Player 1: Right
  makeSide(VERTICES[2], VERTICES[0]), // Player 2: Left
];

export const THREE_PONG_VERTICES = VERTICES;

export interface ThreePongInput {
  readonly slide: number;
  readonly targetT?: number | null;
}

export interface ThreePongState {
  readonly players: string[];
  readonly paddleT: Record<string, number>; // Normalized [0.22..0.78] along player's edge
  readonly inputs: Record<string, ThreePongInput>;
  readonly lives: Record<string, number>;
  readonly rallyPoints: Record<string, number>;
  readonly lastHitter: string | null;
  readonly ballX: number;
  readonly ballY: number;
  readonly ballVx: number;
  readonly ballVy: number;
  readonly serveTicksRemaining: number;
  readonly tickCount: number;
  readonly winnerId: string | null;
  readonly done: boolean;
}

export type ThreePongMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'forfeit' };

function serveTriBall(rng: Rng): { vx: number; vy: number } {
  const angle = rng.next() * Math.PI * 2;
  const speed = 340;
  return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
}

export function getPaddleSegment(sideIndex: number, t: number): { x1: number; y1: number; x2: number; y2: number; cx: number; cy: number } {
  const side = THREE_PONG_SIDES[sideIndex]!;
  const offsetDist = 14;
  const cx = side.a.x + side.tangentX * side.length * t + side.inwardX * offsetDist;
  const cy = side.a.y + side.tangentY * side.length * t + side.inwardY * offsetDist;
  return {
    x1: cx - side.tangentX * TP_PADDLE_HALF_LEN,
    y1: cy - side.tangentY * TP_PADDLE_HALF_LEN,
    x2: cx + side.tangentX * TP_PADDLE_HALF_LEN,
    y2: cy + side.tangentY * TP_PADDLE_HALF_LEN,
    cx,
    cy,
  };
}

export const threeSidedPongGame: Game<ThreePongState, ThreePongMove, { difficulty?: string }> = {
  setup(players, settings, rng) {
    const seated = players.slice(0, 3);
    const startLives = settings?.difficulty === 'easy' ? 3 : TP_STARTING_LIVES;
    const paddleT: Record<string, number> = {};
    const inputs: Record<string, ThreePongInput> = {};
    const lives: Record<string, number> = {};
    const rallyPoints: Record<string, number> = {};
    for (const p of seated) {
      paddleT[p] = 0.5;
      inputs[p] = { slide: 0, targetT: null };
      lives[p] = startLives;
      rallyPoints[p] = 0;
    }
    const vel = serveTriBall(rng);
    return {
      players: seated,
      paddleT,
      inputs,
      lives,
      rallyPoints,
      lastHitter: null,
      ballX: TP_CENTER_X,
      ballY: TP_CENTER_Y,
      ballVx: vel.vx,
      ballVy: vel.vy,
      serveTicksRemaining: 6,
      tickCount: 0,
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match already ended';
    if (!state.players.includes(player)) return 'Not a player in Three-sided Pong';
    if (move.type === 'forfeit') {
      if ((state.lives[player] ?? 0) <= 0) return 'You are already eliminated';
      return null;
    }
    if (move.type !== 'input' || !move.frame || typeof move.frame.input !== 'object') {
      return 'Invalid live input frame';
    }
    return null;
  },

  apply(state, player, move) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const nextLives = { ...state.lives, [player]: 0 };
      const alive = state.players.filter((p) => (nextLives[p] ?? 0) > 0);
      if (alive.length <= 1) {
        return {
          ...state,
          lives: nextLives,
          winnerId: alive[0] ?? state.players.find((p) => p !== player) ?? null,
          done: true,
        };
      }
      return { ...state, lives: nextLives };
    }

    const pIdx = state.players.indexOf(player);
    const side = THREE_PONG_SIDES[pIdx]!;
    const raw = move.frame.input;
    // Project dx/dy onto side tangent; invert only if primarily dx vs tangent so arrow keys feel intuitive
    let slide = Number.isFinite(raw.dx) ? Math.max(-1, Math.min(1, raw.dx)) : 0;
    if (Math.abs(raw.dy ?? 0) > Math.abs(slide)) {
      slide = Math.max(-1, Math.min(1, (raw.dx ?? 0) * side.tangentX + (raw.dy ?? 0) * side.tangentY));
    }
    let targetT: number | null = null;
    if (
      typeof raw.aimX === 'number' &&
      typeof raw.aimY === 'number' &&
      Number.isFinite(raw.aimX) &&
      Number.isFinite(raw.aimY)
    ) {
      const px = raw.aimX * TP_WIDTH;
      const py = raw.aimY * TP_HEIGHT;
      const proj = ((px - side.a.x) * side.tangentX + (py - side.a.y) * side.tangentY) / side.length;
      targetT = Math.max(TP_CORNER_GUARD + 0.08, Math.min(1 - TP_CORNER_GUARD - 0.08, proj));
    }
    return {
      ...state,
      inputs: {
        ...state.inputs,
        [player]: { slide, targetT },
      },
    };
  },

  tick(state, dtMs, rng) {
    if (state.done) return state;
    const dt = Math.min(0.1, Math.max(0.005, dtMs / 1000));
    const minT = TP_CORNER_GUARD + 0.09;
    const maxT = 1 - minT;
    const slideSpeed = 1.25; // Normalized edge units / sec

    const nextPaddleT: Record<string, number> = {};
    for (const p of state.players) {
      const curr = state.paddleT[p] ?? 0.5;
      const inp = state.inputs[p];
      let next = curr + (inp?.slide ?? 0) * slideSpeed * dt;
      if (inp?.targetT !== null && inp?.targetT !== undefined) {
        const delta = inp.targetT - curr;
        const step = slideSpeed * 1.6 * dt;
        next = Math.abs(delta) <= step ? inp.targetT : curr + Math.sign(delta) * step;
      }
      nextPaddleT[p] = Math.max(minT, Math.min(maxT, next));
    }

    if (state.serveTicksRemaining > 0) {
      return {
        ...state,
        paddleT: nextPaddleT,
        serveTicksRemaining: state.serveTicksRemaining - 1,
        tickCount: state.tickCount + 1,
      };
    }

    let bx = state.ballX + state.ballVx * dt;
    let by = state.ballY + state.ballVy * dt;
    let vx = state.ballVx;
    let vy = state.ballVy;
    let lastHitter = state.lastHitter;
    const rallyPoints = { ...state.rallyPoints };
    const lives = { ...state.lives };

    // Collide with corner segments, eliminated walls, or live paddles
    for (let i = 0; i < 3; i++) {
      const p = state.players[i]!;
      const side = THREE_PONG_SIDES[i]!;
      const isEliminated = (lives[p] ?? 0) <= 0;

      // Signed distance from side line inward
      const relX = bx - side.a.x;
      const relY = by - side.a.y;
      const distIn = relX * side.inwardX + relY * side.inwardY;
      const projT = (relX * side.tangentX + relY * side.tangentY) / side.length;
      const vDotIn = vx * side.inwardX + vy * side.inwardY;

      // Paddle hit test if active and within paddle span
      if (!isEliminated) {
        const seg = getPaddleSegment(i, nextPaddleT[p]!);
        const padDistIn = (bx - seg.cx) * side.inwardX + (by - seg.cy) * side.inwardY;
        const padAlong = (bx - seg.cx) * side.tangentX + (by - seg.cy) * side.tangentY;
        if (
          vDotIn < 0 &&
          padDistIn <= TP_BALL_R + TP_PADDLE_THICK / 2 &&
          padDistIn >= -TP_BALL_R &&
          Math.abs(padAlong) <= TP_PADDLE_HALF_LEN + TP_BALL_R * 0.55
        ) {
          // Reflect outward velocity component and impart tangential spin
          const speed = Math.min(620, Math.hypot(vx, vy) * 1.03 + 6);
          const hitNorm = Math.max(-1, Math.min(1, padAlong / TP_PADDLE_HALF_LEN));
          const rx = vx - 2 * vDotIn * side.inwardX + side.tangentX * hitNorm * 95;
          const ry = vy - 2 * vDotIn * side.inwardY + side.tangentY * hitNorm * 95;
          const rLen = Math.max(1, Math.hypot(rx, ry));
          vx = (rx / rLen) * speed;
          vy = (ry / rLen) * speed;
          bx += side.inwardX * (TP_BALL_R + TP_PADDLE_THICK / 2 - padDistIn + 1);
          vy += 0;
          lastHitter = p;
          continue;
        }
      }

      // Corner bumpers or eliminated sealed baseline
      const inCornerBumper = projT <= TP_CORNER_GUARD || projT >= 1 - TP_CORNER_GUARD;
      if ((isEliminated || inCornerBumper) && distIn < TP_BALL_R && vDotIn < 0) {
        bx += side.inwardX * (TP_BALL_R - distIn + 1);
        by += side.inwardY * (TP_BALL_R - distIn + 1);
        vx -= 2 * vDotIn * side.inwardX;
        vy -= 2 * vDotIn * side.inwardY;
        continue;
      }

      // Open goal concession behind active player's edge
      if (!isEliminated && distIn < -TP_BALL_R) {
        lives[p] = Math.max(0, (lives[p] ?? 0) - 1);
        if (lastHitter && lastHitter !== p) {
          rallyPoints[lastHitter] = (rallyPoints[lastHitter] ?? 0) + 1;
        }
        const alive = state.players.filter((id) => (lives[id] ?? 0) > 0);
        const done = alive.length <= 1;
        const vel = serveTriBall(rng);
        return {
          ...state,
          paddleT: nextPaddleT,
          lives,
          rallyPoints,
          lastHitter: null,
          ballX: TP_CENTER_X,
          ballY: TP_CENTER_Y,
          ballVx: vel.vx,
          ballVy: vel.vy,
          serveTicksRemaining: done ? 0 : 8,
          tickCount: state.tickCount + 1,
          winnerId: done ? (alive[0] ?? state.players[0]!) : null,
          done,
        };
      }
    }

    // Safety bounds reset if ball escapes canvas via numerical edge case
    if (bx < 0 || bx > TP_WIDTH || by < 0 || by > TP_HEIGHT) {
      const vel = serveTriBall(rng);
      bx = TP_CENTER_X;
      by = TP_CENTER_Y;
      vx = vel.vx;
      vy = vel.vy;
    }

    return {
      ...state,
      paddleT: nextPaddleT,
      lives,
      rallyPoints,
      lastHitter,
      ballX: bx,
      ballY: by,
      ballVx: vx,
      ballVy: vy,
      tickCount: state.tickCount + 1,
    };
  },

  view(state) {
    return state;
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      scores[p] = (state.lives[p] ?? 0) * 10 + (state.rallyPoints[p] ?? 0);
    }
    return buildScoreResult(
      state.players,
      scores,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

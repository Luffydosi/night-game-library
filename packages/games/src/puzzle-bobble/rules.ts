import type { Game, GameResult, LiveInputFrame, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const PB_COLS = 8;
export const PB_ROWS = 11;
export const PB_BOARD_W = 240;
export const PB_BOARD_H = 340;
export const PB_BUBBLE_R = 14;
export const PB_COLORS = ['#ef4444', '#14b8a6', '#f59e0b', '#a855f7', '#22c55e'] as const;

export interface BobbleShot {
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly colorIdx: number;
}

export interface BobbleBoard {
  readonly grid: Array<Array<number | null>>; // PB_ROWS x PB_COLS, color index or null
  readonly aimAngle: number; // Radians around -PI/2 (-2.75 .. -0.39)
  readonly currentColor: number;
  readonly nextColor: number;
  readonly activeShot: BobbleShot | null;
  readonly score: number;
  readonly shotsFired: number;
  readonly eliminated: boolean;
}

export interface PuzzleBobbleInput {
  readonly dx: number;
  readonly aimX?: number | null;
  readonly aimY?: number | null;
  readonly fire: boolean;
}

export interface PuzzleBobbleState {
  readonly players: string[];
  readonly boards: Record<string, BobbleBoard>;
  readonly inputs: Record<string, PuzzleBobbleInput>;
  readonly prevFire: Record<string, boolean>;
  readonly tickCount: number;
  readonly winnerId: string | null;
  readonly done: boolean;
}

export type PuzzleBobbleMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'forfeit' };

export function cellCenter(row: number, col: number): { x: number; y: number } {
  const offset = row % 2 === 1 ? PB_BUBBLE_R : 0;
  return {
    x: 16 + col * (PB_BUBBLE_R * 2) + offset,
    y: 20 + row * (PB_BUBBLE_R * 1.78),
  };
}

function getNeighbors(row: number, col: number): Array<[number, number]> {
  const isOdd = row % 2 === 1;
  const dirs = isOdd
    ? [
        [0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1],
      ]
    : [
        [0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0],
      ];
  const out: Array<[number, number]> = [];
  for (const [dr, dc] of dirs) {
    const nr = row + dr!;
    const nc = col + dc!;
    if (nr >= 0 && nr < PB_ROWS && nc >= 0 && nc < PB_COLS) {
      out.push([nr, nc]);
    }
  }
  return out;
}

function resolveGridPop(grid: Array<Array<number | null>>, startR: number, startC: number, color: number): {
  grid: Array<Array<number | null>>;
  popped: number;
  dropped: number;
} {
  const copy = grid.map((r) => [...r]);
  // Flood fill same-color cluster
  const visited = new Set<string>();
  const cluster: Array<[number, number]> = [];
  const stack: Array<[number, number]> = [[startR, startC]];
  while (stack.length > 0) {
    const [r, c] = stack.pop()!;
    const key = `${r},${c}`;
    if (visited.has(key)) continue;
    visited.add(key);
    if (copy[r]?.[c] !== color) continue;
    cluster.push([r, c]);
    for (const n of getNeighbors(r, c)) {
      stack.push(n);
    }
  }

  let popped = 0;
  if (cluster.length >= 3) {
    for (const [r, c] of cluster) {
      copy[r]![c] = null;
      popped++;
    }
  }

  // BFS from top row (0) to find all anchored bubbles; drop floating clusters
  const anchored = new Set<string>();
  const q: Array<[number, number]> = [];
  for (let c = 0; c < PB_COLS; c++) {
    if (copy[0]![c] !== null) {
      anchored.add(`0,${c}`);
      q.push([0, c]);
    }
  }
  while (q.length > 0) {
    const [r, c] = q.shift()!;
    for (const [nr, nc] of getNeighbors(r, c)) {
      const k = `${nr},${nc}`;
      if (!anchored.has(k) && copy[nr]![nc] !== null) {
        anchored.add(k);
        q.push([nr, nc]);
      }
    }
  }

  let dropped = 0;
  if (popped > 0) {
    for (let r = 1; r < PB_ROWS; r++) {
      for (let c = 0; c < PB_COLS; c++) {
        if (copy[r]![c] !== null && !anchored.has(`${r},${c}`)) {
          copy[r]![c] = null;
          dropped++;
        }
      }
    }
  }

  return { grid: copy, popped, dropped };
}

function makeInitialGrid(rng: Rng): Array<Array<number | null>> {
  const grid: Array<Array<number | null>> = Array.from({ length: PB_ROWS }, () => Array(PB_COLS).fill(null));
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < PB_COLS - (r % 2); c++) {
      grid[r]![c] = rng.int(PB_COLORS.length);
    }
  }
  return grid;
}

export const puzzleBobbleGame: Game<PuzzleBobbleState, PuzzleBobbleMove, Record<string, unknown>> = {
  setup(players, _s, rng) {
    const sharedGrid = makeInitialGrid(rng);
    const boards: Record<string, BobbleBoard> = {};
    const inputs: Record<string, PuzzleBobbleInput> = {};
    const prevFire: Record<string, boolean> = {};
    const c1 = rng.int(PB_COLORS.length);
    const c2 = rng.int(PB_COLORS.length);
    for (const p of players) {
      boards[p] = {
        grid: sharedGrid.map((r) => [...r]),
        aimAngle: -Math.PI / 2,
        currentColor: c1,
        nextColor: c2,
        activeShot: null,
        score: 0,
        shotsFired: 0,
        eliminated: false,
      };
      inputs[p] = { dx: 0, aimX: null, aimY: null, fire: false };
      prevFire[p] = false;
    }
    return {
      players: [...players],
      boards,
      inputs,
      prevFire,
      tickCount: 0,
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match already ended';
    if (!state.players.includes(player)) return 'Not in Puzzle Bobble match';
    if (move.type === 'forfeit') return null;
    if (move.type !== 'input' || !move.frame || typeof move.frame.input !== 'object') return 'Invalid input';
    return null;
  },

  apply(state, player, move) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const boards = {
        ...state.boards,
        [player]: { ...state.boards[player]!, eliminated: true },
      };
      const alive = state.players.filter((p) => !boards[p]!.eliminated);
      return {
        ...state,
        boards,
        done: alive.length <= 1,
        winnerId: alive[0] ?? null,
      };
    }
    const raw = move.frame.input;
    return {
      ...state,
      inputs: {
        ...state.inputs,
        [player]: {
          dx: Number.isFinite(raw.dx) ? Math.max(-1, Math.min(1, raw.dx)) : 0,
          aimX: typeof raw.aimX === 'number' && Number.isFinite(raw.aimX) ? Math.max(0, Math.min(1, raw.aimX)) : null,
          aimY: typeof raw.aimY === 'number' && Number.isFinite(raw.aimY) ? Math.max(0, Math.min(1, raw.aimY)) : null,
          fire: Boolean(raw.fire),
        },
      },
    };
  },

  tick(state, dtMs, rng) {
    if (state.done) return state;
    const dt = Math.min(0.1, Math.max(0.01, dtMs / 1000));
    const nextTick = state.tickCount + 1;
    const nextBoards: Record<string, BobbleBoard> = {};
    const prevFire = { ...state.prevFire };

    for (const p of state.players) {
      const b = state.boards[p]!;
      if (b.eliminated) {
        nextBoards[p] = b;
        continue;
      }

      const inp = state.inputs[p];
      let aimAngle = b.aimAngle + (inp?.dx ?? 0) * 2.2 * dt;
      if (inp?.aimX !== null && inp?.aimX !== undefined && inp?.aimY !== null && inp?.aimY !== undefined) {
        const tx = inp.aimX * PB_BOARD_W;
        const ty = inp.aimY * PB_BOARD_H;
        aimAngle = Math.atan2(ty - (PB_BOARD_H - 28), tx - PB_BOARD_W / 2);
      }
      aimAngle = Math.max(-Math.PI + 0.25, Math.min(-0.25, aimAngle));

      let shot = b.activeShot;
      let grid = b.grid;
      let currentColor = b.currentColor;
      let nextColor = b.nextColor;
      let score = b.score;
      let shotsFired = b.shotsFired;
      let eliminated: boolean = false;

      const wantsFire = Boolean(inp?.fire);
      if (wantsFire && !prevFire[p] && !shot) {
        const spd = 480;
        shot = {
          x: PB_BOARD_W / 2,
          y: PB_BOARD_H - 28,
          vx: Math.cos(aimAngle) * spd,
          vy: Math.sin(aimAngle) * spd,
          colorIdx: currentColor,
        };
        currentColor = nextColor;
        nextColor = rng.int(PB_COLORS.length);
        shotsFired++;
      }
      prevFire[p] = wantsFire;

      if (shot) {
        let sx = shot.x + shot.vx * dt;
        let sy = shot.y + shot.vy * dt;
        let svx = shot.vx;

        if (sx <= PB_BUBBLE_R) {
          sx = PB_BUBBLE_R;
          svx = Math.abs(svx);
        } else if (sx >= PB_BOARD_W - PB_BUBBLE_R) {
          sx = PB_BOARD_W - PB_BUBBLE_R;
          svx = -Math.abs(svx);
        }

        // Check collision with ceiling or any occupied bubble
        let collided = sy <= PB_BUBBLE_R + 6;
        if (!collided) {
          outer: for (let r = 0; r < PB_ROWS; r++) {
            for (let c = 0; c < PB_COLS; c++) {
              if (grid[r]![c] === null) continue;
              const ctr = cellCenter(r, c);
              if (Math.hypot(sx - ctr.x, sy - ctr.y) <= PB_BUBBLE_R * 1.85) {
                collided = true;
                break outer;
              }
            }
          }
        }

        if (collided) {
          // Snap into closest empty valid hex slot
          let bestR = 0;
          let bestC = 0;
          let bestDist = Infinity;
          for (let r = 0; r < PB_ROWS; r++) {
            const maxC = PB_COLS - (r % 2);
            for (let c = 0; c < maxC; c++) {
              if (grid[r]![c] !== null) continue;
              const ctr = cellCenter(r, c);
              const d = Math.hypot(sx - ctr.x, sy - ctr.y);
              if (d < bestDist) {
                bestDist = d;
                bestR = r;
                bestC = c;
              }
            }
          }
          const copy = grid.map((r) => [...r]);
          copy[bestR]![bestC] = shot.colorIdx;
          const res = resolveGridPop(copy, bestR, bestC, shot.colorIdx);
          grid = res.grid;
          score += res.popped * 10 + res.dropped * 15;
          shot = null;

          // Overflow check on last row
          if (grid[PB_ROWS - 1]!.some((v) => v !== null)) {
            eliminated = true;
          }
        } else {
          shot = { ...shot, x: sx, y: sy, vx: svx };
        }
      }

      // Check full clear bonus
      const anyLeft = grid.some((row) => row.some((v) => v !== null));
      if (!anyLeft) {
        score += 200;
        nextBoards[p] = {
          ...b,
          grid,
          aimAngle,
          currentColor,
          nextColor,
          activeShot: null,
          score,
          shotsFired,
          eliminated: false,
        };
        return {
          ...state,
          boards: { ...state.boards, ...nextBoards },
          prevFire,
          tickCount: nextTick,
          winnerId: p,
          done: true,
        };
      }

      nextBoards[p] = {
        grid,
        aimAngle,
        currentColor,
        nextColor,
        activeShot: shot,
        score,
        shotsFired,
        eliminated,
      };
    }

    const alive = state.players.filter((p) => !nextBoards[p]!.eliminated);
    const done = alive.length <= 1 || nextTick >= 1800;
    let winnerId: string | null = null;
    if (done) {
      if (alive.length === 1) winnerId = alive[0]!;
      else {
        const best = Math.max(...state.players.map((p) => nextBoards[p]!.score));
        winnerId = state.players.find((p) => nextBoards[p]!.score === best) ?? null;
      }
    }

    return {
      ...state,
      boards: nextBoards,
      prevFire,
      tickCount: nextTick,
      winnerId,
      done,
    };
  },

  view(state) {
    return state;
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      scores[p] = state.boards[p]?.score ?? 0;
    }
    return buildScoreResult(
      state.players,
      scores,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

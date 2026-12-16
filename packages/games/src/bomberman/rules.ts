import type { Game, GameResult, LiveInputFrame, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const BM_COLS = 13;
export const BM_ROWS = 11;

export type BmCell = 'empty' | 'wall' | 'brick';
export type BmPowerupKind = 'bomb' | 'range';

export interface BmPlayer {
  readonly playerId: string;
  readonly row: number;
  readonly col: number;
  readonly maxBombs: number;
  readonly blastRange: number;
  readonly alive: boolean;
  readonly cratesBroken: number;
  readonly color: string;
}

export interface BmBomb {
  readonly id: number;
  readonly ownerId: string;
  readonly row: number;
  readonly col: number;
  readonly range: number;
  readonly fuseTicks: number;
}

export interface BmFlame {
  readonly row: number;
  readonly col: number;
  readonly ttl: number;
}

export interface BmPowerup {
  readonly row: number;
  readonly col: number;
  readonly kind: BmPowerupKind;
}

export interface BombermanInput {
  readonly dx: number;
  readonly dy: number;
  readonly fire: boolean;
}

export interface BombermanState {
  readonly players: string[];
  readonly grid: Array<Array<BmCell>>;
  readonly runners: readonly BmPlayer[];
  readonly bombs: readonly BmBomb[];
  readonly flames: readonly BmFlame[];
  readonly powerups: readonly BmPowerup[];
  readonly inputs: Record<string, BombermanInput>;
  readonly prevFire: Record<string, boolean>;
  readonly moveCooldown: Record<string, number>;
  readonly nextBombId: number;
  readonly tickCount: number;
  readonly winnerId: string | null;
  readonly done: boolean;
}

export type BombermanMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'forfeit' };

const BM_COLORS = ['#ef4444', '#14b8a6', '#f59e0b', '#a855f7', '#3b82f6'] as const;
const SPAWNS: ReadonlyArray<[number, number]> = [
  [1, 1],
  [BM_ROWS - 2, BM_COLS - 2],
  [1, BM_COLS - 2],
  [BM_ROWS - 2, 1],
  [Math.floor(BM_ROWS / 2), Math.floor(BM_COLS / 2)],
];

function isSafeZone(r: number, c: number): boolean {
  return SPAWNS.some(([sr, sc]) => Math.abs(sr - r) + Math.abs(sc - c) <= 1);
}

export const bombermanGame: Game<BombermanState, BombermanMove, Record<string, unknown>> = {
  setup(players, _s, rng) {
    const grid: Array<Array<BmCell>> = Array.from({ length: BM_ROWS }, (_, r) =>
      Array.from({ length: BM_COLS }, (_, c): BmCell => {
        if (r === 0 || r === BM_ROWS - 1 || c === 0 || c === BM_COLS - 1) return 'wall';
        if (r % 2 === 0 && c % 2 === 0) return 'wall';
        if (isSafeZone(r, c)) return 'empty';
        return rng.next() < 0.58 ? 'brick' : 'empty';
      })
    );

    const runners: BmPlayer[] = players.map((playerId, idx) => {
      const [row, col] = SPAWNS[idx % SPAWNS.length]!;
      return {
        playerId,
        row,
        col,
        maxBombs: 1,
        blastRange: 2,
        alive: true,
        cratesBroken: 0,
        color: BM_COLORS[idx % BM_COLORS.length]!,
      };
    });

    const inputs: Record<string, BombermanInput> = {};
    const prevFire: Record<string, boolean> = {};
    const moveCooldown: Record<string, number> = {};
    for (const p of players) {
      inputs[p] = { dx: 0, dy: 0, fire: false };
      prevFire[p] = false;
      moveCooldown[p] = 0;
    }

    return {
      players: [...players],
      grid,
      runners,
      bombs: [],
      flames: [],
      powerups: [],
      inputs,
      prevFire,
      moveCooldown,
      nextBombId: 1,
      tickCount: 0,
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match already ended';
    if (!state.players.includes(player)) return 'Not seated in Bomberman';
    if (move.type === 'forfeit') return null;
    if (move.type !== 'input' || !move.frame || typeof move.frame.input !== 'object') return 'Invalid input';
    return null;
  },

  apply(state, player, move) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const runners = state.runners.map((r) => (r.playerId === player ? { ...r, alive: false } : r));
      const alive = runners.filter((r) => r.alive);
      return {
        ...state,
        runners,
        done: alive.length <= 1,
        winnerId: alive[0]?.playerId ?? state.players.find((p) => p !== player) ?? null,
      };
    }
    const raw = move.frame.input;
    return {
      ...state,
      inputs: {
        ...state.inputs,
        [player]: {
          dx: Number.isFinite(raw.dx) ? Math.max(-1, Math.min(1, raw.dx)) : 0,
          dy: Number.isFinite(raw.dy) ? Math.max(-1, Math.min(1, raw.dy)) : 0,
          fire: Boolean(raw.fire),
        },
      },
    };
  },

  tick(state, _dtMs, rng) {
    if (state.done) return state;
    const nextTick = state.tickCount + 1;
    const grid = state.grid.map((row) => [...row]);
    const bombs = state.bombs.map((b) => ({ ...b, fuseTicks: b.fuseTicks - 1 }));
    let flames: BmFlame[] = state.flames
      .map((f) => ({ ...f, ttl: f.ttl - 1 }))
      .filter((f) => f.ttl > 0);
    let powerups = state.powerups.map((p) => ({ ...p }));
    const prevFire = { ...state.prevFire };
    const moveCooldown = { ...state.moveCooldown };
    let nextBombId = state.nextBombId;

    // Move runners + place bombs
    const movedRunners = state.runners.map((r) => {
      if (!r.alive) return r;
      const inp = state.inputs[r.playerId]!;
      let row = r.row;
      let col = r.col;
      let maxBombs = r.maxBombs;
      let blastRange = r.blastRange;

      moveCooldown[r.playerId] = Math.max(0, (moveCooldown[r.playerId] ?? 0) - 1);
      if (moveCooldown[r.playerId] === 0 && (Math.abs(inp.dx) > 0.35 || Math.abs(inp.dy) > 0.35)) {
        const dr = Math.abs(inp.dy) >= Math.abs(inp.dx) ? Math.sign(inp.dy) : 0;
        const dc = dr === 0 ? Math.sign(inp.dx) : 0;
        const nr = row + dr;
        const nc = col + dc;
        const hasBomb = bombs.some((b) => b.row === nr && b.col === nc);
        if (grid[nr]?.[nc] === 'empty' && !hasBomb) {
          row = nr;
          col = nc;
          moveCooldown[r.playerId] = 3;
          const puIdx = powerups.findIndex((p) => p.row === row && p.col === col);
          if (puIdx >= 0) {
            const pu = powerups[puIdx]!;
            powerups.splice(puIdx, 1);
            if (pu.kind === 'bomb') maxBombs++;
            else blastRange++;
          }
        }
      }

      const activeOwned = bombs.filter((b) => b.ownerId === r.playerId).length;
      if (
        inp.fire &&
        !prevFire[r.playerId] &&
        activeOwned < maxBombs &&
        !bombs.some((b) => b.row === row && b.col === col)
      ) {
        bombs.push({
          id: nextBombId++,
          ownerId: r.playerId,
          row,
          col,
          range: blastRange,
          fuseTicks: 32,
        });
      }
      prevFire[r.playerId] = inp.fire;

      return { ...r, row, col, maxBombs, blastRange };
    });

    // Explode bombs whose fuse hit 0 (with chain reactions)
    const remainingBombs = [...bombs];
    const brokenCredits: Record<string, number> = {};
    for (const p of state.players) brokenCredits[p] = 0;

    let detIdx = remainingBombs.findIndex((b) => b.fuseTicks <= 0);
    while (detIdx >= 0) {
      const bomb = remainingBombs.splice(detIdx, 1)[0]!;
      flames.push({ row: bomb.row, col: bomb.col, ttl: 8 });
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
        for (let step = 1; step <= bomb.range; step++) {
          const nr = bomb.row + dr * step;
          const nc = bomb.col + dc * step;
          const cell = grid[nr]?.[nc];
          if (!cell || cell === 'wall') break;
          flames.push({ row: nr, col: nc, ttl: 8 });
          // Chain trigger any bomb caught in flame
          for (const other of remainingBombs) {
            if (other.row === nr && other.col === nc) other.fuseTicks = 0;
          }
          if (cell === 'brick') {
            grid[nr]![nc] = 'empty';
            brokenCredits[bomb.ownerId] = (brokenCredits[bomb.ownerId] ?? 0) + 1;
            if (rng.next() < 0.35) {
              powerups.push({ row: nr, col: nc, kind: rng.int(2) === 0 ? 'bomb' : 'range' });
            }
            break;
          }
        }
      }
      detIdx = remainingBombs.findIndex((b) => b.fuseTicks <= 0);
    }

    const updatedRunners = movedRunners.map((r) => {
      const burned = flames.some((f) => f.row === r.row && f.col === r.col);
      return {
        ...r,
        alive: r.alive && !burned,
        cratesBroken: r.cratesBroken + (brokenCredits[r.playerId] ?? 0),
      };
    });

    const alive = updatedRunners.filter((r) => r.alive);
    const done = alive.length <= 1 || nextTick >= 2000;
    let winnerId: string | null = null;
    if (done) {
      if (alive.length === 1) winnerId = alive[0]!.playerId;
      else {
        const best = Math.max(...updatedRunners.map((r) => r.cratesBroken));
        winnerId = updatedRunners.find((r) => r.cratesBroken === best)?.playerId ?? null;
      }
    }

    return {
      ...state,
      grid,
      runners: updatedRunners,
      bombs: remainingBombs,
      flames,
      powerups,
      prevFire,
      moveCooldown,
      nextBombId,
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
    for (const r of state.runners) {
      scores[r.playerId] = r.cratesBroken * 10 + (r.alive ? 50 : 0);
    }
    return buildScoreResult(
      state.players,
      scores,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

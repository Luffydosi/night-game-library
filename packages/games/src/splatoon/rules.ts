import type { Game, GameResult, LiveInputFrame, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const SPL_COLS = 24;
export const SPL_ROWS = 16;

export interface InklingRunner {
  readonly playerId: string;
  readonly row: number;
  readonly col: number;
  readonly facingR: number;
  readonly facingC: number;
  readonly bombCooldown: number;
  readonly splatCount: number;
  readonly color: string;
}

export interface SplatoonInput {
  readonly dx: number;
  readonly dy: number;
  readonly fire: boolean;
  readonly ability: boolean;
}

export interface SplatoonState {
  readonly players: string[];
  readonly grid: Array<Array<string | null>>; // Owner playerId or null
  readonly inklings: readonly InklingRunner[];
  readonly inputs: Record<string, SplatoonInput>;
  readonly moveCooldown: Record<string, number>;
  readonly tickCount: number;
  readonly maxTicks: number;
  readonly winnerId: string | null;
  readonly done: boolean;
}

export type SplatoonMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'forfeit' };

const SPL_COLORS = ['#ef4444', '#14b8a6', '#f59e0b', '#a855f7', '#3b82f6'] as const;
const SPAWNS: ReadonlyArray<[number, number]> = [
  [2, 2],
  [SPL_ROWS - 3, SPL_COLS - 3],
  [2, SPL_COLS - 3],
  [SPL_ROWS - 3, 2],
  [Math.floor(SPL_ROWS / 2), Math.floor(SPL_COLS / 2)],
];

function paintArea(grid: Array<Array<string | null>>, cr: number, cc: number, radius: number, ownerId: string) {
  for (let dr = -radius; dr <= radius; dr++) {
    for (let dc = -radius; dc <= radius; dc++) {
      const r = cr + dr;
      const c = cc + dc;
      if (r >= 0 && r < SPL_ROWS && c >= 0 && c < SPL_COLS && Math.abs(dr) + Math.abs(dc) <= radius + 1) {
        grid[r]![c] = ownerId;
      }
    }
  }
}

export const splatoonGame: Game<SplatoonState, SplatoonMove, { difficulty?: string }> = {
  setup(players, settings) {
    const grid: Array<Array<string | null>> = Array.from({ length: SPL_ROWS }, () =>
      Array(SPL_COLS).fill(null)
    );
    const inklings: InklingRunner[] = players.map((playerId, idx) => {
      const [row, col] = SPAWNS[idx % SPAWNS.length]!;
      paintArea(grid, row, col, 1, playerId);
      return {
        playerId,
        row,
        col,
        facingR: 0,
        facingC: idx % 2 === 0 ? 1 : -1,
        bombCooldown: 0,
        splatCount: 0,
        color: SPL_COLORS[idx % SPL_COLORS.length]!,
      };
    });
    const inputs: Record<string, SplatoonInput> = {};
    const moveCooldown: Record<string, number> = {};
    for (const p of players) {
      inputs[p] = { dx: 0, dy: 0, fire: false, ability: false };
      moveCooldown[p] = 0;
    }
    return {
      players: [...players],
      grid,
      inklings,
      inputs,
      moveCooldown,
      tickCount: 0,
      maxTicks: settings?.difficulty === 'easy' ? 400 : 600,
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Turf War finished';
    if (!state.players.includes(player)) return 'Not in Splatoon match';
    if (move.type === 'forfeit') return null;
    if (move.type !== 'input' || !move.frame || typeof move.frame.input !== 'object') return 'Invalid input';
    return null;
  },

  apply(state, player, move) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const winnerId = state.players.find((p) => p !== player) ?? state.players[0]!;
      return { ...state, winnerId, done: true };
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
          ability: Boolean(raw.ability),
        },
      },
    };
  },

  tick(state, _dtMs, _rng) {
    if (state.done) return state;
    const nextTick = state.tickCount + 1;
    const grid = state.grid.map((r) => [...r]);
    const moveCooldown = { ...state.moveCooldown };

    const inklings = state.inklings.map((ink) => {
      const inp = state.inputs[ink.playerId]!;
      let row = ink.row;
      let col = ink.col;
      let facingR = ink.facingR;
      let facingC = ink.facingC;
      let bombCooldown = Math.max(0, ink.bombCooldown - 1);

      moveCooldown[ink.playerId] = Math.max(0, (moveCooldown[ink.playerId] ?? 0) - 1);
      if (moveCooldown[ink.playerId] === 0 && (Math.abs(inp.dx) > 0.35 || Math.abs(inp.dy) > 0.35)) {
        const dr = Math.abs(inp.dy) >= Math.abs(inp.dx) ? Math.sign(inp.dy) : 0;
        const dc = dr === 0 ? Math.sign(inp.dx) : 0;
        facingR = dr;
        facingC = dc;
        row = Math.max(0, Math.min(SPL_ROWS - 1, row + dr));
        col = Math.max(0, Math.min(SPL_COLS - 1, col + dc));
        const inOwnInk = grid[row]![col] === ink.playerId;
        moveCooldown[ink.playerId] = inOwnInk ? 1 : 2;
        grid[row]![col] = ink.playerId;
      }

      if (inp.fire) {
        for (let step = 0; step <= 2; step++) {
          const tr = Math.max(0, Math.min(SPL_ROWS - 1, row + facingR * step));
          const tc = Math.max(0, Math.min(SPL_COLS - 1, col + facingC * step));
          grid[tr]![tc] = ink.playerId;
        }
      }

      if (inp.ability && bombCooldown === 0) {
        paintArea(grid, row, col, 2, ink.playerId);
        bombCooldown = 40;
      }

      return { ...ink, row, col, facingR, facingC, bombCooldown };
    });

    const done = nextTick >= state.maxTicks;
    let winnerId: string | null = null;
    if (done) {
      const counts: Record<string, number> = {};
      for (const p of state.players) counts[p] = 0;
      for (const row of grid) {
        for (const cell of row) {
          if (cell && counts[cell] !== undefined) counts[cell]! += 1;
        }
      }
      const best = Math.max(...state.players.map((p) => counts[p] ?? 0));
      winnerId = state.players.find((p) => (counts[p] ?? 0) === best) ?? null;
    }

    return {
      ...state,
      grid,
      inklings,
      moveCooldown,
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
    const counts: Record<string, number> = {};
    for (const p of state.players) counts[p] = 0;
    for (const row of state.grid) {
      for (const cell of row) {
        if (cell && counts[cell] !== undefined) counts[cell]! += 1;
      }
    }
    return buildScoreResult(
      state.players,
      counts,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

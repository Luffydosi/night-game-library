import type { Game, GameResult, LiveInputFrame, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const TETRIS_COLS = 10;
export const TETRIS_ROWS = 20;

export type TetrominoKind = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

const TETROMINO_SHAPES: Record<TetrominoKind, ReadonlyArray<ReadonlyArray<[number, number]>>> = {
  I: [
    [[0, 1], [1, 1], [2, 1], [3, 1]],
    [[2, 0], [2, 1], [2, 2], [2, 3]],
    [[0, 2], [1, 2], [2, 2], [3, 2]],
    [[1, 0], [1, 1], [1, 2], [1, 3]],
  ],
  O: [
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
  ],
  T: [
    [[1, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [1, 2]],
    [[1, 0], [0, 1], [1, 1], [1, 2]],
  ],
  S: [
    [[1, 0], [2, 0], [0, 1], [1, 1]],
    [[1, 0], [1, 1], [2, 1], [2, 2]],
    [[1, 1], [2, 1], [0, 2], [1, 2]],
    [[0, 0], [0, 1], [1, 1], [1, 2]],
  ],
  Z: [
    [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[2, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [1, 2], [2, 2]],
    [[1, 0], [0, 1], [1, 1], [0, 2]],
  ],
  J: [
    [[0, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 2]],
    [[1, 0], [1, 1], [0, 2], [1, 2]],
  ],
  L: [
    [[2, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 1], [1, 1], [2, 1], [0, 2]],
    [[0, 0], [1, 0], [1, 1], [1, 2]],
  ],
};

export const TETRIS_COLORS: Record<TetrominoKind | 'G', string> = {
  I: '#06b6d4',
  O: '#eab308',
  T: '#a855f7',
  S: '#22c55e',
  Z: '#ef4444',
  J: '#3b82f6',
  L: '#f97316',
  G: '#64748b',
};

export type TetrisCell = TetrominoKind | 'G' | null;

export interface ActivePiece {
  readonly kind: TetrominoKind;
  readonly rot: number; // 0..3
  readonly x: number;
  readonly y: number;
}

export interface TetrisBoard {
  readonly grid: Array<Array<TetrisCell>>; // 20 x 10
  readonly active: ActivePiece;
  readonly bag: TetrominoKind[];
  readonly nextKind: TetrominoKind;
  readonly nextQueue: readonly TetrominoKind[];
  readonly holdKind: TetrominoKind | null;
  readonly holdUsed: boolean;
  readonly score: number;
  readonly lines: number;
  readonly level: number;
  readonly pendingGarbage: number;
  readonly gravityCounter: number;
  readonly eliminated: boolean;
  readonly clearBanner: string | null;
}

export interface TetrisInput {
  readonly dx: number;
  readonly dy: number;
  readonly fire: boolean;
  readonly ability: boolean;
  readonly hold: boolean;
}

export interface TetrisState {
  readonly players: string[];
  readonly boards: Record<string, TetrisBoard>;
  readonly inputs: Record<string, TetrisInput>;
  readonly prevEdges: Record<string, { dx: number; rot: boolean; fire: boolean; hold: boolean }>;
  readonly tickCount: number;
  readonly winnerId: string | null;
  readonly done: boolean;
}

export type TetrisMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'forfeit' };

const KINDS: readonly TetrominoKind[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

function refillBag(bag: readonly TetrominoKind[], rng: Rng): TetrominoKind[] {
  let out = [...bag];
  while (out.length < 4) {
    out = [...out, ...rng.shuffle(KINDS)];
  }
  return out;
}

export function computeGhostY(grid: readonly (readonly TetrisCell[])[], piece: ActivePiece): number {
  let y = piece.y;
  while (!collides(grid, { ...piece, y: y + 1 })) {
    y += 1;
  }
  return y;
}

export function getPieceBlocks(piece: ActivePiece): Array<{ x: number; y: number }> {
  return TETROMINO_SHAPES[piece.kind][piece.rot % 4]!.map(([dx, dy]) => ({
    x: piece.x + dx,
    y: piece.y + dy,
  }));
}

function collides(grid: readonly (readonly TetrisCell[])[], piece: ActivePiece): boolean {
  for (const b of getPieceBlocks(piece)) {
    if (b.x < 0 || b.x >= TETRIS_COLS || b.y >= TETRIS_ROWS) return true;
    if (b.y >= 0 && grid[b.y]![b.x] !== null) return true;
  }
  return false;
}

function spawnPiece(kind: TetrominoKind): ActivePiece {
  return { kind, rot: 0, x: 3, y: 0 };
}

export const tetrisGame: Game<TetrisState, TetrisMove, Record<string, unknown>> = {
  setup(players, _s, rng) {
    const startBag = [...rng.shuffle(KINDS), ...rng.shuffle(KINDS)];
    const firstKind = startBag[0]!;
    const secondKind = startBag[1]!;
    const thirdKind = startBag[2]!;
    const fourthKind = startBag[3]!;
    const restBag = startBag.slice(4);

    const boards: Record<string, TetrisBoard> = {};
    const inputs: Record<string, TetrisInput> = {};
    const prevEdges: Record<string, { dx: number; rot: boolean; fire: boolean; hold: boolean }> = {};

    for (const p of players) {
      boards[p] = {
        grid: Array.from({ length: TETRIS_ROWS }, () => Array(TETRIS_COLS).fill(null)),
        active: spawnPiece(firstKind),
        bag: [...restBag],
        nextKind: secondKind,
        nextQueue: [secondKind, thirdKind, fourthKind],
        holdKind: null,
        holdUsed: false,
        score: 0,
        lines: 0,
        level: 1,
        pendingGarbage: 0,
        gravityCounter: 0,
        eliminated: false,
        clearBanner: null,
      };
      inputs[p] = { dx: 0, dy: 0, fire: false, ability: false, hold: false };
      prevEdges[p] = { dx: 0, rot: false, fire: false, hold: false };
    }

    return {
      players: [...players],
      boards,
      inputs,
      prevEdges,
      tickCount: 0,
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match already ended';
    if (!state.players.includes(player)) return 'Not seated in Tetris';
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
    const raw = move.frame.input as {
      dx?: number;
      dy?: number;
      fire?: boolean;
      ability?: boolean;
      hold?: boolean;
    };
    return {
      ...state,
      inputs: {
        ...state.inputs,
        [player]: {
          dx: Number.isFinite(raw.dx) ? Math.max(-1, Math.min(1, raw.dx!)) : 0,
          dy: Number.isFinite(raw.dy) ? Math.max(-1, Math.min(1, raw.dy!)) : 0,
          fire: Boolean(raw.fire),
          ability: Boolean(raw.ability),
          hold: Boolean(raw.hold),
        },
      },
    };
  },

  tick(state, _dtMs, rng) {
    if (state.done) return state;
    const nextTick = state.tickCount + 1;
    const nextBoards: Record<string, TetrisBoard> = {};
    const prevEdges = { ...state.prevEdges };
    const incomingGarbage: Record<string, number> = {};
    for (const p of state.players) incomingGarbage[p] = 0;

    for (let idx = 0; idx < state.players.length; idx++) {
      const p = state.players[idx]!;
      const b = state.boards[p]!;
      if (b.eliminated) {
        nextBoards[p] = b;
        continue;
      }

      const inp = state.inputs[p]!;
      const prev = prevEdges[p]!;
      let grid = b.grid.map((r) => [...r]);
      let active = { ...b.active };
      let bag = [...b.bag];
      let nextKind = b.nextKind;
      let nextQueue = [...b.nextQueue];
      let holdKind = b.holdKind;
      let holdUsed = b.holdUsed;
      let score = b.score;
      let lines = b.lines;
      let level = b.level;
      let pendingGarbage = b.pendingGarbage;
      let gravityCounter = b.gravityCounter + 1;
      let eliminated = false;
      let clearBanner = b.clearBanner;

      // Hold piece swap (Shift / Hold button) once per lock
      if (inp.hold && !prev.hold && !holdUsed) {
        const curKind = active.kind;
        if (holdKind) {
          active = spawnPiece(holdKind);
        } else {
          const freshBag = refillBag(bag, rng);
          const spawnedKind = nextQueue[0] ?? nextKind;
          nextQueue = [...nextQueue.slice(1), freshBag[0]!];
          bag = freshBag.slice(1);
          nextKind = nextQueue[0]!;
          active = spawnPiece(spawnedKind);
        }
        holdKind = curKind;
        holdUsed = true;
      }

      // Apply horizontal edge shift or tap
      const dxSign = inp.dx > 0.35 ? 1 : inp.dx < -0.35 ? -1 : 0;
      if (dxSign !== 0 && (dxSign !== prev.dx || nextTick % 3 === 0)) {
        const moved = { ...active, x: active.x + dxSign };
        if (!collides(grid, moved)) active = moved;
      }

      // Rotate on ability or Up (dy < -0.5)
      const wantsRot = inp.ability || inp.dy < -0.5;
      if (wantsRot && !prev.rot) {
        const nextRot = (active.rot + 1) % 4;
        for (const kickX of [0, -1, 1, -2, 2]) {
          const rotated = { ...active, rot: nextRot, x: active.x + kickX };
          if (!collides(grid, rotated)) {
            active = rotated;
            break;
          }
        }
      }

      let locked = false;
      // Hard drop
      if (inp.fire && !prev.fire) {
        while (!collides(grid, { ...active, y: active.y + 1 })) {
          active = { ...active, y: active.y + 1 };
          score += 2;
        }
        locked = true;
      } else {
        const gravityTicks = inp.dy > 0.4 ? 1 : Math.max(2, 10 - Math.min(8, level));
        if (gravityCounter >= gravityTicks) {
          gravityCounter = 0;
          const fallen = { ...active, y: active.y + 1 };
          if (!collides(grid, fallen)) {
            active = fallen;
            if (inp.dy > 0.4) score += 1;
          } else {
            locked = true;
          }
        }
      }

      prevEdges[p] = { dx: dxSign, rot: wantsRot, fire: inp.fire, hold: inp.hold };

      if (locked) {
        holdUsed = false;
        clearBanner = null;
        for (const blk of getPieceBlocks(active)) {
          if (blk.y >= 0 && blk.y < TETRIS_ROWS && blk.x >= 0 && blk.x < TETRIS_COLS) {
            grid[blk.y]![blk.x] = active.kind;
          }
        }
        // Clear full rows
        const remainingRows = grid.filter((row) => row.some((c) => c === null));
        const cleared = TETRIS_ROWS - remainingRows.length;
        if (cleared > 0) {
          const empty = Array.from({ length: cleared }, () => Array<TetrisCell>(TETRIS_COLS).fill(null));
          grid = [...empty, ...remainingRows];
          lines += cleared;
          level = 1 + Math.floor(lines / 10);
          const ptsTable = [0, 100, 300, 500, 800];
          score += (ptsTable[cleared] ?? 800) * level;
          clearBanner = cleared === 4 ? 'TETRIS!' : cleared === 3 ? 'TRIPLE!' : cleared === 2 ? 'DOUBLE' : 'SINGLE';
          const garbageSent = cleared === 2 ? 1 : cleared === 3 ? 2 : cleared >= 4 ? 4 : 0;
          if (garbageSent > 0) {
            // Distribute garbage to next active opponent
            for (let k = 1; k < state.players.length; k++) {
              const target = state.players[(idx + k) % state.players.length]!;
              if (!state.boards[target]!.eliminated) {
                incomingGarbage[target] = (incomingGarbage[target] ?? 0) + garbageSent;
                break;
              }
            }
          }
        }

        // Apply pending garbage rows from opponents
        if (pendingGarbage > 0) {
          const gCount = Math.min(6, pendingGarbage);
          const gapCol = rng.int(TETRIS_COLS);
          const garbageRows = Array.from({ length: gCount }, () =>
            Array.from({ length: TETRIS_COLS }, (_, col): TetrisCell => (col === gapCol ? null : 'G'))
          );
          grid = [...grid.slice(gCount), ...garbageRows];
          pendingGarbage = 0;
        }

        const freshBag = refillBag(bag, rng);
        const spawn = spawnPiece(nextQueue[0] ?? nextKind);
        nextQueue = [...nextQueue.slice(1), freshBag[0]!];
        nextKind = nextQueue[0]!;
        bag = freshBag.slice(1);
        active = spawn;
        if (collides(grid, active)) {
          eliminated = true;
        }
      }

      nextBoards[p] = {
        grid,
        active,
        bag,
        nextKind,
        nextQueue,
        holdKind,
        holdUsed,
        score,
        lines,
        level,
        pendingGarbage,
        gravityCounter,
        eliminated,
        clearBanner,
      };
    }

    // Queue garbage additions
    for (const p of state.players) {
      const addG = incomingGarbage[p] ?? 0;
      if (addG > 0 && !nextBoards[p]!.eliminated) {
        nextBoards[p] = { ...nextBoards[p]!, pendingGarbage: nextBoards[p]!.pendingGarbage + addG };
      }
    }

    const alive = state.players.filter((p) => !nextBoards[p]!.eliminated);
    const done = alive.length <= 1 || nextTick >= 2400;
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
      prevEdges,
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

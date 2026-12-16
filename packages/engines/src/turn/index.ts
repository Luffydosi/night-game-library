import type { Rng } from '../core/types';

export interface TurnOrderState {
  readonly players: readonly string[];
  readonly currentIndex: number;
  readonly direction: 1 | -1;
  readonly round: number;
  readonly phase: string;
  readonly skipped: Readonly<Record<string, boolean>>;
}

export function createTurnOrder(
  players: readonly string[],
  initialPhase = 'main'
): TurnOrderState {
  if (players.length === 0) {
    throw new RangeError('createTurnOrder requires at least 1 player');
  }
  return {
    players: players.slice(),
    currentIndex: 0,
    direction: 1,
    round: 1,
    phase: initialPhase,
    skipped: {},
  };
}

export function currentTurnPlayer(state: TurnOrderState): string {
  return state.players[state.currentIndex]!;
}

export function advanceTurn(state: TurnOrderState, steps = 1): TurnOrderState {
  const n = state.players.length;
  if (n === 0 || steps <= 0) return state;

  let idx = state.currentIndex;
  let round = state.round;
  let remainingSteps = steps;
  const skipped = { ...state.skipped };

  let safety = 0;
  const maxIterations = n * (steps + 2);
  while (remainingSteps > 0 && safety < maxIterations) {
    safety++;
    const nextIdx = (idx + state.direction + n) % n;
    if (
      (state.direction === 1 && nextIdx <= idx) ||
      (state.direction === -1 && nextIdx >= idx)
    ) {
      round++;
    }
    idx = nextIdx;
    const candidate = state.players[idx]!;
    if (skipped[candidate]) {
      delete skipped[candidate];
      continue;
    }
    remainingSteps--;
  }

  return {
    ...state,
    currentIndex: idx,
    round,
    skipped,
  };
}

export function reverseTurnDirection(state: TurnOrderState): TurnOrderState {
  return {
    ...state,
    direction: state.direction === 1 ? -1 : 1,
  };
}

export function setTurnPhase(state: TurnOrderState, phase: string): TurnOrderState {
  return {
    ...state,
    phase,
  };
}

export function setPlayerSkipped(
  state: TurnOrderState,
  playerId: string,
  isSkipped = true
): TurnOrderState {
  const skipped = { ...state.skipped };
  if (isSkipped) {
    skipped[playerId] = true;
  } else {
    delete skipped[playerId];
  }
  return { ...state, skipped };
}

export interface GridCoord {
  readonly row: number;
  readonly col: number;
}

export function createGrid<T>(
  rows: number,
  cols: number,
  fill: T | ((row: number, col: number) => T)
): T[][] {
  const grid: T[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: T[] = [];
    for (let c = 0; c < cols; c++) {
      row.push(typeof fill === 'function' ? (fill as (r: number, c: number) => T)(r, c) : fill);
    }
    grid.push(row);
  }
  return grid;
}

export function cloneGrid<T>(grid: readonly (readonly T[])[]): T[][] {
  return grid.map((row) => row.slice());
}

export function inGridBounds<T>(
  grid: readonly (readonly T[])[],
  row: number,
  col: number
): boolean {
  return row >= 0 && row < grid.length && col >= 0 && col < (grid[row]?.length ?? 0);
}

export function getGridCell<T>(
  grid: readonly (readonly T[])[],
  row: number,
  col: number
): T | undefined {
  if (!inGridBounds(grid, row, col)) return undefined;
  return grid[row]![col];
}

export function setGridCell<T>(
  grid: readonly (readonly T[])[],
  row: number,
  col: number,
  value: T
): T[][] {
  if (!inGridBounds(grid, row, col)) {
    throw new RangeError(`Grid coordinate (${row}, ${col}) out of bounds`);
  }
  const next = cloneGrid(grid);
  next[row]![col] = value;
  return next;
}

const ORTHO_DIRS: readonly [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

const DIAG_DIRS: readonly [number, number][] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

const ALL_DIRS: readonly [number, number][] = [...ORTHO_DIRS, ...DIAG_DIRS];

function collectNeighbors(
  row: number,
  col: number,
  rows: number,
  cols: number,
  dirs: readonly [number, number][]
): GridCoord[] {
  const out: GridCoord[] = [];
  for (const [dr, dc] of dirs) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
      out.push({ row: nr, col: nc });
    }
  }
  return out;
}

export function orthogonalNeighbors(
  row: number,
  col: number,
  rows: number,
  cols: number
): GridCoord[] {
  return collectNeighbors(row, col, rows, cols, ORTHO_DIRS);
}

export function diagonalNeighbors(
  row: number,
  col: number,
  rows: number,
  cols: number
): GridCoord[] {
  return collectNeighbors(row, col, rows, cols, DIAG_DIRS);
}

export function allNeighbors(
  row: number,
  col: number,
  rows: number,
  cols: number
): GridCoord[] {
  return collectNeighbors(row, col, rows, cols, ALL_DIRS);
}

export interface AxialCoord {
  readonly q: number;
  readonly r: number;
}

const HEX_DIRECTIONS: readonly [number, number][] = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

export function hexNeighbors(q: number, r: number): AxialCoord[] {
  return HEX_DIRECTIONS.map(([dq, dr]) => ({ q: q + dq, r: r + dr }));
}

export function hexDistance(a: AxialCoord, b: AxialCoord): number {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  const ds = -a.q - a.r - (-b.q - b.r);
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(ds)) / 2;
}

export interface LineMatch<T> {
  readonly value: T;
  readonly cells: readonly GridCoord[];
}

const LINE_DIRECTIONS: readonly [number, number][] = [
  [0, 1],  // horizontal
  [1, 0],  // vertical
  [1, 1],  // diagonal down-right
  [1, -1], // diagonal down-left
];

export function detectLineInARow<T>(
  grid: readonly (readonly T[])[],
  winLength: number,
  isOccupied: (cell: T) => boolean = (cell) => cell !== null && cell !== undefined && cell !== ''
): LineMatch<T> | null {
  if (winLength <= 0 || grid.length === 0) return null;
  const rows = grid.length;

  for (let r = 0; r < rows; r++) {
    const cols = grid[r]!.length;
    for (let c = 0; c < cols; c++) {
      const val = grid[r]![c]!;
      if (!isOccupied(val)) continue;

      for (const [dr, dc] of LINE_DIRECTIONS) {
        const cells: GridCoord[] = [{ row: r, col: c }];
        let matched = true;
        for (let k = 1; k < winLength; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (!inGridBounds(grid, nr, nc) || grid[nr]![nc] !== val) {
            matched = false;
            break;
          }
          cells.push({ row: nr, col: nc });
        }
        if (matched) {
          return { value: val, cells };
        }
      }
    }
  }

  return null;
}

export function rollDice(count: number, sides: number, rng: Rng): number[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`rollDice count must be a non-negative integer, got ${count}`);
  }
  if (!Number.isInteger(sides) || sides < 1) {
    throw new RangeError(`rollDice sides must be >= 1, got ${sides}`);
  }
  const dice: number[] = [];
  for (let i = 0; i < count; i++) {
    dice.push(rng.int(sides) + 1);
  }
  return dice;
}

export function sumDice(dice: readonly number[]): number {
  let total = 0;
  for (const d of dice) total += d;
  return total;
}

export type ResourceBag = Record<string, number>;

export function createResourceBank(initial: Readonly<ResourceBag> = {}): ResourceBag {
  return { ...initial };
}

export function hasResources(
  bag: Readonly<ResourceBag>,
  cost: Readonly<ResourceBag>
): boolean {
  for (const [key, amount] of Object.entries(cost)) {
    if (amount < 0) return false;
    if ((bag[key] ?? 0) < amount) return false;
  }
  return true;
}

export function addResources(
  bag: Readonly<ResourceBag>,
  delta: Readonly<ResourceBag>
): ResourceBag {
  const next: ResourceBag = { ...bag };
  for (const [key, amount] of Object.entries(delta)) {
    next[key] = (next[key] ?? 0) + amount;
  }
  return next;
}

export function spendResources(
  bag: Readonly<ResourceBag>,
  cost: Readonly<ResourceBag>
): ResourceBag | null {
  if (!hasResources(bag, cost)) return null;
  const next: ResourceBag = { ...bag };
  for (const [key, amount] of Object.entries(cost)) {
    next[key] = (next[key] ?? 0) - amount;
  }
  return next;
}

export function transferResources(
  from: Readonly<ResourceBag>,
  to: Readonly<ResourceBag>,
  amount: Readonly<ResourceBag>
): { from: ResourceBag; to: ResourceBag } | null {
  const nextFrom = spendResources(from, amount);
  if (!nextFrom) return null;
  const nextTo = addResources(to, amount);
  return { from: nextFrom, to: nextTo };
}

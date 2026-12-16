import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const SUDOKU_SIZE = 9;
export const SUDOKU_CLUES = 38;
export const SUDOKU_BLANKS = SUDOKU_SIZE * SUDOKU_SIZE - SUDOKU_CLUES; // 43

const BASE_SOLUTION: readonly (readonly number[])[] = [
  [1, 2, 3, 4, 5, 6, 7, 8, 9],
  [4, 5, 6, 7, 8, 9, 1, 2, 3],
  [7, 8, 9, 1, 2, 3, 4, 5, 6],
  [2, 3, 4, 5, 6, 7, 8, 9, 1],
  [5, 6, 7, 8, 9, 1, 2, 3, 4],
  [8, 9, 1, 2, 3, 4, 5, 6, 7],
  [3, 4, 5, 6, 7, 8, 9, 1, 2],
  [6, 7, 8, 9, 1, 2, 3, 4, 5],
  [9, 1, 2, 3, 4, 5, 6, 7, 8],
];

export type SudokuMove =
  | { type: 'set_cell'; row: number; col: number; value: number }
  | { type: 'clear_cell'; row: number; col: number }
  | { type: 'forfeit' };

export interface SudokuRaceState {
  players: string[];
  givens: boolean[][];
  puzzle: number[][];
  solution: number[][];
  boards: Record<string, number[][]>;
  forfeited: Record<string, boolean>;
  winnerId: string | null;
  done: boolean;
  lastAction: string;
}

export interface SudokuProgressSummary {
  filledCount: number;
  blankFilled: number;
  totalBlanks: number;
  forfeited: boolean;
}

export interface SudokuRaceViewState {
  players: string[];
  givens: boolean[][];
  board: number[][];
  forfeited: boolean;
  progressCounts: Record<string, SudokuProgressSummary>;
  solution: number[][] | null;
  winnerId: string | null;
  done: boolean;
  scores: Record<string, number> | null;
  lastAction: string;
}

function cloneNumberGrid(grid: readonly (readonly number[])[]): number[][] {
  return grid.map((row) => [...row]);
}

function cloneBoolGrid(grid: readonly (readonly boolean[])[]): boolean[][] {
  return grid.map((row) => [...row]);
}

function isValidCoord(row: unknown, col: unknown): row is number {
  return (
    typeof row === 'number' &&
    typeof col === 'number' &&
    Number.isInteger(row) &&
    Number.isInteger(col) &&
    row >= 0 &&
    row < SUDOKU_SIZE &&
    col >= 0 &&
    col < SUDOKU_SIZE
  );
}

function hasAllNineDigits(vals: readonly number[]): boolean {
  let mask = 0;
  for (let i = 0; i < SUDOKU_SIZE; i++) {
    const v = vals[i];
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 9) return false;
    const bit = 1 << v;
    if ((mask & bit) !== 0) return false;
    mask |= bit;
  }
  return mask === 0b1111111110;
}

export function isValidSudokuGrid(grid: readonly (readonly number[])[]): boolean {
  if (!Array.isArray(grid) || grid.length !== SUDOKU_SIZE) return false;
  for (let r = 0; r < SUDOKU_SIZE; r++) {
    const row = grid[r];
    if (!Array.isArray(row) || row.length !== SUDOKU_SIZE) return false;
    if (!hasAllNineDigits(row)) return false;
  }

  for (let c = 0; c < SUDOKU_SIZE; c++) {
    const colVals: number[] = [];
    for (let r = 0; r < SUDOKU_SIZE; r++) {
      colVals.push(grid[r]![c]!);
    }
    if (!hasAllNineDigits(colVals)) return false;
  }

  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      const boxVals: number[] = [];
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          boxVals.push(grid[br * 3 + dr]![bc * 3 + dc]!);
        }
      }
      if (!hasAllNineDigits(boxVals)) return false;
    }
  }

  return true;
}

function isBoardFilled(grid: readonly (readonly number[])[]): boolean {
  for (let r = 0; r < SUDOKU_SIZE; r++) {
    for (let c = 0; c < SUDOKU_SIZE; c++) {
      const v = grid[r]![c]!;
      if (v < 1 || v > 9) return false;
    }
  }
  return true;
}

function generateSudokuPuzzle(rng: Rng): {
  solution: number[][];
  puzzle: number[][];
  givens: boolean[][];
} {
  const digits = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const bandOrder = rng.shuffle([0, 1, 2]);
  const stackOrder = rng.shuffle([0, 1, 2]);
  const rowOrder: number[] = [];
  for (const b of bandOrder) {
    for (const r of rng.shuffle([0, 1, 2])) {
      rowOrder.push(b * 3 + r);
    }
  }
  const colOrder: number[] = [];
  for (const s of stackOrder) {
    for (const c of rng.shuffle([0, 1, 2])) {
      colOrder.push(s * 3 + c);
    }
  }

  const transpose = rng.next() < 0.5;
  const solution = Array.from({ length: SUDOKU_SIZE }, (_, r) =>
    Array.from({ length: SUDOKU_SIZE }, (_, c) => {
      const srcR = rowOrder[transpose ? c : r]!;
      const srcC = colOrder[transpose ? r : c]!;
      const baseDigit = BASE_SOLUTION[srcR]![srcC]!;
      return digits[baseDigit - 1]!;
    })
  );

  const coords: Array<[number, number]> = [];
  for (let r = 0; r < SUDOKU_SIZE; r++) {
    for (let c = 0; c < SUDOKU_SIZE; c++) {
      coords.push([r, c]);
    }
  }
  const shuffledCoords = rng.shuffle(coords);

  const givens = Array.from({ length: SUDOKU_SIZE }, () => Array<boolean>(SUDOKU_SIZE).fill(false));
  const puzzle = Array.from({ length: SUDOKU_SIZE }, () => Array<number>(SUDOKU_SIZE).fill(0));

  for (let i = 0; i < SUDOKU_CLUES; i++) {
    const [r, c] = shuffledCoords[i]!;
    givens[r]![c] = true;
    puzzle[r]![c] = solution[r]![c]!;
  }

  return { solution, puzzle, givens };
}

function countFilled(
  board: readonly (readonly number[])[],
  givens: readonly (readonly boolean[])[]
): { filledCount: number; blankFilled: number } {
  let filledCount = 0;
  let blankFilled = 0;
  for (let r = 0; r < SUDOKU_SIZE; r++) {
    for (let c = 0; c < SUDOKU_SIZE; c++) {
      if (board[r]![c]! !== 0) {
        filledCount++;
        if (!givens[r]![c]) blankFilled++;
      }
    }
  }
  return { filledCount, blankFilled };
}

function countCorrectNonGivens(
  board: readonly (readonly number[])[],
  solution: readonly (readonly number[])[],
  givens: readonly (readonly boolean[])[]
): number {
  let correct = 0;
  for (let r = 0; r < SUDOKU_SIZE; r++) {
    for (let c = 0; c < SUDOKU_SIZE; c++) {
      if (!givens[r]![c] && board[r]![c] === solution[r]![c]) {
        correct++;
      }
    }
  }
  return correct;
}

function computeScores(state: SudokuRaceState): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const p of state.players) {
    if (p === state.winnerId) {
      scores[p] = 100;
    } else {
      scores[p] = countCorrectNonGivens(state.boards[p]!, state.solution, state.givens);
    }
  }
  return scores;
}

export const sudokuRaceGame: Game<SudokuRaceState, SudokuMove, Record<string, never>> = {
  setup(players, _s, rng) {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`Sudoku Race supports 2-5 players, got ${players.length}`);
    }
    const { solution, puzzle, givens } = generateSudokuPuzzle(rng);
    const boards: Record<string, number[][]> = {};
    const forfeited: Record<string, boolean> = {};
    for (const p of players) {
      boards[p] = cloneNumberGrid(puzzle);
      forfeited[p] = false;
    }
    return {
      players: [...players],
      givens,
      puzzle,
      solution,
      boards,
      forfeited,
      winnerId: null,
      done: false,
      lastAction: `Race started (${SUDOKU_CLUES} clues, ${SUDOKU_BLANKS} cells to solve)`,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is already finished';
    const board = state.boards[player];
    if (!board) return 'Unknown player';
    if (state.forfeited[player]) return 'You already forfeited';

    if (move.type === 'forfeit') return null;

    if (!isValidCoord(move.row, move.col)) return 'Coordinates out of bounds';
    if (state.givens[move.row]![move.col]) return 'Cannot modify a starting clue';

    if (move.type === 'set_cell') {
      if (
        typeof move.value !== 'number' ||
        !Number.isInteger(move.value) ||
        move.value < 1 ||
        move.value > 9
      ) {
        return 'Value must be an integer 1..9';
      }
      return null;
    }

    if (move.type === 'clear_cell') {
      return null;
    }

    return 'Unknown move type';
  },

  apply(state, player, move, _rng) {
    if (move.type === 'forfeit') {
      const nextForfeited = { ...state.forfeited, [player]: true };
      const allForfeited = state.players.every((p) => Boolean(nextForfeited[p]));
      return {
        ...state,
        forfeited: nextForfeited,
        done: allForfeited,
        winnerId: null,
        lastAction: `${player} forfeited`,
      };
    }

    const nextBoard = cloneNumberGrid(state.boards[player]!);
    if (move.type === 'set_cell') {
      nextBoard[move.row]![move.col] = move.value;
    } else {
      nextBoard[move.row]![move.col] = 0;
    }

    const nextBoards = { ...state.boards, [player]: nextBoard };
    const solved = move.type === 'set_cell' && isBoardFilled(nextBoard) && isValidSudokuGrid(nextBoard);

    if (solved) {
      return {
        ...state,
        boards: nextBoards,
        winnerId: player,
        done: true,
        lastAction: `${player} completed the Sudoku!`,
      };
    }

    const { filledCount } = countFilled(nextBoard, state.givens);
    return {
      ...state,
      boards: nextBoards,
      lastAction: `${player} updated (${move.row + 1},${move.col + 1}) · ${filledCount}/81`,
    };
  },

  view(state, viewer): SudokuRaceViewState {
    const viewerBoard = state.boards[viewer] ?? state.puzzle;
    const progressCounts: Record<string, SudokuProgressSummary> = {};
    for (const p of state.players) {
      const { filledCount, blankFilled } = countFilled(state.boards[p]!, state.givens);
      progressCounts[p] = {
        filledCount,
        blankFilled,
        totalBlanks: SUDOKU_BLANKS,
        forfeited: Boolean(state.forfeited[p]),
      };
    }

    // STRICT HIDDEN INFO: Never expose solution or other players' boards while !state.done.
    return {
      players: state.players,
      givens: cloneBoolGrid(state.givens),
      board: cloneNumberGrid(viewerBoard),
      forfeited: Boolean(state.forfeited[viewer]),
      progressCounts,
      solution: state.done ? cloneNumberGrid(state.solution) : null,
      winnerId: state.winnerId,
      done: state.done,
      scores: state.done ? computeScores(state) : null,
      lastAction: state.lastAction,
    };
  },

  result(state) {
    if (!state.done) return null;
    const scores = computeScores(state);
    return buildScoreResult(state.players, scores, {
      rankOrder: 'desc',
      ...(state.winnerId ? { winnerIds: [state.winnerId] } : {}),
    });
  },

  onTimeout(state, _rng) {
    if (state.done) return state;
    const nextForfeited = { ...state.forfeited };
    for (const p of state.players) {
      nextForfeited[p] = true;
    }
    return {
      ...state,
      forfeited: nextForfeited,
      done: true,
      winnerId: null,
      lastAction: 'Match timed out',
    };
  },
};

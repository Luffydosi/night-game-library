import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface OthelloState {
  players: string[];
  board: (number | null)[]; // 64 cells
  turnIndex: number;
  done: boolean;
}

export interface OthelloMove {
  type: 'place';
  row: number;
  col: number;
}

const DIRS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
] as const;

export function getOthelloFlips(
  board: (number | null)[],
  playerIdx: number,
  row: number,
  col: number
): number[] {
  if (board[row * 8 + col] !== null) return [];
  const opp = 1 - playerIdx;
  const flips: number[] = [];
  for (const [dr, dc] of DIRS) {
    const line: number[] = [];
    let r = row + dr;
    let c = col + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === opp) {
      line.push(r * 8 + c);
      r += dr;
      c += dc;
    }
    if (line.length > 0 && r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === playerIdx) {
      flips.push(...line);
    }
  }
  return flips;
}

export function hasOthelloMove(board: (number | null)[], playerIdx: number): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (getOthelloFlips(board, playerIdx, r, c).length > 0) return true;
    }
  }
  return false;
}

export const othelloGame: Game<OthelloState, OthelloMove, Record<string, never>> = {
  setup(players) {
    const board = Array<number | null>(64).fill(null);
    board[3 * 8 + 3] = 1;
    board[3 * 8 + 4] = 0;
    board[4 * 8 + 3] = 0;
    board[4 * 8 + 4] = 1;
    return {
      players: [...players],
      board,
      turnIndex: 0,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'place') return 'Invalid move';
    if (
      !Number.isInteger(move.row) ||
      !Number.isInteger(move.col) ||
      move.row < 0 ||
      move.row >= 8 ||
      move.col < 0 ||
      move.col >= 8
    ) {
      return 'Out of bounds';
    }
    if (getOthelloFlips(state.board, state.turnIndex, move.row, move.col).length === 0) {
      return 'Move does not flip any discs';
    }
    return null;
  },

  apply(state, _player, move) {
    const flips = getOthelloFlips(state.board, state.turnIndex, move.row, move.col);
    const board = [...state.board];
    board[move.row * 8 + move.col] = state.turnIndex;
    for (const idx of flips) {
      board[idx] = state.turnIndex;
    }

    const opp = 1 - state.turnIndex;
    if (hasOthelloMove(board, opp)) {
      return { ...state, board, turnIndex: opp };
    }
    if (hasOthelloMove(board, state.turnIndex)) {
      return { ...state, board };
    }
    return { ...state, board, done: true };
  },

  view(state) {
    return {
      players: state.players,
      board: state.board,
      currentPlayer: state.players[state.turnIndex],
      done: state.done,
    };
  },

  result(state) {
    if (!state.done) return null;
    const scores: Record<string, number> = {
      [state.players[0]!]: state.board.filter((x) => x === 0).length,
      [state.players[1]!]: state.board.filter((x) => x === 1).length,
    };
    return buildScoreResult(state.players, scores);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const legal: Array<{ row: number; col: number }> = [];
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        if (getOthelloFlips(state.board, state.turnIndex, row, col).length > 0) {
          legal.push({ row, col });
        }
      }
    }
    if (legal.length === 0) return { ...state, done: true };
    const pick = rng.pick(legal);
    return othelloGame.apply(state, state.players[state.turnIndex]!, { type: 'place', row: pick.row, col: pick.col }, rng);
  },
};

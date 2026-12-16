import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const GOMOKU_SIZE = 15;

export interface GomokuState {
  players: string[];
  board: (number | null)[];
  turnIndex: number;
  winnerIndex: number | null;
  isDraw: boolean;
  done: boolean;
}

export type GomokuMove = {
  type: 'place';
  row: number;
  col: number;
};

function checkFiveInARow(board: (number | null)[], row: number, col: number, owner: number): boolean {
  const dirs: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (const [dr, dc] of dirs) {
    let count = 1;
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < GOMOKU_SIZE && c >= 0 && c < GOMOKU_SIZE && board[r * GOMOKU_SIZE + c] === owner) {
        count++;
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (count >= 5) return true;
  }
  return false;
}

export const gomokuGame: Game<GomokuState, GomokuMove, Record<string, never>> = {
  setup(players) {
    return {
      players: [...players],
      board: Array(GOMOKU_SIZE * GOMOKU_SIZE).fill(null),
      turnIndex: 0,
      winnerIndex: null,
      isDraw: false,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'place') return 'Invalid move type';
    if (
      !Number.isInteger(move.row) ||
      !Number.isInteger(move.col) ||
      move.row < 0 ||
      move.row >= GOMOKU_SIZE ||
      move.col < 0 ||
      move.col >= GOMOKU_SIZE
    ) {
      return 'Out of bounds';
    }
    if (state.board[move.row * GOMOKU_SIZE + move.col] !== null) return 'Intersection occupied';
    return null;
  },

  apply(state, _player, move) {
    const board = [...state.board];
    const idx = move.row * GOMOKU_SIZE + move.col;
    board[idx] = state.turnIndex;

    if (checkFiveInARow(board, move.row, move.col, state.turnIndex)) {
      return {
        ...state,
        board,
        winnerIndex: state.turnIndex,
        done: true,
      };
    }

    if (board.every((c) => c !== null)) {
      return {
        ...state,
        board,
        isDraw: true,
        done: true,
      };
    }

    return {
      ...state,
      board,
      turnIndex: (state.turnIndex + 1) % state.players.length,
    };
  },

  view(state) {
    return {
      players: state.players,
      board: state.board,
      currentPlayer: state.players[state.turnIndex],
      winner: state.winnerIndex !== null ? state.players[state.winnerIndex] : null,
      isDraw: state.isDraw,
      done: state.done,
    };
  },

  result(state) {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (let i = 0; i < state.players.length; i++) {
      scores[state.players[i]!] = state.isDraw ? 0.5 : state.winnerIndex === i ? 1 : 0;
    }
    return buildScoreResult(state.players, scores);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const empty: number[] = [];
    for (let i = 0; i < state.board.length; i++) if (state.board[i] === null) empty.push(i);
    if (empty.length === 0) return { ...state, done: true };
    const idx = rng.pick(empty);
    return gomokuGame.apply(
      state,
      state.players[state.turnIndex]!,
      { type: 'place', row: Math.floor(idx / 15), col: idx % 15 },
      rng
    );
  },
};

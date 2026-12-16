import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface ConnectFourState {
  players: string[];
  rows: number;
  cols: number;
  board: (number | null)[];
  turnIndex: number;
  winnerIndex: number | null;
  done: boolean;
}

export type ConnectFourMove =
  | { type: 'drop'; col: number }
  | { type: 'forfeit' };

function checkConnect4(board: (number | null)[], rows: number, cols: number, pIdx: number): boolean {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ] as const;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r * cols + c] !== pIdx) continue;
      for (const [dr, dc] of dirs) {
        let count = 1;
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) break;
          if (board[nr * cols + nc] !== pIdx) break;
          count++;
        }
        if (count >= 4) return true;
      }
    }
  }
  return false;
}

export function createConnectFourGame(
  slug: string,
  name: string,
  rows: number,
  cols: number,
  minPlayers: number,
  maxPlayers: number,
): Game<ConnectFourState, ConnectFourMove, Record<string, never>> {
  return {
    setup: (players) => ({
      players: [...players],
      rows,
      cols,
      board: Array<number | null>(rows * cols).fill(null),
      turnIndex: 0,
      winnerIndex: null,
      done: false,
    }),
    validate: (state, player, move) => {
      if (state.done) return 'Game is already over';
      if (!state.players.includes(player)) return 'Not a seated player';
      if (move.type === 'forfeit') return null;
      if (state.players[state.turnIndex] !== player) return 'Not your turn';
      if (move.type !== 'drop' || !Number.isInteger(move.col) || move.col < 0 || move.col >= state.cols) {
        return 'Invalid column';
      }
      if (state.board[move.col] !== null) return 'Column is full';
      return null;
    },
    apply: (state, player, move) => connectFourGameApply(state, player, move, null),
    view: (state) => ({
      players: state.players,
      rows: state.rows,
      cols: state.cols,
      board: state.board,
      currentPlayer: state.players[state.turnIndex],
      winner: state.winnerIndex !== null ? state.players[state.winnerIndex] : null,
      done: state.done,
    }),
    result: (state) => {
      if (!state.done) return null;
      const scores: Record<string, number> = {};
      for (let i = 0; i < state.players.length; i++) {
        const p = state.players[i]!;
        scores[p] = state.winnerIndex === null ? 0.5 : state.winnerIndex === i ? 1 : 0;
      }
      return buildScoreResult(state.players, scores);
    },
    onTimeout: (state, rng) => {
      if (state.done) return state;
      const openCols: number[] = [];
      for (let c = 0; c < state.cols; c++) {
        if (state.board[c] === null) openCols.push(c);
      }
      if (openCols.length === 0) return { ...state, done: true };
      const col = openCols[rng.int(openCols.length)]!;
      const player = state.players[state.turnIndex]!;
      return connectFourGameApply(state, player, { type: 'drop', col }, rng);
    },
  };
}

function connectFourGameApply(state: ConnectFourState, player: string, move: ConnectFourMove, _rng: unknown): ConnectFourState {
  const pIdx = state.players.indexOf(player);
  if (move.type === 'forfeit') {
    const opp = state.players.findIndex((p) => p !== player);
    return { ...state, winnerIndex: opp >= 0 ? opp : null, done: true };
  }
  const board = [...state.board];
  for (let r = state.rows - 1; r >= 0; r--) {
    if (board[r * state.cols + move.col] === null) {
      board[r * state.cols + move.col] = pIdx;
      break;
    }
  }
  if (checkConnect4(board, state.rows, state.cols, pIdx)) {
    return { ...state, board, winnerIndex: pIdx, done: true };
  }
  if (board.every((cell) => cell !== null)) {
    return { ...state, board, winnerIndex: null, done: true };
  }
  return { ...state, board, turnIndex: (state.turnIndex + 1) % state.players.length };
}

export const connectFourGame = createConnectFourGame('connect-four', 'Connect Four', 6, 7, 2, 2);

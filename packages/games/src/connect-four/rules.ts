import type { Game, GameEvent } from '@ngl/engines';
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

export interface ConnectFourMove {
  type: 'drop';
  col: number;
}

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
): Game<ConnectFourState, ConnectFourMove> {
  return {
    slug,
    name,
    minPlayers,
    maxPlayers,
    init: (players) => ({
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
      if (state.players[state.turnIndex] !== player) return 'Not your turn';
      if (move.type !== 'drop' || !Number.isInteger(move.col) || move.col < 0 || move.col >= state.cols) {
        return 'Invalid column';
      }
      if (state.board[move.col] !== null) return 'Column is full';
      return null;
    },
    apply: (state, player, move) => {
      const pIdx = state.players.indexOf(player);
      const board = [...state.board];
      let placedRow = -1;
      for (let r = state.rows - 1; r >= 0; r--) {
        if (board[r * state.cols + move.col] === null) {
          board[r * state.cols + move.col] = pIdx;
          placedRow = r;
          break;
        }
      }
      const events: GameEvent[] = [{ type: 'drop', player, data: { row: placedRow, col: move.col } }];
      if (checkConnect4(board, state.rows, state.cols, pIdx)) {
        return {
          state: { ...state, board, winnerIndex: pIdx, done: true },
          events: [...events, { type: 'win', player }],
        };
      }
      const isFull = board.every((cell) => cell !== null);
      if (isFull) {
        return {
          state: { ...state, board, winnerIndex: null, done: true },
          events: [...events, { type: 'draw' }],
        };
      }
      return {
        state: { ...state, board, turnIndex: (state.turnIndex + 1) % state.players.length },
        events,
      };
    },
    viewFor: (state) => ({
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
  };
}

export const connectFourGame = createConnectFourGame('connect-four', 'Connect Four', 6, 7, 2, 2);

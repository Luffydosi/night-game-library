import type { Game, GameEvent } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface TicTacToeState {
  players: string[];
  size: number;
  board: (number | null)[];
  turnIndex: number;
  winnerIndex: number | null;
  done: boolean;
}

export interface TicTacToeMove {
  type: 'mark';
  cell: number;
}

function checkThreeInRow(board: (number | null)[], size: number, pIdx: number): boolean {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ] as const;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r * size + c] !== pIdx) continue;
      for (const [dr, dc] of dirs) {
        let ok = true;
        for (let k = 1; k < 3; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size || board[nr * size + nc] !== pIdx) {
            ok = false;
            break;
          }
        }
        if (ok) return true;
      }
    }
  }
  return false;
}

export function createTicTacToeGame(
  slug: string,
  name: string,
  size: number,
  minPlayers: number,
  maxPlayers: number,
): Game<TicTacToeState, TicTacToeMove> {
  return {
    slug,
    name,
    minPlayers,
    maxPlayers,
    init: (players) => ({
      players: [...players],
      size,
      board: Array<number | null>(size * size).fill(null),
      turnIndex: 0,
      winnerIndex: null,
      done: false,
    }),
    validate: (state, player, move) => {
      if (state.done) return 'Game is already over';
      if (state.players[state.turnIndex] !== player) return 'Not your turn';
      if (move.type !== 'mark' || !Number.isInteger(move.cell) || move.cell < 0 || move.cell >= state.board.length) {
        return 'Invalid cell';
      }
      if (state.board[move.cell] !== null) return 'Cell is occupied';
      return null;
    },
    apply: (state, player, move) => {
      const pIdx = state.players.indexOf(player);
      const board = [...state.board];
      board[move.cell] = pIdx;
      const events: GameEvent[] = [{ type: 'mark', player, data: { cell: move.cell } }];
      if (checkThreeInRow(board, state.size, pIdx)) {
        return {
          state: { ...state, board, winnerIndex: pIdx, done: true },
          events: [...events, { type: 'win', player }],
        };
      }
      if (board.every((c) => c !== null)) {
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
      size: state.size,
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

export const ticTacToeGame = createTicTacToeGame('tic-tac-toe', 'Tic-Tac-Toe', 3, 2, 2);

import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const HEX_SIZE = 9;

export interface HexState {
  players: string[];
  board: (number | null)[];
  turnIndex: number;
  winnerIndex: number | null;
  done: boolean;
}

export type HexMove = {
  type: 'place';
  row: number;
  col: number;
};

const HEX_DIRS: [number, number][] = [
  [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0],
];

function checkHexWin(board: (number | null)[], owner: number): boolean {
  const visited = new Set<number>();
  const queue: number[] = [];

  for (let i = 0; i < HEX_SIZE; i++) {
    const idx = owner === 0 ? i : i * HEX_SIZE;
    if (board[idx] === owner) {
      visited.add(idx);
      queue.push(idx);
    }
  }

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const r = Math.floor(curr / HEX_SIZE);
    const c = curr % HEX_SIZE;
    if (owner === 0 && r === HEX_SIZE - 1) return true;
    if (owner === 1 && c === HEX_SIZE - 1) return true;

    for (const [dr, dc] of HEX_DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= HEX_SIZE || nc < 0 || nc >= HEX_SIZE) continue;
      const nIdx = nr * HEX_SIZE + nc;
      if (!visited.has(nIdx) && board[nIdx] === owner) {
        visited.add(nIdx);
        queue.push(nIdx);
      }
    }
  }
  return false;
}

export const hexGame: Game<HexState, HexMove, Record<string, never>> = {
  setup(players) {
    return {
      players: [...players],
      board: Array(HEX_SIZE * HEX_SIZE).fill(null),
      turnIndex: 0,
      winnerIndex: null,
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
      move.row >= HEX_SIZE ||
      move.col < 0 ||
      move.col >= HEX_SIZE
    ) {
      return 'Out of bounds';
    }
    if (state.board[move.row * HEX_SIZE + move.col] !== null) return 'Hex occupied';
    return null;
  },

  apply(state, _player, move) {
    const board = [...state.board];
    board[move.row * HEX_SIZE + move.col] = state.turnIndex;

    if (checkHexWin(board, state.turnIndex)) {
      return {
        ...state,
        board,
        winnerIndex: state.turnIndex,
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
      done: state.done,
    };
  },

  result(state) {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (let i = 0; i < state.players.length; i++) {
      scores[state.players[i]!] = state.winnerIndex === i ? 1 : 0;
    }
    return buildScoreResult(state.players, scores);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const empty: number[] = [];
    for (let i = 0; i < state.board.length; i++) if (state.board[i] === null) empty.push(i);
    if (empty.length === 0) return { ...state, done: true };
    const idx = rng.pick(empty);
    return hexGame.apply(
      state,
      state.players[state.turnIndex]!,
      { type: 'place', row: Math.floor(idx / 9), col: idx % 9 },
      rng
    );
  },
};

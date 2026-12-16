import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface GoState {
  players: string[];
  size: number;
  board: (number | null)[]; // size * size
  previousBoardKey: string | null;
  turnIndex: number;
  consecutivePasses: number;
  done: boolean;
}

export type GoMove =
  | { type: 'place'; row: number; col: number }
  | { type: 'pass' };

const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

function boardKey(board: (number | null)[]): string {
  return board.map((x) => (x === null ? '.' : String(x))).join('');
}

function getGroupAndLiberties(
  board: (number | null)[],
  size: number,
  startIdx: number
): { group: number[]; liberties: number } {
  const color = board[startIdx];
  const group: number[] = [];
  const visited = new Set<number>([startIdx]);
  const libSet = new Set<number>();
  const queue = [startIdx];

  while (queue.length > 0) {
    const idx = queue.shift()!;
    group.push(idx);
    const r = Math.floor(idx / size);
    const c = idx % size;
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const nIdx = nr * size + nc;
      if (board[nIdx] === null) {
        libSet.add(nIdx);
      } else if (board[nIdx] === color && !visited.has(nIdx)) {
        visited.add(nIdx);
        queue.push(nIdx);
      }
    }
  }
  return { group, liberties: libSet.size };
}

export function tryGoPlace(
  board: (number | null)[],
  size: number,
  playerIdx: number,
  row: number,
  col: number,
  previousBoardKey: string | null
): (number | null)[] | null {
  const idx = row * size + col;
  if (board[idx] !== null) return null;
  const next = [...board];
  next[idx] = playerIdx;
  const opp = 1 - playerIdx;

  // Capture adjacent opponent groups with 0 liberties
  for (const [dr, dc] of DIRS) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
    const nIdx = nr * size + nc;
    if (next[nIdx] === opp) {
      const { group, liberties } = getGroupAndLiberties(next, size, nIdx);
      if (liberties === 0) {
        for (const g of group) next[g] = null;
      }
    }
  }

  // Check suicide
  const self = getGroupAndLiberties(next, size, idx);
  if (self.liberties === 0) return null;

  // Check simple Ko
  if (previousBoardKey !== null && boardKey(next) === previousBoardKey) {
    return null;
  }

  return next;
}

function scoreGoArea(board: (number | null)[], size: number): [number, number] {
  let bScore = 0;
  let wScore = 6.5; // komi
  const visited = new Set<number>();

  for (let i = 0; i < board.length; i++) {
    if (board[i] === 0) bScore++;
    else if (board[i] === 1) wScore++;
    else if (!visited.has(i)) {
      const region: number[] = [];
      const queue = [i];
      visited.add(i);
      const owners = new Set<number>();
      while (queue.length > 0) {
        const curr = queue.shift()!;
        region.push(curr);
        const r = Math.floor(curr / size);
        const c = curr % size;
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
          const nIdx = nr * size + nc;
          if (board[nIdx] === null && !visited.has(nIdx)) {
            visited.add(nIdx);
            queue.push(nIdx);
          } else if (board[nIdx] !== null) {
            owners.add(board[nIdx]!);
          }
        }
      }
      if (owners.size === 1) {
        if (owners.has(0)) bScore += region.length;
        else wScore += region.length;
      }
    }
  }
  return [bScore, wScore];
}

export const goGame: Game<GoState, GoMove, Record<string, never>> = {
  setup(players) {
    return {
      players: [...players],
      size: 9,
      board: Array<number | null>(81).fill(null),
      previousBoardKey: null,
      turnIndex: 0,
      consecutivePasses: 0,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type === 'pass') return null;
    if (move.type !== 'place') return 'Invalid move';
    if (
      !Number.isInteger(move.row) ||
      !Number.isInteger(move.col) ||
      move.row < 0 ||
      move.row >= state.size ||
      move.col < 0 ||
      move.col >= state.size
    ) {
      return 'Out of bounds';
    }
    const next = tryGoPlace(
      state.board,
      state.size,
      state.turnIndex,
      move.row,
      move.col,
      state.previousBoardKey
    );
    if (!next) return 'Illegal Go move (occupied, suicide, or ko)';
    return null;
  },

  apply(state, _player, move) {
    if (move.type === 'pass') {
      const consecutivePasses = state.consecutivePasses + 1;
      if (consecutivePasses >= 2) {
        return { ...state, consecutivePasses, done: true };
      }
      return {
        ...state,
        consecutivePasses,
        previousBoardKey: boardKey(state.board),
        turnIndex: 1 - state.turnIndex,
      };
    }

    const nextBoard = tryGoPlace(
      state.board,
      state.size,
      state.turnIndex,
      move.row,
      move.col,
      state.previousBoardKey
    )!;
    return {
      ...state,
      board: nextBoard,
      previousBoardKey: boardKey(state.board),
      consecutivePasses: 0,
      turnIndex: 1 - state.turnIndex,
    };
  },

  view(state) {
    return {
      players: state.players,
      size: state.size,
      board: state.board,
      currentPlayer: state.players[state.turnIndex],
      consecutivePasses: state.consecutivePasses,
      done: state.done,
    };
  },

  result(state) {
    if (!state.done) return null;
    const [bScore, wScore] = scoreGoArea(state.board, state.size);
    const scores: Record<string, number> = {
      [state.players[0]!]: bScore,
      [state.players[1]!]: wScore,
    };
    return buildScoreResult(state.players, scores);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    return goGame.apply(state, state.players[state.turnIndex]!, { type: 'pass' }, rng);
  },
};

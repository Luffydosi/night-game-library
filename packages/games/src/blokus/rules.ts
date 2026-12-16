import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const BLOKUS_SIZE = 20;

// 21 standard polyominoes (1..5 squares)
export const BLOKUS_PIECES: [number, number][][] = [
  [[0, 0]], // 1
  [[0, 0], [0, 1]], // 2
  [[0, 0], [0, 1], [0, 2]], // 3 I
  [[0, 0], [0, 1], [1, 0]], // 3 L
  [[0, 0], [0, 1], [0, 2], [0, 3]], // 4 I
  [[0, 0], [1, 0], [1, 1], [1, 2]], // 4 L
  [[0, 0], [0, 1], [0, 2], [1, 1]], // 4 T
  [[0, 0], [0, 1], [1, 0], [1, 1]], // 4 O
  [[0, 0], [0, 1], [1, 1], [1, 2]], // 4 Z
  [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], // 5 I
  [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]], // 5 L
  [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1]], // 5 N
  [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0]], // 5 P
  [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]], // 5 V
  [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]], // 5 W
  [[0, 0], [0, 1], [0, 2], [1, 1], [2, 1]], // 5 T
  [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2]], // 5 U
  [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]], // 5 X
  [[0, 0], [0, 1], [0, 2], [0, 3], [1, 1]], // 5 Y
  [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]], // 5 Z
  [[0, 1], [0, 2], [1, 0], [1, 1], [2, 1]], // 5 F
];

const CORNERS: [number, number][] = [
  [0, 0],
  [BLOKUS_SIZE - 1, BLOKUS_SIZE - 1],
  [0, BLOKUS_SIZE - 1],
  [BLOKUS_SIZE - 1, 0],
];

export interface BlokusState {
  players: string[];
  board: (number | null)[];
  remaining: number[][]; // piece indices left per player
  passed: boolean[];
  turnIndex: number;
  done: boolean;
}

export type BlokusMove =
  | { type: 'place'; pieceIndex: number; row: number; col: number }
  | { type: 'pass' };

export function canPlaceBlokusPiece(
  board: (number | null)[],
  playerIdx: number,
  isFirstMove: boolean,
  pieceIndex: number,
  row: number,
  col: number,
): boolean {
  const shape = BLOKUS_PIECES[pieceIndex];
  if (!shape) return false;
  let touchesCorner = false;
  const corner = CORNERS[playerIdx]!;

  for (const [dr, dc] of shape) {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || r >= BLOKUS_SIZE || c < 0 || c >= BLOKUS_SIZE) return false;
    if (board[r * BLOKUS_SIZE + c] !== null) return false;

    if (isFirstMove && r === corner[0] && c === corner[1]) {
      touchesCorner = true;
    }

    // Check orthogonal neighbors (must NOT touch own color)
    for (const [ar, ac] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      const nr = r + ar;
      const nc = c + ac;
      if (nr >= 0 && nr < BLOKUS_SIZE && nc >= 0 && nc < BLOKUS_SIZE) {
        if (board[nr * BLOKUS_SIZE + nc] === playerIdx) return false;
      }
    }

    // Check diagonal neighbors (must touch at least one own corner if not first move)
    if (!isFirstMove) {
      for (const [ar, ac] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) {
        const nr = r + ar;
        const nc = c + ac;
        if (nr >= 0 && nr < BLOKUS_SIZE && nc >= 0 && nc < BLOKUS_SIZE) {
          if (board[nr * BLOKUS_SIZE + nc] === playerIdx) touchesCorner = true;
        }
      }
    }
  }

  return touchesCorner;
}

export const blokusGame: Game<BlokusState, BlokusMove, Record<string, never>> = {
  setup(players) {
    const allPieces = BLOKUS_PIECES.map((_, i) => i);
    return {
      players: [...players],
      board: Array(BLOKUS_SIZE * BLOKUS_SIZE).fill(null),
      remaining: players.map(() => [...allPieces]),
      passed: players.map(() => false),
      turnIndex: 0,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type === 'pass') return null;
    if (move.type !== 'place') return 'Invalid move';
    const rem = state.remaining[state.turnIndex]!;
    if (!rem.includes(move.pieceIndex)) return 'Piece already used';
    const isFirst = rem.length === BLOKUS_PIECES.length;
    if (!canPlaceBlokusPiece(state.board, state.turnIndex, isFirst, move.pieceIndex, move.row, move.col)) {
      return 'Illegal placement';
    }
    return null;
  },

  apply(state, _player, move) {
    const board = [...state.board];
    const remaining = state.remaining.map((r) => [...r]);
    const passed = [...state.passed];

    if (move.type === 'pass') {
      passed[state.turnIndex] = true;
    } else {
      const shape = BLOKUS_PIECES[move.pieceIndex]!;
      for (const [dr, dc] of shape) {
        board[(move.row + dr) * BLOKUS_SIZE + (move.col + dc)] = state.turnIndex;
      }
      remaining[state.turnIndex] = remaining[state.turnIndex]!.filter((p) => p !== move.pieceIndex);
      passed[state.turnIndex] = false;
    }

    if (passed.every(Boolean) || remaining.every((r) => r.length === 0)) {
      return { ...state, board, remaining, passed, done: true };
    }

    let next = (state.turnIndex + 1) % state.players.length;
    while (passed[next] && next !== state.turnIndex) {
      next = (next + 1) % state.players.length;
    }

    return { ...state, board, remaining, passed, turnIndex: next };
  },

  view(state) {
    return {
      players: state.players,
      board: state.board,
      remaining: state.remaining,
      currentPlayer: state.players[state.turnIndex],
      done: state.done,
    };
  },

  result(state) {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (let i = 0; i < state.players.length; i++) {
      const placed = state.board.filter((c) => c === i).length;
      scores[state.players[i]!] = placed;
    }
    return buildScoreResult(state.players, scores);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const pIdx = state.turnIndex;
    const player = state.players[pIdx]!;
    if (state.remaining[pIdx]!.length === BLOKUS_PIECES.length) {
      const corners: Array<[number, number]> = [[0, 0], [19, 19], [0, 19], [19, 0]];
      const [row, col] = corners[pIdx % corners.length]!;
      return blokusGame.apply(state, player, { type: 'place', pieceIndex: 0, row, col }, rng);
    }
    return blokusGame.apply(state, player, { type: 'pass' }, rng);
  },
};

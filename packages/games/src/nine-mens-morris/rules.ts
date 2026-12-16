import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const NMM_ADJ: number[][] = [
  [1, 7],        // 0
  [0, 2, 9],     // 1
  [1, 3],        // 2
  [2, 4, 11],    // 3
  [3, 5],        // 4
  [4, 6, 13],    // 5
  [5, 7],        // 6
  [6, 0, 15],    // 7
  [9, 15],       // 8
  [8, 10, 1, 17],// 9
  [9, 11],       // 10
  [10, 12, 3, 19],// 11
  [11, 13],      // 12
  [12, 14, 5, 21],// 13
  [13, 15],      // 14
  [14, 8, 7, 23],// 15
  [17, 23],      // 16
  [16, 18, 9],   // 17
  [17, 19],      // 18
  [18, 20, 11],  // 19
  [19, 21],      // 20
  [20, 22, 13],  // 21
  [21, 23],      // 22
  [22, 16, 15],  // 23
];

export const NMM_MILLS: [number, number, number][] = [
  [0, 1, 2], [2, 3, 4], [4, 5, 6], [6, 7, 0],
  [8, 9, 10], [10, 11, 12], [12, 13, 14], [14, 15, 8],
  [16, 17, 18], [18, 19, 20], [20, 21, 22], [22, 23, 16],
  [1, 9, 17], [3, 11, 19], [5, 13, 21], [7, 15, 23],
];

export interface NineMensMorrisState {
  players: string[];
  board: (number | null)[];
  toPlace: [number, number];
  mustRemove: boolean;
  turnIndex: number;
  winnerIndex: number | null;
  done: boolean;
}

export type NineMensMorrisMove =
  | { type: 'place'; point: number }
  | { type: 'move'; from: number; to: number }
  | { type: 'remove'; point: number };

function isInMill(board: (number | null)[], point: number, owner: number): boolean {
  return NMM_MILLS.some(
    (m) => m.includes(point) && m.every((p) => board[p] === owner),
  );
}

function countPieces(board: (number | null)[], owner: number): number {
  return board.filter((c) => c === owner).length;
}

function hasAnyMove(state: NineMensMorrisState, owner: number): boolean {
  if (state.toPlace[owner]! > 0) return state.board.some((c) => c === null);
  const count = countPieces(state.board, owner);
  if (count < 3) return false;
  if (count === 3) return state.board.some((c) => c === null);
  for (let i = 0; i < 24; i++) {
    if (state.board[i] === owner && NMM_ADJ[i]!.some((n) => state.board[n] === null)) {
      return true;
    }
  }
  return false;
}

export const nineMensMorrisGame: Game<NineMensMorrisState, NineMensMorrisMove, Record<string, never>> = {
  setup(players) {
    return {
      players: [...players],
      board: Array(24).fill(null),
      toPlace: [9, 9],
      mustRemove: false,
      turnIndex: 0,
      winnerIndex: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    const opp = 1 - state.turnIndex;

    if (state.mustRemove) {
      if (move.type !== 'remove') return 'Must remove an opponent piece';
      if (!Number.isInteger(move.point) || move.point < 0 || move.point >= 24) return 'Invalid point';
      if (state.board[move.point] !== opp) return 'Not an opponent piece';
      const allInMills = state.board.every((c, idx) => c !== opp || isInMill(state.board, idx, opp));
      if (!allInMills && isInMill(state.board, move.point, opp)) {
        return 'Cannot remove a piece in a mill';
      }
      return null;
    }

    if (state.toPlace[state.turnIndex]! > 0) {
      if (move.type !== 'place') return 'Must place a piece';
      if (!Number.isInteger(move.point) || move.point < 0 || move.point >= 24) return 'Invalid point';
      if (state.board[move.point] !== null) return 'Point is occupied';
      return null;
    }

    if (move.type !== 'move') return 'Must move a piece';
    if (
      !Number.isInteger(move.from) ||
      !Number.isInteger(move.to) ||
      move.from < 0 ||
      move.from >= 24 ||
      move.to < 0 ||
      move.to >= 24
    ) {
      return 'Invalid point';
    }
    if (state.board[move.from] !== state.turnIndex) return 'Not your piece';
    if (state.board[move.to] !== null) return 'Destination occupied';
    const pieces = countPieces(state.board, state.turnIndex);
    if (pieces > 3 && !NMM_ADJ[move.from]!.includes(move.to)) {
      return 'Destination not adjacent';
    }
    return null;
  },

  apply(state, _player, move) {
    const board = [...state.board];
    const toPlace: [number, number] = [state.toPlace[0], state.toPlace[1]];
    const opp = 1 - state.turnIndex;

    if (move.type === 'remove') {
      board[move.point] = null;
      const nextState: NineMensMorrisState = {
        ...state,
        board,
        mustRemove: false,
        turnIndex: opp,
      };
      const oppTotal = countPieces(board, opp) + toPlace[opp]!;
      if (oppTotal < 3 || !hasAnyMove(nextState, opp)) {
        return { ...nextState, winnerIndex: state.turnIndex, done: true };
      }
      return nextState;
    }

    let placedOrMovedTo: number;
    if (move.type === 'place') {
      board[move.point] = state.turnIndex;
      toPlace[state.turnIndex]!--;
      placedOrMovedTo = move.point;
    } else {
      board[move.from] = null;
      board[move.to] = state.turnIndex;
      placedOrMovedTo = move.to;
    }

    if (isInMill(board, placedOrMovedTo, state.turnIndex)) {
      return {
        ...state,
        board,
        toPlace,
        mustRemove: true,
      };
    }

    const nextState: NineMensMorrisState = {
      ...state,
      board,
      toPlace,
      mustRemove: false,
      turnIndex: opp,
    };
    const oppTotal = countPieces(board, opp) + toPlace[opp]!;
    if (oppTotal < 3 || !hasAnyMove(nextState, opp)) {
      return { ...nextState, winnerIndex: state.turnIndex, done: true };
    }
    return nextState;
  },

  view(state) {
    return {
      players: state.players,
      board: state.board,
      toPlace: state.toPlace,
      mustRemove: state.mustRemove,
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
    const pIdx = state.turnIndex;
    const player = state.players[pIdx]!;
    if (state.mustRemove) {
      const opp = 1 - pIdx;
      for (let i = 0; i < 24; i++) {
        if (state.board[i] === opp && nineMensMorrisGame.validate(state, player, { type: 'remove', point: i }) === null) {
          return nineMensMorrisGame.apply(state, player, { type: 'remove', point: i }, rng);
        }
      }
    }
    if (state.toPlace[pIdx]! > 0) {
      const empty: number[] = [];
      for (let i = 0; i < 24; i++) if (state.board[i] === null) empty.push(i);
      if (empty.length > 0) {
        return nineMensMorrisGame.apply(state, player, { type: 'place', point: rng.pick(empty) }, rng);
      }
    }
    const myPieces = state.board.map((c, i) => (c === pIdx ? i : -1)).filter((i) => i >= 0);
    const moves: Array<{ from: number; to: number }> = [];
    if (myPieces.length === 3) {
      const empty = state.board.map((c, i) => (c === null ? i : -1)).filter((i) => i >= 0);
      for (const from of myPieces) for (const to of empty) moves.push({ from, to });
    } else {
      for (const from of myPieces) {
        for (const to of NMM_ADJ[from]!) {
          if (state.board[to] === null) moves.push({ from, to });
        }
      }
    }
    if (moves.length === 0) return { ...state, winnerIndex: 1 - pIdx, done: true };
    const pick = rng.pick(moves);
    return nineMensMorrisGame.apply(state, player, { type: 'move', from: pick.from, to: pick.to }, rng);
  },
};

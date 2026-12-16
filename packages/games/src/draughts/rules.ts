import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type DraughtsPiece = { owner: 0 | 1; king: boolean } | null;

export interface DraughtsState {
  players: string[];
  board: DraughtsPiece[]; // 64 squares (8x8)
  turnIndex: number;
  winnerIndex: number | null;
  done: boolean;
}

export interface DraughtsMove {
  type: 'move';
  from: number;
  to: number;
}

function getMoveDirs(piece: NonNullable<DraughtsPiece>): number[][] {
  if (piece.king) {
    return [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];
  }
  return piece.owner === 0
    ? [
        [1, -1],
        [1, 1],
      ]
    : [
        [-1, -1],
        [-1, 1],
      ];
}

export function getLegalDraughtsMoves(
  board: DraughtsPiece[],
  playerIdx: 0 | 1
): { from: number; to: number; captured: number | null }[] {
  const captures: { from: number; to: number; captured: number | null }[] = [];
  const steps: { from: number; to: number; captured: number | null }[] = [];

  for (let idx = 0; idx < 64; idx++) {
    const p = board[idx];
    if (!p || p.owner !== playerIdx) continue;
    const r = Math.floor(idx / 8);
    const c = idx % 8;
    for (const [dr, dc] of getMoveDirs(p)) {
      const mr = r + dr!;
      const mc = c + dc!;
      if (mr < 0 || mr >= 8 || mc < 0 || mc >= 8) continue;
      const mid = mr * 8 + mc;
      if (board[mid] === null) {
        steps.push({ from: idx, to: mid, captured: null });
      } else if (board[mid]!.owner !== playerIdx) {
        const lr = mr + dr!;
        const lc = mc + dc!;
        if (lr >= 0 && lr < 8 && lc >= 0 && lc < 8) {
          const land = lr * 8 + lc;
          if (board[land] === null) {
            captures.push({ from: idx, to: land, captured: mid });
          }
        }
      }
    }
  }
  return captures.length > 0 ? captures : steps;
}

export const draughtsGame: Game<DraughtsState, DraughtsMove, Record<string, never>> = {
  setup(players) {
    const board = Array<DraughtsPiece>(64).fill(null);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 1) {
          if (r < 3) board[r * 8 + c] = { owner: 0, king: false };
          else if (r > 4) board[r * 8 + c] = { owner: 1, king: false };
        }
      }
    }
    return {
      players: [...players],
      board,
      turnIndex: 0,
      winnerIndex: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'move') return 'Invalid move';
    const legal = getLegalDraughtsMoves(state.board, state.turnIndex as 0 | 1);
    const found = legal.find((m) => m.from === move.from && m.to === move.to);
    if (!found) return 'Illegal draughts move';
    return null;
  },

  apply(state, _player, move) {
    const legal = getLegalDraughtsMoves(state.board, state.turnIndex as 0 | 1);
    const found = legal.find((m) => m.from === move.from && m.to === move.to)!;
    const board = [...state.board];
    const piece = { ...board[move.from]! };
    board[move.from] = null;
    if (found.captured !== null) {
      board[found.captured] = null;
    }
    const destRow = Math.floor(move.to / 8);
    if ((piece.owner === 0 && destRow === 7) || (piece.owner === 1 && destRow === 0)) {
      piece.king = true;
    }
    board[move.to] = piece;

    const nextIdx = (1 - state.turnIndex) as 0 | 1;
    const nextLegal = getLegalDraughtsMoves(board, nextIdx);
    if (nextLegal.length === 0) {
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
      turnIndex: nextIdx,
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
    const legal = getLegalDraughtsMoves(state.board, state.turnIndex as 0 | 1);
    if (legal.length === 0) {
      return { ...state, winnerIndex: 1 - state.turnIndex, done: true };
    }
    const m = rng.pick(legal);
    return draughtsGame.apply(state, state.players[state.turnIndex]!, { type: 'move', from: m.from, to: m.to }, rng);
  },
};

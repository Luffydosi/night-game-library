import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const QUORIDOR_SIZE = 9;

export interface QuoridorState {
  players: string[];
  pawns: { r: number; c: number }[];
  wallsLeft: number[];
  hWalls: boolean[]; // 8x8 = 64
  vWalls: boolean[]; // 8x8 = 64
  turnIndex: number;
  winnerIndex: number | null;
  done: boolean;
}

export type QuoridorMove =
  | { type: 'move'; r: number; c: number }
  | { type: 'wall'; orientation: 'h' | 'v'; r: number; c: number };

function isBlocked(hWalls: boolean[], vWalls: boolean[], r1: number, c1: number, r2: number, c2: number): boolean {
  if (r2 < 0 || r2 >= QUORIDOR_SIZE || c2 < 0 || c2 >= QUORIDOR_SIZE) return true;
  if (r1 === r2) {
    const minC = Math.min(c1, c2);
    if (r1 < 8 && vWalls[r1 * 8 + minC]) return true;
    if (r1 > 0 && vWalls[(r1 - 1) * 8 + minC]) return true;
    return false;
  }
  if (c1 === c2) {
    const minR = Math.min(r1, r2);
    if (c1 < 8 && hWalls[minR * 8 + c1]) return true;
    if (c1 > 0 && hWalls[minR * 8 + (c1 - 1)]) return true;
    return false;
  }
  return true;
}

function hasPathToGoal(hWalls: boolean[], vWalls: boolean[], start: { r: number; c: number }, playerIdx: number): boolean {
  const visited = new Set<number>();
  const queue: { r: number; c: number }[] = [start];
  visited.add(start.r * QUORIDOR_SIZE + start.c);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (playerIdx === 0 && curr.r === 8) return true;
    if (playerIdx === 1 && curr.r === 0) return true;
    if (playerIdx === 2 && curr.c === 8) return true;
    if (playerIdx === 3 && curr.c === 0) return true;

    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      const nr = curr.r + dr;
      const nc = curr.c + dc;
      if (nr < 0 || nr >= QUORIDOR_SIZE || nc < 0 || nc >= QUORIDOR_SIZE) continue;
      if (isBlocked(hWalls, vWalls, curr.r, curr.c, nr, nc)) continue;
      const key = nr * QUORIDOR_SIZE + nc;
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ r: nr, c: nc });
      }
    }
  }
  return false;
}

export function getLegalQuoridorPawnMoves(state: QuoridorState, playerIdx: number): { r: number; c: number }[] {
  const me = state.pawns[playerIdx]!;
  const occupied = new Set(state.pawns.map((p) => p.r * QUORIDOR_SIZE + p.c));
  const res: { r: number; c: number }[] = [];

  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
    const nr = me.r + dr;
    const nc = me.c + dc;
    if (isBlocked(state.hWalls, state.vWalls, me.r, me.c, nr, nc)) continue;
    if (!occupied.has(nr * QUORIDOR_SIZE + nc)) {
      res.push({ r: nr, c: nc });
    } else {
      // Jump straight over
      const jr = nr + dr;
      const jc = nc + dc;
      if (!isBlocked(state.hWalls, state.vWalls, nr, nc, jr, jc) && !occupied.has(jr * QUORIDOR_SIZE + jc)) {
        res.push({ r: jr, c: jc });
      } else {
        // Diagonal jumps
        const perps = dr !== 0 ? ([[0, -1], [0, 1]] as const) : ([[-1, 0], [1, 0]] as const);
        for (const [pdr, pdc] of perps) {
          const dr2 = nr + pdr;
          const dc2 = nc + pdc;
          if (!isBlocked(state.hWalls, state.vWalls, nr, nc, dr2, dc2) && !occupied.has(dr2 * QUORIDOR_SIZE + dc2)) {
            res.push({ r: dr2, c: dc2 });
          }
        }
      }
    }
  }
  return res;
}

export const quoridorGame: Game<QuoridorState, QuoridorMove, Record<string, never>> = {
  setup(players) {
    const starts = [
      { r: 0, c: 4 },
      { r: 8, c: 4 },
      { r: 4, c: 0 },
      { r: 4, c: 8 },
    ];
    const wallsEach = players.length === 2 ? 10 : 5;
    return {
      players: [...players],
      pawns: players.map((_, i) => starts[i]!),
      wallsLeft: players.map(() => wallsEach),
      hWalls: Array(64).fill(false),
      vWalls: Array(64).fill(false),
      turnIndex: 0,
      winnerIndex: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';

    if (move.type === 'move') {
      const legal = getLegalQuoridorPawnMoves(state, state.turnIndex);
      if (!legal.some((m) => m.r === move.r && m.c === move.c)) {
        return 'Illegal pawn move';
      }
      return null;
    }

    if (move.type === 'wall') {
      if (state.wallsLeft[state.turnIndex]! <= 0) return 'No walls left';
      if (!Number.isInteger(move.r) || !Number.isInteger(move.c) || move.r < 0 || move.r >= 8 || move.c < 0 || move.c >= 8) {
        return 'Wall out of bounds';
      }
      const idx = move.r * 8 + move.c;
      if (state.hWalls[idx] || state.vWalls[idx]) return 'Wall overlaps or crosses';
      const hWalls = [...state.hWalls];
      const vWalls = [...state.vWalls];
      if (move.orientation === 'h') {
        if ((move.c > 0 && hWalls[idx - 1]) || (move.c < 7 && hWalls[idx + 1])) return 'Wall overlaps';
        hWalls[idx] = true;
      } else {
        if ((move.r > 0 && vWalls[idx - 8]) || (move.r < 7 && vWalls[idx + 8])) return 'Wall overlaps';
        vWalls[idx] = true;
      }
      for (let i = 0; i < state.players.length; i++) {
        if (!hasPathToGoal(hWalls, vWalls, state.pawns[i]!, i)) {
          return 'Wall blocks a player path';
        }
      }
      return null;
    }

    return 'Invalid move';
  },

  apply(state, _player, move) {
    if (move.type === 'move') {
      const pawns = state.pawns.map((p, i) => (i === state.turnIndex ? { r: move.r, c: move.c } : p));
      const won =
        (state.turnIndex === 0 && move.r === 8) ||
        (state.turnIndex === 1 && move.r === 0) ||
        (state.turnIndex === 2 && move.c === 8) ||
        (state.turnIndex === 3 && move.c === 0);
      if (won) {
        return { ...state, pawns, winnerIndex: state.turnIndex, done: true };
      }
      return {
        ...state,
        pawns,
        turnIndex: (state.turnIndex + 1) % state.players.length,
      };
    }

    const hWalls = [...state.hWalls];
    const vWalls = [...state.vWalls];
    const idx = move.r * 8 + move.c;
    if (move.orientation === 'h') hWalls[idx] = true;
    else vWalls[idx] = true;
    const wallsLeft = state.wallsLeft.map((w, i) => (i === state.turnIndex ? w - 1 : w));

    return {
      ...state,
      hWalls,
      vWalls,
      wallsLeft,
      turnIndex: (state.turnIndex + 1) % state.players.length,
    };
  },

  view(state) {
    return {
      players: state.players,
      pawns: state.pawns,
      wallsLeft: state.wallsLeft,
      hWalls: state.hWalls,
      vWalls: state.vWalls,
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
    const moves = getLegalQuoridorPawnMoves(state, state.turnIndex);
    if (moves.length === 0) return { ...state, done: true };
    const pick = rng.pick(moves);
    return quoridorGame.apply(state, state.players[state.turnIndex]!, { type: 'move', r: pick.r, c: pick.c }, rng);
  },
};

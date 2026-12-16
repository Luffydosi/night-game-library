import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface ChineseCheckersState {
  players: string[];
  /** 121-hole star board: null = empty, 0..players.length-1 = player index */
  board: (number | null)[];
  /** Target corner hole indices for each player */
  targets: number[][];
  turnIndex: number;
  winnerIndex: number | null;
  done: boolean;
}

export type ChineseCheckersMove =
  | {
      type: 'move';
      from: number;
      to: number;
    }
  | {
      type: 'resign';
    };

// Build 121-hole hexagram star coordinates (q, r) in axial coords
// Standard 4-pointed-per-edge star: 121 holes
function buildStarCoords(): { q: number; r: number }[] {
  const coords: { q: number; r: number }[] = [];
  for (let r = -8; r <= 8; r++) {
    for (let q = -8; q <= 8; q++) {
      const s = -q - r;
      const inHex = Math.abs(q) <= 4 && Math.abs(r) <= 4 && Math.abs(s) <= 4;
      const inTop = r < -4 && r >= -8 && q <= 4 && s <= 4;
      const inBottom = r > 4 && r <= 8 && q >= -4 && s >= -4;
      const inTopRight = q > 4 && q <= 8 && r >= -4 && s >= -4;
      const inBottomLeft = q < -4 && q >= -8 && r <= 4 && s <= 4;
      const inTopLeft = s > 4 && s <= 8 && q >= -4 && r >= -4;
      const inBottomRight = s < -4 && s >= -8 && q <= 4 && r <= 4;
      if (inHex || inTop || inBottom || inTopRight || inBottomLeft || inTopLeft || inBottomRight) {
        coords.push({ q, r });
      }
    }
  }
  return coords;
}

export const STAR_COORDS = buildStarCoords();
const COORD_TO_IDX = new Map<string, number>(
  STAR_COORDS.map((c, i) => [`${c.q},${c.r}`, i])
);

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, -1],
  [-1, 1],
] as const;

// 6 corners (0: Top r<-4, 1: TopRight q>4, 2: BottomRight s<-4, 3: Bottom r>4, 4: BottomLeft q<-4, 5: TopLeft s>4)
const CORNERS: number[][] = [
  STAR_COORDS.map((c, i) => (c.r < -4 ? i : -1)).filter((i) => i >= 0),
  STAR_COORDS.map((c, i) => (c.q > 4 ? i : -1)).filter((i) => i >= 0),
  STAR_COORDS.map((c, i) => (-c.q - c.r < -4 ? i : -1)).filter((i) => i >= 0),
  STAR_COORDS.map((c, i) => (c.r > 4 ? i : -1)).filter((i) => i >= 0),
  STAR_COORDS.map((c, i) => (c.q < -4 ? i : -1)).filter((i) => i >= 0),
  STAR_COORDS.map((c, i) => (-c.q - c.r > 4 ? i : -1)).filter((i) => i >= 0),
];

function getCornerAssignment(playerCount: number): number[] {
  if (playerCount === 2) return [0, 3];
  if (playerCount === 3) return [0, 2, 4];
  if (playerCount === 4) return [0, 1, 3, 4];
  return [0, 1, 2, 3, 4];
}

export function getReachableHoles(board: (number | null)[], from: number): Set<number> {
  const reachable = new Set<number>();
  const c = STAR_COORDS[from];
  if (!c) return reachable;

  // 1. Single step to adjacent empty
  for (const [dq, dr] of DIRS) {
    const ni = COORD_TO_IDX.get(`${c.q + dq},${c.r + dr}`);
    if (ni !== undefined && board[ni] === null) {
      reachable.add(ni);
    }
  }

  // 2. BFS for chain hops
  const visited = new Set<number>([from]);
  const queue: number[] = [from];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    const cc = STAR_COORDS[curr]!;
    for (const [dq, dr] of DIRS) {
      const mid = COORD_TO_IDX.get(`${cc.q + dq},${cc.r + dr}`);
      const land = COORD_TO_IDX.get(`${cc.q + 2 * dq},${cc.r + 2 * dr}`);
      if (
        mid !== undefined &&
        land !== undefined &&
        board[mid] !== null &&
        board[land] === null &&
        !visited.has(land)
      ) {
        visited.add(land);
        reachable.add(land);
        queue.push(land);
      }
    }
  }
  return reachable;
}

export const chineseCheckersGame: Game<ChineseCheckersState, ChineseCheckersMove, Record<string, never>> = {
  setup(players) {
    const board = Array<number | null>(STAR_COORDS.length).fill(null);
    const corners = getCornerAssignment(players.length);
    const targets: number[][] = [];
    for (let p = 0; p < players.length; p++) {
      const startCorner = corners[p]!;
      const targetCorner = (startCorner + 3) % 6;
      for (const idx of CORNERS[startCorner]!) {
        board[idx] = p;
      }
      targets.push(CORNERS[targetCorner]!);
    }
    return {
      players: [...players],
      board,
      targets,
      turnIndex: 0,
      winnerIndex: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type === 'resign') return null;
    if (move.type !== 'move') return 'Invalid move type';
    if (
      !Number.isInteger(move.from) ||
      !Number.isInteger(move.to) ||
      move.from < 0 ||
      move.from >= state.board.length ||
      move.to < 0 ||
      move.to >= state.board.length
    ) {
      return 'Invalid hole index';
    }
    if (state.board[move.from] !== state.turnIndex) return 'Not your peg';
    if (state.board[move.to] !== null) return 'Destination is occupied';
    const reachable = getReachableHoles(state.board, move.from);
    if (!reachable.has(move.to)) return 'Destination is not reachable';
    return null;
  },

  apply(state, _player, move) {
    if (move.type === 'resign') {
      const winnerIndex = (state.turnIndex + 1) % state.players.length;
      return {
        ...state,
        winnerIndex,
        done: true,
      };
    }
    const board = [...state.board];
    board[move.to] = state.turnIndex;
    board[move.from] = null;

    const target = state.targets[state.turnIndex]!;
    const won = target.every((idx) => board[idx] === state.turnIndex);
    if (won) {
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
    const pIdx = state.turnIndex;
    const candidates: Array<{ from: number; to: number }> = [];
    for (let i = 0; i < state.board.length; i++) {
      if (state.board[i] !== pIdx) continue;
      for (const to of getReachableHoles(state.board, i)) {
        candidates.push({ from: i, to });
      }
    }
    if (candidates.length === 0) return { ...state, turnIndex: (state.turnIndex + 1) % state.players.length };
    const m = rng.pick(candidates);
    return chineseCheckersGame.apply(state, state.players[pIdx]!, { type: 'move', from: m.from, to: m.to }, rng);
  },
};

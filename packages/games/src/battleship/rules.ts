import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface BattleshipState {
  players: string[];
  /** 10x10 ship grids per player: true = ship present */
  ships: [boolean[], boolean[]];
  /** 10x10 shots fired by player i at opponent: null = untried, 'hit' | 'miss' */
  shots: [('hit' | 'miss' | null)[], ('hit' | 'miss' | null)[]];
  turnIndex: number;
  winnerIndex: number | null;
  done: boolean;
}

export interface BattleshipMove {
  type: 'fire';
  row: number;
  col: number;
}

const SHIP_LENGTHS = [5, 4, 3, 3, 2];

function placeShipsRandomly(rng: Rng): boolean[] {
  const grid = Array<boolean>(100).fill(false);
  for (const len of SHIP_LENGTHS) {
    let placed = false;
    for (let attempt = 0; attempt < 200 && !placed; attempt++) {
      const horiz = rng.int(2) === 0;
      const r = rng.int(horiz ? 10 : 11 - len);
      const c = rng.int(horiz ? 11 - len : 10);
      let ok = true;
      for (let k = 0; k < len; k++) {
        const idx = horiz ? r * 10 + (c + k) : (r + k) * 10 + c;
        if (grid[idx]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        for (let k = 0; k < len; k++) {
          const idx = horiz ? r * 10 + (c + k) : (r + k) * 10 + c;
          grid[idx] = true;
        }
        placed = true;
      }
    }
  }
  return grid;
}

export const battleshipGame: Game<BattleshipState, BattleshipMove, Record<string, never>> = {
  setup(players, _s, rng) {
    return {
      players: [...players],
      ships: [placeShipsRandomly(rng), placeShipsRandomly(rng)],
      shots: [Array(100).fill(null), Array(100).fill(null)],
      turnIndex: 0,
      winnerIndex: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'fire') return 'Invalid move';
    if (
      !Number.isInteger(move.row) ||
      !Number.isInteger(move.col) ||
      move.row < 0 ||
      move.row >= 10 ||
      move.col < 0 ||
      move.col >= 10
    ) {
      return 'Out of bounds';
    }
    const idx = move.row * 10 + move.col;
    if (state.shots[state.turnIndex]![idx] !== null) return 'Already fired at this cell';
    return null;
  },

  apply(state, _player, move) {
    const pIdx = state.turnIndex;
    const oppIdx = 1 - pIdx;
    const idx = move.row * 10 + move.col;
    const isHit = state.ships[oppIdx]![idx]!;
    const shots: [('hit' | 'miss' | null)[], ('hit' | 'miss' | null)[]] = [
      [...state.shots[0]],
      [...state.shots[1]],
    ];
    shots[pIdx]![idx] = isHit ? 'hit' : 'miss';

    // Check if all opponent ship cells are hit
    const oppShips = state.ships[oppIdx]!;
    const myShots = shots[pIdx]!;
    let allSunk = true;
    for (let i = 0; i < 100; i++) {
      if (oppShips[i] && myShots[i] !== 'hit') {
        allSunk = false;
        break;
      }
    }

    if (allSunk) {
      return {
        ...state,
        shots,
        winnerIndex: pIdx,
        done: true,
      };
    }

    return {
      ...state,
      shots,
      turnIndex: oppIdx,
    };
  },

  view(state, viewer) {
    const pIdx = state.players.indexOf(viewer);
    const oppIdx = pIdx === 0 ? 1 : 0;
    return {
      players: state.players,
      myShips: pIdx >= 0 ? state.ships[pIdx] : null,
      myShots: pIdx >= 0 ? state.shots[pIdx] : null,
      opponentShots: pIdx >= 0 ? state.shots[oppIdx] : null,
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
    const myShots = state.shots[state.turnIndex]!;
    const untried: number[] = [];
    for (let i = 0; i < 100; i++) {
      if (myShots[i] === null) untried.push(i);
    }
    if (untried.length === 0) return { ...state, done: true };
    const idx = rng.pick(untried);
    return battleshipGame.apply(
      state,
      state.players[state.turnIndex]!,
      { type: 'fire', row: Math.floor(idx / 10), col: idx % 10 },
      rng
    );
  },
};

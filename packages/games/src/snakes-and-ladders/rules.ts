import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const LADDERS: Record<number, number> = {
  1: 38,
  4: 14,
  9: 31,
  21: 42,
  28: 84,
  36: 44,
  51: 67,
  71: 91,
  80: 100,
};

export const SNAKES: Record<number, number> = {
  16: 6,
  47: 26,
  49: 11,
  56: 53,
  62: 19,
  64: 60,
  87: 24,
  93: 73,
  95: 75,
  98: 78,
};

export interface SnakesAndLaddersState {
  players: string[];
  positions: number[];
  turnIndex: number;
  consecutiveSixes: number;
  lastRoll: number | null;
  lastEvent: string | null;
  winnerIndex: number | null;
  done: boolean;
}

export interface SnakesAndLaddersMove {
  type: 'roll';
  die?: number;
}

export const snakesAndLaddersGame: Game<SnakesAndLaddersState, SnakesAndLaddersMove, Record<string, never>> = {
  setup: (players) => ({
    players: [...players],
    positions: players.map(() => 0),
    turnIndex: 0,
    consecutiveSixes: 0,
    lastRoll: null,
    lastEvent: null,
    winnerIndex: null,
    done: false,
  }),
  validate: (state, player, move) => {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'roll') return 'Invalid move';
    if (move.die !== undefined && (!Number.isInteger(move.die) || move.die < 1 || move.die > 6)) {
      return 'Invalid die';
    }
    return null;
  },
  apply: (state, player, move) => {
    const pIdx = state.players.indexOf(player);
    const roll = move.die ?? Math.floor(Math.random() * 6) + 1;
    const positions = [...state.positions];
    const current = positions[pIdx]!;
    const target = current + roll;
    let nextPos = current;
    let event = `${player} rolled ${roll}`;

    if (target <= 100) {
      nextPos = target;
      if (LADDERS[nextPos] !== undefined) {
        const dest = LADDERS[nextPos]!;
        event = `${player} rolled ${roll}, climbed ladder ${nextPos} → ${dest}`;
        nextPos = dest;
      } else if (SNAKES[nextPos] !== undefined) {
        const dest = SNAKES[nextPos]!;
        event = `${player} rolled ${roll}, slid down snake ${nextPos} → ${dest}`;
        nextPos = dest;
      }
      positions[pIdx] = nextPos;
    } else {
      event = `${player} rolled ${roll} (overshot 100)`;
    }

    const won = nextPos === 100;
    const nextSixes = roll === 6 ? state.consecutiveSixes + 1 : 0;
    const keepTurn = !won && roll === 6 && nextSixes < 3;

    return {
      ...state,
      positions,
      lastRoll: roll,
      lastEvent: event,
      winnerIndex: won ? pIdx : null,
      done: won,
      consecutiveSixes: keepTurn ? nextSixes : 0,
      turnIndex: won || keepTurn ? state.turnIndex : (state.turnIndex + 1) % state.players.length,
    };
  },
  view: (state) => ({
    players: state.players,
    positions: state.positions,
    currentPlayer: state.players[state.turnIndex],
    lastRoll: state.lastRoll,
    lastEvent: state.lastEvent,
    winner: state.winnerIndex !== null ? state.players[state.winnerIndex] : null,
    done: state.done,
  }),
  result: (state) => {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (let i = 0; i < state.players.length; i++) {
      scores[state.players[i]!] = state.positions[i]!;
    }
    return buildScoreResult(state.players, scores);
  },
  onTimeout: (state, rng) => {
    if (state.done) return state;
    return snakesAndLaddersGame.apply(state, state.players[state.turnIndex]!, { type: 'roll' }, rng);
  },
};

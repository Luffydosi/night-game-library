import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface PigDiceState {
  players: string[];
  scores: number[];
  turnTotal: number;
  turnIndex: number;
  lastRoll: number | null;
  winnerIndex: number | null;
  done: boolean;
}

export type PigDiceMove =
  | { type: 'roll'; die?: number }
  | { type: 'hold' };

export const pigDiceGame: Game<PigDiceState, PigDiceMove, Record<string, never>> = {
  setup: (players) => ({
    players: [...players],
    scores: players.map(() => 0),
    turnTotal: 0,
    turnIndex: 0,
    lastRoll: null,
    winnerIndex: null,
    done: false,
  }),
  validate: (state, player, move) => {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type === 'roll') {
      if (move.die !== undefined && (!Number.isInteger(move.die) || move.die < 1 || move.die > 6)) {
        return 'Invalid die';
      }
      return null;
    }
    if (move.type === 'hold') {
      return null;
    }
    return 'Invalid move';
  },
  apply: (state, player, move) => {
    const pIdx = state.players.indexOf(player);
    if (move.type === 'roll') {
      const roll = move.die ?? Math.floor(Math.random() * 6) + 1;
      if (roll === 1) {
        return {
          ...state,
          turnTotal: 0,
          lastRoll: 1,
          turnIndex: (state.turnIndex + 1) % state.players.length,
        };
      }
      return {
        ...state,
        turnTotal: state.turnTotal + roll,
        lastRoll: roll,
      };
    }

    const scores = [...state.scores];
    scores[pIdx] = scores[pIdx]! + state.turnTotal;
    const won = scores[pIdx]! >= 100;
    return {
      ...state,
      scores,
      turnTotal: 0,
      winnerIndex: won ? pIdx : null,
      done: won,
      turnIndex: won ? state.turnIndex : (state.turnIndex + 1) % state.players.length,
    };
  },
  view: (state) => ({
    players: state.players,
    scores: state.scores,
    turnTotal: state.turnTotal,
    currentPlayer: state.players[state.turnIndex],
    lastRoll: state.lastRoll,
    winner: state.winnerIndex !== null ? state.players[state.winnerIndex] : null,
    done: state.done,
  }),
  result: (state) => {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (let i = 0; i < state.players.length; i++) {
      scores[state.players[i]!] = state.scores[i]!;
    }
    return buildScoreResult(state.players, scores);
  },
  onTimeout: (state, rng) => {
    if (state.done) return state;
    const player = state.players[state.turnIndex]!;
    return pigDiceGame.apply(state, player, { type: state.turnTotal > 0 ? 'hold' : 'roll' }, rng);
  },
};

import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface NimState {
  players: string[];
  heaps: number[];
  turnIndex: number;
  winnerIndex: number | null;
  done: boolean;
}

export type NimMove =
  | { type: 'take'; heapIndex: number; count: number }
  | { type: 'forfeit' };

export const nimGame: Game<NimState, NimMove, Record<string, never>> = {
  setup: (players) => ({
    players: [...players],
    heaps: [1, 3, 5, 7],
    turnIndex: 0,
    winnerIndex: null,
    done: false,
  }),
  validate: (state, player, move) => {
    if (state.done) return 'Game is already over';
    if (!state.players.includes(player)) return 'Not seated';
    if (move.type === 'forfeit') return null;
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'take') return 'Invalid move';
    if (!Number.isInteger(move.heapIndex) || move.heapIndex < 0 || move.heapIndex >= state.heaps.length) {
      return 'Invalid heap';
    }
    const heapSize = state.heaps[move.heapIndex]!;
    if (!Number.isInteger(move.count) || move.count < 1 || move.count > heapSize) {
      return 'Invalid stone count';
    }
    return null;
  },
  apply: (state, player, move) => {
    if (move.type === 'forfeit') {
      const opp = state.players.findIndex((p) => p !== player);
      return { ...state, winnerIndex: opp >= 0 ? opp : null, done: true };
    }
    const pIdx = state.players.indexOf(player);
    const heaps = [...state.heaps];
    heaps[move.heapIndex] = heaps[move.heapIndex]! - move.count;
    const done = heaps.every((h) => h === 0);
    return {
      ...state,
      heaps,
      winnerIndex: done ? pIdx : null,
      turnIndex: done ? state.turnIndex : (state.turnIndex + 1) % state.players.length,
      done,
    };
  },
  view: (state) => ({
    players: state.players,
    heaps: state.heaps,
    currentPlayer: state.players[state.turnIndex],
    winner: state.winnerIndex !== null ? state.players[state.winnerIndex] : null,
    done: state.done,
  }),
  result: (state) => {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (let i = 0; i < state.players.length; i++) {
      scores[state.players[i]!] = state.winnerIndex === i ? 1 : 0;
    }
    return buildScoreResult(state.players, scores);
  },
  onTimeout: (state, rng) => {
    if (state.done) return state;
    const nonEmpty: number[] = [];
    state.heaps.forEach((h, i) => { if (h > 0) nonEmpty.push(i); });
    if (nonEmpty.length === 0) return { ...state, done: true };
    const heapIndex = nonEmpty[rng.int(nonEmpty.length)]!;
    const player = state.players[state.turnIndex]!;
    return nimGame.apply(state, player, { type: 'take', heapIndex, count: 1 }, rng);
  },
};

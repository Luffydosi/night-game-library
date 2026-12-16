import type { Game, GameEvent } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface NimState {
  players: string[];
  heaps: number[];
  turnIndex: number;
  winnerIndex: number | null;
  done: boolean;
}

export interface NimMove {
  type: 'take';
  heapIndex: number;
  count: number;
}

export const nimGame: Game<NimState, NimMove> = {
  slug: 'nim',
  name: 'Nim',
  minPlayers: 2,
  maxPlayers: 5,
  init: (players) => ({
    players: [...players],
    heaps: [1, 3, 5, 7],
    turnIndex: 0,
    winnerIndex: null,
    done: false,
  }),
  validate: (state, player, move) => {
    if (state.done) return 'Game is already over';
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
    const pIdx = state.players.indexOf(player);
    const heaps = [...state.heaps];
    heaps[move.heapIndex] = heaps[move.heapIndex]! - move.count;
    const done = heaps.every((h) => h === 0);
    const events: GameEvent[] = [{ type: 'take', player, data: { ...move } }];
    return {
      state: {
        ...state,
        heaps,
        winnerIndex: done ? pIdx : null,
        turnIndex: done ? state.turnIndex : (state.turnIndex + 1) % state.players.length,
        done,
      },
      events,
    };
  },
  viewFor: (state) => ({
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
};

import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface MancalaState {
  players: string[];
  /**
   * 14 pits:
   * 0..5: Player 0 pits
   * 6: Player 0 store
   * 7..12: Player 1 pits
   * 13: Player 1 store
   */
  pits: number[];
  turnIndex: number;
  done: boolean;
}

export interface MancalaMove {
  type: 'sow';
  pitIndex: number; // 0..5 relative to current player
}

export const mancalaGame: Game<MancalaState, MancalaMove, Record<string, never>> = {
  setup(players) {
    return {
      players: [...players],
      pits: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0],
      turnIndex: 0,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'sow') return 'Invalid move';
    if (!Number.isInteger(move.pitIndex) || move.pitIndex < 0 || move.pitIndex >= 6) {
      return 'Invalid pit index';
    }
    const absIdx = state.turnIndex * 7 + move.pitIndex;
    if (state.pits[absIdx]! <= 0) return 'Pit is empty';
    return null;
  },

  apply(state, _player, move) {
    const pIdx = state.turnIndex;
    const ownStore = pIdx === 0 ? 6 : 13;
    const oppStore = pIdx === 0 ? 13 : 6;
    const pits = [...state.pits];
    let idx = pIdx * 7 + move.pitIndex;
    let seeds = pits[idx]!;
    pits[idx] = 0;

    while (seeds > 0) {
      idx = (idx + 1) % 14;
      if (idx === oppStore) continue;
      pits[idx]!++;
      seeds--;
    }

    // Capture if last seed landed in own empty pit
    const ownStart = pIdx * 7;
    const ownEnd = ownStart + 5;
    if (idx >= ownStart && idx <= ownEnd && pits[idx] === 1) {
      const oppIdx = 12 - idx;
      if (pits[oppIdx]! > 0) {
        pits[ownStore]! += pits[oppIdx]! + 1;
        pits[oppIdx] = 0;
        pits[idx] = 0;
      }
    }

    // Check end condition
    const p0Empty = pits.slice(0, 6).every((s) => s === 0);
    const p1Empty = pits.slice(7, 13).every((s) => s === 0);
    if (p0Empty || p1Empty) {
      for (let i = 0; i < 6; i++) {
        pits[6]! += pits[i]!;
        pits[i] = 0;
      }
      for (let i = 7; i < 13; i++) {
        pits[13]! += pits[i]!;
        pits[i] = 0;
      }
      return { ...state, pits, done: true };
    }

    const extraTurn = idx === ownStore;
    return {
      ...state,
      pits,
      turnIndex: extraTurn ? pIdx : 1 - pIdx,
    };
  },

  view(state) {
    return {
      players: state.players,
      pits: state.pits,
      currentPlayer: state.players[state.turnIndex],
      done: state.done,
    };
  },

  result(state) {
    if (!state.done) return null;
    const scores: Record<string, number> = {
      [state.players[0]!]: state.pits[6]!,
      [state.players[1]!]: state.pits[13]!,
    };
    return buildScoreResult(state.players, scores);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const base = state.turnIndex * 7;
    const legal: number[] = [];
    for (let i = 0; i < 6; i++) {
      if (state.pits[base + i]! > 0) legal.push(i);
    }
    if (legal.length === 0) return { ...state, done: true };
    const pitIndex = rng.pick(legal);
    return mancalaGame.apply(state, state.players[state.turnIndex]!, { type: 'sow', pitIndex }, rng);
  },
};

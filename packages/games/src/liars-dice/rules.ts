import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface LiarsDiceBid {
  playerIndex: number;
  quantity: number;
  face: number;
}

export interface LiarsDiceChallengeSummary {
  challengerIndex: number;
  bidderIndex: number;
  bid: LiarsDiceBid;
  actualCount: number;
  loserIndex: number;
  revealedDice: number[][];
}

export interface LiarsDiceState {
  players: string[];
  diceCounts: number[];
  dice: number[][];
  turnIndex: number;
  currentBid: LiarsDiceBid | null;
  lastChallenge: LiarsDiceChallengeSummary | null;
  eliminationOrder: number[];
  winnerIndex: number | null;
  done: boolean;
}

export type LiarsDiceMove =
  | { type: 'bid'; quantity: number; face: number }
  | { type: 'liar' };

function rollDice(count: number): number[] {
  return Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1);
}

function nextActivePlayer(diceCounts: number[], fromIndex: number): number {
  const n = diceCounts.length;
  for (let offset = 1; offset <= n; offset++) {
    const idx = (fromIndex + offset) % n;
    if (diceCounts[idx]! > 0) return idx;
  }
  return fromIndex;
}

export const liarsDiceGame: Game<LiarsDiceState, LiarsDiceMove, Record<string, never>> = {
  setup: (players) => {
    const diceCounts = players.map(() => 5);
    return {
      players: [...players],
      diceCounts,
      dice: diceCounts.map((c) => rollDice(c)),
      turnIndex: 0,
      currentBid: null,
      lastChallenge: null,
      eliminationOrder: [],
      winnerIndex: null,
      done: false,
    };
  },
  validate: (state, player, move) => {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type === 'liar') {
      if (!state.currentBid) return 'No bid to challenge';
      return null;
    }
    if (move.type === 'bid') {
      if (!Number.isInteger(move.quantity) || move.quantity < 1) return 'Invalid quantity';
      if (!Number.isInteger(move.face) || move.face < 1 || move.face > 6) return 'Invalid face';
      const totalDice = state.diceCounts.reduce((a, b) => a + b, 0);
      if (move.quantity > totalDice) return 'Quantity exceeds total dice';
      if (state.currentBid) {
        const higherQty = move.quantity > state.currentBid.quantity;
        const sameQtyHigherFace =
          move.quantity === state.currentBid.quantity && move.face > state.currentBid.face;
        if (!higherQty && !sameQtyHigherFace) return 'Bid must be strictly higher';
      }
      return null;
    }
    return 'Invalid move';
  },
  apply: (state, player, move) => {
    const pIdx = state.players.indexOf(player);
    if (move.type === 'bid') {
      return {
        ...state,
        currentBid: { playerIndex: pIdx, quantity: move.quantity, face: move.face },
        turnIndex: nextActivePlayer(state.diceCounts, pIdx),
      };
    }

    const bid = state.currentBid!;
    let actualCount = 0;
    for (const hand of state.dice) {
      for (const d of hand) {
        if (d === bid.face || (bid.face !== 1 && d === 1)) {
          actualCount++;
        }
      }
    }

    const loserIndex = actualCount >= bid.quantity ? pIdx : bid.playerIndex;
    const diceCounts = [...state.diceCounts];
    diceCounts[loserIndex] = Math.max(0, diceCounts[loserIndex]! - 1);

    const eliminationOrder = [...state.eliminationOrder];
    if (diceCounts[loserIndex] === 0 && !eliminationOrder.includes(loserIndex)) {
      eliminationOrder.push(loserIndex);
    }

    const alive = diceCounts
      .map((c, idx) => ({ c, idx }))
      .filter((x) => x.c > 0);
    const done = alive.length <= 1;
    const winnerIndex = done ? (alive[0]?.idx ?? pIdx) : null;

    const nextTurn = done
      ? state.turnIndex
      : diceCounts[loserIndex]! > 0
        ? loserIndex
        : nextActivePlayer(diceCounts, loserIndex);

    return {
      ...state,
      diceCounts,
      dice: done ? state.dice : diceCounts.map((c) => rollDice(c)),
      currentBid: null,
      lastChallenge: {
        challengerIndex: pIdx,
        bidderIndex: bid.playerIndex,
        bid,
        actualCount,
        loserIndex,
        revealedDice: state.dice.map((h) => [...h]),
      },
      eliminationOrder,
      winnerIndex,
      done,
      turnIndex: nextTurn,
    };
  },
  view: (state, viewer) => {
    const viewerIdx = state.players.indexOf(viewer);
    return {
      players: state.players,
      diceCounts: state.diceCounts,
      myDice: viewerIdx >= 0 ? state.dice[viewerIdx] : [],
      currentPlayer: state.players[state.turnIndex],
      currentBid: state.currentBid,
      lastChallenge: state.lastChallenge,
      winner: state.winnerIndex !== null ? state.players[state.winnerIndex] : null,
      done: state.done,
    };
  },
  result: (state) => {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (let i = 0; i < state.players.length; i++) {
      if (i === state.winnerIndex) {
        scores[state.players[i]!] = state.players.length * 10 + state.diceCounts[i]!;
      } else {
        const elimPos = state.eliminationOrder.indexOf(i);
        scores[state.players[i]!] = elimPos >= 0 ? elimPos + 1 : 0;
      }
    }
    return buildScoreResult(state.players, scores);
  },
  onTimeout: (state, rng) => {
    if (state.done) return state;
    const player = state.players[state.turnIndex]!;
    const move = state.currentBid ? ({ type: 'liar' } as const) : ({ type: 'bid', quantity: 1, face: 2 } as const);
    return liarsDiceGame.apply(state, player, move, rng);
  },
};

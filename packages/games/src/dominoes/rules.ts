import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type DominoTile = [number, number];

export interface DominoesState {
  players: string[];
  hands: DominoTile[][];
  boneyard: DominoTile[];
  chain: DominoTile[];
  leftEnd: number | null;
  rightEnd: number | null;
  consecutivePasses: number;
  turnIndex: number;
  winnerIndex: number | null;
  done: boolean;
}

export type DominoesMove =
  | { type: 'play'; tileIndex: number; end: 'left' | 'right' }
  | { type: 'draw' }
  | { type: 'pass' };

function buildDoubleSixDeck(): DominoTile[] {
  const deck: DominoTile[] = [];
  for (let i = 0; i <= 6; i++) {
    for (let j = i; j <= 6; j++) {
      deck.push([i, j]);
    }
  }
  return deck;
}

function canPlayOnEnd(tile: DominoTile, end: number | null): boolean {
  if (end === null) return true;
  return tile[0] === end || tile[1] === end;
}

export const dominoesGame: Game<DominoesState, DominoesMove, Record<string, never>> = {
  setup(players, _options, rng) {
    const deck = buildDoubleSixDeck();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [deck[i], deck[j]] = [deck[j]!, deck[i]!];
    }
    const perPlayer = players.length === 4 ? 5 : 7;
    const hands: DominoTile[][] = [];
    let offset = 0;
    for (let i = 0; i < players.length; i++) {
      hands.push(deck.slice(offset, offset + perPlayer));
      offset += perPlayer;
    }
    return {
      players: [...players],
      hands,
      boneyard: deck.slice(offset),
      chain: [],
      leftEnd: null,
      rightEnd: null,
      consecutivePasses: 0,
      turnIndex: 0,
      winnerIndex: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    const hand = state.hands[state.turnIndex]!;

    if (move.type === 'play') {
      if (!Number.isInteger(move.tileIndex) || move.tileIndex < 0 || move.tileIndex >= hand.length) {
        return 'Invalid tile index';
      }
      const tile = hand[move.tileIndex]!;
      const targetEnd = move.end === 'left' ? state.leftEnd : state.rightEnd;
      if (!canPlayOnEnd(tile, targetEnd)) return 'Tile does not match end';
      return null;
    }

    if (move.type === 'draw') {
      if (state.boneyard.length === 0) return 'Boneyard is empty';
      return null;
    }

    if (move.type === 'pass') {
      if (state.boneyard.length > 0) return 'Must draw from boneyard before passing';
      const hasPlay = hand.some((t) => canPlayOnEnd(t, state.leftEnd) || canPlayOnEnd(t, state.rightEnd));
      if (hasPlay) return 'You have a playable tile';
      return null;
    }

    return 'Invalid move';
  },

  apply(state, _player, move) {
    const hands = state.hands.map((h) => [...h]);
    const boneyard = [...state.boneyard];
    const chain = [...state.chain];
    let leftEnd = state.leftEnd;
    let rightEnd = state.rightEnd;

    if (move.type === 'draw') {
      const tile = boneyard.pop()!;
      hands[state.turnIndex]!.push(tile);
      return { ...state, hands, boneyard, consecutivePasses: 0 };
    }

    if (move.type === 'pass') {
      const consecutivePasses = state.consecutivePasses + 1;
      if (consecutivePasses >= state.players.length) {
        let bestIdx = 0;
        let bestPips = Infinity;
        for (let i = 0; i < hands.length; i++) {
          const pips = hands[i]!.reduce((s, t) => s + t[0] + t[1], 0);
          if (pips < bestPips) {
            bestPips = pips;
            bestIdx = i;
          }
        }
        return { ...state, consecutivePasses, winnerIndex: bestIdx, done: true };
      }
      return {
        ...state,
        consecutivePasses,
        turnIndex: (state.turnIndex + 1) % state.players.length,
      };
    }

    const hand = hands[state.turnIndex]!;
    const [tile] = hand.splice(move.tileIndex, 1);
    if (chain.length === 0) {
      chain.push(tile!);
      leftEnd = tile![0];
      rightEnd = tile![1];
    } else if (move.end === 'left') {
      const oriented: DominoTile = tile![1] === leftEnd ? tile! : [tile![1], tile![0]];
      chain.unshift(oriented);
      leftEnd = oriented[0];
    } else {
      const oriented: DominoTile = tile![0] === rightEnd ? tile! : [tile![1], tile![0]];
      chain.push(oriented);
      rightEnd = oriented[1];
    }

    if (hand.length === 0) {
      return {
        ...state,
        hands,
        chain,
        leftEnd,
        rightEnd,
        consecutivePasses: 0,
        winnerIndex: state.turnIndex,
        done: true,
      };
    }

    return {
      ...state,
      hands,
      chain,
      leftEnd,
      rightEnd,
      consecutivePasses: 0,
      turnIndex: (state.turnIndex + 1) % state.players.length,
    };
  },

  view(state, player) {
    const myIdx = state.players.indexOf(player);
    return {
      players: state.players,
      myHand: myIdx >= 0 ? state.hands[myIdx] : [],
      handCounts: state.hands.map((h) => h.length),
      boneyardCount: state.boneyard.length,
      chain: state.chain,
      leftEnd: state.leftEnd,
      rightEnd: state.rightEnd,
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
    const player = state.players[state.turnIndex]!;
    const hand = state.hands[state.turnIndex]!;
    for (let i = 0; i < hand.length; i++) {
      if (dominoesGame.validate(state, player, { type: 'play', tileIndex: i, end: 'left' }) === null) {
        return dominoesGame.apply(state, player, { type: 'play', tileIndex: i, end: 'left' }, rng);
      }
      if (dominoesGame.validate(state, player, { type: 'play', tileIndex: i, end: 'right' }) === null) {
        return dominoesGame.apply(state, player, { type: 'play', tileIndex: i, end: 'right' }, rng);
      }
    }
    if (state.boneyard.length > 0) {
      return dominoesGame.apply(state, player, { type: 'draw' }, rng);
    }
    return dominoesGame.apply(state, player, { type: 'pass' }, rng);
  },
};

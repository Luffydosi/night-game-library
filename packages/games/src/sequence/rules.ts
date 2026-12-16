import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

// 10x10 board: 'FREE' at 4 corners, 96 card codes (two 48-card decks without Jacks)
const SUITS = ['S', 'H', 'D', 'C'] as const;
const RANKS_NO_J = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Q', 'K', 'A'] as const;
const ALL_RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;

function buildBoardLayout(): string[] {
  const cards: string[] = [];
  for (let d = 0; d < 2; d++) {
    for (const s of SUITS) {
      for (const r of RANKS_NO_J) {
        cards.push(`${r}${s}`);
      }
    }
  }
  const board: string[] = [];
  let ci = 0;
  for (let idx = 0; idx < 100; idx++) {
    if (idx === 0 || idx === 9 || idx === 90 || idx === 99) {
      board.push('FREE');
    } else {
      board.push(cards[ci++]!);
    }
  }
  return board;
}

export const SEQUENCE_BOARD = buildBoardLayout();

function buildDeck(): string[] {
  const deck: string[] = [];
  for (let d = 0; d < 2; d++) {
    for (const s of SUITS) {
      for (const r of ALL_RANKS) {
        deck.push(`${r}${s}`);
      }
    }
  }
  return deck;
}

function isTwoEyedJack(card: string): boolean {
  return card === 'JC' || card === 'JD';
}

function isOneEyedJack(card: string): boolean {
  return card === 'JS' || card === 'JH';
}

function countSequences(chips: (number | null)[], owner: number): number {
  let count = 0;
  const dirs: [number, number][] = [[0, 1], [1, 0], [1, 1], [1, -1]];
  const isOwnOrFree = (r: number, c: number) => {
    const idx = r * 10 + c;
    return SEQUENCE_BOARD[idx] === 'FREE' || chips[idx] === owner;
  };
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      for (const [dr, dc] of dirs) {
        const pr = r - dr;
        const pc = c - dc;
        if (pr >= 0 && pr < 10 && pc >= 0 && pc < 10 && isOwnOrFree(pr, pc)) continue;
        let len = 0;
        let rr = r;
        let cc = c;
        while (rr >= 0 && rr < 10 && cc >= 0 && cc < 10 && isOwnOrFree(rr, cc)) {
          len++;
          rr += dr;
          cc += dc;
        }
        if (len >= 5) count += Math.floor(len / 5);
      }
    }
  }
  return count;
}

export interface SequenceState {
  players: string[];
  chips: (number | null)[];
  hands: string[][];
  deck: string[];
  turnIndex: number;
  winnerIndex: number | null;
  done: boolean;
}

export type SequenceMove =
  | { type: 'play'; cardIndex: number; cell: number }
  | { type: 'discard_dead'; cardIndex: number };

export const sequenceGame: Game<SequenceState, SequenceMove, Record<string, never>> = {
  setup(players, _options, rng) {
    const deck = buildDeck();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [deck[i], deck[j]] = [deck[j]!, deck[i]!];
    }
    const handSize = players.length === 2 ? 7 : 6;
    const hands: string[][] = [];
    let offset = 0;
    for (let i = 0; i < players.length; i++) {
      hands.push(deck.slice(offset, offset + handSize));
      offset += handSize;
    }
    return {
      players: [...players],
      chips: Array(100).fill(null),
      hands,
      deck: deck.slice(offset),
      turnIndex: 0,
      winnerIndex: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    const hand = state.hands[state.turnIndex]!;
    if (!Number.isInteger(move.cardIndex) || move.cardIndex < 0 || move.cardIndex >= hand.length) {
      return 'Invalid card index';
    }
    const card = hand[move.cardIndex]!;

    if (move.type === 'discard_dead') {
      if (isTwoEyedJack(card)) return 'Two-eyed Jacks are never dead';
      if (isOneEyedJack(card)) {
        const hasOpp = state.chips.some((c) => c !== null && c !== state.turnIndex);
        if (hasOpp) return 'One-eyed Jack can remove an opponent chip';
        return null;
      }
      const hasEmpty = SEQUENCE_BOARD.some((b, idx) => b === card && state.chips[idx] === null);
      if (hasEmpty) return 'Card is not dead';
      return null;
    }

    if (move.type !== 'play') return 'Invalid move';
    if (!Number.isInteger(move.cell) || move.cell < 0 || move.cell >= 100) return 'Invalid cell';
    if (SEQUENCE_BOARD[move.cell] === 'FREE') return 'Cannot play on FREE corner';

    if (isOneEyedJack(card)) {
      if (state.chips[move.cell] === null || state.chips[move.cell] === state.turnIndex) {
        return 'Must target opponent chip';
      }
      return null;
    }

    if (state.chips[move.cell] !== null) return 'Cell occupied';
    if (!isTwoEyedJack(card) && SEQUENCE_BOARD[move.cell] !== card) {
      return 'Cell does not match card';
    }
    return null;
  },

  apply(state, _player, move) {
    const chips = [...state.chips];
    const hands = state.hands.map((h) => [...h]);
    const deck = [...state.deck];
    const hand = hands[state.turnIndex]!;
    const [card] = hand.splice(move.cardIndex, 1);
    if (deck.length > 0) {
      hand.push(deck.pop()!);
    }

    if (move.type === 'play') {
      if (isOneEyedJack(card!)) {
        chips[move.cell] = null;
      } else {
        chips[move.cell] = state.turnIndex;
      }
    }

    const needed = state.players.length === 2 ? 2 : 1;
    if (countSequences(chips, state.turnIndex) >= needed) {
      return { ...state, chips, hands, deck, winnerIndex: state.turnIndex, done: true };
    }

    if (hands.every((h) => h.length === 0) || chips.every((c, idx) => c !== null || SEQUENCE_BOARD[idx] === 'FREE')) {
      return { ...state, chips, hands, deck, winnerIndex: state.turnIndex, done: true };
    }

    let nextTurn = (state.turnIndex + 1) % state.players.length;
    while (hands[nextTurn]!.length === 0) {
      nextTurn = (nextTurn + 1) % state.players.length;
    }

    return {
      ...state,
      chips,
      hands,
      deck,
      turnIndex: nextTurn,
    };
  },

  view(state, player) {
    const myIdx = state.players.indexOf(player);
    return {
      players: state.players,
      chips: state.chips,
      myHand: myIdx >= 0 ? state.hands[myIdx] : [],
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
    for (let ci = 0; ci < hand.length; ci++) {
      const card = hand[ci]!;
      if (card === 'JC' || card === 'JD') {
        const cell = state.chips.findIndex((c, idx) => c === null && SEQUENCE_BOARD[idx] !== 'FREE');
        if (cell >= 0) return sequenceGame.apply(state, player, { type: 'play', cardIndex: ci, cell }, rng);
      } else if (card === 'JS' || card === 'JH') {
        const cell = state.chips.findIndex((c) => c !== null && c !== state.turnIndex);
        if (cell >= 0) return sequenceGame.apply(state, player, { type: 'play', cardIndex: ci, cell }, rng);
      } else {
        const cell = SEQUENCE_BOARD.findIndex((b, idx) => b === card && state.chips[idx] === null);
        if (cell >= 0) return sequenceGame.apply(state, player, { type: 'play', cardIndex: ci, cell }, rng);
      }
    }
    for (let ci = 0; ci < hand.length; ci++) {
      if (sequenceGame.validate(state, player, { type: 'discard_dead', cardIndex: ci }) === null) {
        return sequenceGame.apply(state, player, { type: 'discard_dead', cardIndex: ci }, rng);
      }
    }
    return state;
  },
};

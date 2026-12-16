import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type TambolaTicket = (number | null)[][]; // 3 rows x 9 cols

export interface TambolaState {
  players: string[];
  tickets: TambolaTicket[];
  marked: boolean[][][]; // [player][row][col]
  bag: number[];
  calledNumbers: number[];
  turnIndex: number;
  prizes: {
    earlyFive: number | null;
    topLine: number | null;
    middleLine: number | null;
    bottomLine: number | null;
    fullHouse: number | null;
  };
  scores: number[];
  done: boolean;
}

export interface TambolaMove {
  type: 'call';
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export function generateTambolaTicket(): TambolaTicket {
  const colRanges: [number, number][] = [
    [1, 9],
    [10, 19],
    [20, 29],
    [30, 39],
    [40, 49],
    [50, 59],
    [60, 69],
    [70, 79],
    [80, 90],
  ];

  // Pick 15 cells: 5 per row, at least 1 per col
  const grid: boolean[][] = [
    Array(9).fill(false),
    Array(9).fill(false),
    Array(9).fill(false),
  ];

  // Ensure each column has at least 1
  const colOrder = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  for (let idx = 0; idx < colOrder.length; idx++) {
    const col = colOrder[idx]!;
    const row = idx % 3;
    grid[row]![col] = true;
  }

  // Fill remaining to 5 per row
  for (let r = 0; r < 3; r++) {
    let count = grid[r]!.filter(Boolean).length;
    const avail = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => !grid[r]![c]));
    for (const c of avail) {
      if (count >= 5) break;
      grid[r]![c] = true;
      count++;
    }
  }

  const ticket: TambolaTicket = [
    Array(9).fill(null),
    Array(9).fill(null),
    Array(9).fill(null),
  ];

  for (let c = 0; c < 9; c++) {
    const [min, max] = colRanges[c]!;
    const rows = [0, 1, 2].filter((r) => grid[r]![c]);
    const pool = shuffle(Array.from({ length: max - min + 1 }, (_, i) => min + i));
    const chosen = pool.slice(0, rows.length).sort((a, b) => a - b);
    rows.forEach((r, idx) => {
      ticket[r]![c] = chosen[idx]!;
    });
  }

  return ticket;
}

export const tambolaGame: Game<TambolaState, TambolaMove, Record<string, never>> = {
  setup: (players) => {
    const tickets = players.map(() => generateTambolaTicket());
    const marked = players.map(() => [
      Array(9).fill(false),
      Array(9).fill(false),
      Array(9).fill(false),
    ]);
    const bag = shuffle(Array.from({ length: 90 }, (_, i) => i + 1));
    return {
      players: [...players],
      tickets,
      marked,
      bag,
      calledNumbers: [],
      turnIndex: 0,
      prizes: {
        earlyFive: null,
        topLine: null,
        middleLine: null,
        bottomLine: null,
        fullHouse: null,
      },
      scores: players.map(() => 0),
      done: false,
    };
  },
  validate: (state, player, move) => {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'call') return 'Invalid move';
    if (state.bag.length === 0) return 'No numbers left';
    return null;
  },
  apply: (state) => {
    const bag = [...state.bag];
    const num = bag.pop()!;
    const calledNumbers = [...state.calledNumbers, num];
    const marked = state.marked.map((m) => m.map((row) => [...row]));
    const prizes = { ...state.prizes };
    const scores = [...state.scores];

    for (let p = 0; p < state.players.length; p++) {
      const ticket = state.tickets[p]!;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 9; c++) {
          if (ticket[r]![c] === num) {
            marked[p]![r]![c] = true;
          }
        }
      }

      const totalMarked = marked[p]!.flat().filter(Boolean).length;
      if (prizes.earlyFive === null && totalMarked >= 5) {
        prizes.earlyFive = p;
        scores[p] = scores[p]! + 10;
      }
      if (prizes.topLine === null && marked[p]![0]!.filter(Boolean).length === 5) {
        prizes.topLine = p;
        scores[p] = scores[p]! + 15;
      }
      if (prizes.middleLine === null && marked[p]![1]!.filter(Boolean).length === 5) {
        prizes.middleLine = p;
        scores[p] = scores[p]! + 15;
      }
      if (prizes.bottomLine === null && marked[p]![2]!.filter(Boolean).length === 5) {
        prizes.bottomLine = p;
        scores[p] = scores[p]! + 15;
      }
      if (prizes.fullHouse === null && totalMarked === 15) {
        prizes.fullHouse = p;
        scores[p] = scores[p]! + 30;
      }
    }

    const done = prizes.fullHouse !== null || bag.length === 0;
    return {
      ...state,
      bag,
      calledNumbers,
      marked,
      prizes,
      scores,
      done,
      turnIndex: done ? state.turnIndex : (state.turnIndex + 1) % state.players.length,
    };
  },
  view: (state) => ({
    players: state.players,
    tickets: state.tickets,
    marked: state.marked,
    calledNumbers: state.calledNumbers,
    lastCalled: state.calledNumbers[state.calledNumbers.length - 1] ?? null,
    prizes: state.prizes,
    scores: state.scores,
    currentPlayer: state.players[state.turnIndex],
    done: state.done,
  }),
  result: (state) => {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (let i = 0; i < state.players.length; i++) {
      const markedCount = state.marked[i]!.flat().filter(Boolean).length;
      scores[state.players[i]!] = state.scores[i]! * 100 + markedCount;
    }
    return buildScoreResult(state.players, scores);
  },
  onTimeout: (state, rng) => {
    if (state.done) return state;
    return tambolaGame.apply(state, state.players[state.turnIndex]!, { type: 'call' }, rng);
  },
};

import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface BookCricketState {
  players: string[];
  runs: number[];
  wickets: number[];
  balls: number[];
  turnIndex: number;
  lastPage: number | null;
  lastOutcome: string | null;
  done: boolean;
}

export interface BookCricketMove {
  type: 'bat';
  page?: number;
}

const MAX_WICKETS = 2;
const MAX_BALLS = 60;

export const bookCricketGame: Game<BookCricketState, BookCricketMove, Record<string, never>> = {
  setup: (players) => ({
    players: [...players],
    runs: players.map(() => 0),
    wickets: players.map(() => 0),
    balls: players.map(() => 0),
    turnIndex: 0,
    lastPage: null,
    lastOutcome: null,
    done: false,
  }),
  validate: (state, player, move) => {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'bat') return 'Invalid move';
    if (move.page !== undefined && (!Number.isInteger(move.page) || move.page < 2 || move.page > 200 || move.page % 2 !== 0)) {
      return 'Invalid page';
    }
    return null;
  },
  apply: (state, player, move) => {
    const pIdx = state.players.indexOf(player);
    const page = move.page ?? (Math.floor(Math.random() * 100) + 1) * 2;
    const digit = page % 10;

    const runs = [...state.runs];
    const wickets = [...state.wickets];
    const balls = [...state.balls];

    balls[pIdx] = balls[pIdx]! + 1;
    let outcome = '';
    if (digit === 0) {
      wickets[pIdx] = wickets[pIdx]! + 1;
      outcome = `Page ${page} (0) — OUT!`;
    } else if (digit === 8) {
      runs[pIdx] = runs[pIdx]! + 1;
      outcome = `Page ${page} (8) — 1 run`;
    } else {
      runs[pIdx] = runs[pIdx]! + digit;
      outcome = `Page ${page} (${digit}) — ${digit} runs`;
    }

    const inningsOver = wickets[pIdx]! >= MAX_WICKETS || balls[pIdx]! >= MAX_BALLS;
    const nextTurnIndex = inningsOver ? state.turnIndex + 1 : state.turnIndex;
    const done = nextTurnIndex >= state.players.length;

    return {
      ...state,
      runs,
      wickets,
      balls,
      lastPage: page,
      lastOutcome: outcome,
      turnIndex: done ? state.turnIndex : nextTurnIndex,
      done,
    };
  },
  view: (state) => ({
    players: state.players,
    runs: state.runs,
    wickets: state.wickets,
    balls: state.balls,
    currentPlayer: state.players[state.turnIndex],
    lastPage: state.lastPage,
    lastOutcome: state.lastOutcome,
    done: state.done,
  }),
  result: (state) => {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (let i = 0; i < state.players.length; i++) {
      scores[state.players[i]!] = state.runs[i]! * 1000 - state.wickets[i]! * 100 - state.balls[i]!;
    }
    return buildScoreResult(state.players, scores);
  },
  onTimeout: (state, rng) => {
    if (state.done) return state;
    return bookCricketGame.apply(state, state.players[state.turnIndex]!, { type: 'bat' }, rng);
  },
};

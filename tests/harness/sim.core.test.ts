import { describe, expect, it } from 'vitest';
import {
  advanceTurn,
  createGrid,
  createTurnOrder,
  currentTurnPlayer,
  detectLineInARow,
  inGridBounds,
  setGridCell,
  type TurnOrderState,
} from '../../packages/engines/src/index';
import type { Game, GameResult, Rng } from './sim.harness';
import { run1000RandomMatches, runRandomMatch } from './sim.harness';

/**
 * Contract-level smoke game composed from @ngl/engines `turnEngine` primitives:
 * A 2-5 player 5x5 connect-3 grid game where players place marks in turn order;
 * first to 3-in-a-row wins (10 pts vs 0), or full-board draw awards 1 each.
 */
interface SmokeGridState {
  turn: TurnOrderState;
  board: (string | null)[][];
  winner: string | null;
  draw: boolean;
}

interface SmokeMove {
  row: number;
  col: number;
}

interface SmokeSettings {
  size: number;
  winLength: number;
}

const smokeTurnGridGame: Game<SmokeGridState, SmokeMove, SmokeSettings> = {
  setup(players, settings) {
    return {
      turn: createTurnOrder(players),
      board: createGrid<string | null>(settings.size, settings.size, null),
      winner: null,
      draw: false,
    };
  },

  validate(state, player, move) {
    if (state.winner !== null || state.draw) return 'Match already finished';
    if (currentTurnPlayer(state.turn) !== player) return 'Not your turn';
    if (!inGridBounds(state.board, move.row, move.col)) return 'Out of bounds';
    if (state.board[move.row]![move.col] !== null) return 'Cell occupied';
    return null;
  },

  apply(state, player, move) {
    const nextBoard = setGridCell(state.board, move.row, move.col, player);
    const winLength = state.board.length >= 4 ? 3 : 3;
    const match = detectLineInARow(nextBoard, winLength, (cell) => cell !== null);
    const isFull = nextBoard.every((row) => row.every((cell) => cell !== null));

    return {
      turn: match || isFull ? state.turn : advanceTurn(state.turn, 1),
      board: nextBoard,
      winner: match ? match.value : null,
      draw: !match && isFull,
    };
  },

  view(state, viewer) {
    return {
      viewer,
      activePlayer: currentTurnPlayer(state.turn),
      round: state.turn.round,
      board: state.board,
      winner: state.winner,
      draw: state.draw,
    };
  },

  result(state): GameResult | null {
    if (!state.winner && !state.draw) return null;
    const scores: Record<string, number> = {};
    for (const p of state.turn.players) {
      if (state.winner) {
        scores[p] = p === state.winner ? 10 : 0;
      } else {
        scores[p] = 1;
      }
    }
    return {
      scores,
      rankOrder: 'desc',
      winnerIds: state.winner ? [state.winner] : [],
    };
  },
};

describe('sim.harness 1,000-match smoke simulation across 2–5 players', () => {
  it('completes 1,000 random matches at every player count (2, 3, 4, 5) with 0 errors or stuck states', () => {
    const report = run1000RandomMatches({
      game: smokeTurnGridGame,
      minPlayers: 2,
      maxPlayers: 5,
      matchesPerCount: 1000,
      maxStepsPerMatch: 64,
      getSettings: () => ({ size: 5, winLength: 3 }),
      pickMove(state, _players, rng: Rng) {
        const active = currentTurnPlayer(state.turn);
        const legal: SmokeMove[] = [];
        for (let row = 0; row < state.board.length; row++) {
          for (let col = 0; col < state.board[row]!.length; col++) {
            if (state.board[row]![col] === null) {
              legal.push({ row, col });
            }
          }
        }
        if (legal.length === 0) return null;
        return { player: active, move: rng.pick(legal) };
      },
    });

    expect(report.totalMatches).toBe(4000);
    for (const count of [2, 3, 4, 5]) {
      const stats = report.byPlayerCount[count];
      expect(stats).toBeDefined();
      expect(stats!.matches).toBe(1000);
      expect(stats!.minSteps).toBeGreaterThanOrEqual(5);
      expect(stats!.maxSteps).toBeLessThanOrEqual(25);
    }
  });

  it('detects stuck states and non-JSON-serializable states cleanly', () => {
    const stuckGame: Game<{ count: number }, { noop: true }, Record<string, never>> = {
      setup: () => ({ count: 0 }),
      validate: () => null,
      apply: (s) => ({ count: s.count + 1 }),
      view: (s) => s,
      result: () => null,
    };

    expect(() =>
      runRandomMatch({
        game: stuckGame,
        players: ['p1', 'p2'],
        settings: {},
        seed: 1,
        maxSteps: 10,
        pickMove: () => ({ player: 'p1', move: { noop: true } }),
      })
    ).toThrow(/Stuck state: match did not finish within maxSteps=10/);

    const nonSerializableGame: Game<
      { bad: Map<string, number> },
      { noop: true },
      Record<string, never>
    > = {
      setup: () => ({ bad: new Map([['a', 1]]) }),
      validate: () => null,
      apply: (s) => s,
      view: (s) => s,
      result: () => ({ scores: { p1: 1, p2: 0 } }),
    };

    expect(() =>
      runRandomMatch({
        game: nonSerializableGame,
        players: ['p1', 'p2'],
        settings: {},
        seed: 2,
        pickMove: () => ({ player: 'p1', move: { noop: true } }),
      })
    ).toThrow(/Non-plain class instance \(Map\)/);
  });
});

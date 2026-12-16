import { describe, expect, it } from 'vitest';
import { createSeededRng, type Game, type GameResult } from '@ngl/engines';
import {
  connectFourGame,
  connectFourWayGame,
  dotsAndBoxesGame,
  nimGame,
  ticTacToeGame,
  tripleTacGame,
} from './index';

function runSim<S, M>(
  game: Game<S, M, Record<string, never>>,
  playerCount: number,
  matches: number,
  maxSteps: number,
  pickMove: (state: S, player: string, rng: ReturnType<typeof createSeededRng>) => M,
) {
  const players = Array.from({ length: playerCount }, (_, i) => `p${i + 1}`);
  for (let m = 0; m < matches; m++) {
    const rng = createSeededRng(`sim-${playerCount}-${m}`);
    let state = game.setup(players, {}, rng);
    let steps = 0;
    let res: GameResult | null = game.result(state);
    while (!res && steps < maxSteps) {
      const view = game.view(state, players[0]!) as { currentPlayer: string };
      const player = view.currentPlayer;
      const move = pickMove(state, player, rng);
      const err = game.validate(state, player, move);
      expect(err).toBeNull();
      state = game.apply(state, player, move, rng);
      res = game.result(state);
      steps++;
    }
    expect(res).not.toBeNull();
  }
}

describe('M4 Batch A (connect-four, connect-four-way, tic-tac-toe, triple-tac, dots-and-boxes, nim)', () => {
  it('connect-four: legal/illegal moves, 1000-sim', () => {
    const s0 = connectFourGame.setup(['p1', 'p2'], {}, createSeededRng('cf-1'));
    expect(connectFourGame.validate(s0, 'p2', { type: 'drop', col: 0 })).not.toBeNull();
    expect(connectFourGame.validate(s0, 'p1', { type: 'drop', col: 7 })).not.toBeNull();
    expect(connectFourGame.validate(s0, 'p1', { type: 'drop', col: 0 })).toBeNull();

    runSim(connectFourGame, 2, 1000, 100, (state, _player, rng) => {
      const cols: number[] = [];
      for (let c = 0; c < state.cols; c++) {
        if (state.board[c] === null) cols.push(c);
      }
      return { type: 'drop' as const, col: cols[rng.int(cols.length)]! };
    });
  });

  it('connect-four-way: 3-4p 1000-sim', () => {
    for (const pc of [3, 4]) {
      runSim(connectFourWayGame, pc, 1000, 100, (state, _player, rng) => {
        const cols: number[] = [];
        for (let c = 0; c < state.cols; c++) {
          if (state.board[c] === null) cols.push(c);
        }
        return { type: 'drop' as const, col: cols[rng.int(cols.length)]! };
      });
    }
  });

  it('tic-tac-toe: legal/illegal moves, 1000-sim', () => {
    const s0 = ticTacToeGame.setup(['p1', 'p2'], {}, createSeededRng('ttt-1'));
    expect(ticTacToeGame.validate(s0, 'p2', { type: 'mark', cell: 0 })).not.toBeNull();
    expect(ticTacToeGame.validate(s0, 'p1', { type: 'mark', cell: 9 })).not.toBeNull();

    runSim(ticTacToeGame, 2, 1000, 20, (state, _player, rng) => {
      const cells = state.board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
      return { type: 'mark' as const, cell: cells[rng.int(cells.length)]! };
    });
  });

  it('triple-tac: 3-5p 1000-sim', () => {
    for (const pc of [3, 4, 5]) {
      runSim(tripleTacGame, pc, 1000, 40, (state, _player, rng) => {
        const cells = state.board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
        return { type: 'mark' as const, cell: cells[rng.int(cells.length)]! };
      });
    }
  });

  it('dots-and-boxes: 2-5p 1000-sim', () => {
    for (const pc of [2, 3, 4, 5]) {
      runSim(dotsAndBoxesGame, pc, 1000, 60, (state, _player, rng) => {
        const moves: { type: 'edge'; kind: 'h' | 'v'; index: number }[] = [];
        state.hEdges.forEach((v, i) => { if (v === null) moves.push({ type: 'edge', kind: 'h', index: i }); });
        state.vEdges.forEach((v, i) => { if (v === null) moves.push({ type: 'edge', kind: 'v', index: i }); });
        return moves[rng.int(moves.length)]!;
      });
    }
  });

  it('nim: 2-5p 1000-sim', () => {
    for (const pc of [2, 3, 4, 5]) {
      runSim(nimGame, pc, 1000, 30, (state, _player, rng) => {
        const nonEmpty = state.heaps.map((h, i) => (h > 0 ? i : -1)).filter((i) => i >= 0);
        const heapIndex = nonEmpty[rng.int(nonEmpty.length)]!;
        const count = rng.int(state.heaps[heapIndex]!) + 1;
        return { type: 'take' as const, heapIndex, count };
      });
    }
  });
});

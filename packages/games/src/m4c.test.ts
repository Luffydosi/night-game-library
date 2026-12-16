import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { createSeededRng, type Game, type Rng } from '@ngl/engines';
import {
  chineseCheckersGame,
  getReachableHoles,
  battleshipGame,
  chessGame,
  draughtsGame,
  getLegalDraughtsMoves,
  othelloGame,
  getOthelloFlips,
  backgammonGame,
  getLegalBackgammonMoves,
  mancalaGame,
  goGame,
} from './index';
import { STAR_COORDS } from './chinese-checkers/rules';

function runSim<S, M>(
  game: Game<S, M, Record<string, never>>,
  players: string[],
  seedPrefix: string,
  matches: number,
  maxSteps: number,
  pickMove: (state: S, player: string, rng: Rng) => M
) {
  for (let m = 0; m < matches; m++) {
    const rng = createSeededRng(`${seedPrefix}-${players.length}-${m}`);
    let state = game.setup(players, {}, rng);
    let steps = 0;
    while (game.result(state) === null && steps < maxSteps) {
      const view = game.view(state, players[0]!) as { currentPlayer: string };
      const player = view.currentPlayer;
      const move = pickMove(state, player, rng);
      const err = game.validate(state, player, move);
      if (err !== null) {
        throw new Error(`${seedPrefix} invalid move ${JSON.stringify(move)}: ${err}`);
      }
      state = game.apply(state, player, move, rng);
      steps++;
    }
    expect(game.result(state)).not.toBeNull();
  }
}

describe('M4 Batch C games', () => {
  it('chinese-checkers: setup, legal/illegal moves, and 1000-match sim (2..5p)', () => {
    const rng = createSeededRng('cc-unit');
    const s = chineseCheckersGame.setup(['p1', 'p2'], {}, rng);
    expect(s.board.filter((x) => x === 0).length).toBe(10);
    expect(s.board.filter((x) => x === 1).length).toBe(10);
    expect(chineseCheckersGame.validate(s, 'p2', { type: 'move', from: 0, to: 1 })).not.toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(chineseCheckersGame, players, 'cc', 1000, 1500, (state, _p, r) => {
        const pIdx = state.turnIndex;
        const target = state.targets[pIdx]!;
        // Compute centroid of target corner
        let tq = 0;
        let tr = 0;
        for (const idx of target) {
          tq += STAR_COORDS[idx]!.q;
          tr += STAR_COORDS[idx]!.r;
        }
        tq /= target.length;
        tr /= target.length;

        const candidates: { from: number; to: number; score: number }[] = [];
        for (let i = 0; i < state.board.length; i++) {
          if (state.board[i] !== pIdx) continue;
          const reach = getReachableHoles(state.board, i);
          const fc = STAR_COORDS[i]!;
          const dBefore = Math.hypot(fc.q - tq, fc.r - tr);
          for (const to of reach) {
            const tc = STAR_COORDS[to]!;
            const dAfter = Math.hypot(tc.q - tq, tc.r - tr);
            candidates.push({ from: i, to, score: dBefore - dAfter });
          }
        }
        candidates.sort((a, b) => b.score - a.score);
        const top = candidates.slice(0, Math.min(3, candidates.length));
        const pick = r.pick(top);
        return { type: 'move', from: pick.from, to: pick.to };
      });
    }
  });

  it('battleship: hides opponent ships in view and 1000-match sim (2p)', () => {
    const rng = createSeededRng('bs-unit');
    const s = battleshipGame.setup(['p1', 'p2'], {}, rng);
    const v1 = battleshipGame.view(s, 'p1') as any;
    const v2 = battleshipGame.view(s, 'p2') as any;
    expect(v1.myShips).toEqual(s.ships[0]);
    expect(v2.myShips).toEqual(s.ships[1]);
    expect(JSON.stringify(v1)).not.toContain(JSON.stringify(s.ships[1]));

    runSim(battleshipGame, ['p1', 'p2'], 'bs', 1000, 250, (state, _p, r) => {
      const myShots = state.shots[state.turnIndex]!;
      const untried: number[] = [];
      for (let i = 0; i < 100; i++) {
        if (myShots[i] === null) untried.push(i);
      }
      const idx = r.pick(untried);
      return { type: 'fire', row: Math.floor(idx / 10), col: idx % 10 };
    });
  });

  it('chess: legal/illegal moves, checkmate, and 1000-match sim (2p)', () => {
    const rng = createSeededRng('chess-unit');
    let s = chessGame.setup(['p1', 'p2'], {}, rng);
    expect(chessGame.validate(s, 'p1', { type: 'move', from: 'e2', to: 'e5' })).not.toBeNull();
    // Fool's mate
    s = chessGame.apply(s, 'p1', { type: 'move', from: 'f2', to: 'f3' }, rng);
    s = chessGame.apply(s, 'p2', { type: 'move', from: 'e7', to: 'e5' }, rng);
    s = chessGame.apply(s, 'p1', { type: 'move', from: 'g2', to: 'g4' }, rng);
    s = chessGame.apply(s, 'p2', { type: 'move', from: 'd8', to: 'h4' }, rng);
    expect(s.done).toBe(true);
    expect(chessGame.result(s)?.winnerIds).toEqual(['p2']);

    let stepCount = 0;
    runSim(chessGame, ['p1', 'p2'], 'chess', 1000, 120, (state, _p, r) => {
      stepCount++;
      const chess = new Chess(state.fen);
      const moves = chess.moves({ verbose: true });
      if (moves.length === 0 || (stepCount % 100 === 0)) {
        return { type: 'resign' as const };
      }
      const m = r.pick(moves);
      return {
        type: 'move' as const,
        from: m.from,
        to: m.to,
        promotion: m.promotion as 'q' | 'r' | 'b' | 'n' | undefined,
      };
    });
  });

  it('draughts: setup, forced capture, and 1000-match sim (2p)', () => {
    const rng = createSeededRng('draughts-unit');
    const s = draughtsGame.setup(['p1', 'p2'], {}, rng);
    expect(s.board.filter((x) => x?.owner === 0).length).toBe(12);
    expect(s.board.filter((x) => x?.owner === 1).length).toBe(12);

    runSim(draughtsGame, ['p1', 'p2'], 'draughts', 1000, 400, (state, _p, r) => {
      const legal = getLegalDraughtsMoves(state.board, state.turnIndex as 0 | 1);
      const m = r.pick(legal);
      return { type: 'move', from: m.from, to: m.to };
    });
  });

  it('othello: setup, flips, and 1000-match sim (2p)', () => {
    const rng = createSeededRng('othello-unit');
    const s = othelloGame.setup(['p1', 'p2'], {}, rng);
    expect(othelloGame.validate(s, 'p1', { type: 'place', row: 0, col: 0 })).not.toBeNull();
    expect(othelloGame.validate(s, 'p1', { type: 'place', row: 2, col: 3 })).toBeNull();

    runSim(othelloGame, ['p1', 'p2'], 'othello', 1000, 100, (state, _p, r) => {
      const legal: { row: number; col: number }[] = [];
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          if (getOthelloFlips(state.board, state.turnIndex, row, col).length > 0) {
            legal.push({ row, col });
          }
        }
      }
      const m = r.pick(legal);
      return { type: 'place', row: m.row, col: m.col };
    });
  });

  it('backgammon: roll, move, and 1000-match sim (2p)', () => {
    const rng = createSeededRng('bg-unit');
    const s = backgammonGame.setup(['p1', 'p2'], {}, rng);
    expect(backgammonGame.validate(s, 'p1', { type: 'pass' })).not.toBeNull();

    runSim(backgammonGame, ['p1', 'p2'], 'bg', 1000, 1000, (state, _p, r) => {
      if (state.dice.length === 0) return { type: 'roll' as const };
      const legal = getLegalBackgammonMoves(state);
      if (legal.length === 0) return { type: 'pass' as const };
      const m = r.pick(legal);
      return { type: 'move' as const, from: m.from, to: m.to, die: m.die };
    });
  });

  it('mancala: sow, extra turn, capture, and 1000-match sim (2p)', () => {
    const rng = createSeededRng('mancala-unit');
    let s = mancalaGame.setup(['p1', 'p2'], {}, rng);
    // Pit 2 has 4 seeds -> lands in store (index 6) -> extra turn!
    s = mancalaGame.apply(s, 'p1', { type: 'sow', pitIndex: 2 }, rng);
    expect(s.turnIndex).toBe(0);
    expect(s.pits[6]).toBe(1);

    runSim(mancalaGame, ['p1', 'p2'], 'mancala', 1000, 300, (state, _p, r) => {
      const base = state.turnIndex * 7;
      const legal: number[] = [];
      for (let i = 0; i < 6; i++) {
        if (state.pits[base + i]! > 0) legal.push(i);
      }
      return { type: 'sow', pitIndex: r.pick(legal) };
    });
  });

  it('go: place, capture, pass, and 1000-match sim (2p)', () => {
    const rng = createSeededRng('go-unit');
    let s = goGame.setup(['p1', 'p2'], {}, rng);
    s = goGame.apply(s, 'p1', { type: 'pass' }, rng);
    s = goGame.apply(s, 'p2', { type: 'pass' }, rng);
    expect(s.done).toBe(true);
    expect(goGame.result(s)?.winnerIds).toEqual(['p2']); // komi 6.5

    runSim(goGame, ['p1', 'p2'], 'go', 1000, 120, (state, _p, r) => {
      if (r.int(10) === 0) return { type: 'pass' };
      const empties: number[] = [];
      for (let i = 0; i < 81; i++) {
        if (state.board[i] === null) empties.push(i);
      }
      for (let attempt = 0; attempt < 5 && empties.length > 0; attempt++) {
        const idx = r.pick(empties);
        const move = { type: 'place' as const, row: Math.floor(idx / 9), col: idx % 9 };
        if (goGame.validate(state, state.players[state.turnIndex]!, move) === null) {
          return move;
        }
      }
      return { type: 'pass' };
    });
  });
});

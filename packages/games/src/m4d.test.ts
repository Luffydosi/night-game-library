import { describe, expect, it } from 'vitest';
import { createRng, simulateMatches } from '@ngl/engines';
import {
  gomokuGame,
  nineMensMorrisGame,
  NMM_ADJ,
  hexGame,
  quoridorGame,
  getLegalQuoridorPawnMoves,
  blokusGame,
  canPlaceBlokusPiece,
  BLOKUS_PIECES,
  BLOKUS_SIZE,
  dominoesGame,
  sequenceGame,
  SEQUENCE_BOARD,
} from './index';

function runSim<S, M>(
  game: Parameters<typeof simulateMatches<S, M, Record<string, never>>>[0],
  players: string[],
  seed: string,
  matches: number,
  maxTurns: number,
  pickMove: (state: S, player: string, rng: ReturnType<typeof createRng>) => M,
) {
  const res = simulateMatches(game, {
    players,
    matches,
    maxTurns,
    seedPrefix: seed,
    setupOptions: {},
    pickMove,
  });
  expect(res.stuckMatches).toBe(0);
  expect(res.errorMatches).toBe(0);
  expect(res.completedMatches).toBe(matches);
}

describe('Batch M4-D board & strategy games', () => {
  it('gomoku: setup, legal/illegal moves, 5-in-a-row win, and 1000-match sim', () => {
    const rng = createRng('gomoku-1');
    let s = gomokuGame.setup(['p1', 'p2'], {}, rng);
    expect(gomokuGame.validate(s, 'p2', { type: 'place', row: 0, col: 0 })).not.toBeNull();
    for (let c = 0; c < 4; c++) {
      s = gomokuGame.apply(s, 'p1', { type: 'place', row: 0, col: c }, rng);
      s = gomokuGame.apply(s, 'p2', { type: 'place', row: 1, col: c }, rng);
    }
    s = gomokuGame.apply(s, 'p1', { type: 'place', row: 0, col: 4 }, rng);
    expect(s.done).toBe(true);
    expect(gomokuGame.result(s)?.winnerIds).toEqual(['p1']);

    runSim(gomokuGame, ['p1', 'p2'], 'gomoku-sim', 1000, 250, (state, _p, r) => {
      const empty: number[] = [];
      for (let i = 0; i < state.board.length; i++) if (state.board[i] === null) empty.push(i);
      const idx = empty[Math.floor(r.next() * empty.length)]!;
      return { type: 'place', row: Math.floor(idx / 15), col: idx % 15 };
    });
  });

  it('nine-mens-morris: setup, illegal moves, mill removal, and 1000-match sim', () => {
    const rng = createRng('nmm-1');
    const s = nineMensMorrisGame.setup(['p1', 'p2'], {}, rng);
    expect(nineMensMorrisGame.validate(s, 'p1', { type: 'place', point: 99 })).not.toBeNull();

    runSim(nineMensMorrisGame, ['p1', 'p2'], 'nmm-sim', 1000, 300, (state, _p, r) => {
      const pIdx = state.turnIndex;
      if (state.mustRemove) {
        const opp = 1 - pIdx;
        const targets: number[] = [];
        for (let i = 0; i < 24; i++) {
          if (state.board[i] === opp && nineMensMorrisGame.validate(state, state.players[pIdx]!, { type: 'remove', point: i }) === null) {
            targets.push(i);
          }
        }
        return { type: 'remove', point: targets[Math.floor(r.next() * targets.length)]! };
      }
      if (state.toPlace[pIdx]! > 0) {
        const empty: number[] = [];
        for (let i = 0; i < 24; i++) if (state.board[i] === null) empty.push(i);
        return { type: 'place', point: empty[Math.floor(r.next() * empty.length)]! };
      }
      const myPieces = state.board.map((c, i) => (c === pIdx ? i : -1)).filter((i) => i >= 0);
      const moves: { from: number; to: number }[] = [];
      if (myPieces.length === 3) {
        const empty = state.board.map((c, i) => (c === null ? i : -1)).filter((i) => i >= 0);
        for (const from of myPieces) for (const to of empty) moves.push({ from, to });
      } else {
        for (const from of myPieces) {
          for (const to of NMM_ADJ[from]!) {
            if (state.board[to] === null) moves.push({ from, to });
          }
        }
      }
      const pick = moves[Math.floor(r.next() * moves.length)]!;
      return { type: 'move', from: pick.from, to: pick.to };
    });
  });

  it('hex: setup, illegal moves, connection win, and 1000-match sim', () => {
    const rng = createRng('hex-1');
    const s = hexGame.setup(['p1', 'p2'], {}, rng);
    expect(hexGame.validate(s, 'p2', { type: 'place', row: 0, col: 0 })).not.toBeNull();

    runSim(hexGame, ['p1', 'p2'], 'hex-sim', 1000, 100, (state, _p, r) => {
      const empty: number[] = [];
      for (let i = 0; i < state.board.length; i++) if (state.board[i] === null) empty.push(i);
      const idx = empty[Math.floor(r.next() * empty.length)]!;
      return { type: 'place', row: Math.floor(idx / 9), col: idx % 9 };
    });
  });

  it('quoridor: setup, legal/illegal moves, and 1000-match sim at 2 and 4 players', () => {
    const rng = createRng('quoridor-1');
    const s = quoridorGame.setup(['p1', 'p2'], {}, rng);
    expect(quoridorGame.validate(s, 'p1', { type: 'move', r: 5, c: 5 })).not.toBeNull();

    for (const count of [2, 4]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(quoridorGame, players, `quoridor-${count}`, 1000, 300, (state, _p, r) => {
        const moves = getLegalQuoridorPawnMoves(state, state.turnIndex);
        const pick = moves[Math.floor(r.next() * moves.length)]!;
        return { type: 'move', r: pick.r, c: pick.c };
      });
    }
  });

  it('blokus: setup, corner rule, and 1000-match sim at 2, 3, 4 players', () => {
    const rng = createRng('blokus-1');
    const s = blokusGame.setup(['p1', 'p2'], {}, rng);
    expect(blokusGame.validate(s, 'p1', { type: 'place', pieceIndex: 0, row: 5, col: 5 })).not.toBeNull();
    expect(blokusGame.validate(s, 'p1', { type: 'place', pieceIndex: 0, row: 0, col: 0 })).toBeNull();

    for (const count of [2, 3, 4]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(blokusGame, players, `blokus-${count}`, 1000, 120, (state, _p, r) => {
        const pIdx = state.turnIndex;
        const rem = state.remaining[pIdx]!;
        const isFirst = rem.length === BLOKUS_PIECES.length;
        if (isFirst) {
          const corners: [number, number][] = [[0, 0], [19, 19], [0, 19], [19, 0]];
          const [cr, cc] = corners[pIdx]!;
          return { type: 'place', pieceIndex: 0, row: cr, col: cc };
        }
        // Try monomino (0) or domino (1) at a few random spots, else pass
        for (let t = 0; t < 15; t++) {
          const pieceIndex = rem[Math.floor(r.next() * rem.length)]!;
          const row = Math.floor(r.next() * BLOKUS_SIZE);
          const col = Math.floor(r.next() * BLOKUS_SIZE);
          if (canPlaceBlokusPiece(state.board, pIdx, false, pieceIndex, row, col)) {
            return { type: 'place', pieceIndex, row, col };
          }
        }
        return { type: 'pass' };
      });
    }
  });

  it('dominoes: setup, hidden-info leak check, and 1000-match sim at 2, 3, 4 players', () => {
    const rng = createRng('dominoes-1');
    const s = dominoesGame.setup(['p1', 'p2'], {}, rng);
    const v1 = dominoesGame.view(s, 'p1') as Record<string, unknown>;
    expect(v1.hands).toBeUndefined();
    expect(v1.boneyard).toBeUndefined();
    expect(Array.isArray(v1.myHand)).toBe(true);

    for (const count of [2, 3, 4]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(dominoesGame, players, `dominoes-${count}`, 1000, 200, (state) => {
        const hand = state.hands[state.turnIndex]!;
        for (let i = 0; i < hand.length; i++) {
          if (dominoesGame.validate(state, state.players[state.turnIndex]!, { type: 'play', tileIndex: i, end: 'left' }) === null) {
            return { type: 'play', tileIndex: i, end: 'left' };
          }
          if (dominoesGame.validate(state, state.players[state.turnIndex]!, { type: 'play', tileIndex: i, end: 'right' }) === null) {
            return { type: 'play', tileIndex: i, end: 'right' };
          }
        }
        if (state.boneyard.length > 0) return { type: 'draw' };
        return { type: 'pass' };
      });
    }
  });

  it('sequence: setup, hidden-info leak check, and 1000-match sim at 2, 3, 4 players', () => {
    const rng = createRng('sequence-1');
    const s = sequenceGame.setup(['p1', 'p2'], {}, rng);
    const v1 = sequenceGame.view(s, 'p1') as Record<string, unknown>;
    expect(v1.hands).toBeUndefined();
    expect(v1.deck).toBeUndefined();
    expect(Array.isArray(v1.myHand)).toBe(true);

    for (const count of [2, 3, 4]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(sequenceGame, players, `sequence-${count}`, 1000, 300, (state) => {
        const p = state.players[state.turnIndex]!;
        const hand = state.hands[state.turnIndex]!;
        for (let ci = 0; ci < hand.length; ci++) {
          const card = hand[ci]!;
          if (card === 'JC' || card === 'JD') {
            const cell = state.chips.findIndex((c, idx) => c === null && SEQUENCE_BOARD[idx] !== 'FREE');
            if (cell >= 0) return { type: 'play', cardIndex: ci, cell };
          } else if (card === 'JS' || card === 'JH') {
            const cell = state.chips.findIndex((c) => c !== null && c !== state.turnIndex);
            if (cell >= 0) return { type: 'play', cardIndex: ci, cell };
          } else {
            const cell = SEQUENCE_BOARD.findIndex((b, idx) => b === card && state.chips[idx] === null);
            if (cell >= 0) return { type: 'play', cardIndex: ci, cell };
          }
        }
        for (let ci = 0; ci < hand.length; ci++) {
          if (sequenceGame.validate(state, p, { type: 'discard_dead', cardIndex: ci }) === null) {
            return { type: 'discard_dead', cardIndex: ci };
          }
        }
        return { type: 'play', cardIndex: 0, cell: 1 };
      });
    }
  });
});

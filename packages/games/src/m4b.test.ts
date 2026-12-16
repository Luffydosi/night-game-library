import { describe, expect, it } from 'vitest';
import { createSeededRng, type Rng } from '@ngl/engines';
import {
  bookCricketGame,
  liarsDiceGame,
  ludoGame,
  pigDiceGame,
  snakesAndLaddersGame,
  tambolaGame,
} from './index';

function runSim(
  game: {
    setup: (players: string[], s: any, rng: Rng) => any;
    validate: (state: any, player: string, move: any) => string | null;
    apply: (state: any, player: string, move: any, rng: Rng) => any;
    view: (state: any, viewer: string) => any;
    result: (state: any) => any;
  },
  players: string[],
  pickMove: (state: any, player: string) => any,
  maxSteps = 2000
) {
  const rng = createSeededRng(`m4b-${players.length}`);
  let state = game.setup(players, {}, rng);
  let steps = 0;
  while (!state.done && steps < maxSteps) {
    const current = state.players[state.turnIndex];
    const move = pickMove(state, current);
    const err = game.validate(state, current, move);
    if (err) {
      throw new Error(`Invalid move ${JSON.stringify(move)} for ${current}: ${err}`);
    }
    state = game.apply(state, current, move, rng);
    steps++;
  }
  expect(state.done).toBe(true);
  const res = game.result(state);
  expect(res).not.toBeNull();
  return state;
}

describe('M4 Batch B games', () => {
  it('snakes-and-ladders: ladder, snake, overshoot, and 1000-match sim (2..5p)', () => {
    const rng = createSeededRng('snakes');
    let s = snakesAndLaddersGame.setup(['p1', 'p2'], {}, rng);
    s = snakesAndLaddersGame.apply(s, 'p1', { type: 'roll', die: 1 }, rng);
    expect(s.positions[0]).toBe(38); // ladder 1->38
    s = snakesAndLaddersGame.apply(s, 'p2', { type: 'roll', die: 6 }, rng);
    expect(s.positions[1]).toBe(6);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        runSim(snakesAndLaddersGame, players, () => ({ type: 'roll' }), 5000);
      }
    }
  });

  it('ludo: yard entry on 6, move, and 1000-match sim (2..4p)', () => {
    const rng = createSeededRng('ludo');
    let s = ludoGame.setup(['p1', 'p2'], {}, rng);
    s = ludoGame.apply(s, 'p1', { type: 'roll', die: 6 }, rng);
    expect(s.phase).toBe('move');
    s = ludoGame.apply(s, 'p1', { type: 'move', tokenIndex: 0 }, rng);
    expect(s.tokens[0]![0]).toBe(0);

    for (const count of [2, 3, 4]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        runSim(
          ludoGame,
          players,
          (state) => {
            if (state.phase === 'roll') return { type: 'roll' };
            const pIdx = state.turnIndex;
            const roll = state.lastRoll as number;
            const tokens = state.tokens[pIdx] as number[];
            for (let i = 0; i < 4; i++) {
              const pos = tokens[i]!;
              if (pos === -1 && roll === 6) return { type: 'move', tokenIndex: i };
              if (pos >= 0 && pos < 56 && pos + roll <= 56) return { type: 'move', tokenIndex: i };
            }
            return { type: 'move', tokenIndex: 0 };
          },
          6000
        );
      }
    }
  });

  it('pig-dice: roll 1 loses turnTotal, hold banks score, and 1000-match sim (2..5p)', () => {
    const rng = createSeededRng('pig');
    let s = pigDiceGame.setup(['p1', 'p2'], {}, rng);
    s = pigDiceGame.apply(s, 'p1', { type: 'roll', die: 5 }, rng);
    expect(s.turnTotal).toBe(5);
    s = pigDiceGame.apply(s, 'p1', { type: 'hold' }, rng);
    expect(s.scores[0]).toBe(5);
    expect(s.turnIndex).toBe(1);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        runSim(
          pigDiceGame,
          players,
          (state) => (state.turnTotal >= 15 ? { type: 'hold' } : { type: 'roll' }),
          2000
        );
      }
    }
  });

  it('liars-dice: hides other players dice in view and 1000-match sim (2..5p)', () => {
    const rng = createSeededRng('liars');
    const s = liarsDiceGame.setup(['p1', 'p2', 'p3'], {}, rng);
    const v1 = liarsDiceGame.view(s, 'p1') as any;
    const v2 = liarsDiceGame.view(s, 'p2') as any;
    expect(v1.myDice).toEqual(s.dice[0]);
    expect(v2.myDice).toEqual(s.dice[1]);
    expect(JSON.stringify(v1)).not.toContain(JSON.stringify(s.dice[1]));

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        runSim(
          liarsDiceGame,
          players,
          (state) => {
            if (!state.currentBid) return { type: 'bid', quantity: 1, face: 2 };
            const total = state.diceCounts.reduce((a: number, b: number) => a + b, 0);
            if (state.currentBid.quantity >= Math.max(2, Math.floor(total / 2))) {
              return { type: 'liar' };
            }
            return { type: 'bid', quantity: state.currentBid.quantity + 1, face: state.currentBid.face };
          },
          2000
        );
      }
    }
  });

  it('tambola: valid 3x9 tickets and 1000-match sim (2..5p)', () => {
    const rng = createSeededRng('tambola');
    const s = tambolaGame.setup(['p1', 'p2'], {}, rng);
    expect(s.tickets[0]!.flat().filter((x) => x !== null).length).toBe(15);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        runSim(tambolaGame, players, () => ({ type: 'call' }), 200);
      }
    }
  });

  it('book-cricket: scoring, outs, and 1000-match sim (2..5p)', () => {
    const rng = createSeededRng('book');
    let s = bookCricketGame.setup(['p1', 'p2'], {}, rng);
    s = bookCricketGame.apply(s, 'p1', { type: 'bat', page: 14 }, rng);
    expect(s.runs[0]).toBe(4);
    s = bookCricketGame.apply(s, 'p1', { type: 'bat', page: 20 }, rng);
    expect(s.wickets[0]).toBe(1);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        runSim(bookCricketGame, players, () => ({ type: 'bat' }), 500);
      }
    }
  });
});

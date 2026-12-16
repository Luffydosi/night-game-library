import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface BackgammonState {
  players: string[];
  /** 24 points: positive = player 0, negative = player 1 */
  points: number[];
  bar: [number, number];
  borneOff: [number, number];
  dice: number[];
  turnIndex: number;
  winnerIndex: number | null;
  done: boolean;
}

export type BackgammonMove =
  | { type: 'roll'; dice?: [number, number] }
  | { type: 'move'; from: number | 'bar'; to: number | 'off'; die: number }
  | { type: 'pass' };

function canBearOff(points: number[], bar: [number, number], pIdx: number): boolean {
  if (bar[pIdx]! > 0) return false;
  if (pIdx === 0) {
    for (let i = 0; i < 18; i++) {
      if (points[i]! > 0) return false;
    }
    return true;
  } else {
    for (let i = 6; i < 24; i++) {
      if (points[i]! < 0) return false;
    }
    return true;
  }
}

export function getLegalBackgammonMoves(
  state: BackgammonState
): { from: number | 'bar'; to: number | 'off'; die: number }[] {
  if (state.done || state.dice.length === 0) return [];
  const pIdx = state.turnIndex;
  const dir = pIdx === 0 ? 1 : -1;
  const uniqueDice = Array.from(new Set(state.dice));
  const moves: { from: number | 'bar'; to: number | 'off'; die: number }[] = [];

  const isPointOpen = (pt: number) => {
    const val = state.points[pt]!;
    return pIdx === 0 ? val >= -1 : val <= 1;
  };

  if (state.bar[pIdx]! > 0) {
    for (const die of uniqueDice) {
      const to = pIdx === 0 ? die - 1 : 24 - die;
      if (to >= 0 && to < 24 && isPointOpen(to)) {
        moves.push({ from: 'bar', to, die });
      }
    }
    return moves;
  }

  const bearOff = canBearOff(state.points, state.bar, pIdx);
  for (let i = 0; i < 24; i++) {
    const hasPiece = pIdx === 0 ? state.points[i]! > 0 : state.points[i]! < 0;
    if (!hasPiece) continue;
    for (const die of uniqueDice) {
      const to = i + dir * die;
      if (to >= 0 && to < 24) {
        if (isPointOpen(to)) {
          moves.push({ from: i, to, die });
        }
      } else if (bearOff) {
        if (pIdx === 0 && to === 24) {
          moves.push({ from: i, to: 'off', die });
        } else if (pIdx === 1 && to === -1) {
          moves.push({ from: i, to: 'off', die });
        } else if (pIdx === 0 && to > 24) {
          const hasBehind = state.points.slice(18, i).some((v) => v > 0);
          if (!hasBehind) moves.push({ from: i, to: 'off', die });
        } else if (pIdx === 1 && to < -1) {
          const hasBehind = state.points.slice(i + 1, 6).some((v) => v < 0);
          if (!hasBehind) moves.push({ from: i, to: 'off', die });
        }
      }
    }
  }
  return moves;
}

export const backgammonGame: Game<BackgammonState, BackgammonMove, Record<string, never>> = {
  setup(players) {
    const points = Array<number>(24).fill(0);
    points[0] = 2;
    points[11] = 5;
    points[16] = 3;
    points[18] = 5;
    points[23] = -2;
    points[12] = -5;
    points[7] = -3;
    points[5] = -5;
    return {
      players: [...players],
      points,
      bar: [0, 0],
      borneOff: [0, 0],
      dice: [],
      turnIndex: 0,
      winnerIndex: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type === 'roll') {
      if (state.dice.length > 0) return 'Already rolled';
      return null;
    }
    if (move.type === 'pass') {
      if (state.dice.length === 0) return 'Must roll first';
      if (getLegalBackgammonMoves(state).length > 0) return 'Legal moves available';
      return null;
    }
    if (move.type === 'move') {
      if (state.dice.length === 0) return 'Must roll first';
      const legal = getLegalBackgammonMoves(state);
      const ok = legal.some((m) => m.from === move.from && m.to === move.to && m.die === move.die);
      if (!ok) return 'Illegal backgammon move';
      return null;
    }
    return 'Invalid move';
  },

  apply(state, _player, move, rng: Rng) {
    if (move.type === 'roll') {
      const d1 = move.dice ? move.dice[0] : rng.int(6) + 1;
      const d2 = move.dice ? move.dice[1] : rng.int(6) + 1;
      const dice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
      const next = { ...state, dice };
      if (getLegalBackgammonMoves(next).length === 0) {
        return { ...state, dice: [], turnIndex: 1 - state.turnIndex };
      }
      return next;
    }

    if (move.type === 'pass') {
      return { ...state, dice: [], turnIndex: 1 - state.turnIndex };
    }

    const pIdx = state.turnIndex;
    const oppIdx = 1 - pIdx;
    const points = [...state.points];
    const bar: [number, number] = [...state.bar];
    const borneOff: [number, number] = [...state.borneOff];

    if (move.from === 'bar') {
      bar[pIdx]!--;
    } else {
      points[move.from]! += pIdx === 0 ? -1 : 1;
    }

    if (move.to === 'off') {
      borneOff[pIdx]!++;
    } else {
      const destVal = points[move.to]!;
      if (pIdx === 0 && destVal === -1) {
        points[move.to] = 1;
        bar[oppIdx]!++;
      } else if (pIdx === 1 && destVal === 1) {
        points[move.to] = -1;
        bar[oppIdx]!++;
      } else {
        points[move.to]! += pIdx === 0 ? 1 : -1;
      }
    }

    if (borneOff[pIdx]! >= 15) {
      return {
        ...state,
        points,
        bar,
        borneOff,
        dice: [],
        winnerIndex: pIdx,
        done: true,
      };
    }

    const dice = [...state.dice];
    const dieIdx = dice.indexOf(move.die);
    if (dieIdx >= 0) dice.splice(dieIdx, 1);

    const next: BackgammonState = {
      ...state,
      points,
      bar,
      borneOff,
      dice,
    };

    if (dice.length === 0 || getLegalBackgammonMoves(next).length === 0) {
      return { ...next, dice: [], turnIndex: oppIdx };
    }
    return next;
  },

  view(state) {
    return {
      players: state.players,
      points: state.points,
      bar: state.bar,
      borneOff: state.borneOff,
      dice: state.dice,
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
    let s = state;
    if (s.dice.length === 0) {
      s = backgammonGame.apply(s, player, { type: 'roll' }, rng);
    }
    let guard = 0;
    while (!s.done && s.players[s.turnIndex] === player && s.dice.length > 0 && guard++ < 4) {
      const legal = getLegalBackgammonMoves(s);
      if (legal.length === 0) {
        s = backgammonGame.apply(s, player, { type: 'pass' }, rng);
        break;
      }
      const m = rng.pick(legal);
      s = backgammonGame.apply(s, player, { type: 'move', from: m.from, to: m.to, die: m.die }, rng);
    }
    return s;
  },
};

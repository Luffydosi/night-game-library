import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const LUDO_START_OFFSETS = [0, 13, 26, 39] as const;
export const LUDO_SAFE_SQUARES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export interface LudoState {
  players: string[];
  /** Each token progress: -1 = Yard, 0..50 = outer track steps from player's start, 51..55 = home column, 56 = Home */
  tokens: number[][];
  turnIndex: number;
  phase: 'roll' | 'move';
  lastRoll: number | null;
  consecutiveSixes: number;
  winnerIndex: number | null;
  done: boolean;
}

export type LudoMove =
  | { type: 'roll'; die?: number }
  | { type: 'move'; tokenIndex: number };

export function getOuterSquare(playerIndex: number, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  return (LUDO_START_OFFSETS[playerIndex]! + progress) % 52;
}

export function getLegalLudoTokens(tokens: number[], roll: number): number[] {
  const legal: number[] = [];
  for (let i = 0; i < 4; i++) {
    const pos = tokens[i]!;
    if (pos === -1) {
      if (roll === 6) legal.push(i);
    } else if (pos < 56 && pos + roll <= 56) {
      legal.push(i);
    }
  }
  return legal;
}

export const ludoGame: Game<LudoState, LudoMove, Record<string, never>> = {
  setup: (players) => ({
    players: [...players],
    tokens: players.map(() => [-1, -1, -1, -1]),
    turnIndex: 0,
    phase: 'roll',
    lastRoll: null,
    consecutiveSixes: 0,
    winnerIndex: null,
    done: false,
  }),
  validate: (state, player, move) => {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type === 'roll') {
      if (state.phase !== 'roll') return 'Must move a token first';
      if (move.die !== undefined && (!Number.isInteger(move.die) || move.die < 1 || move.die > 6)) {
        return 'Invalid die';
      }
      return null;
    }
    if (move.type === 'move') {
      if (state.phase !== 'move' || state.lastRoll === null) return 'Must roll first';
      if (!Number.isInteger(move.tokenIndex) || move.tokenIndex < 0 || move.tokenIndex > 3) {
        return 'Invalid token';
      }
      const pIdx = state.players.indexOf(player);
      const legal = getLegalLudoTokens(state.tokens[pIdx]!, state.lastRoll);
      if (!legal.includes(move.tokenIndex)) return 'Token cannot move';
      return null;
    }
    return 'Invalid move';
  },
  apply: (state, player, move) => {
    const pIdx = state.players.indexOf(player);
    if (move.type === 'roll') {
      const roll = move.die ?? Math.floor(Math.random() * 6) + 1;
      const nextSixes = roll === 6 ? state.consecutiveSixes + 1 : 0;
      if (nextSixes >= 3) {
        return {
          ...state,
          lastRoll: roll,
          consecutiveSixes: 0,
          phase: 'roll',
          turnIndex: (state.turnIndex + 1) % state.players.length,
        };
      }
      const legal = getLegalLudoTokens(state.tokens[pIdx]!, roll);
      if (legal.length === 0) {
        return {
          ...state,
          lastRoll: roll,
          consecutiveSixes: 0,
          phase: 'roll',
          turnIndex: (state.turnIndex + 1) % state.players.length,
        };
      }
      return {
        ...state,
        lastRoll: roll,
        consecutiveSixes: nextSixes,
        phase: 'move',
      };
    }

    const roll = state.lastRoll!;
    const tokens = state.tokens.map((t) => [...t]);
    const myTokens = tokens[pIdx]!;
    const cur = myTokens[move.tokenIndex]!;
    const nextPos = cur === -1 ? 0 : cur + roll;
    myTokens[move.tokenIndex] = nextPos;

    let captured = false;
    const outerSq = getOuterSquare(pIdx, nextPos);
    if (outerSq !== null && !LUDO_SAFE_SQUARES.has(outerSq)) {
      for (let other = 0; other < tokens.length; other++) {
        if (other === pIdx) continue;
        const oppTokens = tokens[other]!;
        const onSquare: number[] = [];
        for (let ti = 0; ti < 4; ti++) {
          if (getOuterSquare(other, oppTokens[ti]!) === outerSq) {
            onSquare.push(ti);
          }
        }
        if (onSquare.length === 1) {
          oppTokens[onSquare[0]!] = -1;
          captured = true;
        }
      }
    }

    const won = myTokens.every((t) => t === 56);
    const bonusTurn = !won && (roll === 6 || nextPos === 56 || captured);

    return {
      ...state,
      tokens,
      phase: 'roll',
      winnerIndex: won ? pIdx : null,
      done: won,
      consecutiveSixes: bonusTurn ? state.consecutiveSixes : 0,
      turnIndex: won || bonusTurn ? state.turnIndex : (state.turnIndex + 1) % state.players.length,
    };
  },
  view: (state) => ({
    players: state.players,
    tokens: state.tokens,
    currentPlayer: state.players[state.turnIndex],
    phase: state.phase,
    lastRoll: state.lastRoll,
    winner: state.winnerIndex !== null ? state.players[state.winnerIndex] : null,
    done: state.done,
  }),
  result: (state) => {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (let i = 0; i < state.players.length; i++) {
      const homeCount = state.tokens[i]!.filter((t) => t === 56).length;
      const progressSum = state.tokens[i]!.reduce((acc, t) => acc + Math.max(0, t), 0);
      scores[state.players[i]!] = homeCount * 1000 + progressSum;
    }
    return buildScoreResult(state.players, scores);
  },
  onTimeout: (state, rng) => {
    if (state.done) return state;
    const player = state.players[state.turnIndex]!;
    if (state.phase === 'roll') {
      const rolled = ludoGame.apply(state, player, { type: 'roll' }, rng);
      if (!rolled.done && rolled.phase === 'move' && rolled.players[rolled.turnIndex] === player) {
        for (let i = 0; i < 4; i++) {
          if (ludoGame.validate(rolled, player, { type: 'move', tokenIndex: i }) === null) {
            return ludoGame.apply(rolled, player, { type: 'move', tokenIndex: i }, rng);
          }
        }
      }
      return rolled;
    }
    for (let i = 0; i < 4; i++) {
      if (ludoGame.validate(state, player, { type: 'move', tokenIndex: i }) === null) {
        return ludoGame.apply(state, player, { type: 'move', tokenIndex: i }, rng);
      }
    }
    return state;
  },
};

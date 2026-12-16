import type { Game, GameResult, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const DARTBOARD_SECTORS: readonly number[] = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
];

export const DARTS_START_SCORE = 501;
export const DARTS_MAX_ROUNDS = 20;

export type DartRing = 'inner-bull' | 'outer-bull' | 'single' | 'triple' | 'double' | 'miss';

export interface DartThrowRecord {
  readonly playerId: string;
  readonly x: number; // Normalized [-1.1..1.1]
  readonly y: number;
  readonly sector: number;
  readonly multiplier: 0 | 1 | 2 | 3;
  readonly ring: DartRing;
  readonly points: number;
  readonly isDoubleOutValid: boolean;
  readonly busted: boolean;
}

export interface DartsState {
  readonly players: string[];
  readonly turnIndex: number;
  readonly round: number;
  readonly dartsLeftInTurn: number;
  readonly visitStartScore: number;
  readonly remaining: Record<string, number>;
  readonly lastVisit: DartThrowRecord[];
  readonly throwCountByPlayer: Record<string, number>;
  readonly doubleOut: boolean;
  readonly scatterSigma: number;
  readonly winnerId: string | null;
  readonly done: boolean;
  readonly lastMessage: string;
}

export type DartsMove =
  | { type: 'throw'; targetX: number; targetY: number }
  | { type: 'forfeit' };

export function evaluateDartImpact(x: number, y: number): {
  sector: number;
  multiplier: 0 | 1 | 2 | 3;
  ring: DartRing;
  points: number;
  isDoubleOutValid: boolean;
} {
  const r = Math.hypot(x, y);
  if (r <= 0.06) {
    return { sector: 25, multiplier: 2, ring: 'inner-bull', points: 50, isDoubleOutValid: true };
  }
  if (r <= 0.14) {
    return { sector: 25, multiplier: 1, ring: 'outer-bull', points: 25, isDoubleOutValid: false };
  }
  if (r > 0.93) {
    return { sector: 0, multiplier: 0, ring: 'miss', points: 0, isDoubleOutValid: false };
  }

  // Clockwise angle from 12 o'clock (-Y axis), each sector is 18 degrees wide centered on multiples of 18 deg
  const angleRad = Math.atan2(x, -y);
  let deg = (angleRad * 180) / Math.PI;
  if (deg < 0) deg += 360;
  const sectorIdx = Math.floor(((deg + 9) % 360) / 18);
  const sector = DARTBOARD_SECTORS[sectorIdx]!;

  if (r > 0.52 && r <= 0.61) {
    return { sector, multiplier: 3, ring: 'triple', points: sector * 3, isDoubleOutValid: false };
  }
  if (r > 0.84 && r <= 0.93) {
    return { sector, multiplier: 2, ring: 'double', points: sector * 2, isDoubleOutValid: true };
  }
  return { sector, multiplier: 1, ring: 'single', points: sector, isDoubleOutValid: false };
}

export function sectorTargetPoint(sector: number, ringRadius: number): { x: number; y: number } {
  if (sector === 25) return { x: 0, y: 0 };
  const idx = DARTBOARD_SECTORS.indexOf(sector);
  const deg = (idx >= 0 ? idx : 0) * 18;
  const rad = (deg * Math.PI) / 180;
  return {
    x: Number((Math.sin(rad) * ringRadius).toFixed(4)),
    y: Number((-Math.cos(rad) * ringRadius).toFixed(4)),
  };
}

function sampleGaussian(rng: Rng): number {
  const u1 = Math.max(1e-6, rng.next());
  const u2 = rng.next();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function advanceTurn(state: DartsState, nextRemaining: Record<string, number>, lastVisit: DartThrowRecord[], throwCountByPlayer: Record<string, number>, msg: string): DartsState {
  const nextTurn = (state.turnIndex + 1) % state.players.length;
  const wrapped = nextTurn === 0;
  const nextRound = wrapped ? state.round + 1 : state.round;
  if (nextRound > DARTS_MAX_ROUNDS) {
    return {
      ...state,
      remaining: nextRemaining,
      lastVisit,
      throwCountByPlayer,
      round: DARTS_MAX_ROUNDS,
      done: true,
      lastMessage: msg + ' (Max rounds reached)',
    };
  }
  const nextPlayer = state.players[nextTurn]!;
  return {
    ...state,
    turnIndex: nextTurn,
    round: nextRound,
    dartsLeftInTurn: 3,
    visitStartScore: nextRemaining[nextPlayer] ?? DARTS_START_SCORE,
    remaining: nextRemaining,
    lastVisit,
    throwCountByPlayer,
    lastMessage: msg,
  };
}

export const dartsGame: Game<DartsState, DartsMove, { difficulty?: string; doubleOut?: boolean }> = {
  setup(players, settings) {
    const doubleOut =
      typeof settings?.doubleOut === 'boolean'
        ? settings.doubleOut
        : settings?.difficulty !== 'easy';
    const scatterSigma =
      settings?.difficulty === 'easy' ? 0.045 : settings?.difficulty === 'hard' ? 0.11 : 0.075;
    const remaining: Record<string, number> = {};
    const throwCountByPlayer: Record<string, number> = {};
    for (const p of players) {
      remaining[p] = DARTS_START_SCORE;
      throwCountByPlayer[p] = 0;
    }
    return {
      players: [...players],
      turnIndex: 0,
      round: 1,
      dartsLeftInTurn: 3,
      visitStartScore: DARTS_START_SCORE,
      remaining,
      lastVisit: [],
      throwCountByPlayer,
      doubleOut,
      scatterSigma,
      winnerId: null,
      done: false,
      lastMessage: doubleOut ? '501 Double-Out started' : '501 Straight-Out started',
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is already finished';
    if (!state.players.includes(player)) return 'Not seated in Darts';
    if (move.type === 'forfeit') return null;
    if (state.players[state.turnIndex] !== player) return 'Wait for your turn';
    if (move.type !== 'throw') return 'Invalid darts move';
    if (!Number.isFinite(move.targetX) || !Number.isFinite(move.targetY)) return 'Invalid aim coordinate';
    if (Math.hypot(move.targetX, move.targetY) > 1.25) return 'Target out of board range';
    return null;
  },

  apply(state, player, move, rng) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const winnerId = state.players.find((p) => p !== player) ?? null;
      return {
        ...state,
        remaining: { ...state.remaining, [player]: 999 },
        winnerId,
        done: true,
        lastMessage: 'Player forfeited 501 match.',
      };
    }

    const gx = Math.max(-1.1, Math.min(1.1, move.targetX + sampleGaussian(rng) * state.scatterSigma));
    const gy = Math.max(-1.1, Math.min(1.1, move.targetY + sampleGaussian(rng) * state.scatterSigma));
    const hit = evaluateDartImpact(gx, gy);
    const currScore = state.remaining[player] ?? DARTS_START_SCORE;
    const tentative = currScore - hit.points;

    const busted =
      tentative < 0 ||
      (state.doubleOut && tentative === 1) ||
      (state.doubleOut && tentative === 0 && !hit.isDoubleOutValid);

    const record: DartThrowRecord = {
      playerId: player,
      x: Number(gx.toFixed(4)),
      y: Number(gy.toFixed(4)),
      sector: hit.sector,
      multiplier: hit.multiplier,
      ring: hit.ring,
      points: hit.points,
      isDoubleOutValid: hit.isDoubleOutValid,
      busted,
    };

    const prevVisitSamePlayer = state.dartsLeftInTurn < 3 ? state.lastVisit : [];
    const nextVisit = [...prevVisitSamePlayer, record];
    const throwCountByPlayer = {
      ...state.throwCountByPlayer,
      [player]: (state.throwCountByPlayer[player] ?? 0) + 1,
    };

    if (busted) {
      const reverted = { ...state.remaining, [player]: state.visitStartScore };
      return advanceTurn(
        state,
        reverted,
        nextVisit,
        throwCountByPlayer,
        `BUST on ${hit.ring} (${hit.points}) — reverted to ${state.visitStartScore}`
      );
    }

    const nextRemaining = { ...state.remaining, [player]: tentative };
    if (tentative === 0) {
      return {
        ...state,
        remaining: nextRemaining,
        lastVisit: nextVisit,
        throwCountByPlayer,
        winnerId: player,
        done: true,
        lastMessage: `CHECKOUT! ${hit.ring === 'inner-bull' ? 'Bullseye (50)' : `${hit.multiplier}×${hit.sector}`}`,
      };
    }

    const dartsLeft = state.dartsLeftInTurn - 1;
    const label = hit.points === 0 ? 'Miss (0)' : `${hit.multiplier > 1 ? `${hit.multiplier}×` : ''}${hit.sector} (${hit.points})`;
    if (dartsLeft <= 0) {
      return advanceTurn(state, nextRemaining, nextVisit, throwCountByPlayer, `Scored ${label}`);
    }
    return {
      ...state,
      dartsLeftInTurn: dartsLeft,
      remaining: nextRemaining,
      lastVisit: nextVisit,
      throwCountByPlayer,
      lastMessage: `Hit ${label} — ${dartsLeft} dart${dartsLeft > 1 ? 's' : ''} left`,
    };
  },

  onTimeout(state) {
    if (state.done) return state;
    return advanceTurn(state, state.remaining, state.lastVisit, state.throwCountByPlayer, 'Turn timed out');
  },

  view(state) {
    return state;
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      scores[p] = Math.max(0, DARTS_START_SCORE - (state.remaining[p] ?? DARTS_START_SCORE));
    }
    if (state.winnerId) {
      return buildScoreResult(state.players, scores, { winnerIds: [state.winnerId] });
    }
    return buildScoreResult(state.players, state.remaining, { rankOrder: 'asc' });
  },
};

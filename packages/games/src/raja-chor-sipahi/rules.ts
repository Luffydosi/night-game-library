import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type ChitRole = 'Raja' | 'Mantri' | 'Rani' | 'Sipahi' | 'Chor';

export const ROLE_POINTS: Record<ChitRole, number> = {
  Raja: 1000,
  Mantri: 800,
  Rani: 500,
  Sipahi: 500,
  Chor: 0,
};

export interface RajaRoundResult {
  round: number;
  roles: Record<string, ChitRole>;
  guesserId: string;
  guessedId: string;
  chorId: string;
  caught: boolean;
  roundScores: Record<string, number>;
}

export interface RajaChorState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'hunt' | 'reveal' | 'finished';
  roles: Record<string, ChitRole>;
  rajaId: string;
  guesserId: string;
  lastResult: RajaRoundResult | null;
  history: RajaRoundResult[];
  done: boolean;
}

export type RajaChorMove =
  | { type: 'guess_chor'; suspectId: string }
  | { type: 'next_round' };

export interface RajaChorSettings {
  targetRounds?: number;
}

function getRolePool(count: number): ChitRole[] {
  if (count <= 3) return ['Raja', 'Sipahi', 'Chor'];
  if (count === 4) return ['Raja', 'Mantri', 'Sipahi', 'Chor'];
  return ['Raja', 'Mantri', 'Rani', 'Sipahi', 'Chor'];
}

function dealRound(players: string[], rng: Rng): {
  roles: Record<string, ChitRole>;
  rajaId: string;
  guesserId: string;
} {
  const pool = rng.shuffle(getRolePool(players.length));
  const roles: Record<string, ChitRole> = {};
  let rajaId = players[0]!;
  let guesserId = players[0]!;
  for (let i = 0; i < players.length; i++) {
    const p = players[i]!;
    const role = pool[i]!;
    roles[p] = role;
    if (role === 'Raja') rajaId = p;
    if (players.length === 3 ? role === 'Sipahi' : role === 'Mantri') {
      guesserId = p;
    }
  }
  return { roles, rajaId, guesserId };
}

function getSuspects(state: RajaChorState): string[] {
  if (state.players.length === 3) {
    return state.players.filter((p) => p !== state.guesserId);
  }
  return state.players.filter((p) => p !== state.guesserId && p !== state.rajaId);
}

export const rajaChorSipahiGame: Game<RajaChorState, RajaChorMove, RajaChorSettings> = {
  setup(players, settings, rng) {
    const seated = players.slice(0, 5);
    const maxRounds = Math.min(12, Math.max(1, settings?.targetRounds ?? 4));
    const dealt = dealRound(seated, rng);
    return {
      players: seated,
      scores: Object.fromEntries(seated.map((p) => [p, 0])),
      round: 1,
      maxRounds,
      phase: 'hunt',
      roles: dealt.roles,
      rajaId: dealt.rajaId,
      guesserId: dealt.guesserId,
      lastResult: null,
      history: [],
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (state.phase === 'hunt') {
      if (player !== state.guesserId) {
        const guesserRole = state.players.length === 3 ? 'Sipahi' : 'Mantri';
        return `Wait for ${guesserRole} to point out the Chor`;
      }
      if (move.type !== 'guess_chor') return 'Pick a suspect';
      const suspects = getSuspects(state);
      if (!suspects.includes(move.suspectId)) return 'Invalid suspect selected';
      return null;
    }
    if (state.phase === 'reveal') {
      return move.type === 'next_round' ? null : 'Advance to next round';
    }
    return 'Invalid phase';
  },

  apply(state, _player, move, rng) {
    if (move.type === 'guess_chor') {
      const chorId = state.players.find((p) => state.roles[p] === 'Chor')!;
      const caught = move.suspectId === chorId;
      const roundScores: Record<string, number> = {};
      for (const p of state.players) {
        roundScores[p] = ROLE_POINTS[state.roles[p]!];
      }
      if (!caught) {
        const guesserPts = roundScores[state.guesserId] ?? 0;
        roundScores[state.guesserId] = 0;
        roundScores[chorId] = (roundScores[chorId] ?? 0) + guesserPts;
      }
      const nextScores = { ...state.scores };
      for (const p of state.players) {
        nextScores[p] = (nextScores[p] ?? 0) + (roundScores[p] ?? 0);
      }
      const res: RajaRoundResult = {
        round: state.round,
        roles: { ...state.roles },
        guesserId: state.guesserId,
        guessedId: move.suspectId,
        chorId,
        caught,
        roundScores,
      };
      const done = state.round >= state.maxRounds;
      return {
        ...state,
        scores: nextScores,
        lastResult: res,
        history: [...state.history, res],
        phase: done ? 'finished' : 'reveal',
        done,
      };
    }

    const dealt = dealRound(state.players, rng);
    return {
      ...state,
      round: state.round + 1,
      phase: 'hunt',
      roles: dealt.roles,
      rajaId: dealt.rajaId,
      guesserId: dealt.guesserId,
    };
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;
    if (state.phase === 'hunt') {
      const suspects = getSuspects(state);
      const pick = suspects[rng.int(suspects.length)] ?? suspects[0]!;
      return rajaChorSipahiGame.apply(state, state.guesserId, { type: 'guess_chor', suspectId: pick }, rng);
    }
    return rajaChorSipahiGame.apply(state, state.players[0]!, { type: 'next_round' }, rng);
  },

  view(state, player) {
    const isRevealed = state.phase === 'reveal' || state.phase === 'finished';
    const is3p = state.players.length === 3;
    const guesserRole: ChitRole = is3p ? 'Sipahi' : 'Mantri';
    const res = isRevealed ? state.lastResult : null;
    const result = state.done ? rajaChorSipahiGame.result(state) : null;
    return {
      players: state.players,
      scores: state.scores,
      round: state.round,
      maxRounds: state.maxRounds,
      phase: state.phase,
      myRole: state.roles[player] ?? null,
      myPoints: state.roles[player] ? ROLE_POINTS[state.roles[player]!] : null,
      // In 3p, Raja stays secret during hunt so Sipahi picks between 2 suspects (Raja vs Chor).
      publicRajaId: isRevealed || !is3p ? state.rajaId : null,
      guesserId: state.guesserId,
      guesserRole,
      suspects: getSuspects(state),
      revealedRoles: isRevealed ? state.roles : null,
      lastResult: res,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores, { rankOrder: 'desc' });
  },
};

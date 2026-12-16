import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type BallChoice = 'split' | 'steal';

export interface SplitOrStealRoundResult {
  round: number;
  pot: number;
  choices: Record<string, BallChoice>;
  deltas: Record<string, number>;
  outcome: 'both_split' | 'stolen' | 'both_steal';
  stealerId: string | null;
}

export interface SplitOrStealState {
  players: [string, string];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  pot: number;
  phase: 'decide' | 'reveal' | 'finished';
  choices: Partial<Record<string, BallChoice>>;
  lastResult: SplitOrStealRoundResult | null;
  history: SplitOrStealRoundResult[];
  done: boolean;
}

export type SplitOrStealMove =
  | { type: 'choose_ball'; choice: BallChoice }
  | { type: 'next_round' };

export interface SplitOrStealSettings {
  targetRounds?: number;
}

const POTS = [100, 200, 400, 500, 800];

function potForRound(round: number): number {
  return POTS[round - 1] ?? round * 200;
}

function resolveRound(state: SplitOrStealState): SplitOrStealState {
  const [p1, p2] = state.players;
  const c1 = state.choices[p1]!;
  const c2 = state.choices[p2]!;
  const deltas: Record<string, number> = { [p1]: 0, [p2]: 0 };
  let outcome: SplitOrStealRoundResult['outcome'];
  let stealerId: string | null = null;

  if (c1 === 'split' && c2 === 'split') {
    const half = Math.floor(state.pot / 2);
    deltas[p1] = half;
    deltas[p2] = half;
    outcome = 'both_split';
  } else if (c1 === 'steal' && c2 === 'split') {
    deltas[p1] = state.pot;
    outcome = 'stolen';
    stealerId = p1;
  } else if (c2 === 'steal' && c1 === 'split') {
    deltas[p2] = state.pot;
    outcome = 'stolen';
    stealerId = p2;
  } else {
    outcome = 'both_steal';
  }

  const nextScores = {
    [p1]: (state.scores[p1] ?? 0) + deltas[p1]!,
    [p2]: (state.scores[p2] ?? 0) + deltas[p2]!,
  };

  const res: SplitOrStealRoundResult = {
    round: state.round,
    pot: state.pot,
    choices: { [p1]: c1, [p2]: c2 },
    deltas,
    outcome,
    stealerId,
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

export const splitOrStealGame: Game<SplitOrStealState, SplitOrStealMove, SplitOrStealSettings> = {
  setup(players, settings) {
    const active: [string, string] = [players[0]!, players[1]!];
    const maxRounds = Math.min(6, Math.max(1, settings?.targetRounds ?? 3));
    return {
      players: active,
      scores: { [active[0]]: 0, [active[1]]: 0 },
      round: 1,
      maxRounds,
      pot: potForRound(1),
      phase: 'decide',
      choices: {},
      lastResult: null,
      history: [],
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (state.phase === 'decide') {
      if (!state.players.includes(player)) return 'Only the two active players choose balls';
      if (move.type !== 'choose_ball') return 'Choose Split or Steal';
      if (move.choice !== 'split' && move.choice !== 'steal') return 'Invalid Golden Ball choice';
      if (player in state.choices) return 'Already locked in';
      return null;
    }
    if (state.phase === 'reveal') {
      return move.type === 'next_round' ? null : 'Advance to next round';
    }
    return 'Invalid phase';
  },

  apply(state, player, move) {
    if (move.type === 'choose_ball') {
      const choices = { ...state.choices, [player]: move.choice };
      const bothReady = state.players.every((p) => p in choices);
      const updated = { ...state, choices };
      return bothReady ? resolveRound(updated) : updated;
    }
    const nextRound = state.round + 1;
    return {
      ...state,
      round: nextRound,
      pot: potForRound(nextRound),
      phase: 'decide',
      choices: {},
    };
  },

  onTimeout(state, rng: Rng) {
    if (state.done || state.phase === 'finished') return state;
    if (state.phase === 'decide') {
      let next = state;
      for (const p of state.players) {
        if (!(p in next.choices)) {
          next = splitOrStealGame.apply(next, p, { type: 'choose_ball', choice: 'split' }, rng);
        }
      }
      return next;
    }
    return splitOrStealGame.apply(state, state.players[0]!, { type: 'next_round' }, rng);
  },

  view(state, player) {
    const isRevealed = state.phase === 'reveal' || state.phase === 'finished';
    const result = state.done ? splitOrStealGame.result(state) : null;
    return {
      players: state.players,
      scores: state.scores,
      round: state.round,
      maxRounds: state.maxRounds,
      pot: state.pot,
      phase: state.phase,
      ownChoice: state.players.includes(player) ? state.choices[player] ?? null : null,
      lockedPlayers: state.players.filter((p) => p in state.choices),
      revealedChoices: isRevealed ? state.lastResult?.choices ?? state.choices : null,
      lastResult: isRevealed ? state.lastResult : null,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores, { rankOrder: 'desc' });
  },
};

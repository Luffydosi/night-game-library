import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface TimeCapsuleState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'seal' | 'reveal' | 'finished';
  prompt: string;
  entries: Record<string, string>;
  unlockLabel: string;
  done: boolean;
}

export type TimeCapsuleMove =
  | { type: 'seal_message'; message: string; unlockLabel?: string }
  | { type: 'next_capsule' };

const CAPSULE_PROMPTS = [
  'Predict one surprise achievement someone in this room will unlock within 1 year.',
  'Write an encouraging letter to your group six months from tonight.',
  'Record an inside joke or hot prediction you want this room to reopen next year.',
  'Write one promise you want everyone to hold you accountable for next season.',
];

export const timeCapsuleGame: Game<
  TimeCapsuleState,
  TimeCapsuleMove,
  { targetRounds?: number }
> = {
  setup(players, settings) {
    const maxRounds = Math.min(4, Math.max(1, settings?.targetRounds ?? 2));
    return {
      players: players.slice(),
      scores: Object.fromEntries(players.map((p) => [p, 0])),
      round: 1,
      maxRounds,
      phase: 'seal',
      prompt: CAPSULE_PROMPTS[0]!,
      entries: {},
      unlockLabel: 'Next Year',
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';
    if (state.phase === 'seal') {
      if (move.type !== 'seal_message') return 'Seal a message for the capsule';
      if (!move.message || move.message.trim().length === 0) return 'Message cannot be empty';
      if (player in state.entries) return 'Already sealed your note';
      return null;
    }
    if (state.phase === 'reveal') {
      return move.type === 'next_capsule' ? null : 'Continue to next capsule prompt';
    }
    return 'Invalid phase';
  },

  apply(state, player, move) {
    if (move.type === 'seal_message') {
      const entries = { ...state.entries, [player]: move.message.trim().slice(0, 240) };
      const allIn = state.players.every((p) => p in entries);
      if (!allIn) {
        return {
          ...state,
          entries,
          unlockLabel: move.unlockLabel?.trim() || state.unlockLabel,
        };
      }
      const nextScores = { ...state.scores };
      for (const p of state.players) {
        nextScores[p] = (nextScores[p] ?? 0) + 1;
      }
      const done = state.round >= state.maxRounds;
      return {
        ...state,
        entries,
        scores: nextScores,
        phase: done ? 'finished' : 'reveal',
        done,
      };
    }
    const nextRound = state.round + 1;
    return {
      ...state,
      round: nextRound,
      phase: 'seal',
      prompt: CAPSULE_PROMPTS[(nextRound - 1) % CAPSULE_PROMPTS.length]!,
      entries: {},
    };
  },

  onTimeout(state, _rng: Rng) {
    if (state.done) return state;
    if (state.phase === 'seal') {
      const filled = { ...state.entries };
      for (const p of state.players) {
        if (!(p in filled)) filled[p] = 'See you on the next reunion night!';
      }
      const nextScores = { ...state.scores };
      for (const p of state.players) nextScores[p] = (nextScores[p] ?? 0) + 1;
      const done = state.round >= state.maxRounds;
      return {
        ...state,
        entries: filled,
        scores: nextScores,
        phase: done ? 'finished' : 'reveal',
        done,
      };
    }
    return timeCapsuleGame.apply(state, state.players[0]!, { type: 'next_capsule' }, _rng);
  },

  view(state, viewer) {
    const isReveal = state.phase === 'reveal' || state.phase === 'finished';
    return {
      players: state.players,
      scores: state.scores,
      round: state.round,
      maxRounds: state.maxRounds,
      phase: state.phase,
      currentPlayerId: null,
      prompt: state.prompt,
      unlockLabel: state.unlockLabel,
      ownEntry: viewer in state.entries ? state.entries[viewer] : null,
      sealedPlayers: Object.keys(state.entries),
      entries: isReveal ? state.entries : null,
      done: state.done,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores, { nonCompetitive: true });
  },
};

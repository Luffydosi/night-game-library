import type { Game, QuestionCard, QuestionPlayer, Rng } from '@ngl/engines';
import {
  buildFallbackCards,
  drawNextQuestion,
  resolveQuestionConfig,
  type QuestionLevel,
  type QuestionMode,
  type QuestionSettingsInput,
} from '../shared/questionEngine';
import { buildScoreResult } from '../shared/scoreResult';

export interface NeverHaveIEverState {
  players: string[];
  fingers: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'answer' | 'reveal' | 'finished';
  currentCard: QuestionCard | null;
  responses: Record<string, boolean>;
  seenCardIds: string[];
  level: QuestionLevel | 'mixed';
  effectiveLevel: QuestionLevel | 'mixed';
  mode: QuestionMode;
  effectiveMode: QuestionMode;
  bank: QuestionCard[];
  seenByUser: Record<string, string[]>;
  questionPlayers: QuestionPlayer[];
  lowCardWarning: string | null;
  done: boolean;
}

export type NeverHaveIEverMove =
  | { type: 'answer'; haveDone: boolean }
  | { type: 'next_card' }
  | { type: 'skip_accepted'; requesterId?: string };

export const NHIE_FALLBACK = buildFallbackCards('never-have-i-ever', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Never have I ever fallen asleep during a movie in a theater.' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Never have I ever waved back at someone who was waving behind me.' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Never have I ever pretended to understand a conversation I completely missed.' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Never have I ever re-gifted a present someone gave me.' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Never have I ever read someone else’s messages over their shoulder.' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Never have I ever lied about why I couldn’t make it to plans.' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Never have I ever sent a flirty text to the wrong person.' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Never have I ever kissed someone on a first night meeting them.' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Never have I ever snuck out after telling everyone I was asleep.' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Never have I ever hooked up with someone and forgotten their name by morning.' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Never have I ever played strip poker or a late-night dare challenge.' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Never have I ever crashed a stranger’s party for the night.' },
]);

function drawCardIntoState(state: NeverHaveIEverState, rng: Rng): NeverHaveIEverState {
  const drawn = drawNextQuestion({
    game: 'never-have-i-ever',
    playerIds: state.players,
    targetPlayerId: null,
    bank: state.bank,
    fallbackCards: NHIE_FALLBACK,
    seenByUser: state.seenByUser,
    seenCardIds: state.seenCardIds,
    level: state.level,
    mode: state.effectiveMode,
    questionPlayers: state.questionPlayers,
    kind: 'prompt',
    rng,
  });
  return {
    ...state,
    currentCard: drawn.card,
    seenCardIds: drawn.seenCardIds,
    effectiveLevel: drawn.effectiveLevel,
    effectiveMode: drawn.effectiveMode,
    lowCardWarning: drawn.lowCardWarning ?? state.lowCardWarning,
  };
}

function resolveRound(state: NeverHaveIEverState): NeverHaveIEverState {
  const nextFingers = { ...state.fingers };
  for (const p of state.players) {
    if (state.responses[p] === true) {
      nextFingers[p] = Math.max(0, (nextFingers[p] ?? 10) - 1);
    }
  }
  const someoneEliminated = state.players.some((p) => (nextFingers[p] ?? 0) <= 0);
  const reachedCap = state.round >= state.maxRounds;
  const done = someoneEliminated || reachedCap;
  return {
    ...state,
    fingers: nextFingers,
    phase: done ? 'finished' : 'reveal',
    done,
  };
}

export const neverHaveIEverGame: Game<
  NeverHaveIEverState,
  NeverHaveIEverMove,
  QuestionSettingsInput & { startingFingers?: number }
> = {
  setup(players, settings, rng) {
    const cfg = resolveQuestionConfig('never-have-i-ever', players, settings, NHIE_FALLBACK);
    const startFingers = Math.min(10, Math.max(3, settings?.startingFingers ?? 10));
    const maxRounds = Math.min(30, Math.max(5, settings?.targetRounds ?? 25));
    const base: NeverHaveIEverState = {
      players: players.slice(),
      fingers: Object.fromEntries(players.map((p) => [p, startFingers])),
      round: 1,
      maxRounds,
      phase: 'answer',
      currentCard: null,
      responses: {},
      seenCardIds: cfg.seenCardIds,
      level: cfg.level,
      effectiveLevel: cfg.effectiveLevel,
      mode: cfg.mode,
      effectiveMode: cfg.effectiveMode,
      bank: cfg.bank,
      seenByUser: cfg.seenByUser,
      questionPlayers: cfg.questionPlayers,
      lowCardWarning: null,
      done: false,
    };
    return drawCardIntoState(base, rng);
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (move.type === 'skip_accepted') {
      return state.phase === 'answer' ? null : 'Cannot skip after reveal';
    }
    if (!state.players.includes(player)) return 'Not a seated player';
    if (state.phase === 'answer') {
      if (move.type !== 'answer') return 'Submit I Have or Never';
      if (typeof move.haveDone !== 'boolean') return 'Invalid answer';
      if (player in state.responses) return 'Already answered this round';
      return null;
    }
    if (state.phase === 'reveal') {
      return move.type === 'next_card' ? null : 'Advance to next card';
    }
    return 'Invalid phase';
  },

  apply(state, player, move, rng) {
    if (move.type === 'skip_accepted') {
      const reset = { ...state, responses: {} };
      return drawCardIntoState(reset, rng);
    }
    if (move.type === 'answer') {
      const responses = { ...state.responses, [player]: move.haveDone };
      const allAnswered = state.players.every((p) => p in responses);
      const updated = { ...state, responses };
      return allAnswered ? resolveRound(updated) : updated;
    }
    // next_card
    const nextState: NeverHaveIEverState = {
      ...state,
      round: state.round + 1,
      phase: 'answer',
      responses: {},
    };
    return drawCardIntoState(nextState, rng);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'answer') {
      const filled = { ...state.responses };
      for (const p of state.players) {
        if (!(p in filled)) filled[p] = false;
      }
      return resolveRound({ ...state, responses: filled });
    }
    return neverHaveIEverGame.apply(state, state.players[0]!, { type: 'next_card' }, rng);
  },

  view(state, viewer) {
    const result = state.done ? buildScoreResult(state.players, state.fingers) : null;
    const isReveal = state.phase === 'reveal' || state.phase === 'finished';
    const submittedPlayers = Object.keys(state.responses);
    return {
      players: state.players,
      scores: state.fingers,
      fingers: state.fingers,
      round: state.round,
      maxRounds: state.maxRounds,
      phase: state.phase,
      currentPlayerId: null,
      currentCard: state.currentCard
        ? {
            id: state.currentCard.id,
            kind: state.currentCard.kind,
            level: state.currentCard.level,
            mode: state.currentCard.mode,
            text: state.currentCard.text,
          }
        : null,
      ownAnswer: viewer in state.responses ? state.responses[viewer] : null,
      submittedPlayers,
      responses: isReveal ? state.responses : null,
      effectiveLevel: state.effectiveLevel,
      effectiveMode: state.effectiveMode,
      lowCardWarning: state.lowCardWarning,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.fingers);
  },
};

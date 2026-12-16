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

export type ThisThatChoice = 'A' | 'B';

export interface ThisOrThatState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'choose' | 'reveal' | 'finished';
  currentCard: QuestionCard | null;
  optionA: string;
  optionB: string;
  choices: Record<string, ThisThatChoice>;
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

export type ThisOrThatMove =
  | { type: 'pick'; choice: ThisThatChoice }
  | { type: 'next_round' }
  | { type: 'skip_accepted'; requesterId?: string };

export const THIS_OR_THAT_FALLBACK = buildFallbackCards('this-or-that', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Coffee vs Tea' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Beach sunrise vs Mountain sunset' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Road trip playlist DJ vs Backseat navigator' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Read minds for a day vs Rewind 5 minutes once' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Total honesty for 24 hours vs Total silence for 48 hours' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Never eat spicy food again vs Only eat spicy food for a year' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Midnight text vs Spontaneous 2 AM drive' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Bold confession vs Secret crush' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Truth shot vs Wild group dare' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'One more round vs Straight to the afterparty' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Phone unlocked on table vs Open voice memo roulette' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Spicy confession vs Blindfold challenge' },
]);

export function parseThisThat(text: string): { optionA: string; optionB: string } {
  const cleaned = text.replace(/^this or that:\s*/i, '').replace(/\?+$/, '').trim();
  const parts = cleaned.split(/\s+vs\.?\s+|\s+or\s+|\s*\/\s*/i);
  if (parts.length >= 2) {
    const a = parts[0]!.trim();
    const b = parts.slice(1).join(' or ').trim();
    if (a && b) return { optionA: a, optionB: b };
  }
  return { optionA: 'This', optionB: 'That' };
}

function drawCard(state: ThisOrThatState, rng: Rng): ThisOrThatState {
  const drawn = drawNextQuestion({
    game: 'this-or-that',
    playerIds: state.players,
    targetPlayerId: null,
    bank: state.bank,
    fallbackCards: THIS_OR_THAT_FALLBACK,
    seenByUser: state.seenByUser,
    seenCardIds: state.seenCardIds,
    level: state.level,
    mode: state.effectiveMode,
    questionPlayers: state.questionPlayers,
    kind: 'prompt',
    rng,
  });
  const parsed = parseThisThat(drawn.card.text);
  return {
    ...state,
    currentCard: drawn.card,
    optionA: parsed.optionA,
    optionB: parsed.optionB,
    seenCardIds: drawn.seenCardIds,
    effectiveLevel: drawn.effectiveLevel,
    effectiveMode: drawn.effectiveMode,
    lowCardWarning: drawn.lowCardWarning ?? state.lowCardWarning,
  };
}

function resolveThisThat(state: ThisOrThatState): ThisOrThatState {
  const vals = state.players.map((p) => state.choices[p] ?? 'A');
  const countA = vals.filter((c) => c === 'A').length;
  const countB = vals.length - countA;
  const unanimous = countA === vals.length || countB === vals.length;
  const winner: ThisThatChoice | 'TIE' = countA > countB ? 'A' : countB > countA ? 'B' : 'TIE';
  const nextScores = { ...state.scores };
  for (const p of state.players) {
    if (winner === 'TIE' || state.choices[p] === winner) {
      nextScores[p] = (nextScores[p] ?? 0) + (unanimous ? 2 : 1);
    }
  }
  const done = state.round >= state.maxRounds;
  return {
    ...state,
    scores: nextScores,
    phase: done ? 'finished' : 'reveal',
    done,
  };
}

export const thisOrThatGame: Game<ThisOrThatState, ThisOrThatMove, QuestionSettingsInput> = {
  setup(players, settings, rng) {
    const cfg = resolveQuestionConfig('this-or-that', players, settings, THIS_OR_THAT_FALLBACK);
    const maxRounds = Math.min(20, Math.max(1, settings?.targetRounds ?? 10));
    return drawCard(
      {
        players: players.slice(),
        scores: Object.fromEntries(players.map((p) => [p, 0])),
        round: 1,
        maxRounds,
        phase: 'choose',
        currentCard: null,
        optionA: 'This',
        optionB: 'That',
        choices: {},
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
      },
      rng
    );
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (move.type === 'skip_accepted') {
      return state.phase === 'choose' ? null : 'Cannot skip after reveal';
    }
    if (!state.players.includes(player)) return 'Not a seated player';
    if (state.phase === 'choose') {
      if (move.type !== 'pick') return 'Pick This or That';
      if (move.choice !== 'A' && move.choice !== 'B') return 'Invalid choice';
      if (player in state.choices) return 'Already picked';
      return null;
    }
    if (state.phase === 'reveal') {
      return move.type === 'next_round' ? null : 'Advance to next round';
    }
    return 'Invalid phase';
  },

  apply(state, player, move, rng) {
    if (move.type === 'skip_accepted') {
      return drawCard({ ...state, choices: {} }, rng);
    }
    if (move.type === 'pick') {
      const choices = { ...state.choices, [player]: move.choice };
      const allIn = state.players.every((p) => p in choices);
      return allIn ? resolveThisThat({ ...state, choices }) : { ...state, choices };
    }
    return drawCard({ ...state, round: state.round + 1, phase: 'choose', choices: {} }, rng);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'choose') {
      const filled = { ...state.choices };
      for (const p of state.players) {
        if (!(p in filled)) filled[p] = rng.int(2) === 0 ? 'A' : 'B';
      }
      return resolveThisThat({ ...state, choices: filled });
    }
    return thisOrThatGame.apply(state, state.players[0]!, { type: 'next_round' }, rng);
  },

  view(state, viewer) {
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;
    const isReveal = state.phase === 'reveal' || state.phase === 'finished';
    return {
      players: state.players,
      scores: state.scores,
      currentPlayerId: null,
      round: state.round,
      maxRounds: state.maxRounds,
      phase: state.phase,
      currentCard: state.currentCard
        ? {
            id: state.currentCard.id,
            level: state.currentCard.level,
            mode: state.currentCard.mode,
            text: state.currentCard.text,
          }
        : null,
      optionA: state.optionA,
      optionB: state.optionB,
      ownChoice: viewer in state.choices ? state.choices[viewer] : null,
      submittedPlayers: Object.keys(state.choices),
      choices: isReveal ? state.choices : null,
      effectiveLevel: state.effectiveLevel,
      effectiveMode: state.effectiveMode,
      lowCardWarning: state.lowCardWarning,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores);
  },
};

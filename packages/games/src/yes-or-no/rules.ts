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

export type YesNoAnswer = 'yes' | 'no';

export interface YesOrNoState {
  players: string[];
  scores: Record<string, number>;
  leadIndex: number;
  round: number;
  maxRounds: number;
  phase: 'answer' | 'reveal' | 'finished';
  currentCard: QuestionCard | null;
  answers: Record<string, YesNoAnswer>;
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

export type YesOrNoMove =
  | { type: 'answer'; value: YesNoAnswer }
  | { type: 'next_round' }
  | { type: 'skip_accepted'; requesterId?: string };

export const YES_OR_NO_FALLBACK = buildFallbackCards('yes-or-no', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Yes or No: Would you shave your eyebrows for a guaranteed $10,000?' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Yes or No: Do you still check the fridge twice expecting new food?' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Yes or No: Have you ever blamed autocorrect when you meant what you typed?' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Yes or No: Would you survive a full weekend with zero phone battery?' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Yes or No: Do you think everyone in this room keeps at least one secret from you?' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Yes or No: Would you click "send" on your current top Notes draft for $500?' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Yes or No: Have you ever slid into someone’s DMs after midnight and regretted it?' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Yes or No: Do you currently find someone outside your relationship attractive?' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Yes or No: Would you kiss a friend in this room if everyone dared you to?' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Yes or No: Have you ever checked an ex’s profile more than once this month?' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Yes or No: Have you ever broken a major rule on a night out and blamed someone else?' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Yes or No: Would you play truth-or-dare blindfolded if your room picked the card?' },
]);

function drawCard(state: YesOrNoState, rng: Rng): YesOrNoState {
  const drawn = drawNextQuestion({
    game: 'yes-or-no',
    playerIds: state.players,
    targetPlayerId: null,
    bank: state.bank,
    fallbackCards: YES_OR_NO_FALLBACK,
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

function resolveYesNo(state: YesOrNoState): YesOrNoState {
  const vals = state.players.map((p) => state.answers[p] ?? 'yes');
  const yesCount = vals.filter((a) => a === 'yes').length;
  const noCount = vals.length - yesCount;
  const lead = state.players[state.leadIndex]!;
  const majority: YesNoAnswer =
    yesCount > noCount ? 'yes' : noCount > yesCount ? 'no' : state.answers[lead] ?? 'yes';
  const nextScores = { ...state.scores };
  for (const p of state.players) {
    if (state.answers[p] === majority) {
      nextScores[p] = (nextScores[p] ?? 0) + 1;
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

export const yesOrNoGame: Game<YesOrNoState, YesOrNoMove, QuestionSettingsInput> = {
  setup(players, settings, rng) {
    const cfg = resolveQuestionConfig('yes-or-no', players, settings, YES_OR_NO_FALLBACK);
    const maxRounds = Math.min(20, Math.max(1, settings?.targetRounds ?? 10));
    return drawCard(
      {
        players: players.slice(),
        scores: Object.fromEntries(players.map((p) => [p, 0])),
        leadIndex: 0,
        round: 1,
        maxRounds,
        phase: 'answer',
        currentCard: null,
        answers: {},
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
      return state.phase === 'answer' ? null : 'Cannot skip after reveal';
    }
    if (!state.players.includes(player)) return 'Not a seated player';
    if (state.phase === 'answer') {
      if (move.type !== 'answer') return 'Answer Yes or No';
      if (move.value !== 'yes' && move.value !== 'no') return 'Must be yes or no';
      if (player in state.answers) return 'Already answered';
      return null;
    }
    if (state.phase === 'reveal') {
      return move.type === 'next_round' ? null : 'Advance to next round';
    }
    return 'Invalid phase';
  },

  apply(state, player, move, rng) {
    if (move.type === 'skip_accepted') {
      return drawCard({ ...state, answers: {} }, rng);
    }
    if (move.type === 'answer') {
      const answers = { ...state.answers, [player]: move.value };
      const allIn = state.players.every((p) => p in answers);
      return allIn ? resolveYesNo({ ...state, answers }) : { ...state, answers };
    }
    return drawCard(
      {
        ...state,
        round: state.round + 1,
        leadIndex: (state.leadIndex + 1) % state.players.length,
        phase: 'answer',
        answers: {},
      },
      rng
    );
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'answer') {
      const filled = { ...state.answers };
      for (const p of state.players) {
        if (!(p in filled)) filled[p] = rng.int(2) === 0 ? 'yes' : 'no';
      }
      return resolveYesNo({ ...state, answers: filled });
    }
    return yesOrNoGame.apply(state, state.players[0]!, { type: 'next_round' }, rng);
  },

  view(state, viewer) {
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;
    const isReveal = state.phase === 'reveal' || state.phase === 'finished';
    return {
      players: state.players,
      scores: state.scores,
      leadPlayerId: state.players[state.leadIndex] ?? null,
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
      ownAnswer: viewer in state.answers ? state.answers[viewer] : null,
      submittedPlayers: Object.keys(state.answers),
      answers: isReveal ? state.answers : null,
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

import type { Game, QuestionCard, QuestionPlayer, Rng } from '@ngl/engines';
import { isFuzzyGuessMatch } from '@ngl/engines';
import {
  buildFallbackCards,
  drawNextQuestion,
  resolveQuestionConfig,
  type QuestionLevel,
  type QuestionMode,
  type QuestionSettingsInput,
} from '../shared/questionEngine';
import { buildScoreResult } from '../shared/scoreResult';

export interface HowWellState {
  players: string[];
  scores: Record<string, number>;
  subjectIndex: number;
  round: number;
  maxRounds: number;
  phase: 'subject_answer' | 'guess' | 'judge' | 'finished';
  currentCard: QuestionCard | null;
  secretAnswer: string | null;
  guesses: Record<string, string>;
  acceptedGuessers: Record<string, boolean>;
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

export type HowWellMove =
  | { type: 'submit_answer'; answer: string }
  | { type: 'submit_guess'; guess: string }
  | { type: 'toggle_credit'; targetId: string }
  | { type: 'confirm_round' }
  | { type: 'skip_accepted'; requesterId?: string };

export const HOW_WELL_FALLBACK = buildFallbackCards('how-well-do-you-know-me', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'What is this player’s go-to late-night comfort snack?' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'What city or country tops this player’s dream travel list?' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'What movie can this player quote almost line for line?' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'What tiny everyday pet peeve annoys this player immediately?' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'What habit of theirs makes friends smile most reliably?' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'What hobby did this player obsess over for a month and quit?' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'What is this player’s boldest green flag on a date?' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'What excuse does this player actually use to leave a party early?' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'What is the most impulsive purchase or midnight plan they defended?' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Who in the room would they pick first as a double-date wingman?' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'What embarrassing karaoke or dance-floor song do they secretly dominate?' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'What rule would they break first at an afterparty?' },
]);

function drawCard(state: HowWellState, rng: Rng): HowWellState {
  const subject = state.players[state.subjectIndex]!;
  const drawn = drawNextQuestion({
    game: 'how-well-do-you-know-me',
    playerIds: state.players,
    targetPlayerId: subject,
    bank: state.bank,
    fallbackCards: HOW_WELL_FALLBACK,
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

function enterJudgePhase(state: HowWellState): HowWellState {
  const answer = state.secretAnswer ?? '';
  const accepted: Record<string, boolean> = {};
  for (const p of state.players) {
    if (p === state.players[state.subjectIndex]) continue;
    const g = state.guesses[p] ?? '';
    accepted[p] = g.length > 0 && isFuzzyGuessMatch(g, answer);
  }
  return {
    ...state,
    acceptedGuessers: accepted,
    phase: 'judge',
  };
}

function finalizeJudge(state: HowWellState): HowWellState {
  const subject = state.players[state.subjectIndex]!;
  const nextScores = { ...state.scores };
  let matches = 0;
  for (const [guesser, ok] of Object.entries(state.acceptedGuessers)) {
    if (ok) {
      nextScores[guesser] = (nextScores[guesser] ?? 0) + 2;
      matches++;
    }
  }
  if (matches > 0) {
    nextScores[subject] = (nextScores[subject] ?? 0) + matches;
  }
  const done = state.round >= state.maxRounds;
  if (done) {
    return { ...state, scores: nextScores, phase: 'finished', done: true };
  }
  return {
    ...state,
    scores: nextScores,
    round: state.round + 1,
    subjectIndex: (state.subjectIndex + 1) % state.players.length,
    phase: 'subject_answer',
    secretAnswer: null,
    guesses: {},
    acceptedGuessers: {},
  };
}

export const howWellDoYouKnowMeGame: Game<HowWellState, HowWellMove, QuestionSettingsInput> = {
  setup(players, settings, rng) {
    const cfg = resolveQuestionConfig('how-well-do-you-know-me', players, settings, HOW_WELL_FALLBACK);
    const defaultRounds = players.length <= 3 ? players.length * 2 : players.length;
    const maxRounds = Math.min(10, Math.max(1, settings?.targetRounds ?? defaultRounds));
    return drawCard(
      {
        players: players.slice(),
        scores: Object.fromEntries(players.map((p) => [p, 0])),
        subjectIndex: 0,
        round: 1,
        maxRounds,
        phase: 'subject_answer',
        currentCard: null,
        secretAnswer: null,
        guesses: {},
        acceptedGuessers: {},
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
      return state.phase === 'subject_answer' ? null : 'Can only skip before submitting answer';
    }
    const subject = state.players[state.subjectIndex];
    if (state.phase === 'subject_answer') {
      if (player !== subject) return 'Wait for Spotlight player to answer';
      if (move.type !== 'submit_answer') return 'Submit your true answer';
      if (!move.answer || move.answer.trim().length === 0) return 'Answer cannot be empty';
      if (move.answer.trim().length > 100) return 'Keep answer under 100 characters';
      return null;
    }
    if (state.phase === 'guess') {
      if (player === subject) return 'Spotlight waits while others guess';
      if (!state.players.includes(player)) return 'Not a seated player';
      if (move.type !== 'submit_guess') return 'Submit a guess';
      if (!move.guess || move.guess.trim().length === 0) return 'Guess cannot be empty';
      if (player in state.guesses) return 'Already submitted guess';
      return null;
    }
    if (state.phase === 'judge') {
      if (player !== subject) return 'Spotlight player confirms the round';
      if (move.type === 'toggle_credit') {
        if (!(move.targetId in state.acceptedGuessers)) return 'Invalid guesser';
        return null;
      }
      if (move.type === 'confirm_round') return null;
      return 'Toggle credit or confirm round';
    }
    return 'Invalid phase';
  },

  apply(state, player, move, rng) {
    if (move.type === 'skip_accepted') {
      return drawCard({ ...state, secretAnswer: null, guesses: {}, acceptedGuessers: {} }, rng);
    }
    if (move.type === 'submit_answer') {
      return {
        ...state,
        secretAnswer: move.answer.trim().slice(0, 100),
        phase: 'guess',
      };
    }
    if (move.type === 'submit_guess') {
      const guesses = { ...state.guesses, [player]: move.guess.trim().slice(0, 100) };
      const subject = state.players[state.subjectIndex];
      const allGuessed = state.players.every((p) => p === subject || p in guesses);
      return allGuessed ? enterJudgePhase({ ...state, guesses }) : { ...state, guesses };
    }
    if (move.type === 'toggle_credit') {
      return {
        ...state,
        acceptedGuessers: {
          ...state.acceptedGuessers,
          [move.targetId]: !state.acceptedGuessers[move.targetId],
        },
      };
    }
    const next = finalizeJudge(state);
    return next.done ? next : drawCard(next, rng);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const subject = state.players[state.subjectIndex]!;
    if (state.phase === 'subject_answer') {
      return howWellDoYouKnowMeGame.apply(
        state,
        subject,
        { type: 'submit_answer', answer: 'Pizza' },
        rng
      );
    }
    if (state.phase === 'guess') {
      const filled = { ...state.guesses };
      for (const p of state.players) {
        if (p !== subject && !(p in filled)) filled[p] = 'No guess';
      }
      return enterJudgePhase({ ...state, guesses: filled });
    }
    const next = finalizeJudge(state);
    return next.done ? next : drawCard(next, rng);
  },

  view(state, viewer) {
    const subjectId = state.players[state.subjectIndex] ?? null;
    const isReveal = state.phase === 'judge' || state.phase === 'finished';
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;
    const activePlayerId =
      state.phase === 'subject_answer' || state.phase === 'judge' ? subjectId : null;

    return {
      players: state.players,
      scores: state.scores,
      subjectId,
      activePlayerId,
      currentPlayerId: activePlayerId,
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
      secretAnswer: viewer === subjectId || isReveal ? state.secretAnswer : null,
      ownGuess: viewer in state.guesses ? state.guesses[viewer] : null,
      guessedPlayers: Object.keys(state.guesses),
      guesses: isReveal ? state.guesses : null,
      acceptedGuessers: isReveal ? state.acceptedGuessers : null,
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

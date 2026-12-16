import {
  isFuzzyGuessMatch,
  type Game,
  type QuestionCard,
  type QuestionPlayer,
  type Rng,
} from '@ngl/engines';
import {
  buildFallbackCards,
  drawNextQuestion,
  resolveQuestionConfig,
  type QuestionLevel,
  type QuestionMode,
  type QuestionSettingsInput,
} from '../shared/questionEngine';
import { buildScoreResult } from '../shared/scoreResult';

export const TWENTY_QUESTIONS_LIMIT = 20;

export type TwentyQuestionsAnswer = 'yes' | 'no' | 'maybe' | 'close';
export type TwentyQuestionsPhase = 'asking' | 'reveal' | 'finished';

export interface TwentyQuestionsEntry {
  index: number;
  from: string;
  text: string;
  answer: TwentyQuestionsAnswer | 'guess_wrong' | 'guess_right';
}

export interface TwentyQuestionsState {
  players: string[];
  scores: Record<string, number>;
  holderIndex: number;
  round: number;
  maxRounds: number;
  phase: TwentyQuestionsPhase;
  maxQuestions: number;
  questionsUsed: number;
  pendingQuestion: { from: string; text: string } | null;
  qaLog: TwentyQuestionsEntry[];
  wrongGuesses: Array<{ from: string; text: string }>;
  roundWinnerId: string | null;
  roundOutcome: 'solved' | 'out_of_questions' | 'ended' | 'timeout' | null;
  currentCard: QuestionCard | null;
  seenCardIds: string[];
  level: QuestionLevel | 'mixed';
  effectiveLevel: QuestionLevel | 'mixed';
  mode: QuestionMode;
  effectiveMode: QuestionMode;
  bank: QuestionCard[];
  seenByUser: Record<string, string[]>;
  questionPlayers: QuestionPlayer[];
  lowCardWarning: string | null;
  lastAction: string;
  done: boolean;
}

export type TwentyQuestionsMove =
  | { type: 'ask_question'; text: string }
  | { type: 'answer_question'; answer: TwentyQuestionsAnswer }
  | { type: 'guess_secret'; text: string }
  | { type: 'mark_solved'; winnerId: string }
  | { type: 'skip_accepted'; requesterId?: string }
  | { type: 'end_round' }
  | { type: 'next_round' };

export interface TwentyQuestionsViewState {
  players: string[];
  scores: Record<string, number>;
  holderId: string | null;
  activePlayerId: string | null;
  currentPlayerId: string | null;
  isHolder: boolean;
  round: number;
  maxRounds: number;
  phase: TwentyQuestionsPhase;
  maxQuestions: number;
  questionsUsed: number;
  questionsLeft: number;
  pendingQuestion: { from: string; text: string } | null;
  qaLog: readonly TwentyQuestionsEntry[];
  wrongGuesses: ReadonlyArray<{ from: string; text: string }>;
  roundWinnerId: string | null;
  roundOutcome: TwentyQuestionsState['roundOutcome'];
  currentCard: {
    id: string;
    level: QuestionLevel;
    mode: QuestionMode;
    text: string | null;
  } | null;
  secretThing: string | null;
  effectiveLevel: QuestionLevel | 'mixed';
  effectiveMode: QuestionMode;
  lowCardWarning: string | null;
  lastAction: string;
  done: boolean;
  winnerIds: string[] | null;
}

export const TWENTY_QUESTIONS_FALLBACK = buildFallbackCards('20-questions', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Eiffel Tower' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Penguin' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Bicycle' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Taj Mahal' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Submarine' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Chameleon' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Volcano' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Compass' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Northern Lights' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Black Hole' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Origami Crane' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'First Date Awkward Silence' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Midnight Rain Kiss' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Secret Crush Confession' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Drunk Text at 2 AM' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Deleted Browser History' },
]);

function drawRoundCard(state: TwentyQuestionsState, rng: Rng): TwentyQuestionsState {
  const holder = state.players[state.holderIndex] ?? null;
  const drawn = drawNextQuestion({
    game: '20-questions',
    playerIds: state.players,
    targetPlayerId: holder,
    bank: state.bank,
    fallbackCards: TWENTY_QUESTIONS_FALLBACK,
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

function advanceToNextRound(state: TwentyQuestionsState, rng: Rng): TwentyQuestionsState {
  if (state.done) return state;

  if (state.round >= state.maxRounds) {
    return {
      ...state,
      phase: 'finished',
      pendingQuestion: null,
      done: true,
      lastAction: 'Match complete!',
    };
  }

  const nextRound = state.round + 1;
  const nextHolderIndex = (state.holderIndex + 1) % state.players.length;
  const nextHolder = state.players[nextHolderIndex]!;

  return drawRoundCard(
    {
      ...state,
      holderIndex: nextHolderIndex,
      round: nextRound,
      phase: 'asking',
      questionsUsed: 0,
      pendingQuestion: null,
      qaLog: [],
      wrongGuesses: [],
      roundWinnerId: null,
      roundOutcome: null,
      lastAction: `Round ${nextRound}/${state.maxRounds}: ${nextHolder} holds a secret subject.`,
    },
    rng
  );
}

function awardSolvedPoints(
  scores: Record<string, number>,
  winnerId: string,
  holderId: string
): Record<string, number> {
  return {
    ...scores,
    [winnerId]: (scores[winnerId] ?? 0) + 2,
    [holderId]: (scores[holderId] ?? 0) + 1,
  };
}

function awardStumpPoints(
  scores: Record<string, number>,
  holderId: string
): Record<string, number> {
  return {
    ...scores,
    [holderId]: (scores[holderId] ?? 0) + 2,
  };
}

function resolveOutOfQuestions(
  state: TwentyQuestionsState,
  qaLog: TwentyQuestionsEntry[],
  questionsUsed: number
): TwentyQuestionsState {
  const holderId = state.players[state.holderIndex]!;
  return {
    ...state,
    scores: awardStumpPoints(state.scores, holderId),
    phase: 'reveal',
    questionsUsed,
    pendingQuestion: null,
    qaLog,
    roundWinnerId: null,
    roundOutcome: 'out_of_questions',
    lastAction: `All ${state.maxQuestions} questions used! ${holderId} stumps the room (+2).`,
  };
}

export const twentyQuestionsGame: Game<
  TwentyQuestionsState,
  TwentyQuestionsMove,
  QuestionSettingsInput
> = {
  setup(players, settings, rng) {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`20 Questions requires 2 to 5 players, got ${players.length}`);
    }
    const ordered = players.slice();
    const cfg = resolveQuestionConfig(
      '20-questions',
      ordered,
      settings,
      TWENTY_QUESTIONS_FALLBACK
    );

    return drawRoundCard(
      {
        players: ordered,
        scores: Object.fromEntries(ordered.map((p) => [p, 0])),
        holderIndex: 0,
        round: 1,
        maxRounds: ordered.length,
        phase: 'asking',
        maxQuestions: TWENTY_QUESTIONS_LIMIT,
        questionsUsed: 0,
        pendingQuestion: null,
        qaLog: [],
        wrongGuesses: [],
        roundWinnerId: null,
        roundOutcome: null,
        currentCard: null,
        seenCardIds: cfg.seenCardIds,
        level: cfg.level,
        effectiveLevel: cfg.effectiveLevel,
        mode: cfg.mode,
        effectiveMode: cfg.effectiveMode,
        bank: cfg.bank,
        seenByUser: cfg.seenByUser,
        questionPlayers: cfg.questionPlayers,
        lowCardWarning: null,
        lastAction: `Round 1/${ordered.length}: ${ordered[0]} holds a secret subject.`,
        done: false,
      },
      rng
    );
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';

    const holderId = state.players[state.holderIndex];

    switch (move.type) {
      case 'skip_accepted': {
        if (state.phase !== 'asking') return 'Can only skip during the asking phase';
        return null;
      }

      case 'ask_question': {
        if (state.phase !== 'asking') return 'Questions are closed for this round';
        if (player === holderId) return 'Answerer cannot ask questions';
        if (state.pendingQuestion !== null) return 'Wait for the Answerer to reply first';
        if (state.questionsUsed >= state.maxQuestions) return 'All 20 questions have been used';
        if (typeof move.text !== 'string' || move.text.trim().length === 0) {
          return 'Question cannot be empty';
        }
        return null;
      }

      case 'answer_question': {
        if (state.phase !== 'asking') return 'Questions are closed for this round';
        if (player !== holderId) return 'Only the Answerer can reply';
        if (state.questionsUsed >= state.maxQuestions) return 'All 20 questions have been used';
        if (
          move.answer !== 'yes' &&
          move.answer !== 'no' &&
          move.answer !== 'maybe' &&
          move.answer !== 'close'
        ) {
          return 'Invalid answer';
        }
        return null;
      }

      case 'guess_secret': {
        if (state.phase !== 'asking') return 'Guessing is closed for this round';
        if (player === holderId) return 'Answerer cannot guess their own card';
        if (state.questionsUsed >= state.maxQuestions) return 'All 20 questions have been used';
        if (typeof move.text !== 'string' || move.text.trim().length === 0) {
          return 'Guess cannot be empty';
        }
        return null;
      }

      case 'mark_solved': {
        if (state.phase !== 'asking') return 'Round is not active';
        if (player !== holderId) return 'Only the Answerer can mark a winner';
        if (!state.players.includes(move.winnerId) || move.winnerId === holderId) {
          return 'Winner must be one of the guessers';
        }
        return null;
      }

      case 'end_round': {
        if (state.phase !== 'asking') return 'Round is already revealed';
        if (player !== holderId) return 'Only the Answerer can end the round';
        return null;
      }

      case 'next_round': {
        if (state.phase !== 'reveal') return 'Round is still in progress';
        return null;
      }

      default:
        return 'Unknown move';
    }
  },

  apply(state, player, move, rng) {
    const holderId = state.players[state.holderIndex]!;

    switch (move.type) {
      case 'skip_accepted': {
        return drawRoundCard(
          {
            ...state,
            questionsUsed: 0,
            pendingQuestion: null,
            qaLog: [],
            wrongGuesses: [],
            roundWinnerId: null,
            roundOutcome: null,
            lastAction: 'Card skipped — fresh secret subject drawn.',
          },
          rng
        );
      }

      case 'ask_question': {
        const cleaned = move.text.trim().slice(0, 140);
        return {
          ...state,
          pendingQuestion: { from: player, text: cleaned },
          lastAction: `${player} asked: "${cleaned}"`,
        };
      }

      case 'answer_question': {
        const nextUsed = state.questionsUsed + 1;
        const entry: TwentyQuestionsEntry = {
          index: nextUsed,
          from: state.pendingQuestion?.from ?? 'voice',
          text: state.pendingQuestion?.text ?? `Question #${nextUsed}`,
          answer: move.answer,
        };
        const qaLog = [...state.qaLog, entry];
        if (nextUsed >= state.maxQuestions) {
          return resolveOutOfQuestions(state, qaLog, nextUsed);
        }
        return {
          ...state,
          questionsUsed: nextUsed,
          pendingQuestion: null,
          qaLog,
          lastAction: `${holderId} answered ${move.answer.toUpperCase()} (${nextUsed}/${state.maxQuestions}).`,
        };
      }

      case 'guess_secret': {
        const cleaned = move.text.trim().slice(0, 100);
        const secret = state.currentCard?.text ?? '';
        const nextUsed = state.questionsUsed + 1;
        const matched = secret.length > 0 && isFuzzyGuessMatch(cleaned, secret);

        if (matched) {
          const entry: TwentyQuestionsEntry = {
            index: nextUsed,
            from: player,
            text: `Guess: ${cleaned}`,
            answer: 'guess_right',
          };
          return {
            ...state,
            scores: awardSolvedPoints(state.scores, player, holderId),
            phase: 'reveal',
            questionsUsed: nextUsed,
            pendingQuestion: null,
            qaLog: [...state.qaLog, entry],
            roundWinnerId: player,
            roundOutcome: 'solved',
            lastAction: `${player} guessed the secret! (+2 ${player}, +1 ${holderId})`,
          };
        }

        const wrongEntry: TwentyQuestionsEntry = {
          index: nextUsed,
          from: player,
          text: `Guess: ${cleaned}`,
          answer: 'guess_wrong',
        };
        const qaLog = [...state.qaLog, wrongEntry];
        const wrongGuesses = [...state.wrongGuesses, { from: player, text: cleaned }];
        if (nextUsed >= state.maxQuestions) {
          return resolveOutOfQuestions(
            { ...state, wrongGuesses },
            qaLog,
            nextUsed
          );
        }

        return {
          ...state,
          questionsUsed: nextUsed,
          qaLog,
          wrongGuesses,
          lastAction: `${player} guessed "${cleaned}" — not quite!`,
        };
      }

      case 'mark_solved': {
        return {
          ...state,
          scores: awardSolvedPoints(state.scores, move.winnerId, holderId),
          phase: 'reveal',
          pendingQuestion: null,
          roundWinnerId: move.winnerId,
          roundOutcome: 'solved',
          lastAction: `${move.winnerId} solved it! (+2 ${move.winnerId}, +1 ${holderId})`,
        };
      }

      case 'end_round': {
        return {
          ...state,
          phase: 'reveal',
          pendingQuestion: null,
          roundWinnerId: null,
          roundOutcome: 'ended',
          lastAction: `${holderId} ended the round and revealed the answer.`,
        };
      }

      case 'next_round': {
        return advanceToNextRound(state, rng);
      }
    }
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;
    if (state.phase === 'asking') {
      if (state.pendingQuestion !== null) {
        const holderId = state.players[state.holderIndex]!;
        return twentyQuestionsGame.apply(
          state,
          holderId,
          { type: 'answer_question', answer: 'maybe' },
          rng
        );
      }
      return {
        ...state,
        phase: 'reveal',
        pendingQuestion: null,
        roundWinnerId: null,
        roundOutcome: 'timeout',
        lastAction: 'Time is up! Secret subject revealed.',
      };
    }
    return advanceToNextRound(state, rng);
  },

  view(state, viewer): TwentyQuestionsViewState {
    const holderId = state.players[state.holderIndex] ?? null;
    const isHolder = viewer === holderId;
    const revealed = state.phase === 'reveal' || state.phase === 'finished' || state.done;
    const canSeeSecret = isHolder || revealed;
    const secretText = canSeeSecret ? (state.currentCard?.text ?? null) : null;
    const activePlayerId = holderId;
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;

    return {
      players: state.players,
      scores: state.scores,
      holderId,
      activePlayerId,
      currentPlayerId: activePlayerId,
      isHolder,
      round: state.round,
      maxRounds: state.maxRounds,
      phase: state.phase,
      maxQuestions: state.maxQuestions,
      questionsUsed: state.questionsUsed,
      questionsLeft: Math.max(0, state.maxQuestions - state.questionsUsed),
      pendingQuestion: state.pendingQuestion,
      qaLog: state.qaLog,
      wrongGuesses: state.wrongGuesses,
      roundWinnerId: state.roundWinnerId,
      roundOutcome: state.roundOutcome,
      currentCard: state.currentCard
        ? {
            id: state.currentCard.id,
            level: state.currentCard.level,
            mode: state.currentCard.mode,
            text: secretText,
          }
        : null,
      secretThing: secretText,
      effectiveLevel: state.effectiveLevel,
      effectiveMode: state.effectiveMode,
      lowCardWarning: state.lowCardWarning,
      lastAction: state.lastAction,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores);
  },
};

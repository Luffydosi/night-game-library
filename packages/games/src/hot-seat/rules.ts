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

export interface HotSeatState {
  players: string[];
  scores: Record<string, number>;
  seatIndex: number;
  cardInSeat: number;
  cardsPerSeat: number;
  seatRound: number;
  totalSeats: number;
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
  lastOutcome: string | null;
  done: boolean;
}

export type HotSeatMove =
  | { type: 'answer' }
  | { type: 'pass' }
  | { type: 'skip_accepted'; requesterId?: string };

export const HOT_SEAT_FALLBACK = buildFallbackCards('hot-seat', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'What snack could you eat every single day for a month?' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'What is a tiny talent nobody expects you to have?' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Which song instantly pulls you out of a bad mood?' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'What impulse purchase ended up being totally worth it?' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'What habit do you defend loudly even though it drives friends crazy?' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Who here would win if all of you entered a reality TV survival show?' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'What is the boldest pickup line that ever worked on you (or by you)?' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Name the red flag you overlook way faster than you should.' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'What rumor about you was actually way funnier than the truth?' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Which player here gives the best (or worst) dating advice?' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'What late-night confession still makes your ears turn red?' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Give a 5-second uncensored review of your worst ever date.' },
]);

function drawForSeat(state: HotSeatState, rng: Rng): HotSeatState {
  const seated = state.players[state.seatIndex]!;
  const drawn = drawNextQuestion({
    game: 'hot-seat',
    playerIds: state.players,
    targetPlayerId: seated,
    bank: state.bank,
    fallbackCards: HOT_SEAT_FALLBACK,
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

function stepSeat(state: HotSeatState, points: number, rng: Rng, outcome: string): HotSeatState {
  const seated = state.players[state.seatIndex]!;
  const scores = { ...state.scores, [seated]: (state.scores[seated] ?? 0) + points };
  const nextCard = state.cardInSeat + 1;
  if (nextCard <= state.cardsPerSeat) {
    return drawForSeat(
      { ...state, scores, cardInSeat: nextCard, lastOutcome: outcome },
      rng
    );
  }
  const nextSeatRound = state.seatRound + 1;
  if (nextSeatRound > state.totalSeats) {
    return {
      ...state,
      scores,
      currentCard: null,
      lastOutcome: outcome,
      done: true,
    };
  }
  const nextSeatIndex = (state.seatIndex + 1) % state.players.length;
  return drawForSeat(
    {
      ...state,
      scores,
      seatRound: nextSeatRound,
      seatIndex: nextSeatIndex,
      cardInSeat: 1,
      lastOutcome: `${seated} finished Hot Seat! Next up: ${state.players[nextSeatIndex]}.`,
    },
    rng
  );
}

export const hotSeatGame: Game<
  HotSeatState,
  HotSeatMove,
  QuestionSettingsInput & { cardsPerSeat?: number }
> = {
  setup(players, settings, rng) {
    const cfg = resolveQuestionConfig('hot-seat', players, settings, HOT_SEAT_FALLBACK);
    const cardsPerSeat = Math.min(5, Math.max(2, settings?.cardsPerSeat ?? 3));
    const cycles = players.length <= 3 ? 2 : 1;
    const totalSeats = Math.max(players.length, (settings?.targetRounds ?? cycles) * players.length);
    return drawForSeat(
      {
        players: players.slice(),
        scores: Object.fromEntries(players.map((p) => [p, 0])),
        seatIndex: 0,
        cardInSeat: 1,
        cardsPerSeat,
        seatRound: 1,
        totalSeats,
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
        lastOutcome: null,
        done: false,
      },
      rng
    );
  },

  validate(state, player, move) {
    if (state.done) return 'Match is finished';
    if (move.type === 'skip_accepted') return null;
    const seated = state.players[state.seatIndex];
    if (player !== seated) return 'Wait for the player in the Hot Seat';
    if (move.type !== 'answer' && move.type !== 'pass') return 'Answer or pass';
    return null;
  },

  apply(state, _player, move, rng) {
    const seated = state.players[state.seatIndex]!;
    if (move.type === 'skip_accepted') {
      return drawForSeat({ ...state, lastOutcome: `${seated} skipped and got a fresh prompt.` }, rng);
    }
    if (move.type === 'answer') {
      return stepSeat(state, 1, rng, `${seated} answered rapidly (+1)!`);
    }
    return stepSeat(state, 0, rng, `${seated} passed (+0).`);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    return stepSeat(state, 0, rng, `${state.players[state.seatIndex]} timed out (+0).`);
  },

  view(state) {
    const seatedPlayerId = state.players[state.seatIndex] ?? null;
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;
    return {
      players: state.players,
      scores: state.scores,
      seatedPlayerId,
      activePlayerId: seatedPlayerId,
      currentPlayerId: seatedPlayerId,
      cardInSeat: state.cardInSeat,
      cardsPerSeat: state.cardsPerSeat,
      seatRound: state.seatRound,
      totalSeats: state.totalSeats,
      currentCard: state.currentCard
        ? {
            id: state.currentCard.id,
            level: state.currentCard.level,
            mode: state.currentCard.mode,
            text: state.currentCard.text,
          }
        : null,
      effectiveLevel: state.effectiveLevel,
      effectiveMode: state.effectiveMode,
      lowCardWarning: state.lowCardWarning,
      lastOutcome: state.lastOutcome,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores);
  },
};

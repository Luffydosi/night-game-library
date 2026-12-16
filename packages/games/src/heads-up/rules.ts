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

export interface HeadsUpState {
  players: string[];
  scores: Record<string, number>;
  holderIndex: number;
  cardInTurn: number;
  cardsPerTurn: number;
  turnCount: number;
  maxTurns: number;
  currentCard: QuestionCard | null;
  lastResolvedText: string | null;
  clues: Array<{ from: string; text: string }>;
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

export type HeadsUpMove =
  | { type: 'got_it' }
  | { type: 'pass' }
  | { type: 'clue'; text: string }
  | { type: 'skip_accepted'; requesterId?: string };

export const HEADS_UP_FALLBACK = buildFallbackCards('heads-up', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Moonwalk' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Spider-Man' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Brain Freeze' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Karaoke Night' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Quantum Leap' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Time Traveler' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Walk of Shame' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Slide into DMs' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Red Flag Collector' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: '3 AM Overthinker' },
]);

function drawNextCard(state: HeadsUpState, rng: Rng): HeadsUpState {
  const holder = state.players[state.holderIndex]!;
  const drawn = drawNextQuestion({
    game: 'heads-up',
    playerIds: state.players,
    targetPlayerId: holder,
    bank: state.bank,
    fallbackCards: HEADS_UP_FALLBACK,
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

function advanceHeadsUp(state: HeadsUpState, scored: boolean, rng: Rng): HeadsUpState {
  const holder = state.players[state.holderIndex]!;
  const scores = scored
    ? { ...state.scores, [holder]: (state.scores[holder] ?? 0) + 1 }
    : state.scores;
  const lastResolvedText = state.currentCard?.text ?? null;
  const nextCard = state.cardInTurn + 1;
  if (nextCard <= state.cardsPerTurn) {
    return drawNextCard(
      { ...state, scores, cardInTurn: nextCard, clues: [], lastResolvedText },
      rng
    );
  }
  const nextTurn = state.turnCount + 1;
  if (nextTurn > state.maxTurns) {
    return {
      ...state,
      scores,
      currentCard: null,
      clues: [],
      lastResolvedText,
      done: true,
    };
  }
  const nextHolderIndex = (state.holderIndex + 1) % state.players.length;
  return drawNextCard(
    {
      ...state,
      scores,
      turnCount: nextTurn,
      holderIndex: nextHolderIndex,
      cardInTurn: 1,
      clues: [],
      lastResolvedText,
    },
    rng
  );
}

export const headsUpGame: Game<
  HeadsUpState,
  HeadsUpMove,
  QuestionSettingsInput & { cardsPerTurn?: number }
> = {
  setup(players, settings, rng) {
    const cfg = resolveQuestionConfig('heads-up', players, settings, HEADS_UP_FALLBACK);
    const cardsPerTurn = Math.min(8, Math.max(2, settings?.cardsPerTurn ?? 5));
    const defaultCycles = players.length <= 3 ? 2 : 1;
    const maxTurns = (settings?.targetRounds ?? defaultCycles) * players.length;
    return drawNextCard(
      {
        players: players.slice(),
        scores: Object.fromEntries(players.map((p) => [p, 0])),
        holderIndex: 0,
        cardInTurn: 1,
        cardsPerTurn,
        turnCount: 1,
        maxTurns,
        currentCard: null,
        lastResolvedText: null,
        clues: [],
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
    if (state.done) return 'Match is finished';
    if (move.type === 'skip_accepted') return null;
    if (!state.players.includes(player)) return 'Not a seated player';
    const holder = state.players[state.holderIndex];
    if (move.type === 'clue') {
      if (player === holder) return 'Holder cannot give clues to themselves';
      const cleaned = move.text?.trim() ?? '';
      if (!cleaned) return 'Clue cannot be empty';
      const secret = state.currentCard?.text.trim().toLowerCase() ?? '';
      if (secret.length >= 3 && cleaned.toLowerCase().includes(secret)) {
        return 'Clue cannot contain the secret word!';
      }
      return null;
    }
    if (player !== holder) return 'Only the Holder confirms Got It or Pass';
    if (move.type !== 'got_it' && move.type !== 'pass') return 'Invalid action';
    return null;
  },

  apply(state, player, move, rng) {
    if (move.type === 'skip_accepted') {
      return drawNextCard({ ...state, clues: [] }, rng);
    }
    if (move.type === 'clue') {
      return {
        ...state,
        clues: [...state.clues, { from: player, text: move.text.trim().slice(0, 80) }],
      };
    }
    return advanceHeadsUp(state, move.type === 'got_it', rng);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    return advanceHeadsUp(state, false, rng);
  },

  view(state, viewer) {
    const holderId = state.players[state.holderIndex] ?? null;
    const isHolder = viewer === holderId;
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;
    return {
      players: state.players,
      scores: state.scores,
      holderId,
      activePlayerId: holderId,
      currentPlayerId: holderId,
      isHolder,
      cardInTurn: state.cardInTurn,
      cardsPerTurn: state.cardsPerTurn,
      turnCount: state.turnCount,
      maxTurns: state.maxTurns,
      // STRICT SECRECY: Never send secret card text to Holder!
      currentCard: state.currentCard
        ? {
            id: state.currentCard.id,
            level: state.currentCard.level,
            mode: state.currentCard.mode,
            text: isHolder ? null : state.currentCard.text,
          }
        : null,
      lastResolvedText: state.lastResolvedText,
      clues: state.clues,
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

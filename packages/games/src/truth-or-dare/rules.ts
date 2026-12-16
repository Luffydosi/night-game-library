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

export type TruthOrDareKind = 'truth' | 'dare';

export interface TruthOrDareState {
  players: string[];
  activeIndex: number;
  turn: number;
  maxTurns: number;
  phase: 'choose_type' | 'perform' | 'finished';
  chosenKind: TruthOrDareKind | null;
  currentCard: QuestionCard | null;
  seenCardIds: string[];
  scores: Record<string, number>;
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

export type TruthOrDareMove =
  | { type: 'pick_kind'; kind: TruthOrDareKind }
  | { type: 'complete' }
  | { type: 'forfeit' }
  | { type: 'skip_accepted'; requesterId?: string };

export const TRUTH_OR_DARE_FALLBACK = buildFallbackCards('truth-or-dare', [
  { level: 'easy', mode: 'veg', kind: 'truth', text: 'What is the funniest white lie you told this month?' },
  { level: 'easy', mode: 'veg', kind: 'dare', text: 'Speak in a dramatic movie trailer voice until your next turn.' },
  { level: 'medium', mode: 'veg', kind: 'truth', text: 'Who in this group would you call first at 2 AM in an emergency?' },
  { level: 'medium', mode: 'veg', kind: 'dare', text: 'Show the third photo in your recent camera roll without explaining it first.' },
  { level: 'hard', mode: 'veg', kind: 'truth', text: 'What impression did you first have of someone here that turned out totally wrong?' },
  { level: 'hard', mode: 'veg', kind: 'dare', text: 'Let the group compose a funny 5-word bio update for your notes app.' },
  { level: 'medium', mode: 'nonveg', kind: 'truth', text: 'What is the boldest late-night text you have ever drafted and deleted?' },
  { level: 'medium', mode: 'nonveg', kind: 'dare', text: 'Do your most shameless 10-second slow-motion runway walk for the camera.' },
  { level: 'hard', mode: 'nonveg', kind: 'truth', text: 'Who in the room have you secretly stalked the furthest back on social media?' },
  { level: 'hard', mode: 'nonveg', kind: 'dare', text: 'Send an innocent "We need to talk about last Friday" text to a friend outside the room, then immediately reveal the game.' },
  { level: 'wild', mode: 'nonveg', kind: 'truth', text: 'What is the biggest romantic rule you swore you would never break—and then broke?' },
  { level: 'wild', mode: 'nonveg', kind: 'dare', text: 'Make a 15-second safe prank call to an outside friend asking if they forgot their invisible umbrella.' },
]);

function advanceTurnState(state: TruthOrDareState, pointsAwarded: number, outcome: string): TruthOrDareState {
  const activePlayer = state.players[state.activeIndex]!;
  const scores = {
    ...state.scores,
    [activePlayer]: (state.scores[activePlayer] ?? 0) + pointsAwarded,
  };
  const nextTurn = state.turn + 1;
  const done = nextTurn > state.maxTurns;
  return {
    ...state,
    scores,
    turn: done ? state.turn : nextTurn,
    activeIndex: done ? state.activeIndex : (state.activeIndex + 1) % state.players.length,
    phase: done ? 'finished' : 'choose_type',
    chosenKind: null,
    currentCard: null,
    lastOutcome: outcome,
    done,
  };
}

export const truthOrDareGame: Game<TruthOrDareState, TruthOrDareMove, QuestionSettingsInput> = {
  setup(players, settings) {
    const cfg = resolveQuestionConfig('truth-or-dare', players, settings, TRUTH_OR_DARE_FALLBACK);
    const targetRounds = Math.min(8, Math.max(1, settings?.targetRounds ?? 3));
    return {
      players: players.slice(),
      activeIndex: 0,
      turn: 1,
      maxTurns: targetRounds * players.length,
      phase: 'choose_type',
      chosenKind: null,
      currentCard: null,
      seenCardIds: cfg.seenCardIds,
      scores: Object.fromEntries(players.map((p) => [p, 0])),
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
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    const activePlayer = state.players[state.activeIndex];
    if (move.type === 'skip_accepted') {
      return state.phase === 'perform' ? null : 'Can only skip an active prompt';
    }
    if (player !== activePlayer) return 'Not your turn';
    if (state.phase === 'choose_type') {
      if (move.type !== 'pick_kind') return 'Choose Truth or Dare first';
      if (move.kind !== 'truth' && move.kind !== 'dare') return 'Invalid kind';
      return null;
    }
    if (state.phase === 'perform') {
      if (move.type !== 'complete' && move.type !== 'forfeit') return 'Complete or forfeit this turn';
      return null;
    }
    return 'Invalid phase';
  },

  apply(state, _player, move, rng) {
    const activePlayer = state.players[state.activeIndex]!;
    if (move.type === 'pick_kind' || move.type === 'skip_accepted') {
      const kind: TruthOrDareKind = move.type === 'pick_kind' ? move.kind : (state.chosenKind ?? 'truth');
      const drawn = drawNextQuestion({
        game: 'truth-or-dare',
        playerIds: state.players,
        targetPlayerId: activePlayer,
        bank: state.bank,
        fallbackCards: TRUTH_OR_DARE_FALLBACK,
        seenByUser: state.seenByUser,
        seenCardIds: state.seenCardIds,
        level: state.level,
        mode: state.effectiveMode,
        questionPlayers: state.questionPlayers,
        kind,
        rng,
      });
      return {
        ...state,
        phase: 'perform',
        chosenKind: kind,
        currentCard: drawn.card,
        seenCardIds: drawn.seenCardIds,
        effectiveLevel: drawn.effectiveLevel,
        effectiveMode: drawn.effectiveMode,
        lowCardWarning: drawn.lowCardWarning ?? state.lowCardWarning,
        lastOutcome: move.type === 'skip_accepted' ? `${activePlayer} skipped and drew a new ${kind}.` : state.lastOutcome,
      };
    }

    if (move.type === 'complete') {
      return advanceTurnState(state, 1, `${activePlayer} completed ${state.chosenKind ?? 'turn'} (+1)!`);
    }
    return advanceTurnState(state, 0, `${activePlayer} passed (+0).`);
  },

  onTimeout(state: TruthOrDareState, rng: Rng): TruthOrDareState {
    if (state.done) return state;
    const activePlayer = state.players[state.activeIndex]!;
    if (state.phase === 'choose_type') {
      const kind: TruthOrDareKind = rng.int(2) === 0 ? 'truth' : 'dare';
      return truthOrDareGame.apply(state, activePlayer, { type: 'pick_kind', kind }, rng);
    }
    return advanceTurnState(state, 0, `${activePlayer} timed out (+0).`);
  },

  view(state) {
    const activePlayerId = state.players[state.activeIndex] ?? null;
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;
    return {
      players: state.players,
      activePlayerId,
      currentPlayerId: activePlayerId,
      turn: state.turn,
      maxTurns: state.maxTurns,
      round: Math.floor((state.turn - 1) / state.players.length) + 1,
      maxRounds: Math.ceil(state.maxTurns / state.players.length),
      phase: state.phase,
      chosenKind: state.chosenKind,
      currentCard: state.currentCard
        ? {
            id: state.currentCard.id,
            kind: state.currentCard.kind,
            level: state.currentCard.level,
            mode: state.currentCard.mode,
            text: state.currentCard.text,
          }
        : null,
      scores: state.scores,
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

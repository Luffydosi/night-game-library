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

export interface ComplimentState {
  players: string[];
  scores: Record<string, number>;
  giverIndex: number;
  targetPlayerId: string | null;
  wheelAngle: number;
  spinCount: number;
  turn: number;
  maxTurns: number;
  phase: 'spin' | 'deliver' | 'thank' | 'finished';
  currentCard: QuestionCard | null;
  complimentNote: string | null;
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

export type ComplimentMove =
  | { type: 'spin' }
  | { type: 'deliver'; note: string }
  | { type: 'thank'; reaction: string }
  | { type: 'skip_accepted'; requesterId?: string };

export const COMPLIMENT_FALLBACK = buildFallbackCards('compliment-roulette', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Tell this person what small thing they do that always lifts the mood.' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Share the moment you felt genuinely grateful to have them around.' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Name a strength of theirs you wish you had a little more of yourself.' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Tell them why they are secretly the glue in a tough week.' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Give a heartfelt compliment you have meant to say out loud for a long time.' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Describe the best quality they bring into every room they walk into.' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Give them your boldest honest hype compliment about their vibe or confidence.' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Tell them what makes them dangerously charming when they do not even try.' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Give them an unforgettable, shamelessly glowing roast-free hype speech.' },
]);

function drawCompliment(state: ComplimentState, targetPlayerId: string, rng: Rng): ComplimentState {
  const drawn = drawNextQuestion({
    game: 'compliment-roulette',
    playerIds: state.players,
    targetPlayerId,
    bank: state.bank,
    fallbackCards: COMPLIMENT_FALLBACK,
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

export const complimentRouletteGame: Game<ComplimentState, ComplimentMove, QuestionSettingsInput> = {
  setup(players, settings) {
    const cfg = resolveQuestionConfig('compliment-roulette', players, settings, COMPLIMENT_FALLBACK);
    const defaultCycles = players.length <= 3 ? 2 : 1;
    const maxTurns = Math.min(12, Math.max(2, (settings?.targetRounds ?? defaultCycles) * players.length));
    return {
      players: players.slice(),
      scores: Object.fromEntries(players.map((p) => [p, 0])),
      giverIndex: 0,
      targetPlayerId: null,
      wheelAngle: 0,
      spinCount: 0,
      turn: 1,
      maxTurns,
      phase: 'spin',
      currentCard: null,
      complimentNote: null,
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
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (move.type === 'skip_accepted') {
      return state.phase === 'deliver' ? null : 'Can only skip active compliment prompt';
    }
    const giver = state.players[state.giverIndex];
    if (state.phase === 'spin') {
      if (player !== giver) return 'Wait for active player to spin the wheel';
      return move.type === 'spin' ? null : 'Spin the roulette wheel';
    }
    if (state.phase === 'deliver') {
      if (player !== giver) return 'Active giver delivers the compliment';
      if (move.type !== 'deliver') return 'Deliver your compliment';
      if (!move.note || move.note.trim().length === 0) return 'Write a short compliment note';
      return null;
    }
    if (state.phase === 'thank') {
      if (player !== state.targetPlayerId) return 'Only recipient reacts to complete';
      return move.type === 'thank' ? null : 'React to appreciate';
    }
    return 'Invalid phase';
  },

  apply(state, _player, move, rng) {
    if (move.type === 'skip_accepted') {
      return drawCompliment(state, state.targetPlayerId ?? state.players[0]!, rng);
    }
    if (move.type === 'spin') {
      const candidates = state.players.filter((_, idx) => idx !== state.giverIndex);
      const target = candidates[rng.int(Math.max(1, candidates.length))] ?? state.players[0]!;
      const targetIdx = state.players.indexOf(target);
      const angle = (state.spinCount + 2) * 360 + (targetIdx * 360) / state.players.length;
      const drawn = drawCompliment(state, target, rng);
      return {
        ...drawn,
        targetPlayerId: target,
        wheelAngle: Math.round(angle),
        spinCount: state.spinCount + 1,
        phase: 'deliver',
        complimentNote: null,
      };
    }
    if (move.type === 'deliver') {
      return {
        ...state,
        complimentNote: move.note.trim().slice(0, 180),
        phase: 'thank',
      };
    }
    const giver = state.players[state.giverIndex]!;
    const target = state.targetPlayerId!;
    const nextScores = {
      ...state.scores,
      [giver]: (state.scores[giver] ?? 0) + 1,
      [target]: (state.scores[target] ?? 0) + 1,
    };
    const isLast = state.turn >= state.maxTurns;
    if (isLast) {
      return { ...state, scores: nextScores, phase: 'finished', done: true };
    }
    return {
      ...state,
      scores: nextScores,
      turn: state.turn + 1,
      giverIndex: (state.giverIndex + 1) % state.players.length,
      targetPlayerId: null,
      phase: 'spin',
      currentCard: null,
      complimentNote: null,
    };
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const giver = state.players[state.giverIndex]!;
    if (state.phase === 'spin') {
      return complimentRouletteGame.apply(state, giver, { type: 'spin' }, rng);
    }
    if (state.phase === 'deliver') {
      return complimentRouletteGame.apply(
        state,
        giver,
        { type: 'deliver', note: 'You make every night out ten times better!' },
        rng
      );
    }
    return complimentRouletteGame.apply(
      state,
      state.targetPlayerId ?? giver,
      { type: 'thank', reaction: '💛' },
      rng
    );
  },

  view(state) {
    const giverId = state.players[state.giverIndex] ?? null;
    const activePlayerId = state.phase === 'thank' ? state.targetPlayerId : giverId;
    return {
      players: state.players,
      scores: state.scores,
      giverId,
      targetPlayerId: state.targetPlayerId,
      activePlayerId,
      currentPlayerId: activePlayerId,
      wheelAngle: state.wheelAngle,
      turn: state.turn,
      maxTurns: state.maxTurns,
      phase: state.phase,
      currentCard: state.currentCard
        ? {
            id: state.currentCard.id,
            level: state.currentCard.level,
            mode: state.currentCard.mode,
            text: state.currentCard.text,
          }
        : null,
      complimentNote: state.complimentNote,
      effectiveLevel: state.effectiveLevel,
      effectiveMode: state.effectiveMode,
      lowCardWarning: state.lowCardWarning,
      done: state.done,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores, { nonCompetitive: true });
  },
};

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

export interface ParanoiaState {
  players: string[];
  scores: Record<string, number>;
  askerIndex: number;
  responderIndex: number;
  turn: number;
  maxTurns: number;
  phase: 'point' | 'flip' | 'result' | 'finished';
  currentCard: QuestionCard | null;
  pointedTargetId: string | null;
  coinResult: 'heads' | 'tails' | null;
  questionRevealed: boolean;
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

export type ParanoiaMove =
  | { type: 'point'; targetId: string }
  | { type: 'flip_coin' }
  | { type: 'next_turn' }
  | { type: 'skip_accepted'; requesterId?: string };

export const PARANOIA_FALLBACK = buildFallbackCards('paranoia', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Who in this room takes the longest to get ready to go out?' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Who here would survive the shortest time in a zombie apocalypse?' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Who in this room is the worst at keeping a surprise secret?' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Who here secretly loves dramatic reality TV more than they admit?' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Who in this room talks the biggest game but backs down first?' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Who here would you trust least with your unlocked phone for 5 minutes?' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Who in this room has the best natural flirting game?' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Who here is most likely to double-text someone after midnight?' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Who in this room would probably deny a crush even while blushing?' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Who here has the wildest story from a trip nobody knows about?' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Who in this room is most likely to make out with a stranger on a dare?' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Who here breaks their own rules fastest after two rounds?' },
]);

function drawWhisper(state: ParanoiaState, rng: Rng): ParanoiaState {
  const responder = state.players[state.responderIndex]!;
  const drawn = drawNextQuestion({
    game: 'paranoia',
    playerIds: state.players,
    targetPlayerId: responder,
    bank: state.bank,
    fallbackCards: PARANOIA_FALLBACK,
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

export const paranoiaGame: Game<ParanoiaState, ParanoiaMove, QuestionSettingsInput> = {
  setup(players, settings, rng) {
    const cfg = resolveQuestionConfig('paranoia', players, settings, PARANOIA_FALLBACK);
    const cycles = Math.min(4, Math.max(1, settings?.targetRounds ?? 2));
    return drawWhisper(
      {
        players: players.slice(),
        scores: Object.fromEntries(players.map((p) => [p, 0])),
        askerIndex: 0,
        responderIndex: 1 % players.length,
        turn: 1,
        maxTurns: cycles * players.length,
        phase: 'point',
        currentCard: null,
        pointedTargetId: null,
        coinResult: null,
        questionRevealed: false,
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
      return state.phase === 'point' ? null : 'Can only skip before pointing';
    }
    const asker = state.players[state.askerIndex];
    const responder = state.players[state.responderIndex];
    if (state.phase === 'point') {
      if (player !== responder) return 'Only the whispered Responder can point';
      if (move.type !== 'point') return 'Point to a player';
      if (!state.players.includes(move.targetId)) return 'Invalid player target';
      return null;
    }
    if (state.phase === 'flip') {
      if (player !== responder && player !== asker) {
        return 'Only Responder or Whisperer flips the coin';
      }
      return move.type === 'flip_coin' ? null : 'Flip the paranoia coin';
    }
    if (state.phase === 'result') {
      return move.type === 'next_turn' ? null : 'Advance to next turn';
    }
    return 'Invalid phase';
  },

  apply(state, _player, move, rng) {
    if (move.type === 'skip_accepted') {
      return drawWhisper({ ...state, pointedTargetId: null }, rng);
    }
    if (move.type === 'point') {
      return {
        ...state,
        pointedTargetId: move.targetId,
        phase: 'flip',
      };
    }
    if (move.type === 'flip_coin') {
      const coinResult = rng.int(2) === 0 ? 'heads' : 'tails';
      const questionRevealed = coinResult === 'heads';
      const asker = state.players[state.askerIndex]!;
      const responder = state.players[state.responderIndex]!;
      const nextScores = { ...state.scores };
      nextScores[responder] = (nextScores[responder] ?? 0) + (questionRevealed ? 2 : 1);
      if (questionRevealed) {
        nextScores[asker] = (nextScores[asker] ?? 0) + 1;
      }
      const isLast = state.turn >= state.maxTurns;
      return {
        ...state,
        coinResult,
        questionRevealed,
        scores: nextScores,
        phase: isLast ? 'finished' : 'result',
        done: isLast,
      };
    }
    // next_turn
    const nextAsker = (state.askerIndex + 1) % state.players.length;
    const nextResponder = (nextAsker + 1) % state.players.length;
    return drawWhisper(
      {
        ...state,
        turn: state.turn + 1,
        askerIndex: nextAsker,
        responderIndex: nextResponder,
        phase: 'point',
        pointedTargetId: null,
        coinResult: null,
        questionRevealed: false,
      },
      rng
    );
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const responder = state.players[state.responderIndex]!;
    if (state.phase === 'point') {
      const targetId = state.players[rng.int(state.players.length)]!;
      return paranoiaGame.apply(state, responder, { type: 'point', targetId }, rng);
    }
    if (state.phase === 'flip') {
      return paranoiaGame.apply(state, responder, { type: 'flip_coin' }, rng);
    }
    return paranoiaGame.apply(state, responder, { type: 'next_turn' }, rng);
  },

  view(state, viewer) {
    const askerId = state.players[state.askerIndex] ?? null;
    const responderId = state.players[state.responderIndex] ?? null;
    const canSeeSecret = state.questionRevealed || viewer === askerId || viewer === responderId;
    const activePlayerId =
      state.phase === 'point' || state.phase === 'flip' ? responderId : askerId;
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;

    return {
      players: state.players,
      scores: state.scores,
      askerId,
      responderId,
      activePlayerId,
      currentPlayerId: activePlayerId,
      turn: state.turn,
      maxTurns: state.maxTurns,
      phase: state.phase,
      pointedTargetId: state.pointedTargetId,
      coinResult: state.coinResult,
      questionRevealed: state.questionRevealed,
      canSeeQuestion: canSeeSecret,
      currentCard:
        state.currentCard && canSeeSecret
          ? {
              id: state.currentCard.id,
              level: state.currentCard.level,
              mode: state.currentCard.mode,
              text: state.currentCard.text,
            }
          : state.currentCard
          ? {
              id: state.currentCard.id,
              level: state.currentCard.level,
              mode: state.currentCard.mode,
              text: null,
            }
          : null,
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

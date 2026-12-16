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

export type SpinKindChoice = 'truth' | 'dare' | 'random';

export interface SpinBottleState {
  players: string[];
  spinnerIndex: number;
  targetPlayerId: string | null;
  bottleAngle: number;
  spinCount: number;
  turn: number;
  maxTurns: number;
  phase: 'spin' | 'perform' | 'finished';
  chosenKind: 'truth' | 'dare' | null;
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

export type SpinBottleMove =
  | { type: 'spin'; kind?: SpinKindChoice }
  | { type: 'complete' }
  | { type: 'forfeit' }
  | { type: 'skip_accepted'; requesterId?: string };

export const SPIN_BOTTLE_FALLBACK = buildFallbackCards('spin-the-bottle', [
  { level: 'easy', mode: 'veg', kind: 'truth', text: 'What was your very first impression of the player who spun the bottle?' },
  { level: 'easy', mode: 'veg', kind: 'dare', text: 'Trade seats or nicknames with the spinner until your next turn.' },
  { level: 'medium', mode: 'veg', kind: 'truth', text: 'Share one thing on your bucket list you think nobody here has guessed.' },
  { level: 'medium', mode: 'veg', kind: 'dare', text: 'Let the spinner choose any contact emoji next to their name in your phone.' },
  { level: 'hard', mode: 'veg', kind: 'truth', text: 'What moment from this year replayed in your head more than any other?' },
  { level: 'hard', mode: 'veg', kind: 'dare', text: 'Compliment every player around the bottle in under 15 seconds without pausing.' },
  { level: 'medium', mode: 'nonveg', kind: 'truth', text: 'Who in the room do you secretly think has the best flirting energy?' },
  { level: 'medium', mode: 'nonveg', kind: 'dare', text: 'Wink smoothly at the spinner while delivering a cheesy movie pickup line.' },
  { level: 'hard', mode: 'nonveg', kind: 'truth', text: 'Have you ever had a crush on someone in a friend group and kept quiet about it?' },
  { level: 'hard', mode: 'nonveg', kind: 'dare', text: 'Let the spinner read out your most recent emoji row and invent a story for it.' },
  { level: 'wild', mode: 'nonveg', kind: 'truth', text: 'Tell the room the wildest confession you would only admit after midnight.' },
  { level: 'wild', mode: 'nonveg', kind: 'dare', text: 'Record a 5-second dramatic apology voice note to an outside friend about a fictional heist, then explain the joke.' },
]);

function finishTurn(state: SpinBottleState, points: number, outcome: string): SpinBottleState {
  const responder = state.targetPlayerId ?? state.players[state.spinnerIndex]!;
  const scores = {
    ...state.scores,
    [responder]: (state.scores[responder] ?? 0) + points,
  };
  const nextTurn = state.turn + 1;
  const done = nextTurn > state.maxTurns;
  return {
    ...state,
    scores,
    turn: done ? state.turn : nextTurn,
    spinnerIndex: done ? state.spinnerIndex : (state.spinnerIndex + 1) % state.players.length,
    targetPlayerId: null,
    phase: done ? 'finished' : 'spin',
    chosenKind: null,
    currentCard: null,
    lastOutcome: outcome,
    done,
  };
}

export const spinTheBottleGame: Game<SpinBottleState, SpinBottleMove, QuestionSettingsInput> = {
  setup(players, settings) {
    const cfg = resolveQuestionConfig('spin-the-bottle', players, settings, SPIN_BOTTLE_FALLBACK);
    const targetRounds = Math.min(8, Math.max(1, settings?.targetRounds ?? 3));
    return {
      players: players.slice(),
      spinnerIndex: 0,
      targetPlayerId: null,
      bottleAngle: 0,
      spinCount: 0,
      turn: 1,
      maxTurns: targetRounds * players.length,
      phase: 'spin',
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
    if (move.type === 'skip_accepted') {
      return state.phase === 'perform' ? null : 'No active card to skip';
    }
    if (state.phase === 'spin') {
      if (player !== state.players[state.spinnerIndex]) return 'Wait for the active spinner';
      if (move.type !== 'spin') return 'Spin the bottle first';
      if (move.kind && move.kind !== 'truth' && move.kind !== 'dare' && move.kind !== 'random') {
        return 'Invalid spin kind';
      }
      return null;
    }
    if (state.phase === 'perform') {
      if (player !== state.targetPlayerId) return 'Only the targeted player can resolve this turn';
      if (move.type !== 'complete' && move.type !== 'forfeit') return 'Complete or forfeit this prompt';
      return null;
    }
    return 'Invalid phase';
  },

  apply(state, _player, move, rng) {
    if (move.type === 'spin') {
      const candidates = state.players.filter((_, idx) => idx !== state.spinnerIndex);
      const chosenTarget =
        candidates[rng.int(Math.max(1, candidates.length))] ?? state.players[0]!;
      const targetIdx = state.players.indexOf(chosenTarget);
      const sectorAngle = (targetIdx * 360) / state.players.length;
      const fullSpins = 720 + rng.int(2) * 360;
      const newAngle = state.spinCount * 360 + fullSpins + sectorAngle;
      const requested = move.kind ?? 'random';
      const kind: 'truth' | 'dare' =
        requested === 'random' ? (rng.int(2) === 0 ? 'truth' : 'dare') : requested;

      const drawn = drawNextQuestion({
        game: 'spin-the-bottle',
        playerIds: state.players,
        targetPlayerId: chosenTarget,
        bank: state.bank,
        fallbackCards: SPIN_BOTTLE_FALLBACK,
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
        targetPlayerId: chosenTarget,
        bottleAngle: Math.round(newAngle),
        spinCount: state.spinCount + 1,
        chosenKind: kind,
        currentCard: drawn.card,
        seenCardIds: drawn.seenCardIds,
        effectiveLevel: drawn.effectiveLevel,
        effectiveMode: drawn.effectiveMode,
        lowCardWarning: drawn.lowCardWarning ?? state.lowCardWarning,
        lastOutcome: `Bottle landed on ${chosenTarget}! (${kind.toUpperCase()})`,
      };
    }

    if (move.type === 'skip_accepted') {
      const target = state.targetPlayerId ?? state.players[state.spinnerIndex]!;
      const kind = state.chosenKind ?? 'truth';
      const drawn = drawNextQuestion({
        game: 'spin-the-bottle',
        playerIds: state.players,
        targetPlayerId: target,
        bank: state.bank,
        fallbackCards: SPIN_BOTTLE_FALLBACK,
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
        currentCard: drawn.card,
        seenCardIds: drawn.seenCardIds,
        effectiveLevel: drawn.effectiveLevel,
        effectiveMode: drawn.effectiveMode,
        lowCardWarning: drawn.lowCardWarning ?? state.lowCardWarning,
        lastOutcome: `${target} skipped and drew a replacement ${kind}.`,
      };
    }

    if (move.type === 'complete') {
      return finishTurn(state, 1, `${state.targetPlayerId ?? 'Player'} completed the spin (+1)!`);
    }
    return finishTurn(state, 0, `${state.targetPlayerId ?? 'Player'} passed (+0).`);
  },

  onTimeout(state: SpinBottleState, rng: Rng): SpinBottleState {
    if (state.done) return state;
    if (state.phase === 'spin') {
      return spinTheBottleGame.apply(
        state,
        state.players[state.spinnerIndex]!,
        { type: 'spin', kind: 'random' },
        rng
      );
    }
    return finishTurn(state, 0, `${state.targetPlayerId ?? 'Player'} timed out (+0).`);
  },

  view(state) {
    const activePlayerId =
      state.phase === 'perform'
        ? state.targetPlayerId
        : state.players[state.spinnerIndex] ?? null;
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;
    return {
      players: state.players,
      spinnerId: state.players[state.spinnerIndex] ?? null,
      targetPlayerId: state.targetPlayerId,
      activePlayerId,
      currentPlayerId: activePlayerId,
      bottleAngle: state.bottleAngle,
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

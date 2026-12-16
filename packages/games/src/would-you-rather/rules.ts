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

export type WyrChoice = 'A' | 'B';

export interface WouldYouRatherState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'vote' | 'reveal' | 'finished';
  currentCard: QuestionCard | null;
  optionA: string;
  optionB: string;
  choices: Record<string, WyrChoice>;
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

export type WouldYouRatherMove =
  | { type: 'choose'; choice: WyrChoice }
  | { type: 'next_round' }
  | { type: 'skip_accepted'; requesterId?: string };

export const WYR_FALLBACK = buildFallbackCards('would-you-rather', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Would you rather only speak in rhymes or only walk backwards?' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Would you rather have free flights for life or free gourmet meals for life?' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Would you rather read everyone’s surface thoughts or know every inside joke?' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Would you rather live without music for a year or live without movies for a year?' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Would you rather reveal your screen time stats daily or publish your search history once?' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Would you rather relive your most embarrassing day or lose your photos from last year?' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Would you rather confess to your crush over text or accidentally send it to the group chat?' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Would you rather date someone who never stops flirting or someone zero percent romantic?' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Would you rather bump into two exes at the same party or spend dinner with your partner’s ex?' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Would you rather read aloud your spiciest DM or let the group pick your dating bio?' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Would you rather wake up with a surprise tattoo chosen by this room or lose your phone all weekend?' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Would you rather truth-swap phones for 60 seconds or accept three blind dares in a row?' },
]);

export function parseBinaryOptions(text: string): { optionA: string; optionB: string } {
  const cleaned = text.replace(/^would you rather\s+/i, '').replace(/\?+$/, '').trim();
  const vsMatch = cleaned.split(/\s+vs\.?\s+|\s+or\s+/i);
  if (vsMatch.length >= 2) {
    const a = vsMatch[0]!.trim();
    const b = vsMatch.slice(1).join(' or ').trim();
    if (a && b) return { optionA: a, optionB: b };
  }
  return { optionA: 'Option A', optionB: 'Option B' };
}

function drawCard(state: WouldYouRatherState, rng: Rng): WouldYouRatherState {
  const drawn = drawNextQuestion({
    game: 'would-you-rather',
    playerIds: state.players,
    targetPlayerId: null,
    bank: state.bank,
    fallbackCards: WYR_FALLBACK,
    seenByUser: state.seenByUser,
    seenCardIds: state.seenCardIds,
    level: state.level,
    mode: state.effectiveMode,
    questionPlayers: state.questionPlayers,
    kind: 'prompt',
    rng,
  });
  const parsed = parseBinaryOptions(drawn.card.text);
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

function resolveWyr(state: WouldYouRatherState): WouldYouRatherState {
  const vals = state.players.map((p) => state.choices[p] ?? 'A');
  const countA = vals.filter((c) => c === 'A').length;
  const countB = vals.filter((c) => c === 'B').length;
  const nextScores = { ...state.scores };
  const unanimous = countA === state.players.length || countB === state.players.length;
  const winningChoice: WyrChoice | 'TIE' =
    countA > countB ? 'A' : countB > countA ? 'B' : 'TIE';

  for (const p of state.players) {
    const c = state.choices[p];
    if (winningChoice === 'TIE' || c === winningChoice) {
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

export const wouldYouRatherGame: Game<WouldYouRatherState, WouldYouRatherMove, QuestionSettingsInput> = {
  setup(players, settings, rng) {
    const cfg = resolveQuestionConfig('would-you-rather', players, settings, WYR_FALLBACK);
    const maxRounds = Math.min(20, Math.max(1, settings?.targetRounds ?? 10));
    return drawCard(
      {
        players: players.slice(),
        scores: Object.fromEntries(players.map((p) => [p, 0])),
        round: 1,
        maxRounds,
        phase: 'vote',
        currentCard: null,
        optionA: 'Option A',
        optionB: 'Option B',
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
      return state.phase === 'vote' ? null : 'Cannot skip after reveal';
    }
    if (!state.players.includes(player)) return 'Not a seated player';
    if (state.phase === 'vote') {
      if (move.type !== 'choose') return 'Pick Option A or B';
      if (move.choice !== 'A' && move.choice !== 'B') return 'Invalid choice';
      if (player in state.choices) return 'Already locked choice';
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
    if (move.type === 'choose') {
      const choices = { ...state.choices, [player]: move.choice };
      const allIn = state.players.every((p) => p in choices);
      return allIn ? resolveWyr({ ...state, choices }) : { ...state, choices };
    }
    return drawCard(
      { ...state, round: state.round + 1, phase: 'vote', choices: {} },
      rng
    );
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'vote') {
      const filled = { ...state.choices };
      for (const p of state.players) {
        if (!(p in filled)) filled[p] = rng.int(2) === 0 ? 'A' : 'B';
      }
      return resolveWyr({ ...state, choices: filled });
    }
    return wouldYouRatherGame.apply(state, state.players[0]!, { type: 'next_round' }, rng);
  },

  view(state, viewer) {
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;
    const isReveal = state.phase === 'reveal' || state.phase === 'finished';
    return {
      players: state.players,
      scores: state.scores,
      round: state.round,
      maxRounds: state.maxRounds,
      phase: state.phase,
      currentPlayerId: null,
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

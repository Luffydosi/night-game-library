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

export type HotTakeStance = 'agree' | 'spicy' | 'disagree';

export interface HotTakesState {
  players: string[];
  scores: Record<string, number>;
  championIndex: number;
  round: number;
  maxRounds: number;
  phase: 'vote' | 'reveal' | 'finished';
  currentCard: QuestionCard | null;
  votes: Record<string, HotTakeStance>;
  seenCardIds: string[];
  level: QuestionLevel | 'mixed';
  effectiveLevel: QuestionLevel | 'mixed';
  mode: QuestionMode;
  effectiveMode: QuestionMode;
  bank: QuestionCard[];
  seenByUser: Record<string, string[]>;
  questionPlayers: QuestionPlayer[];
  lowCardWarning: string | null;
  lastSummary: string | null;
  done: boolean;
}

export type HotTakesMove =
  | { type: 'vote'; stance: HotTakeStance }
  | { type: 'next_round' }
  | { type: 'skip_accepted'; requesterId?: string };

export const HOT_TAKES_FALLBACK = buildFallbackCards('hot-takes', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Pineapple belongs on pizza and anyone arguing against it lacks culinary range.' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Breakfast food tastes strictly better at 10 PM than at 8 AM.' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Voice notes over 30 seconds should require written permission first.' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Watching movies with subtitles on makes every film 2x better.' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Calling unannounced is only acceptable for deliveries or actual emergencies.' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Leaving someone on read is sometimes kinder than a forced small-talk reply.' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'First dates at coffee shops are glorified job interviews.' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Texting "we need to talk" without context should be illegal.' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Staying friends with an ex only works if at least one person still does not care.' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Splitting the bill down to exact pennies kills second-date energy.' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Truth serum at a party would expose half the room within ten minutes.' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Everyone has at least one group chat they only keep muted for the drama.' },
]);

function drawCard(state: HotTakesState, rng: Rng): HotTakesState {
  const drawn = drawNextQuestion({
    game: 'hot-takes',
    playerIds: state.players,
    targetPlayerId: null,
    bank: state.bank,
    fallbackCards: HOT_TAKES_FALLBACK,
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

function resolveHotTakes(state: HotTakesState): HotTakesState {
  const counts: Record<HotTakeStance, number> = { agree: 0, spicy: 0, disagree: 0 };
  for (const p of state.players) {
    const s = state.votes[p] ?? 'spicy';
    counts[s]++;
  }
  const topCount = Math.max(counts.agree, counts.spicy, counts.disagree);
  const topStances = (['agree', 'spicy', 'disagree'] as const).filter((k) => counts[k] === topCount);
  const nextScores = { ...state.scores };
  for (const p of state.players) {
    if (topStances.includes(state.votes[p] ?? 'spicy')) {
      nextScores[p] = (nextScores[p] ?? 0) + 1;
    }
  }
  const champ = state.players[state.championIndex]!;
  if (counts.agree > 0 && counts.disagree > 0) {
    // Sparks split debate bonus for Champion
    nextScores[champ] = (nextScores[champ] ?? 0) + 1;
  }
  const done = state.round >= state.maxRounds;
  return {
    ...state,
    scores: nextScores,
    phase: done ? 'finished' : 'reveal',
    lastSummary: `Agree ${counts.agree} / Spicy ${counts.spicy} / Disagree ${counts.disagree}`,
    done,
  };
}

export const hotTakesGame: Game<HotTakesState, HotTakesMove, QuestionSettingsInput> = {
  setup(players, settings, rng) {
    const cfg = resolveQuestionConfig('hot-takes', players, settings, HOT_TAKES_FALLBACK);
    const maxRounds = Math.min(16, Math.max(1, settings?.targetRounds ?? 8));
    return drawCard(
      {
        players: players.slice(),
        scores: Object.fromEntries(players.map((p) => [p, 0])),
        championIndex: 0,
        round: 1,
        maxRounds,
        phase: 'vote',
        currentCard: null,
        votes: {},
        seenCardIds: cfg.seenCardIds,
        level: cfg.level,
        effectiveLevel: cfg.effectiveLevel,
        mode: cfg.mode,
        effectiveMode: cfg.effectiveMode,
        bank: cfg.bank,
        seenByUser: cfg.seenByUser,
        questionPlayers: cfg.questionPlayers,
        lowCardWarning: null,
        lastSummary: null,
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
      if (move.type !== 'vote') return 'Submit your stance';
      if (move.stance !== 'agree' && move.stance !== 'spicy' && move.stance !== 'disagree') {
        return 'Invalid stance';
      }
      if (player in state.votes) return 'Already voted';
      return null;
    }
    if (state.phase === 'reveal') {
      return move.type === 'next_round' ? null : 'Advance to next hot take';
    }
    return 'Invalid phase';
  },

  apply(state, player, move, rng) {
    if (move.type === 'skip_accepted') {
      return drawCard({ ...state, votes: {} }, rng);
    }
    if (move.type === 'vote') {
      const votes = { ...state.votes, [player]: move.stance };
      const allIn = state.players.every((p) => p in votes);
      return allIn ? resolveHotTakes({ ...state, votes }) : { ...state, votes };
    }
    return drawCard(
      {
        ...state,
        round: state.round + 1,
        championIndex: (state.championIndex + 1) % state.players.length,
        phase: 'vote',
        votes: {},
        lastSummary: null,
      },
      rng
    );
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'vote') {
      const stances: HotTakeStance[] = ['agree', 'spicy', 'disagree'];
      const filled = { ...state.votes };
      for (const p of state.players) {
        if (!(p in filled)) filled[p] = stances[rng.int(3)]!;
      }
      return resolveHotTakes({ ...state, votes: filled });
    }
    return hotTakesGame.apply(state, state.players[0]!, { type: 'next_round' }, rng);
  },

  view(state, viewer) {
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;
    const isReveal = state.phase === 'reveal' || state.phase === 'finished';
    return {
      players: state.players,
      scores: state.scores,
      championId: state.players[state.championIndex] ?? null,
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
      ownVote: viewer in state.votes ? state.votes[viewer] : null,
      votedPlayers: Object.keys(state.votes),
      votes: isReveal ? state.votes : null,
      lastSummary: isReveal ? state.lastSummary : null,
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

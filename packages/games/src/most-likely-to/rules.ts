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

export interface MostLikelyToState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'vote' | 'reveal' | 'finished';
  currentCard: QuestionCard | null;
  votes: Record<string, string>;
  roundWinners: string[];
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

export type MostLikelyToMove =
  | { type: 'vote'; targetId: string }
  | { type: 'next_round' }
  | { type: 'skip_accepted'; requesterId?: string };

export const MOST_LIKELY_TO_FALLBACK = buildFallbackCards('most-likely-to', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Who is most likely to fall asleep during their own birthday party?' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Who is most likely to adopt five stray dogs on a weekend walk?' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Who is most likely to accidentally reply-all to the entire office?' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Who is most likely to get lost in their own neighborhood?' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Who is most likely to ghost a group chat for three weeks and return with a meme?' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Who is most likely to survive longest on a deserted island out of pure stubbornness?' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Who is most likely to kiss someone just to win a dare?' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Who is most likely to catch feelings from a casual situationship?' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Who is most likely to call their ex at 3 AM and blame bad reception?' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Who is most likely to sneak out of a terrible date through the bathroom window?' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Who is most likely to get recognized by the bouncer at three different clubs in one night?' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Who is most likely to end up in a gossip story nobody believes is real?' },
]);

function drawCard(state: MostLikelyToState, rng: Rng): MostLikelyToState {
  const drawn = drawNextQuestion({
    game: 'most-likely-to',
    playerIds: state.players,
    targetPlayerId: null,
    bank: state.bank,
    fallbackCards: MOST_LIKELY_TO_FALLBACK,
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

function resolveVotes(state: MostLikelyToState): MostLikelyToState {
  const counts: Record<string, number> = Object.fromEntries(state.players.map((p) => [p, 0]));
  for (const target of Object.values(state.votes)) {
    if (target in counts) counts[target] = (counts[target] ?? 0) + 1;
  }
  const maxVotes = Math.max(0, ...Object.values(counts));
  const winners = maxVotes > 0 ? state.players.filter((p) => counts[p] === maxVotes) : [];
  const nextScores = { ...state.scores };
  for (const w of winners) {
    nextScores[w] = (nextScores[w] ?? 0) + 1;
  }
  const done = state.round >= state.maxRounds;
  return {
    ...state,
    scores: nextScores,
    roundWinners: winners,
    phase: done ? 'finished' : 'reveal',
    done,
  };
}

export const mostLikelyToGame: Game<MostLikelyToState, MostLikelyToMove, QuestionSettingsInput> = {
  setup(players, settings, rng) {
    const cfg = resolveQuestionConfig('most-likely-to', players, settings, MOST_LIKELY_TO_FALLBACK);
    const maxRounds = Math.min(20, Math.max(1, settings?.targetRounds ?? 10));
    return drawCard(
      {
        players: players.slice(),
        scores: Object.fromEntries(players.map((p) => [p, 0])),
        round: 1,
        maxRounds,
        phase: 'vote',
        currentCard: null,
        votes: {},
        roundWinners: [],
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
      return state.phase === 'vote' ? null : 'Can only skip while voting';
    }
    if (!state.players.includes(player)) return 'Not a seated player';
    if (state.phase === 'vote') {
      if (move.type !== 'vote') return 'Vote for a player';
      if (!state.players.includes(move.targetId)) return 'Invalid vote target';
      if (player in state.votes) return 'Already voted';
      return null;
    }
    if (state.phase === 'reveal') {
      return move.type === 'next_round' ? null : 'Advance to next round';
    }
    return 'Invalid phase';
  },

  apply(state, player, move, rng) {
    if (move.type === 'skip_accepted') {
      return drawCard({ ...state, votes: {} }, rng);
    }
    if (move.type === 'vote') {
      const votes = { ...state.votes, [player]: move.targetId };
      const allVoted = state.players.every((p) => p in votes);
      return allVoted ? resolveVotes({ ...state, votes }) : { ...state, votes };
    }
    return drawCard(
      {
        ...state,
        round: state.round + 1,
        phase: 'vote',
        votes: {},
        roundWinners: [],
      },
      rng
    );
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'vote') {
      const filled = { ...state.votes };
      for (const p of state.players) {
        if (!(p in filled)) filled[p] = state.players[rng.int(state.players.length)]!;
      }
      return resolveVotes({ ...state, votes: filled });
    }
    return mostLikelyToGame.apply(state, state.players[0]!, { type: 'next_round' }, rng);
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
      ownVote: viewer in state.votes ? state.votes[viewer] : null,
      votedPlayers: Object.keys(state.votes),
      votes: isReveal ? state.votes : null,
      roundWinners: isReveal ? state.roundWinners : [],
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

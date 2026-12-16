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

export interface MemoryAlbumEntry {
  round: number;
  prompt: string;
  memories: Record<string, string>;
}

export interface MemoryLaneState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'share' | 'reveal' | 'finished';
  currentCard: QuestionCard | null;
  submissions: Record<string, string>;
  album: MemoryAlbumEntry[];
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

export type MemoryLaneMove =
  | { type: 'share_memory'; text: string }
  | { type: 'next_memory' }
  | { type: 'skip_accepted'; requesterId?: string };

export const MEMORY_LANE_FALLBACK = buildFallbackCards('memory-lane', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'What trip or random hangout together still makes you laugh out loud?' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Describe your favorite meal you shared with friends or family.' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'What chaotic plan turned into one of your best memories ever?' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Which inside joke from this group refuses to die?' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'When did someone in this group quietly have your back when you needed it most?' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'What milestone memory are you proudest to look back on?' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'What late-night detour ended way better than the original plan?' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Recall a story from college or a night out that still feels unreal.' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Share the unedited directors-cut memory of your wildest spontaneous weekend.' },
]);

function drawPrompt(state: MemoryLaneState, rng: Rng): MemoryLaneState {
  const drawn = drawNextQuestion({
    game: 'memory-lane',
    playerIds: state.players,
    targetPlayerId: null,
    bank: state.bank,
    fallbackCards: MEMORY_LANE_FALLBACK,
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

function revealRound(state: MemoryLaneState): MemoryLaneState {
  const entry: MemoryAlbumEntry = {
    round: state.round,
    prompt: state.currentCard?.text ?? '',
    memories: { ...state.submissions },
  };
  const nextScores = { ...state.scores };
  for (const p of state.players) {
    nextScores[p] = (nextScores[p] ?? 0) + 1;
  }
  const done = state.round >= state.maxRounds;
  return {
    ...state,
    scores: nextScores,
    album: [...state.album, entry],
    phase: done ? 'finished' : 'reveal',
    done,
  };
}

export const memoryLaneGame: Game<MemoryLaneState, MemoryLaneMove, QuestionSettingsInput> = {
  setup(players, settings, rng) {
    const cfg = resolveQuestionConfig('memory-lane', players, settings, MEMORY_LANE_FALLBACK);
    const maxRounds = Math.min(8, Math.max(1, settings?.targetRounds ?? 4));
    return drawPrompt(
      {
        players: players.slice(),
        scores: Object.fromEntries(players.map((p) => [p, 0])),
        round: 1,
        maxRounds,
        phase: 'share',
        currentCard: null,
        submissions: {},
        album: [],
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
      return state.phase === 'share' ? null : 'Cannot skip after reveal';
    }
    if (!state.players.includes(player)) return 'Not a seated player';
    if (state.phase === 'share') {
      if (move.type !== 'share_memory') return 'Share a memory';
      if (!move.text || move.text.trim().length === 0) return 'Memory cannot be empty';
      if (player in state.submissions) return 'Already shared for this prompt';
      return null;
    }
    if (state.phase === 'reveal') {
      return move.type === 'next_memory' ? null : 'Advance to next memory';
    }
    return 'Invalid phase';
  },

  apply(state, player, move, rng) {
    if (move.type === 'skip_accepted') {
      return drawPrompt({ ...state, submissions: {} }, rng);
    }
    if (move.type === 'share_memory') {
      const submissions = { ...state.submissions, [player]: move.text.trim().slice(0, 220) };
      const allIn = state.players.every((p) => p in submissions);
      return allIn ? revealRound({ ...state, submissions }) : { ...state, submissions };
    }
    return drawPrompt(
      {
        ...state,
        round: state.round + 1,
        phase: 'share',
        submissions: {},
      },
      rng
    );
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'share') {
      const filled = { ...state.submissions };
      for (const p of state.players) {
        if (!(p in filled)) filled[p] = 'Still laughing about that late-night snack run!';
      }
      return revealRound({ ...state, submissions: filled });
    }
    return memoryLaneGame.apply(state, state.players[0]!, { type: 'next_memory' }, rng);
  },

  view(state, viewer) {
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
      ownSubmission: viewer in state.submissions ? state.submissions[viewer] : null,
      submittedPlayers: Object.keys(state.submissions),
      submissions: isReveal ? state.submissions : null,
      album: state.album,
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

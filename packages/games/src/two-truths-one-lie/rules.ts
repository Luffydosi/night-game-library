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

export interface TwoTruthsState {
  players: string[];
  scores: Record<string, number>;
  speakerIndex: number;
  round: number;
  maxRounds: number;
  phase: 'compose' | 'vote' | 'reveal' | 'finished';
  currentCard: QuestionCard | null;
  statements: [string, string, string] | null;
  lieIndex: 0 | 1 | 2 | null;
  votes: Record<string, 0 | 1 | 2>;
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

export type TwoTruthsMove =
  | { type: 'submit_trio'; statements: [string, string, string]; lieIndex: 0 | 1 | 2 }
  | { type: 'vote_lie'; index: 0 | 1 | 2 }
  | { type: 'next_round' }
  | { type: 'skip_accepted'; requesterId?: string };

export const TWO_TRUTHS_FALLBACK = buildFallbackCards('two-truths-one-lie', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Theme: Weird childhood skills, pets, or funny injuries.' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Theme: Travel surprises, weird foods, or lucky breaks.' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Theme: Celebrity encounters, secret talents, or midnight habits.' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Theme: Embarrassing stage moments or school rules broken.' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Theme: Deep secrets nobody in this room would suspect.' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Theme: Big risks you actually pulled off cleanly.' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Theme: Wildest night out, awkward dates, or spicy DMs.' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Theme: Sneaky rule-breaking or unexpected crushes.' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Theme: Unbelievable hookups, near-misses, or fake excuses.' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Theme: Late-night dares or risky confessions.' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Theme: Craziest party story that sounds 100% made up.' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Theme: Most chaotic weekend plot twist.' },
]);

function drawCard(state: TwoTruthsState, rng: Rng): TwoTruthsState {
  const speaker = state.players[state.speakerIndex]!;
  const drawn = drawNextQuestion({
    game: 'two-truths-one-lie',
    playerIds: state.players,
    targetPlayerId: speaker,
    bank: state.bank,
    fallbackCards: TWO_TRUTHS_FALLBACK,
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

function resolveVotes(state: TwoTruthsState): TwoTruthsState {
  const speaker = state.players[state.speakerIndex]!;
  const nextScores = { ...state.scores };
  let fooled = 0;
  for (const p of state.players) {
    if (p === speaker) continue;
    if (state.votes[p] === state.lieIndex) {
      nextScores[p] = (nextScores[p] ?? 0) + 2;
    } else {
      fooled++;
    }
  }
  nextScores[speaker] = (nextScores[speaker] ?? 0) + fooled;
  const done = state.round >= state.maxRounds;
  return {
    ...state,
    scores: nextScores,
    phase: done ? 'finished' : 'reveal',
    done,
  };
}

export const twoTruthsOneLieGame: Game<TwoTruthsState, TwoTruthsMove, QuestionSettingsInput> = {
  setup(players, settings, rng) {
    const cfg = resolveQuestionConfig('two-truths-one-lie', players, settings, TWO_TRUTHS_FALLBACK);
    const defaultRounds = players.length <= 3 ? players.length * 2 : players.length;
    const maxRounds = Math.min(10, Math.max(1, settings?.targetRounds ?? defaultRounds));
    return drawCard(
      {
        players: players.slice(),
        scores: Object.fromEntries(players.map((p) => [p, 0])),
        speakerIndex: 0,
        round: 1,
        maxRounds,
        phase: 'compose',
        currentCard: null,
        statements: null,
        lieIndex: null,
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
        done: false,
      },
      rng
    );
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (move.type === 'skip_accepted') {
      return state.phase === 'compose' ? null : 'Can only skip before submitting';
    }
    const speaker = state.players[state.speakerIndex];
    if (state.phase === 'compose') {
      if (player !== speaker) return 'Wait for Storyteller to write 2 truths & 1 lie';
      if (move.type !== 'submit_trio') return 'Submit 3 statements and pick the lie';
      if (!Array.isArray(move.statements) || move.statements.length !== 3) return 'Need 3 statements';
      if (move.statements.some((s) => typeof s !== 'string' || s.trim().length === 0)) {
        return 'All 3 statements must be filled';
      }
      if (move.lieIndex !== 0 && move.lieIndex !== 1 && move.lieIndex !== 2) {
        return 'Invalid lie index';
      }
      return null;
    }
    if (state.phase === 'vote') {
      if (player === speaker) return 'Storyteller waits while others hunt the lie';
      if (!state.players.includes(player)) return 'Not a seated player';
      if (move.type !== 'vote_lie') return 'Vote for the lie';
      if (move.index !== 0 && move.index !== 1 && move.index !== 2) return 'Invalid index';
      if (player in state.votes) return 'Already voted';
      return null;
    }
    if (state.phase === 'reveal') {
      return move.type === 'next_round' ? null : 'Advance to next storyteller';
    }
    return 'Invalid phase';
  },

  apply(state, player, move, rng) {
    if (move.type === 'skip_accepted') {
      return drawCard({ ...state, statements: null, lieIndex: null, votes: {} }, rng);
    }
    if (move.type === 'submit_trio') {
      const cleaned: [string, string, string] = [
        move.statements[0].trim().slice(0, 140),
        move.statements[1].trim().slice(0, 140),
        move.statements[2].trim().slice(0, 140),
      ];
      return {
        ...state,
        statements: cleaned,
        lieIndex: move.lieIndex,
        phase: 'vote',
      };
    }
    if (move.type === 'vote_lie') {
      const votes = { ...state.votes, [player]: move.index };
      const speaker = state.players[state.speakerIndex];
      const allVoted = state.players.every((p) => p === speaker || p in votes);
      return allVoted ? resolveVotes({ ...state, votes }) : { ...state, votes };
    }
    return drawCard(
      {
        ...state,
        round: state.round + 1,
        speakerIndex: (state.speakerIndex + 1) % state.players.length,
        phase: 'compose',
        statements: null,
        lieIndex: null,
        votes: {},
      },
      rng
    );
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const speaker = state.players[state.speakerIndex]!;
    if (state.phase === 'compose') {
      return twoTruthsOneLieGame.apply(
        state,
        speaker,
        {
          type: 'submit_trio',
          statements: [
            'I once slept through three alarms before a flight.',
            'I can juggle four tennis balls.',
            'I learned to swim on a riverboat.',
          ],
          lieIndex: rng.int(3) as 0 | 1 | 2,
        },
        rng
      );
    }
    if (state.phase === 'vote') {
      const filled = { ...state.votes };
      for (const p of state.players) {
        if (p !== speaker && !(p in filled)) filled[p] = rng.int(3) as 0 | 1 | 2;
      }
      return resolveVotes({ ...state, votes: filled });
    }
    return twoTruthsOneLieGame.apply(state, speaker, { type: 'next_round' }, rng);
  },

  view(state, viewer) {
    const speakerId = state.players[state.speakerIndex] ?? null;
    const isReveal = state.phase === 'reveal' || state.phase === 'finished';
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;
    return {
      players: state.players,
      scores: state.scores,
      speakerId,
      activePlayerId: state.phase === 'compose' ? speakerId : null,
      currentPlayerId: state.phase === 'compose' ? speakerId : null,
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
      statements: state.statements,
      lieIndex: viewer === speakerId || isReveal ? state.lieIndex : null,
      ownVote: viewer in state.votes ? state.votes[viewer] : null,
      votedPlayers: Object.keys(state.votes),
      votes: isReveal ? state.votes : null,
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

import type {
  DrawStroke,
  Game,
  Rng,
  StrokePoint,
  TelephoneBookState,
  TelephoneChain,
  TelephoneEntry,
  TelephoneStepKind,
} from '@ngl/engines';
import {
  advanceTelephoneRound,
  clampNormalizedCoord,
  createTelephoneBook,
  getAssignedChainOwner,
  isTelephoneRoundComplete,
  submitTelephoneEntry,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const GARTIC_STARTER_PROMPTS: readonly string[] = [
  'A raccoon DJ spinning vinyl at a rooftop party',
  'An octopus trying to put on a turtleneck sweater',
  'A sleepy cat driving a monster truck',
  'Two penguins arguing over the last slice of pizza',
  'A wizard accidentally summoning a giant rubber duck',
  'A shark riding a unicycle on a tightrope',
  'A pigeon wearing sunglasses stealing French fries',
  'An astronaut grilling burgers on the Moon',
  'A dragon terrified of a tiny birthday candle',
  'A giraffe trying to hide behind a lamppost',
  'A knight jousting on a grocery shopping cart',
  'A dinosaur struggling to take a group selfie',
  'A frog conducting a symphony orchestra',
  'A llama relaxing in a bubble bath',
  'A robot walking five hyperactive dogs at once',
  'A ghost who is terrible at hide and seek',
  'A snail winning a Formula 1 race',
  'A bear trying to squeeze into a tiny kayak',
  'A squirrel guarding a mountain of acorns like a dragon',
  'A flamingo doing yoga on a surfboard',
];

export const GARTIC_FALLBACK_GUESSES: readonly string[] = [
  'A mystery doodle in space',
  'Chaos on a Monday morning',
  'An abstract masterpiece',
  'A very suspicious potato',
  'Unexpected party animal',
];

export const GARTIC_FALLBACK_STROKES: readonly DrawStrokeInput[] = [
  {
    color: '#38bdf8',
    width: 4,
    points: [
      { x: 0.35, y: 0.25 },
      { x: 0.65, y: 0.25 },
      { x: 0.68, y: 0.72 },
      { x: 0.32, y: 0.72 },
      { x: 0.35, y: 0.25 },
    ],
  },
  {
    color: '#f59e0b',
    width: 4,
    points: [
      { x: 0.42, y: 0.56 },
      { x: 0.5, y: 0.63 },
      { x: 0.58, y: 0.56 },
    ],
  },
];

export interface DrawStrokeInput {
  color?: string;
  width?: number;
  points: readonly StrokePoint[];
}

export type GarticPhonePhase = 'playing' | 'showcase' | 'finished';

export interface GarticPhoneState {
  players: string[];
  book: TelephoneBookState;
  phase: GarticPhonePhase;
  showcaseChainIdx: number;
  showcaseEntryIdx: number;
  votes: Record<string, string>;
  scores: Record<string, number>;
  starterSuggestions: Record<string, string>;
  done: boolean;
}

export type GarticPhoneMove =
  | { type: 'submit_prompt'; text: string }
  | { type: 'submit_drawing'; strokes: DrawStrokeInput[] }
  | { type: 'submit_guess'; text: string }
  | { type: 'next_showcase' }
  | { type: 'vote_favorite'; chainOwner: string }
  | { type: 'finish_showcase' };

export interface GarticAssignedTask {
  round: number;
  stepKind: TelephoneStepKind;
  chainOwner: string;
  submitted: boolean;
  previousEntry: TelephoneEntry | null;
}

export interface GarticPhoneViewData {
  players: string[];
  round: number;
  totalRounds: number;
  phase: GarticPhonePhase;
  currentPlayer: null;
  submittedPlayers: string[];
  myStarterSuggestion: string | null;
  myAssignedTask: GarticAssignedTask | null;
  chains: Readonly<Record<string, TelephoneChain>> | null;
  showcaseChainIdx: number;
  showcaseEntryIdx: number;
  votes: Record<string, string>;
  myVote: string | null;
  scores: Record<string, number>;
  done: boolean;
}

const MAX_TEXT_LENGTH = 140;
const MAX_STROKES = 80;
const MAX_POINTS_PER_STROKE = 500;
const DEFAULT_STROKE_COLOR = '#f8fafc';
const DEFAULT_STROKE_WIDTH = 4;

export function getGarticStepKind(round: number): TelephoneStepKind {
  if (round <= 0) return 'prompt';
  return round % 2 === 1 ? 'drawing' : 'guess';
}

function hasSubmittedRound(book: TelephoneBookState, player: string): boolean {
  const ownerId = getAssignedChainOwner(book, player);
  const chain = book.chains[ownerId];
  if (!chain) return false;
  return chain.entries.some((e) => e.round === book.round);
}

function validateStrokes(strokes: unknown): string | null {
  if (!Array.isArray(strokes) || strokes.length === 0) {
    return 'Drawing must contain at least one stroke';
  }
  if (strokes.length > MAX_STROKES) {
    return `Drawing cannot exceed ${MAX_STROKES} strokes`;
  }
  for (let i = 0; i < strokes.length; i++) {
    const s = strokes[i] as DrawStrokeInput | null | undefined;
    if (!s || typeof s !== 'object') {
      return `Stroke ${i + 1} is invalid`;
    }
    if (s.color !== undefined && (typeof s.color !== 'string' || s.color.trim().length === 0 || s.color.trim().length > 32)) {
      return `Stroke ${i + 1} has invalid color`;
    }
    if (
      s.width !== undefined &&
      (typeof s.width !== 'number' || !Number.isFinite(s.width) || s.width <= 0 || s.width > 32)
    ) {
      return `Stroke ${i + 1} has invalid width`;
    }
    if (!Array.isArray(s.points) || s.points.length === 0) {
      return `Stroke ${i + 1} must contain at least 1 point`;
    }
    if (s.points.length > MAX_POINTS_PER_STROKE) {
      return `Stroke ${i + 1} exceeds ${MAX_POINTS_PER_STROKE} points`;
    }
    for (let j = 0; j < s.points.length; j++) {
      const pt = s.points[j];
      if (!pt || typeof pt.x !== 'number' || typeof pt.y !== 'number' || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
        return `Stroke ${i + 1} contains non-finite coordinates`;
      }
    }
  }
  return null;
}

function normalizeStrokes(
  strokes: readonly DrawStrokeInput[],
  round: number,
  playerId: string
): DrawStroke[] {
  return strokes.map((s, idx) => ({
    id: `r${round}-${playerId}-${idx + 1}`,
    playerId,
    color: s.color?.trim() || DEFAULT_STROKE_COLOR,
    width: s.width !== undefined ? Math.max(1, Math.min(24, s.width)) : DEFAULT_STROKE_WIDTH,
    points: s.points.map((pt) => ({
      x: clampNormalizedCoord(pt.x),
      y: clampNormalizedCoord(pt.y),
    })),
  }));
}

function advanceRoundIfComplete(state: GarticPhoneState, nextBook: TelephoneBookState): GarticPhoneState {
  if (!isTelephoneRoundComplete(nextBook)) {
    return {
      ...state,
      book: nextBook,
    };
  }
  const advanced = advanceTelephoneRound(nextBook);
  if (advanced.round >= advanced.totalRounds) {
    return {
      ...state,
      book: advanced,
      phase: 'showcase',
      showcaseChainIdx: 0,
      showcaseEntryIdx: 0,
    };
  }
  return {
    ...state,
    book: advanced,
  };
}

function stepShowcase(state: GarticPhoneState): GarticPhoneState {
  const chainOwner = state.players[state.showcaseChainIdx];
  const chain = chainOwner ? state.book.chains[chainOwner] : undefined;
  const entryCount = chain ? chain.entries.length : 0;

  if (state.showcaseEntryIdx + 1 < entryCount) {
    return {
      ...state,
      showcaseEntryIdx: state.showcaseEntryIdx + 1,
    };
  }
  if (state.showcaseChainIdx + 1 < state.players.length) {
    return {
      ...state,
      showcaseChainIdx: state.showcaseChainIdx + 1,
      showcaseEntryIdx: 0,
    };
  }
  return {
    ...state,
    phase: 'finished',
    done: true,
  };
}

export const garticPhoneGame: Game<GarticPhoneState, GarticPhoneMove, Record<string, never>> = {
  setup(players, _settings, rng) {
    if (players.length < 2 || players.length > 5) {
      throw new RangeError('Gartic Phone supports 2 to 5 players');
    }
    const shuffledPrompts = rng.shuffle(GARTIC_STARTER_PROMPTS);
    const starterSuggestions: Record<string, string> = {};
    for (let i = 0; i < players.length; i++) {
      starterSuggestions[players[i]!] = shuffledPrompts[i % shuffledPrompts.length]!;
    }
    return {
      players: players.slice(),
      book: createTelephoneBook(players),
      phase: 'playing',
      showcaseChainIdx: 0,
      showcaseEntryIdx: 0,
      votes: {},
      scores: Object.fromEntries(players.map((p) => [p, 0])),
      starterSuggestions,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') {
      return 'Match is already finished';
    }
    if (!state.players.includes(player)) {
      return 'Not a seated player';
    }

    if (state.phase === 'playing') {
      if (state.book.round >= state.book.totalRounds) {
        return 'All rounds are already complete';
      }
      if (hasSubmittedRound(state.book, player)) {
        return 'You have already submitted for this round';
      }
      const stepKind = getGarticStepKind(state.book.round);
      if (stepKind === 'prompt') {
        if (move.type !== 'submit_prompt') {
          return 'Round 0 requires submitting a prompt';
        }
        const text = typeof move.text === 'string' ? move.text.trim() : '';
        if (!text) return 'Prompt cannot be empty';
        if (text.length > MAX_TEXT_LENGTH) return `Prompt must be at most ${MAX_TEXT_LENGTH} characters`;
        return null;
      }
      if (stepKind === 'drawing') {
        if (move.type !== 'submit_drawing') {
          return 'This step requires submitting a drawing';
        }
        return validateStrokes(move.strokes);
      }
      if (move.type !== 'submit_guess') {
        return 'This step requires submitting a caption guess';
      }
      const text = typeof move.text === 'string' ? move.text.trim() : '';
      if (!text) return 'Guess cannot be empty';
      if (text.length > MAX_TEXT_LENGTH) return `Guess must be at most ${MAX_TEXT_LENGTH} characters`;
      return null;
    }

    if (state.phase === 'showcase') {
      if (move.type === 'next_showcase' || move.type === 'finish_showcase') {
        return null;
      }
      if (move.type === 'vote_favorite') {
        if (!state.players.includes(move.chainOwner)) {
          return 'Unknown album chain owner';
        }
        if (state.votes[player] !== undefined) {
          return 'You have already voted for a favorite chain';
        }
        return null;
      }
      return 'Invalid move during showcase';
    }

    return 'Invalid phase';
  },

  apply(state, player, move) {
    if (state.phase === 'playing') {
      let nextBook = state.book;
      if (move.type === 'submit_prompt') {
        nextBook = submitTelephoneEntry(state.book, player, {
          kind: 'prompt',
          text: move.text.trim().slice(0, MAX_TEXT_LENGTH),
        });
      } else if (move.type === 'submit_drawing') {
        nextBook = submitTelephoneEntry(state.book, player, {
          kind: 'drawing',
          strokes: normalizeStrokes(move.strokes, state.book.round, player),
        });
      } else if (move.type === 'submit_guess') {
        nextBook = submitTelephoneEntry(state.book, player, {
          kind: 'guess',
          text: move.text.trim().slice(0, MAX_TEXT_LENGTH),
        });
      }
      return advanceRoundIfComplete(state, nextBook);
    }

    if (state.phase === 'showcase') {
      if (move.type === 'next_showcase') {
        return stepShowcase(state);
      }
      if (move.type === 'finish_showcase') {
        return {
          ...state,
          phase: 'finished',
          done: true,
        };
      }
      if (move.type === 'vote_favorite') {
        const nextVotes = { ...state.votes, [player]: move.chainOwner };
        const nextScores = {
          ...state.scores,
          [move.chainOwner]: (state.scores[move.chainOwner] ?? 0) + 1,
        };
        const allVoted = Object.keys(nextVotes).length >= state.players.length;
        return {
          ...state,
          votes: nextVotes,
          scores: nextScores,
          phase: allVoted ? 'finished' : 'showcase',
          done: allVoted,
        };
      }
    }

    return state;
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') {
      return state;
    }
    if (state.phase === 'playing') {
      const stepKind = getGarticStepKind(state.book.round);
      let nextBook = state.book;
      for (const p of state.players) {
        if (hasSubmittedRound(nextBook, p)) continue;
        if (stepKind === 'prompt') {
          const text = state.starterSuggestions[p] ?? rng.pick(GARTIC_STARTER_PROMPTS);
          nextBook = submitTelephoneEntry(nextBook, p, { kind: 'prompt', text });
        } else if (stepKind === 'drawing') {
          nextBook = submitTelephoneEntry(nextBook, p, {
            kind: 'drawing',
            strokes: normalizeStrokes(GARTIC_FALLBACK_STROKES, nextBook.round, p),
          });
        } else {
          nextBook = submitTelephoneEntry(nextBook, p, {
            kind: 'guess',
            text: rng.pick(GARTIC_FALLBACK_GUESSES),
          });
        }
      }
      return advanceRoundIfComplete(state, nextBook);
    }
    return stepShowcase(state);
  },

  view(state, viewer): GarticPhoneViewData {
    const isReveal = state.phase === 'showcase' || state.done;
    const isPlayer = state.players.includes(viewer);

    let myAssignedTask: GarticAssignedTask | null = null;
    if (state.phase === 'playing' && isPlayer && state.book.round < state.book.totalRounds) {
      const chainOwner = getAssignedChainOwner(state.book, viewer);
      const chain = state.book.chains[chainOwner];
      const submitted = hasSubmittedRound(state.book, viewer);
      const previousEntry =
        state.book.round > 0 && chain
          ? chain.entries.find((e) => e.round === state.book.round - 1) ?? null
          : null;

      myAssignedTask = {
        round: state.book.round,
        stepKind: getGarticStepKind(state.book.round),
        chainOwner,
        submitted,
        previousEntry,
      };
    }

    const submittedPlayers =
      state.phase === 'playing' && state.book.round < state.book.totalRounds
        ? state.players.filter((p) => hasSubmittedRound(state.book, p))
        : state.players.slice();

    return {
      players: state.players,
      round: state.book.round,
      totalRounds: state.book.totalRounds,
      phase: state.phase,
      currentPlayer: null,
      submittedPlayers,
      myStarterSuggestion:
        state.phase === 'playing' && state.book.round === 0 && isPlayer
          ? state.starterSuggestions[viewer] ?? GARTIC_STARTER_PROMPTS[0]!
          : null,
      myAssignedTask,
      chains: isReveal ? state.book.chains : null,
      showcaseChainIdx: state.showcaseChainIdx,
      showcaseEntryIdx: state.showcaseEntryIdx,
      votes: isReveal ? state.votes : {},
      myVote: state.votes[viewer] ?? null,
      scores: state.scores,
      done: state.done,
    };
  },

  result(state) {
    if (!state.done) return null;
    const hasVotes = Object.keys(state.votes).length > 0;
    return buildScoreResult(state.players, state.scores, {
      rankOrder: 'desc',
      ...(hasVotes ? {} : { nonCompetitive: true }),
    });
  },
};

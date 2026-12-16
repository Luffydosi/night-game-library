import {
  addStroke,
  canAddStroke,
  clearStrokes,
  createDrawState,
  isFuzzyGuessMatch,
  levenshteinDistance,
  normalizeGuess,
  undoLastStroke,
  type DrawCanvasState,
  type DrawStroke,
  type Game,
  type Rng,
  type StrokePoint,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const SKRIBBL_WORDS: readonly string[] = [
  'airplane',
  'anchor',
  'apple',
  'astronaut',
  'avocado',
  'backpack',
  'balloon',
  'banana',
  'baseball',
  'basketball',
  'bathtub',
  'beach',
  'bicycle',
  'binoculars',
  'birdhouse',
  'birthday',
  'boat',
  'book',
  'boomerang',
  'bridge',
  'broom',
  'butterfly',
  'cactus',
  'camera',
  'campfire',
  'candle',
  'castle',
  'cat',
  'caterpillar',
  'chair',
  'cheese',
  'cherry',
  'clock',
  'cloud',
  'compass',
  'cookie',
  'cowboy',
  'crab',
  'crown',
  'cupcake',
  'diamond',
  'dinosaur',
  'dolphin',
  'donut',
  'dragon',
  'drum',
  'duck',
  'elephant',
  'envelope',
  'feather',
  'fireworks',
  'fishbowl',
  'flamingo',
  'flower',
  'football',
  'frog',
  'ghost',
  'giraffe',
  'glasses',
  'globe',
  'guitar',
  'hamburger',
  'hammer',
  'helicopter',
  'helmet',
  'hourglass',
  'house',
  'iceberg',
  'igloo',
  'island',
  'jellyfish',
  'kangaroo',
  'key',
  'kite',
  'ladder',
  'lantern',
  'lemon',
  'lighthouse',
  'lightning',
  'lion',
  'lollipop',
  'magnet',
  'mailbox',
  'microphone',
  'monkey',
  'moon',
  'mountain',
  'mushroom',
  'octopus',
  'owl',
  'paintbrush',
  'palm',
  'pancake',
  'parachute',
  'penguin',
  'piano',
  'pineapple',
  'pizza',
  'planet',
  'popcorn',
  'pyramid',
  'rainbow',
  'robot',
  'rocket',
  'sailboat',
  'sandwich',
  'scissors',
  'skateboard',
  'snowman',
  'spaceship',
  'spider',
  'starfish',
  'strawberry',
  'submarine',
  'sunflower',
  'sunglasses',
  'sword',
  'telescope',
  'tent',
  'toaster',
  'toothbrush',
  'tornado',
  'train',
  'treasure',
  'treehouse',
  'trophy',
  'turtle',
  'umbrella',
  'unicorn',
  'violin',
  'volcano',
  'waterfall',
  'whale',
  'windmill',
  'wizard',
  'wrench',
  'zebra',
];

const GUESSER_POINTS = [100, 80, 60, 40] as const;
const DRAWER_BONUS_PER_GUESS = 30;
const MAX_HINTS = 2;
const WORDS_PER_CHOICE = 3;
const CYCLES_PER_MATCH = 2;

export type SkribblPhase = 'choose_word' | 'drawing' | 'reveal' | 'finished';

export interface SkribblGuessEntry {
  playerId: string;
  text: string;
  status: 'correct' | 'close' | 'wrong';
}

export interface SkribblState {
  players: string[];
  scores: Record<string, number>;
  turnPoints: Record<string, number>;
  turnIndex: number;
  totalTurns: number;
  phase: SkribblPhase;
  drawer: string;
  wordChoices: string[];
  secretWord: string | null;
  hintIndices: number[];
  usedWords: string[];
  canvas: DrawCanvasState;
  guessedOrder: string[];
  guesses: SkribblGuessEntry[];
  done: boolean;
}

export type SkribblMove =
  | { type: 'pick_word'; index: number }
  | { type: 'add_stroke'; color: string; width: number; points: readonly StrokePoint[] }
  | { type: 'undo_stroke' }
  | { type: 'clear_canvas' }
  | { type: 'reveal_hint' }
  | { type: 'guess'; text: string }
  | { type: 'skip_turn' }
  | { type: 'next_turn' };

export interface SkribblViewState {
  players: string[];
  scores: Record<string, number>;
  turnPoints: Record<string, number>;
  turnNumber: number;
  totalTurns: number;
  round: number;
  totalRounds: number;
  phase: SkribblPhase;
  drawer: string;
  isDrawer: boolean;
  wordChoices: string[] | null;
  secretWord: string | null;
  maskedWord: string;
  wordLength: number;
  hintsUsed: number;
  maxHints: number;
  strokes: readonly DrawStroke[];
  guessedOrder: string[];
  hasGuessed: boolean;
  guesses: SkribblGuessEntry[];
  done: boolean;
  winnerIds: string[] | null;
}

function emptyTurnPoints(players: readonly string[]): Record<string, number> {
  return Object.fromEntries(players.map((p) => [p, 0]));
}

function maxHintsForWord(word: string | null): number {
  if (!word) return 0;
  const letterCount = [...word].filter((ch) => ch !== ' ' && ch !== '-').length;
  return Math.min(MAX_HINTS, Math.max(0, letterCount - 1));
}

function formatMaskedWord(word: string | null, hintIndices: readonly number[]): string {
  if (!word) return '';
  const revealed = new Set(hintIndices);
  return [...word]
    .map((ch, idx) => {
      if (ch === ' ') return ' ';
      if (ch === '-') return '-';
      return revealed.has(idx) ? ch : '_';
    })
    .join(' ');
}

function drawWordChoices(
  usedWords: readonly string[],
  rng: Rng,
): { choices: string[]; nextUsedWords: string[] } {
  const usedSet = new Set(usedWords);
  let pool = SKRIBBL_WORDS.filter((w) => !usedSet.has(w));
  let baseUsed = usedWords.slice();

  if (pool.length < WORDS_PER_CHOICE) {
    pool = SKRIBBL_WORDS.slice();
    baseUsed = [];
  }

  const choices = rng.shuffle(pool).slice(0, WORDS_PER_CHOICE);
  return {
    choices,
    nextUsedWords: [...baseUsed, ...choices],
  };
}

function isCloseGuess(guess: string, target: string): boolean {
  const normGuess = normalizeGuess(guess);
  const normTarget = normalizeGuess(target);
  if (normGuess.length < 2 || !normTarget) return false;
  if (normTarget.length >= 4 && (normGuess.includes(normTarget) || normTarget.includes(normGuess))) {
    return true;
  }
  const dist = levenshteinDistance(normGuess, normTarget);
  const closeThreshold = Math.max(2, Math.floor(normTarget.length / 3) + 1);
  return dist <= closeThreshold;
}

function applyPickWord(state: SkribblState, index: number): SkribblState {
  const chosen = state.wordChoices[index] ?? state.wordChoices[0]!;
  return {
    ...state,
    phase: 'drawing',
    secretWord: chosen,
    wordChoices: [],
    hintIndices: [],
    canvas: createDrawState(),
    guessedOrder: [],
    guesses: [],
  };
}

function advanceFromReveal(state: SkribblState, rng: Rng): SkribblState {
  const nextTurnIndex = state.turnIndex + 1;
  if (nextTurnIndex >= state.totalTurns) {
    return {
      ...state,
      phase: 'finished',
      done: true,
    };
  }

  const nextDrawer = state.players[nextTurnIndex % state.players.length]!;
  const { choices, nextUsedWords } = drawWordChoices(state.usedWords, rng);

  return {
    ...state,
    turnIndex: nextTurnIndex,
    phase: 'choose_word',
    drawer: nextDrawer,
    wordChoices: choices,
    secretWord: null,
    hintIndices: [],
    usedWords: nextUsedWords,
    canvas: createDrawState(),
    guessedOrder: [],
    guesses: [],
    turnPoints: emptyTurnPoints(state.players),
  };
}

export const skribblGame: Game<SkribblState, SkribblMove, Record<string, never>> = {
  setup(players, _settings, rng) {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`skribbl requires 2 to 5 players, got ${players.length}`);
    }
    const seated = players.slice();
    const { choices, nextUsedWords } = drawWordChoices([], rng);
    return {
      players: seated,
      scores: emptyTurnPoints(seated),
      turnPoints: emptyTurnPoints(seated),
      turnIndex: 0,
      totalTurns: seated.length * CYCLES_PER_MATCH,
      phase: 'choose_word',
      drawer: seated[0]!,
      wordChoices: choices,
      secretWord: null,
      hintIndices: [],
      usedWords: nextUsedWords,
      canvas: createDrawState(),
      guessedOrder: [],
      guesses: [],
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';

    if (state.phase === 'choose_word') {
      if (move.type !== 'pick_word') return 'Drawer must pick a word first';
      if (player !== state.drawer) return 'Only the active drawer can pick a word';
      if (
        !Number.isInteger(move.index) ||
        move.index < 0 ||
        move.index >= state.wordChoices.length
      ) {
        return 'Invalid word choice index';
      }
      return null;
    }

    if (state.phase === 'drawing') {
      if (move.type === 'guess') {
        if (player === state.drawer) return 'The drawer cannot guess their own word';
        if (state.guessedOrder.includes(player)) return 'Already guessed this turn';
        const cleaned = typeof move.text === 'string' ? move.text.trim() : '';
        if (!cleaned) return 'Guess cannot be empty';
        if (cleaned.length > 80) return 'Guess must be 80 characters or fewer';
        return null;
      }

      if (player !== state.drawer) {
        return 'Only the active drawer can perform drawing actions';
      }

      if (move.type === 'add_stroke') {
        const limitErr = canAddStroke(state.canvas, player);
        if (limitErr) return limitErr;
        if (typeof move.color !== 'string' || move.color.trim().length === 0) {
          return 'Stroke color is required';
        }
        if (
          typeof move.width !== 'number' ||
          !Number.isFinite(move.width) ||
          move.width <= 0 ||
          move.width > 32
        ) {
          return 'Stroke width must be between 0 and 32';
        }
        if (!Array.isArray(move.points) || move.points.length < 1 || move.points.length > 512) {
          return 'Stroke must contain 1 to 512 points';
        }
        for (const pt of move.points) {
          if (
            !pt ||
            typeof pt.x !== 'number' ||
            typeof pt.y !== 'number' ||
            !Number.isFinite(pt.x) ||
            !Number.isFinite(pt.y)
          ) {
            return 'Stroke coordinates must be finite numbers';
          }
        }
        return null;
      }

      if (move.type === 'undo_stroke') {
        return state.canvas.strokes.length > 0 ? null : 'No strokes to undo';
      }

      if (move.type === 'clear_canvas' || move.type === 'skip_turn') {
        return null;
      }

      if (move.type === 'reveal_hint') {
        const maxHints = maxHintsForWord(state.secretWord);
        return state.hintIndices.length < maxHints ? null : 'Maximum hints already revealed';
      }

      return 'Invalid move for drawing phase';
    }

    if (state.phase === 'reveal') {
      return move.type === 'next_turn' ? null : 'Advance to the next turn';
    }

    return 'Invalid phase';
  },

  apply(state, player, move, rng) {
    if (move.type === 'pick_word') {
      return applyPickWord(state, move.index);
    }

    if (move.type === 'add_stroke') {
      return {
        ...state,
        canvas: addStroke(state.canvas, {
          playerId: player,
          color: move.color.trim(),
          width: move.width,
          points: move.points,
        }),
      };
    }

    if (move.type === 'undo_stroke') {
      return {
        ...state,
        canvas: undoLastStroke(state.canvas, player),
      };
    }

    if (move.type === 'clear_canvas') {
      return {
        ...state,
        canvas: clearStrokes(state.canvas),
      };
    }

    if (move.type === 'reveal_hint') {
      const word = state.secretWord ?? '';
      const revealed = new Set(state.hintIndices);
      const candidates: number[] = [];
      for (let i = 0; i < word.length; i++) {
        const ch = word[i]!;
        if (ch !== ' ' && ch !== '-' && !revealed.has(i)) {
          candidates.push(i);
        }
      }
      if (candidates.length === 0) return state;
      const pickedIndex = rng.pick(candidates);
      return {
        ...state,
        hintIndices: [...state.hintIndices, pickedIndex].sort((a, b) => a - b),
      };
    }

    if (move.type === 'guess') {
      const cleaned = move.text.trim();
      const target = state.secretWord ?? '';
      const matched = isFuzzyGuessMatch(cleaned, target);

      if (matched) {
        const guessRank = state.guessedOrder.length;
        const guesserPts = GUESSER_POINTS[guessRank] ?? 40;
        const nextGuessedOrder = [...state.guessedOrder, player];
        const nextScores = {
          ...state.scores,
          [player]: (state.scores[player] ?? 0) + guesserPts,
          [state.drawer]: (state.scores[state.drawer] ?? 0) + DRAWER_BONUS_PER_GUESS,
        };
        const nextTurnPoints = {
          ...state.turnPoints,
          [player]: (state.turnPoints[player] ?? 0) + guesserPts,
          [state.drawer]: (state.turnPoints[state.drawer] ?? 0) + DRAWER_BONUS_PER_GUESS,
        };
        const allGuessed = nextGuessedOrder.length >= state.players.length - 1;
        return {
          ...state,
          scores: nextScores,
          turnPoints: nextTurnPoints,
          guessedOrder: nextGuessedOrder,
          guesses: [
            ...state.guesses,
            { playerId: player, text: cleaned, status: 'correct' },
          ],
          phase: allGuessed ? 'reveal' : 'drawing',
        };
      }

      const status: SkribblGuessEntry['status'] = isCloseGuess(cleaned, target)
        ? 'close'
        : 'wrong';
      return {
        ...state,
        guesses: [
          ...state.guesses,
          { playerId: player, text: cleaned, status },
        ],
      };
    }

    if (move.type === 'skip_turn') {
      return {
        ...state,
        phase: 'reveal',
      };
    }

    if (move.type === 'next_turn') {
      return advanceFromReveal(state, rng);
    }

    return state;
  },

  view(state, player) {
    const isDrawer = player === state.drawer;
    const hasGuessed = state.guessedOrder.includes(player);
    const canSeeSecret =
      state.phase === 'reveal' ||
      state.phase === 'finished' ||
      (state.phase === 'drawing' && (isDrawer || hasGuessed));

    const normSecret = state.secretWord ? normalizeGuess(state.secretWord) : '';

    const safeGuesses: SkribblGuessEntry[] = state.guesses.map((entry) => {
      if (entry.status === 'correct') {
        return {
          playerId: entry.playerId,
          text: 'Guessed the word!',
          status: 'correct',
        };
      }
      if (!canSeeSecret && normSecret && normalizeGuess(entry.text).includes(normSecret)) {
        return {
          playerId: entry.playerId,
          text: '[Close guess!]',
          status: entry.status,
        };
      }
      return entry;
    });

    const round = Math.min(
      CYCLES_PER_MATCH,
      Math.floor(state.turnIndex / state.players.length) + 1,
    );

    const viewState: SkribblViewState = {
      players: state.players.slice(),
      scores: { ...state.scores },
      turnPoints: { ...state.turnPoints },
      turnNumber: state.turnIndex + 1,
      totalTurns: state.totalTurns,
      round,
      totalRounds: CYCLES_PER_MATCH,
      phase: state.phase,
      drawer: state.drawer,
      isDrawer,
      wordChoices: isDrawer && state.phase === 'choose_word' ? state.wordChoices.slice() : null,
      secretWord: canSeeSecret ? state.secretWord : null,
      maskedWord: formatMaskedWord(state.secretWord, state.hintIndices),
      wordLength: state.secretWord ? state.secretWord.length : 0,
      hintsUsed: state.hintIndices.length,
      maxHints: maxHintsForWord(state.secretWord),
      strokes: state.canvas.strokes,
      guessedOrder: state.guessedOrder.slice(),
      hasGuessed,
      guesses: safeGuesses,
      done: state.done,
      winnerIds: state.done
        ? (buildScoreResult(state.players, state.scores).winnerIds ?? null)
        : null,
    };

    return viewState;
  },

  result(state) {
    if (!state.done && state.phase !== 'finished') return null;
    return buildScoreResult(state.players, state.scores);
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;
    if (state.phase === 'choose_word') {
      return applyPickWord(state, 0);
    }
    if (state.phase === 'drawing') {
      return {
        ...state,
        phase: 'reveal',
      };
    }
    if (state.phase === 'reveal') {
      return advanceFromReveal(state, rng);
    }
    return state;
  },
};

import type { Rng } from '../core/types';
import {
  ENGLISH_WORD_LIST,
  ENGLISH_WORD_SET,
  EXTRA_ENGLISH_WORDS,
  WORDLE_ANSWER_WORDS,
  WORDLE_WORD_SET,
} from './wordlist';

export {
  ENGLISH_WORD_LIST,
  ENGLISH_WORD_SET,
  EXTRA_ENGLISH_WORDS,
  WORDLE_ANSWER_WORDS,
  WORDLE_WORD_SET,
};

export function normalizeWord(word: string): string {
  return word.trim().toUpperCase().replace(/[^A-Z]/g, '');
}

export function isKnownEnglishWord(
  word: string,
  extraDictionary?: ReadonlySet<string>
): boolean {
  const clean = normalizeWord(word);
  if (!clean) return false;
  if (ENGLISH_WORD_SET.has(clean)) return true;
  if (extraDictionary && extraDictionary.has(clean)) return true;
  return false;
}

export type WordleLetterState = 'green' | 'yellow' | 'grey';

/**
 * Evaluate a 5-letter (or N-letter) Wordle guess against the target word using
 * exact two-pass duplicate-letter accounting:
 * Pass 1: exact positional matches -> 'green' (consumes target letter budget)
 * Pass 2: remaining letters -> 'yellow' if target budget > 0, else 'grey'.
 */
export function evaluateWordleGuess(
  guessInput: string,
  targetInput: string
): WordleLetterState[] {
  const guess = guessInput.trim().toUpperCase();
  const target = targetInput.trim().toUpperCase();
  if (guess.length === 0 || guess.length !== target.length) {
    throw new RangeError(
      `Wordle guess length (${guess.length}) must match target length (${target.length})`
    );
  }

  const len = target.length;
  const result: WordleLetterState[] = new Array<WordleLetterState>(len).fill('grey');
  const remainingCounts: Record<string, number> = {};

  for (let i = 0; i < len; i++) {
    const g = guess[i]!;
    const t = target[i]!;
    if (g === t) {
      result[i] = 'green';
    } else {
      remainingCounts[t] = (remainingCounts[t] ?? 0) + 1;
    }
  }

  for (let i = 0; i < len; i++) {
    if (result[i] === 'green') continue;
    const g = guess[i]!;
    const available = remainingCounts[g] ?? 0;
    if (available > 0) {
      result[i] = 'yellow';
      remainingCounts[g] = available - 1;
    }
  }

  return result;
}

export interface ScrabbleLetterSpec {
  readonly letter: string; // 'A'..'Z' or '_' for blank
  readonly count: number;
  readonly points: number;
}

/**
 * Official 100-tile English Scrabble distribution & point values.
 */
export const SCRABBLE_DISTRIBUTION: readonly ScrabbleLetterSpec[] = [
  { letter: 'A', count: 9, points: 1 },
  { letter: 'B', count: 2, points: 3 },
  { letter: 'C', count: 2, points: 3 },
  { letter: 'D', count: 4, points: 2 },
  { letter: 'E', count: 12, points: 1 },
  { letter: 'F', count: 2, points: 4 },
  { letter: 'G', count: 3, points: 2 },
  { letter: 'H', count: 2, points: 4 },
  { letter: 'I', count: 9, points: 1 },
  { letter: 'J', count: 1, points: 8 },
  { letter: 'K', count: 1, points: 5 },
  { letter: 'L', count: 4, points: 1 },
  { letter: 'M', count: 2, points: 3 },
  { letter: 'N', count: 6, points: 1 },
  { letter: 'O', count: 8, points: 1 },
  { letter: 'P', count: 2, points: 3 },
  { letter: 'Q', count: 1, points: 10 },
  { letter: 'R', count: 6, points: 1 },
  { letter: 'S', count: 4, points: 1 },
  { letter: 'T', count: 6, points: 1 },
  { letter: 'U', count: 4, points: 1 },
  { letter: 'V', count: 2, points: 4 },
  { letter: 'W', count: 2, points: 4 },
  { letter: 'X', count: 1, points: 8 },
  { letter: 'Y', count: 2, points: 4 },
  { letter: 'Z', count: 1, points: 10 },
  { letter: '_', count: 2, points: 0 },
];

export const SCRABBLE_LETTER_VALUES: Readonly<Record<string, number>> = Object.fromEntries(
  SCRABBLE_DISTRIBUTION.map((s) => [s.letter, s.points])
);

export interface ScrabbleTile {
  readonly id: string;
  readonly letter: string;
  readonly points: number;
  readonly isBlank: boolean;
}

export function createScrabbleBag(rng?: Rng): ScrabbleTile[] {
  const tiles: ScrabbleTile[] = [];
  for (const spec of SCRABBLE_DISTRIBUTION) {
    for (let i = 0; i < spec.count; i++) {
      tiles.push({
        id: `tile:${spec.letter}:${i}`,
        letter: spec.letter,
        points: spec.points,
        isBlank: spec.letter === '_',
      });
    }
  }
  return rng ? rng.shuffle(tiles) : tiles;
}

export function drawScrabbleTiles(
  bag: readonly ScrabbleTile[],
  count: number
): { drawn: ScrabbleTile[]; bag: ScrabbleTile[] } {
  const n = Math.max(0, Math.min(count, bag.length));
  return {
    drawn: bag.slice(0, n),
    bag: bag.slice(n),
  };
}

export function scoreWordTiles(word: string): number {
  let score = 0;
  for (const ch of word.trim().toUpperCase()) {
    score += SCRABBLE_LETTER_VALUES[ch] ?? 0;
  }
  return score;
}

export interface HangmanState {
  readonly secretWord: string;
  readonly guessedLetters: readonly string[];
  readonly wrongGuesses: number;
  readonly maxWrong: number;
  readonly status: 'playing' | 'won' | 'lost';
}

export function createHangmanState(
  secretWord: string,
  maxWrong = 6
): HangmanState {
  const clean = normalizeWord(secretWord);
  if (!clean) {
    throw new Error('Hangman secretWord must contain at least one letter');
  }
  if (!Number.isInteger(maxWrong) || maxWrong < 1) {
    throw new RangeError(`maxWrong must be >= 1, got ${maxWrong}`);
  }
  return {
    secretWord: clean,
    guessedLetters: [],
    wrongGuesses: 0,
    maxWrong,
    status: 'playing',
  };
}

export function guessHangmanLetter(
  state: HangmanState,
  rawLetter: string
): HangmanState {
  if (state.status !== 'playing') return state;
  const letter = normalizeWord(rawLetter).slice(0, 1);
  if (!letter) {
    throw new Error('Must guess a single A-Z letter');
  }
  if (state.guessedLetters.includes(letter)) {
    return state;
  }

  const guessedLetters = [...state.guessedLetters, letter];
  const hit = state.secretWord.includes(letter);
  const wrongGuesses = hit ? state.wrongGuesses : state.wrongGuesses + 1;

  const allRevealed = Array.from(state.secretWord).every((ch) =>
    guessedLetters.includes(ch)
  );
  const status: HangmanState['status'] = allRevealed
    ? 'won'
    : wrongGuesses >= state.maxWrong
      ? 'lost'
      : 'playing';

  return {
    ...state,
    guessedLetters,
    wrongGuesses,
    status,
  };
}

export function getHangmanMaskedWord(state: HangmanState): string {
  return Array.from(state.secretWord)
    .map((ch) => (state.guessedLetters.includes(ch) ? ch : '_'))
    .join('');
}

export interface TabooCheckResult {
  readonly violated: boolean;
  readonly matchedWords: readonly string[];
}

/**
 * Detect forbidden words (including target word or embedded/plural root usage) in a Taboo clue.
 */
export function detectTabooViolation(
  clueText: string,
  targetWord: string,
  forbiddenWords: readonly string[]
): TabooCheckResult {
  const cleanClue = clueText.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const tokens = cleanClue.split(/\s+/).filter(Boolean);
  const banned = [targetWord, ...forbiddenWords]
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean);

  const matched = new Set<string>();
  for (const ban of banned) {
    const normBan = ban.replace(/[^a-z0-9\s]/g, ' ').trim();
    if (!normBan) continue;

    if (normBan.includes(' ')) {
      if (cleanClue.includes(normBan)) {
        matched.add(ban);
      }
      continue;
    }

    for (const token of tokens) {
      if (
        token === normBan ||
        (normBan.length >= 3 && (token.includes(normBan) || normBan.includes(token)))
      ) {
        matched.add(ban);
        break;
      }
    }
  }

  const matchedWords = Array.from(matched);
  return {
    violated: matchedWords.length > 0,
    matchedWords,
  };
}

export type CodenamesCardColor = 'red' | 'blue' | 'neutral' | 'assassin';

export interface CodenamesKey {
  readonly startingTeam: 'red' | 'blue';
  readonly board: readonly CodenamesCardColor[]; // 25 entries (5x5)
}

export function generateCodenamesKey(
  startingTeam: 'red' | 'blue',
  rng: Rng
): CodenamesKey {
  const secondTeam: 'red' | 'blue' = startingTeam === 'red' ? 'blue' : 'red';
  const colors: CodenamesCardColor[] = [
    ...Array<CodenamesCardColor>(9).fill(startingTeam),
    ...Array<CodenamesCardColor>(8).fill(secondTeam),
    ...Array<CodenamesCardColor>(7).fill('neutral'),
    'assassin',
  ];
  return {
    startingTeam,
    board: rng.shuffle(colors),
  };
}

export type CodenamesDuetColor = 'green' | 'neutral' | 'assassin';

export interface CodenamesDuetKey {
  readonly sideA: readonly CodenamesDuetColor[]; // 25 entries
  readonly sideB: readonly CodenamesDuetColor[]; // 25 entries
}

/**
 * Official Codenames: Duet 5x5 double-sided key card distribution (25 cells):
 * - 3 shared green
 * - 6 green on A only (5 neutral on B, 1 assassin on B)
 * - 6 green on B only (5 neutral on A, 1 assassin on A)
 * - 1 shared assassin
 * - 1 assassin on A + neutral on B
 * - 1 neutral on A + assassin on B
 * - 7 neutral on both
 * Totals per side: 9 green, 3 assassin, 13 neutral; 15 unique green words total.
 */
export function generateCodenamesDuetKey(rng: Rng): CodenamesDuetKey {
  const pairs: Array<[CodenamesDuetColor, CodenamesDuetColor]> = [
    ['green', 'green'],
    ['green', 'green'],
    ['green', 'green'],
    ['green', 'neutral'],
    ['green', 'neutral'],
    ['green', 'neutral'],
    ['green', 'neutral'],
    ['green', 'neutral'],
    ['green', 'assassin'],
    ['neutral', 'green'],
    ['neutral', 'green'],
    ['neutral', 'green'],
    ['neutral', 'green'],
    ['neutral', 'green'],
    ['assassin', 'green'],
    ['assassin', 'assassin'],
    ['assassin', 'neutral'],
    ['neutral', 'assassin'],
    ['neutral', 'neutral'],
    ['neutral', 'neutral'],
    ['neutral', 'neutral'],
    ['neutral', 'neutral'],
    ['neutral', 'neutral'],
    ['neutral', 'neutral'],
    ['neutral', 'neutral'],
  ];

  const shuffled = rng.shuffle(pairs);
  return {
    sideA: shuffled.map(([a]) => a),
    sideB: shuffled.map(([, b]) => b),
  };
}

import {
  ENGLISH_WORD_LIST,
  createHangmanState,
  getHangmanMaskedWord,
  guessHangmanLetter,
  normalizeWord,
  type Game,
  type HangmanState,
  type Rng,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const HANGMAN_MAX_WRONG = 6;
export const HANGMAN_MIN_WORD_LEN = 3;
export const HANGMAN_MAX_WORD_LEN = 12;
export const HANGMAN_ALPHABET: readonly string[] = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');

export const HANGMAN_WORD_BANK: readonly string[] = Array.from(
  new Set(
    ENGLISH_WORD_LIST.map((w) => normalizeWord(w)).filter(
      (w) => w.length >= HANGMAN_MIN_WORD_LEN && w.length <= HANGMAN_MAX_WORD_LEN
    )
  )
);

export type HangmanPhase = 'set_word' | 'guessing' | 'reveal' | 'finished';

export interface HangmanGameState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: HangmanPhase;
  setterId: string;
  hangman: HangmanState | null;
  wrongWordGuesses: string[];
  usedWords: string[];
  roundWinnerId: string | null;
  roundOutcome: 'solved' | 'failed' | null;
  lastAction: string;
  done: boolean;
}

export type HangmanMove =
  | { type: 'set_word'; word: string }
  | { type: 'set_random_word' }
  | { type: 'guess_letter'; letter: string }
  | { type: 'guess_word'; word: string }
  | { type: 'next_round' };

export interface HangmanViewState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: HangmanPhase;
  setterId: string;
  wordLength: number | null;
  secretWord: string | null;
  maskedWord: string | null;
  guessedLetters: string[];
  wrongGuesses: number;
  maxWrong: number;
  wrongWordGuesses: string[];
  roundWinnerId: string | null;
  roundOutcome: 'solved' | 'failed' | null;
  lastAction: string;
  done: boolean;
  winnerIds: string[] | null;
}

function pickRandomWord(usedWords: readonly string[], rng: Rng): string {
  const available = HANGMAN_WORD_BANK.filter((w) => !usedWords.includes(w));
  const pool = available.length > 0 ? available : HANGMAN_WORD_BANK;
  return rng.pick(pool);
}

function beginGuessingWithWord(
  state: HangmanGameState,
  word: string,
  viaRandom: boolean
): HangmanGameState {
  const hangman = createHangmanState(word, HANGMAN_MAX_WRONG);
  const usedWords = state.usedWords.includes(word)
    ? state.usedWords
    : [...state.usedWords, word];
  return {
    ...state,
    phase: 'guessing',
    hangman,
    wrongWordGuesses: [],
    usedWords,
    roundWinnerId: null,
    roundOutcome: null,
    lastAction: viaRandom
      ? `${state.setterId} picked a random ${word.length}-letter word`
      : `${state.setterId} locked in a ${word.length}-letter word`,
  };
}

function resolveWin(
  state: HangmanGameState,
  winnerId: string,
  hangman: HangmanState
): HangmanGameState {
  const nextScores = {
    ...state.scores,
    [winnerId]: (state.scores[winnerId] ?? 0) + 3,
    [state.setterId]: (state.scores[state.setterId] ?? 0) + 1,
  };
  return {
    ...state,
    scores: nextScores,
    phase: 'reveal',
    hangman,
    roundWinnerId: winnerId,
    roundOutcome: 'solved',
    lastAction: `${winnerId} solved "${hangman.secretWord}" (+3 pts, setter +1 pt)`,
  };
}

function resolveLoss(
  state: HangmanGameState,
  hangman: HangmanState,
  wrongWordGuesses: string[]
): HangmanGameState {
  const nextScores = {
    ...state.scores,
    [state.setterId]: (state.scores[state.setterId] ?? 0) + 3,
  };
  return {
    ...state,
    scores: nextScores,
    phase: 'reveal',
    hangman,
    wrongWordGuesses,
    roundWinnerId: null,
    roundOutcome: 'failed',
    lastAction: `Out of guesses! Word was "${hangman.secretWord}" (${state.setterId} +3 pts)`,
  };
}

function advanceRound(state: HangmanGameState): HangmanGameState {
  if (state.round >= state.maxRounds) {
    return {
      ...state,
      phase: 'finished',
      done: true,
      lastAction: 'All Hangman rounds complete!',
    };
  }
  const nextRound = state.round + 1;
  const nextSetter = state.players[nextRound - 1]!;
  return {
    ...state,
    round: nextRound,
    phase: 'set_word',
    setterId: nextSetter,
    hangman: null,
    wrongWordGuesses: [],
    roundWinnerId: null,
    roundOutcome: null,
    lastAction: `Round ${nextRound}: ${nextSetter} is the Word Setter`,
  };
}

export const hangmanGame: Game<HangmanGameState, HangmanMove, Record<string, never>> = {
  setup(players: string[]): HangmanGameState {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`Hangman requires 2–5 players (received ${players.length})`);
    }
    const scores: Record<string, number> = {};
    for (const p of players) {
      scores[p] = 0;
    }
    const setterId = players[0]!;
    return {
      players: [...players],
      scores,
      round: 1,
      maxRounds: players.length,
      phase: 'set_word',
      setterId,
      hangman: null,
      wrongWordGuesses: [],
      usedWords: [],
      roundWinnerId: null,
      roundOutcome: null,
      lastAction: `Round 1: ${setterId} is the Word Setter`,
      done: false,
    };
  },

  validate(state: HangmanGameState, player: string, move: HangmanMove): string | null {
    if (state.done || state.phase === 'finished') {
      return 'Match has already finished';
    }
    if (!state.players.includes(player)) {
      return 'Unknown player';
    }
    if (!move || typeof move !== 'object' || !('type' in move)) {
      return 'Invalid move';
    }

    switch (move.type) {
      case 'set_word': {
        if (state.phase !== 'set_word') {
          return 'Secret word can only be set during the set_word phase';
        }
        if (player !== state.setterId) {
          return 'Only the Word Setter can choose the secret word';
        }
        if (typeof move.word !== 'string') {
          return 'Word must be a string';
        }
        const trimmed = move.word.trim();
        if (!/^[A-Za-z]+$/.test(trimmed)) {
          return 'Word must contain only A–Z letters';
        }
        if (trimmed.length < HANGMAN_MIN_WORD_LEN || trimmed.length > HANGMAN_MAX_WORD_LEN) {
          return `Word must be ${HANGMAN_MIN_WORD_LEN} to ${HANGMAN_MAX_WORD_LEN} letters long`;
        }
        return null;
      }

      case 'set_random_word': {
        if (state.phase !== 'set_word') {
          return 'Random word can only be set during the set_word phase';
        }
        if (player !== state.setterId) {
          return 'Only the Word Setter can choose a random word';
        }
        return null;
      }

      case 'guess_letter': {
        if (state.phase !== 'guessing' || !state.hangman) {
          return 'Letters can only be guessed during the guessing phase';
        }
        if (player === state.setterId) {
          return 'Word Setter cannot guess their own word';
        }
        if (typeof move.letter !== 'string') {
          return 'Letter must be a string';
        }
        const letter = move.letter.trim().toUpperCase();
        if (!/^[A-Z]$/.test(letter)) {
          return 'Must guess a single A–Z letter';
        }
        if (state.hangman.guessedLetters.includes(letter)) {
          return `Letter ${letter} has already been guessed`;
        }
        return null;
      }

      case 'guess_word': {
        if (state.phase !== 'guessing' || !state.hangman) {
          return 'Words can only be guessed during the guessing phase';
        }
        if (player === state.setterId) {
          return 'Word Setter cannot guess their own word';
        }
        if (typeof move.word !== 'string') {
          return 'Word must be a string';
        }
        const trimmed = move.word.trim();
        if (!/^[A-Za-z]+$/.test(trimmed)) {
          return 'Word guess must contain only A–Z letters';
        }
        const clean = normalizeWord(trimmed);
        if (clean.length < HANGMAN_MIN_WORD_LEN || clean.length > HANGMAN_MAX_WORD_LEN) {
          return `Word guess must be ${HANGMAN_MIN_WORD_LEN} to ${HANGMAN_MAX_WORD_LEN} letters long`;
        }
        if (state.wrongWordGuesses.includes(clean)) {
          return 'That word has already been guessed';
        }
        return null;
      }

      case 'next_round': {
        if (state.phase !== 'reveal') {
          return 'Can only advance after the word is revealed';
        }
        return null;
      }

      default:
        return 'Unknown move type';
    }
  },

  apply(
    state: HangmanGameState,
    player: string,
    move: HangmanMove,
    rng: Rng
  ): HangmanGameState {
    switch (move.type) {
      case 'set_word': {
        const clean = normalizeWord(move.word);
        return beginGuessingWithWord(state, clean, false);
      }

      case 'set_random_word': {
        const word = pickRandomWord(state.usedWords, rng);
        return beginGuessingWithWord(state, word, true);
      }

      case 'guess_letter': {
        const hm = state.hangman!;
        const letter = move.letter.trim().toUpperCase();
        const nextHm = guessHangmanLetter(hm, letter);
        if (nextHm.status === 'won') {
          return resolveWin(state, player, nextHm);
        }
        if (nextHm.status === 'lost') {
          return resolveLoss(state, nextHm, state.wrongWordGuesses);
        }
        const hit = nextHm.secretWord.includes(letter);
        return {
          ...state,
          hangman: nextHm,
          lastAction: hit
            ? `${player} revealed "${letter}"!`
            : `${player} missed "${letter}" (${nextHm.wrongGuesses}/${nextHm.maxWrong})`,
        };
      }

      case 'guess_word': {
        const hm = state.hangman!;
        const clean = normalizeWord(move.word);
        if (clean === hm.secretWord) {
          const allLetters = Array.from(
            new Set([...hm.guessedLetters, ...Array.from(hm.secretWord)])
          );
          const wonHm: HangmanState = {
            ...hm,
            guessedLetters: allLetters,
            status: 'won',
          };
          return resolveWin(state, player, wonHm);
        }
        const wrongGuesses = hm.wrongGuesses + 1;
        const status: HangmanState['status'] =
          wrongGuesses >= hm.maxWrong ? 'lost' : 'playing';
        const nextHm: HangmanState = {
          ...hm,
          wrongGuesses,
          status,
        };
        const nextWrongWords = [...state.wrongWordGuesses, clean];
        if (status === 'lost') {
          return resolveLoss(state, nextHm, nextWrongWords);
        }
        return {
          ...state,
          hangman: nextHm,
          wrongWordGuesses: nextWrongWords,
          lastAction: `${player} guessed "${clean}" — wrong! (${wrongGuesses}/${hm.maxWrong})`,
        };
      }

      case 'next_round': {
        return advanceRound(state);
      }
    }
  },

  onTimeout(state: HangmanGameState, rng: Rng): HangmanGameState {
    if (state.done || state.phase === 'finished') {
      return state;
    }
    if (state.phase === 'set_word') {
      const word = pickRandomWord(state.usedWords, rng);
      return beginGuessingWithWord(state, word, true);
    }
    if (state.phase === 'guessing' && state.hangman) {
      const unguessed = HANGMAN_ALPHABET.filter(
        (ch) => !state.hangman!.guessedLetters.includes(ch)
      );
      if (unguessed.length === 0) {
        return resolveLoss(
          state,
          { ...state.hangman, wrongGuesses: state.hangman.maxWrong, status: 'lost' },
          state.wrongWordGuesses
        );
      }
      const guesser =
        state.players.find((p) => p !== state.setterId) ?? state.players[0]!;
      const letter = rng.pick(unguessed);
      return hangmanGame.apply(state, guesser, { type: 'guess_letter', letter }, rng);
    }
    if (state.phase === 'reveal') {
      return advanceRound(state);
    }
    return state;
  },

  view(state: HangmanGameState, player: string): HangmanViewState {
    const isRevealOrDone =
      state.phase === 'reveal' || state.done || state.phase === 'finished';
    const isSetter = player === state.setterId;
    const canSeeSecret =
      state.hangman !== null &&
      (isRevealOrDone || (state.phase === 'guessing' && isSetter));

    return {
      players: [...state.players],
      scores: { ...state.scores },
      round: state.round,
      maxRounds: state.maxRounds,
      phase: state.phase,
      setterId: state.setterId,
      wordLength: state.hangman ? state.hangman.secretWord.length : null,
      secretWord: canSeeSecret ? state.hangman!.secretWord : null,
      maskedWord: state.hangman ? getHangmanMaskedWord(state.hangman) : null,
      guessedLetters: state.hangman ? [...state.hangman.guessedLetters] : [],
      wrongGuesses: state.hangman ? state.hangman.wrongGuesses : 0,
      maxWrong: state.hangman ? state.hangman.maxWrong : HANGMAN_MAX_WRONG,
      wrongWordGuesses: [...state.wrongWordGuesses],
      roundWinnerId: state.roundWinnerId,
      roundOutcome: state.roundOutcome,
      lastAction: state.lastAction,
      done: state.done,
      winnerIds: state.done
        ? (buildScoreResult(state.players, state.scores).winnerIds ?? null)
        : null,
    };
  },

  result(state: HangmanGameState) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores);
  },
};

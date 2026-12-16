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

export const HANGMAN_DUEL_ROUNDS = 3;
export const HANGMAN_DUEL_MAX_WRONG = 6;
export const HANGMAN_DUEL_MIN_WORD_LEN = 3;
export const HANGMAN_DUEL_MAX_WORD_LEN = 12;
export const HANGMAN_DUEL_ALPHABET: readonly string[] = Array.from(
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
);

export const HANGMAN_DUEL_WORD_BANK: readonly string[] = Array.from(
  new Set(
    ENGLISH_WORD_LIST.map((w) => normalizeWord(w)).filter(
      (w) =>
        w.length >= HANGMAN_DUEL_MIN_WORD_LEN &&
        w.length <= HANGMAN_DUEL_MAX_WORD_LEN
    )
  )
);

export type HangmanDuelPhase = 'guessing' | 'reveal' | 'finished';

export interface HangmanDuelState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: HangmanDuelPhase;
  secretWord: string;
  usedWords: string[];
  boards: Record<string, HangmanState>;
  wrongWordGuesses: Record<string, string[]>;
  roundWinnerId: string | null;
  roundOutcome: 'solved' | 'all_lost' | null;
  lastAction: string;
  done: boolean;
}

export type HangmanDuelMove =
  | { type: 'guess_letter'; letter: string }
  | { type: 'guess_word'; word: string }
  | { type: 'next_round' };

export interface HangmanDuelPlayerProgress {
  playerId: string;
  maskedLength: number;
  revealedCount: number;
  wrongGuesses: number;
  maxWrong: number;
  status: HangmanState['status'];
}

export interface HangmanDuelPersonalBoard {
  maskedWord: string;
  guessedLetters: string[];
  wrongGuesses: number;
  maxWrong: number;
  status: HangmanState['status'];
  wrongWordGuesses: string[];
}

export interface HangmanDuelViewState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: HangmanDuelPhase;
  wordLength: number;
  secretWord: string | null;
  myBoard: HangmanDuelPersonalBoard | null;
  progress: HangmanDuelPlayerProgress[];
  roundWinnerId: string | null;
  roundOutcome: 'solved' | 'all_lost' | null;
  lastAction: string;
  done: boolean;
  winnerIds: string[] | null;
}

function pickDuelWord(usedWords: readonly string[], rng: Rng): string {
  const available = HANGMAN_DUEL_WORD_BANK.filter((w) => !usedWords.includes(w));
  const pool = available.length > 0 ? available : HANGMAN_DUEL_WORD_BANK;
  return rng.pick(pool);
}

function createBoardsForRound(
  players: readonly string[],
  word: string
): {
  boards: Record<string, HangmanState>;
  wrongWordGuesses: Record<string, string[]>;
} {
  const boards: Record<string, HangmanState> = {};
  const wrongWordGuesses: Record<string, string[]> = {};
  for (const p of players) {
    boards[p] = createHangmanState(word, HANGMAN_DUEL_MAX_WRONG);
    wrongWordGuesses[p] = [];
  }
  return { boards, wrongWordGuesses };
}

function countRevealedLetters(board: HangmanState): number {
  const masked = getHangmanMaskedWord(board);
  let count = 0;
  for (const ch of masked) {
    if (ch !== '_') count++;
  }
  return count;
}

function resolveDuelWin(
  state: HangmanDuelState,
  winnerId: string,
  winningBoard: HangmanState
): HangmanDuelState {
  const bonus = Math.max(0, HANGMAN_DUEL_MAX_WRONG - winningBoard.wrongGuesses);
  const points = 5 + bonus;
  const nextScores = {
    ...state.scores,
    [winnerId]: (state.scores[winnerId] ?? 0) + points,
  };
  return {
    ...state,
    scores: nextScores,
    boards: {
      ...state.boards,
      [winnerId]: winningBoard,
    },
    phase: 'reveal',
    roundWinnerId: winnerId,
    roundOutcome: 'solved',
    lastAction: `${winnerId} won the duel! "${state.secretWord}" (+${points} pts)`,
  };
}

function resolveAllLostIfNeeded(
  state: HangmanDuelState,
  boards: Record<string, HangmanState>,
  wrongWordGuesses: Record<string, string[]>,
  fallbackAction: string
): HangmanDuelState {
  const everyoneLost = state.players.every(
    (p) => boards[p]?.status === 'lost'
  );
  if (everyoneLost) {
    return {
      ...state,
      boards,
      wrongWordGuesses,
      phase: 'reveal',
      roundWinnerId: null,
      roundOutcome: 'all_lost',
      lastAction: `Everyone ran out of guesses! Word was "${state.secretWord}"`,
    };
  }
  return {
    ...state,
    boards,
    wrongWordGuesses,
    lastAction: fallbackAction,
  };
}

function advanceDuelRound(
  state: HangmanDuelState,
  rng: Rng
): HangmanDuelState {
  if (state.round >= state.maxRounds) {
    return {
      ...state,
      phase: 'finished',
      done: true,
      lastAction: 'All 3 Hangman Duel rounds complete!',
    };
  }
  const nextRound = state.round + 1;
  const word = pickDuelWord(state.usedWords, rng);
  const { boards, wrongWordGuesses } = createBoardsForRound(state.players, word);
  return {
    ...state,
    round: nextRound,
    phase: 'guessing',
    secretWord: word,
    usedWords: [...state.usedWords, word],
    boards,
    wrongWordGuesses,
    roundWinnerId: null,
    roundOutcome: null,
    lastAction: `Round ${nextRound}: Race to solve the ${word.length}-letter word!`,
  };
}

export const hangmanDuelGame: Game<
  HangmanDuelState,
  HangmanDuelMove,
  Record<string, never>
> = {
  setup(
    players: string[],
    _settings: Record<string, never>,
    rng: Rng
  ): HangmanDuelState {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`Hangman Duel requires 2–5 players (received ${players.length})`);
    }
    const scores: Record<string, number> = {};
    for (const p of players) {
      scores[p] = 0;
    }
    const word = pickDuelWord([], rng);
    const { boards, wrongWordGuesses } = createBoardsForRound(players, word);
    return {
      players: [...players],
      scores,
      round: 1,
      maxRounds: HANGMAN_DUEL_ROUNDS,
      phase: 'guessing',
      secretWord: word,
      usedWords: [word],
      boards,
      wrongWordGuesses,
      roundWinnerId: null,
      roundOutcome: null,
      lastAction: `Round 1: Race to solve the ${word.length}-letter word!`,
      done: false,
    };
  },

  validate(
    state: HangmanDuelState,
    player: string,
    move: HangmanDuelMove
  ): string | null {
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
      case 'guess_letter': {
        if (state.phase !== 'guessing') {
          return 'Letters can only be guessed during the guessing phase';
        }
        const board = state.boards[player];
        if (!board || board.status !== 'playing') {
          return 'You are already out of guesses this round';
        }
        if (typeof move.letter !== 'string') {
          return 'Letter must be a string';
        }
        const letter = move.letter.trim().toUpperCase();
        if (!/^[A-Z]$/.test(letter)) {
          return 'Must guess a single A–Z letter';
        }
        if (board.guessedLetters.includes(letter)) {
          return `Letter ${letter} has already been guessed`;
        }
        return null;
      }

      case 'guess_word': {
        if (state.phase !== 'guessing') {
          return 'Words can only be guessed during the guessing phase';
        }
        const board = state.boards[player];
        if (!board || board.status !== 'playing') {
          return 'You are already out of guesses this round';
        }
        if (typeof move.word !== 'string') {
          return 'Word must be a string';
        }
        const trimmed = move.word.trim();
        if (!/^[A-Za-z]+$/.test(trimmed)) {
          return 'Word guess must contain only A–Z letters';
        }
        const clean = normalizeWord(trimmed);
        if (
          clean.length < HANGMAN_DUEL_MIN_WORD_LEN ||
          clean.length > HANGMAN_DUEL_MAX_WORD_LEN
        ) {
          return `Word guess must be ${HANGMAN_DUEL_MIN_WORD_LEN} to ${HANGMAN_DUEL_MAX_WORD_LEN} letters long`;
        }
        if ((state.wrongWordGuesses[player] ?? []).includes(clean)) {
          return 'You already guessed that word';
        }
        return null;
      }

      case 'next_round': {
        if (state.phase !== 'reveal') {
          return 'Can only advance after the round is revealed';
        }
        return null;
      }

      default:
        return 'Unknown move type';
    }
  },

  apply(
    state: HangmanDuelState,
    player: string,
    move: HangmanDuelMove,
    rng: Rng
  ): HangmanDuelState {
    switch (move.type) {
      case 'guess_letter': {
        const board = state.boards[player]!;
        const letter = move.letter.trim().toUpperCase();
        const nextBoard = guessHangmanLetter(board, letter);
        if (nextBoard.status === 'won') {
          return resolveDuelWin(state, player, nextBoard);
        }
        const nextBoards = {
          ...state.boards,
          [player]: nextBoard,
        };
        const revealedCount = countRevealedLetters(nextBoard);
        return resolveAllLostIfNeeded(
          state,
          nextBoards,
          state.wrongWordGuesses,
          nextBoard.status === 'lost'
            ? `${player} used all ${nextBoard.maxWrong} wrong guesses`
            : `${player} has ${revealedCount}/${state.secretWord.length} letters (${nextBoard.wrongGuesses}/${nextBoard.maxWrong} wrong)`
        );
      }

      case 'guess_word': {
        const board = state.boards[player]!;
        const clean = normalizeWord(move.word);
        if (clean === state.secretWord) {
          const allLetters = Array.from(
            new Set([...board.guessedLetters, ...Array.from(state.secretWord)])
          );
          const wonBoard: HangmanState = {
            ...board,
            guessedLetters: allLetters,
            status: 'won',
          };
          return resolveDuelWin(state, player, wonBoard);
        }
        const wrongGuesses = board.wrongGuesses + 1;
        const status: HangmanState['status'] =
          wrongGuesses >= board.maxWrong ? 'lost' : 'playing';
        const nextBoard: HangmanState = {
          ...board,
          wrongGuesses,
          status,
        };
        const nextBoards = {
          ...state.boards,
          [player]: nextBoard,
        };
        const nextWrongWords = {
          ...state.wrongWordGuesses,
          [player]: [...(state.wrongWordGuesses[player] ?? []), clean],
        };
        return resolveAllLostIfNeeded(
          state,
          nextBoards,
          nextWrongWords,
          status === 'lost'
            ? `${player} missed a full-word guess and is out!`
            : `${player} missed a full-word guess (${wrongGuesses}/${board.maxWrong} wrong)`
        );
      }

      case 'next_round': {
        return advanceDuelRound(state, rng);
      }
    }
  },

  onTimeout(state: HangmanDuelState, rng: Rng): HangmanDuelState {
    if (state.done || state.phase === 'finished') {
      return state;
    }
    if (state.phase === 'reveal') {
      return advanceDuelRound(state, rng);
    }
    const activePlayers = state.players.filter(
      (p) => state.boards[p]?.status === 'playing'
    );
    if (activePlayers.length === 0) {
      return resolveAllLostIfNeeded(
        state,
        state.boards,
        state.wrongWordGuesses,
        `Round timed out! Word was "${state.secretWord}"`
      );
    }
    const actor = rng.pick(activePlayers);
    const board = state.boards[actor]!;
    const unguessed = HANGMAN_DUEL_ALPHABET.filter(
      (ch) => !board.guessedLetters.includes(ch)
    );
    if (unguessed.length === 0) {
      return state;
    }
    const letter = rng.pick(unguessed);
    return hangmanDuelGame.apply(
      state,
      actor,
      { type: 'guess_letter', letter },
      rng
    );
  },

  view(state: HangmanDuelState, player: string): HangmanDuelViewState {
    const isRevealed =
      state.phase === 'reveal' || state.done || state.phase === 'finished';
    const ownBoard = state.players.includes(player) ? state.boards[player] : undefined;

    const myBoard: HangmanDuelPersonalBoard | null = ownBoard
      ? {
          maskedWord: getHangmanMaskedWord(ownBoard),
          guessedLetters: [...ownBoard.guessedLetters],
          wrongGuesses: ownBoard.wrongGuesses,
          maxWrong: ownBoard.maxWrong,
          status: ownBoard.status,
          wrongWordGuesses: [...(state.wrongWordGuesses[player] ?? [])],
        }
      : null;

    const progress: HangmanDuelPlayerProgress[] = state.players.map((p) => {
      const b = state.boards[p]!;
      return {
        playerId: p,
        maskedLength: state.secretWord.length,
        revealedCount: countRevealedLetters(b),
        wrongGuesses: b.wrongGuesses,
        maxWrong: b.maxWrong,
        status: b.status,
      };
    });

    return {
      players: [...state.players],
      scores: { ...state.scores },
      round: state.round,
      maxRounds: state.maxRounds,
      phase: state.phase,
      wordLength: state.secretWord.length,
      secretWord: isRevealed ? state.secretWord : null,
      myBoard,
      progress,
      roundWinnerId: state.roundWinnerId,
      roundOutcome: state.roundOutcome,
      lastAction: state.lastAction,
      done: state.done,
      winnerIds: state.done
        ? (buildScoreResult(state.players, state.scores).winnerIds ?? null)
        : null,
    };
  },

  result(state: HangmanDuelState) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores);
  },
};

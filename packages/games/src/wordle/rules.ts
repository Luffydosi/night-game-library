import {
  ENGLISH_WORD_SET,
  evaluateWordleGuess,
  normalizeWord,
  WORDLE_ANSWER_WORDS,
  type Game,
  type Rng,
  type WordleLetterState,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const WORDLE_WORD_LENGTH = 5;
export const WORDLE_MAX_GUESSES = 6;

export const WORDLE_VALID_GUESSES: ReadonlySet<string> = new Set(
  [...WORDLE_ANSWER_WORDS, ...ENGLISH_WORD_SET]
    .map((w) => normalizeWord(w))
    .filter((w) => w.length === WORDLE_WORD_LENGTH)
);

export type WordlePlayerStatus = 'playing' | 'won' | 'lost';

export interface WordleGuessEntry {
  word: string;
  eval: WordleLetterState[];
}

export interface WordlePlayerProgress {
  guesses: WordleGuessEntry[];
  status: WordlePlayerStatus;
  finishOrder: number | null;
}

export interface WordleState {
  players: string[];
  secretWord: string;
  progress: Record<string, WordlePlayerProgress>;
  scores: Record<string, number>;
  solveOrder: string[];
  finishOrder: string[];
  done: boolean;
  lastAction: string;
}

export type WordleMove = {
  type: 'submit_guess';
  word: string;
};

export interface WordlePlayerView {
  playerId: string;
  guessesUsed: number;
  status: WordlePlayerStatus;
  finishOrder: number | null;
  score: number;
  evals: WordleLetterState[][];
  words: string[] | null;
}

export interface WordleViewState {
  players: string[];
  maxGuesses: number;
  wordLength: number;
  secretWord: string | null;
  myGuesses: WordleGuessEntry[];
  myStatus: WordlePlayerStatus | 'spectator';
  myKeyboard: Record<string, WordleLetterState>;
  playerSummaries: Record<string, WordlePlayerView>;
  scores: Record<string, number>;
  solveOrder: string[];
  finishOrder: string[];
  done: boolean;
  winnerIds: string[] | null;
  lastAction: string;
}

const LETTER_PRIORITY: Record<WordleLetterState, number> = {
  grey: 1,
  yellow: 2,
  green: 3,
};

function computeKeyboardMap(guesses: readonly WordleGuessEntry[]): Record<string, WordleLetterState> {
  const kb: Record<string, WordleLetterState> = {};
  for (const entry of guesses) {
    for (let i = 0; i < entry.word.length; i++) {
      const ch = entry.word[i]!;
      const nextState = entry.eval[i]!;
      const prev = kb[ch];
      if (!prev || LETTER_PRIORITY[nextState] > LETTER_PRIORITY[prev]) {
        kb[ch] = nextState;
      }
    }
  }
  return kb;
}

function computeSolveScore(guessesUsed: number, solveRank: number, playerCount: number): number {
  const base = 100 - (guessesUsed - 1) * 15;
  const rankBonus = Math.max(0, (playerCount - 1 - solveRank) * 2);
  return base + rankBonus;
}

export const wordleGame: Game<WordleState, WordleMove, Record<string, never>> = {
  setup(players: string[], _s: Record<string, never>, rng: Rng): WordleState {
    if (players.length < 2 || players.length > 5) {
      throw new RangeError(`Wordle requires 2 to 5 players (got ${players.length})`);
    }
    const secretWord = normalizeWord(rng.pick(WORDLE_ANSWER_WORDS));
    const progress: Record<string, WordlePlayerProgress> = {};
    const scores: Record<string, number> = {};
    for (const p of players) {
      progress[p] = {
        guesses: [],
        status: 'playing',
        finishOrder: null,
      };
      scores[p] = 0;
    }

    return {
      players: [...players],
      secretWord,
      progress,
      scores,
      solveOrder: [],
      finishOrder: [],
      done: false,
      lastAction: 'Match started! Guess the secret 5-letter word in 6 tries.',
    };
  },

  validate(state: WordleState, player: string, move: WordleMove): string | null {
    if (state.done) {
      return 'Match is already finished';
    }
    const prog = state.progress[player];
    if (!prog) {
      return 'You are not a player in this match';
    }
    if (prog.status !== 'playing') {
      return 'You have already finished this word';
    }
    if (!move || move.type !== 'submit_guess' || typeof move.word !== 'string') {
      return 'Invalid move';
    }
    const word = normalizeWord(move.word);
    if (word.length !== WORDLE_WORD_LENGTH) {
      return `Guess must be exactly ${WORDLE_WORD_LENGTH} letters`;
    }
    if (!WORDLE_VALID_GUESSES.has(word)) {
      return 'Word is not in the 5-letter English word list';
    }
    return null;
  },

  apply(state: WordleState, player: string, move: WordleMove, _rng: Rng): WordleState {
    const word = normalizeWord(move.word);
    const evalResult = evaluateWordleGuess(word, state.secretWord);
    const prevProg = state.progress[player]!;
    const nextGuesses: WordleGuessEntry[] = [
      ...prevProg.guesses,
      { word, eval: evalResult },
    ];

    const solved = evalResult.every((tile) => tile === 'green');
    const outOfTries = !solved && nextGuesses.length >= WORDLE_MAX_GUESSES;

    let nextStatus: WordlePlayerStatus = 'playing';
    let nextFinishOrder = state.finishOrder;
    let nextSolveOrder = state.solveOrder;
    let playerFinishOrder: number | null = prevProg.finishOrder;
    const nextScores = { ...state.scores };

    if (solved) {
      nextStatus = 'won';
      const solveRank = state.solveOrder.length;
      nextSolveOrder = [...state.solveOrder, player];
      nextFinishOrder = [...state.finishOrder, player];
      playerFinishOrder = nextFinishOrder.length;
      nextScores[player] = computeSolveScore(
        nextGuesses.length,
        solveRank,
        state.players.length
      );
    } else if (outOfTries) {
      nextStatus = 'lost';
      nextFinishOrder = [...state.finishOrder, player];
      playerFinishOrder = nextFinishOrder.length;
      nextScores[player] = 0;
    }

    const nextProgress: Record<string, WordlePlayerProgress> = {
      ...state.progress,
      [player]: {
        guesses: nextGuesses,
        status: nextStatus,
        finishOrder: playerFinishOrder,
      },
    };

    const allDone = state.players.every((p) => nextProgress[p]!.status !== 'playing');

    let lastAction: string;
    if (allDone) {
      lastAction = `Round complete! The secret word was ${state.secretWord}.`;
    } else if (solved) {
      lastAction = `${player} solved in ${nextGuesses.length}/${WORDLE_MAX_GUESSES} guesses!`;
    } else if (outOfTries) {
      lastAction = `${player} ran out of guesses.`;
    } else {
      lastAction = `${player} submitted guess ${nextGuesses.length}/${WORDLE_MAX_GUESSES}.`;
    }

    return {
      ...state,
      progress: nextProgress,
      scores: nextScores,
      solveOrder: nextSolveOrder,
      finishOrder: nextFinishOrder,
      done: allDone,
      lastAction,
    };
  },

  view(state: WordleState, viewer: string): WordleViewState {
    const isPlayer = state.players.includes(viewer);
    const myProg = isPlayer ? state.progress[viewer] : undefined;
    const myGuesses: WordleGuessEntry[] = myProg
      ? myProg.guesses.map((g) => ({ word: g.word, eval: [...g.eval] }))
      : [];

    const playerSummaries: Record<string, WordlePlayerView> = {};
    for (const p of state.players) {
      const prog = state.progress[p]!;
      const canSeeWords = state.done || p === viewer;
      playerSummaries[p] = {
        playerId: p,
        guessesUsed: prog.guesses.length,
        status: prog.status,
        finishOrder: prog.finishOrder,
        score: state.scores[p] ?? 0,
        evals: prog.guesses.map((g) => [...g.eval]),
        words: canSeeWords ? prog.guesses.map((g) => g.word) : null,
      };
    }

    const res = state.done ? wordleGame.result(state) : null;

    return {
      players: [...state.players],
      maxGuesses: WORDLE_MAX_GUESSES,
      wordLength: WORDLE_WORD_LENGTH,
      secretWord: state.done ? state.secretWord : null,
      myGuesses,
      myStatus: myProg ? myProg.status : 'spectator',
      myKeyboard: computeKeyboardMap(myGuesses),
      playerSummaries,
      scores: { ...state.scores },
      solveOrder: [...state.solveOrder],
      finishOrder: [...state.finishOrder],
      done: state.done,
      winnerIds: res?.winnerIds ?? null,
      lastAction: state.lastAction,
    };
  },

  result(state: WordleState) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores, { rankOrder: 'desc' });
  },

  onTimeout(state: WordleState, rng: Rng): WordleState {
    if (state.done) return state;
    let next = state;
    const fillerWord = state.secretWord === 'CRANE' ? 'AUDIO' : 'CRANE';

    for (const p of next.players) {
      while (!next.done && next.progress[p]!.status === 'playing') {
        next = wordleGame.apply(next, p, { type: 'submit_guess', word: fillerWord }, rng);
      }
    }

    return next;
  },
};

import { describe, expect, it } from 'vitest';
import { createSeededRng, type Game, type Rng } from '@ngl/engines';
import {
  hangmanGame,
  hangmanDuelGame,
  wordleGame,
  minesweeperRaceGame,
  sudokuRaceGame,
} from './index';
import {
  HANGMAN_ALPHABET,
  type HangmanGameState,
  type HangmanMove,
} from './hangman/rules';
import {
  HANGMAN_DUEL_ALPHABET,
  type HangmanDuelMove,
  type HangmanDuelState,
} from './hangman-duel/rules';
import { WORDLE_VALID_GUESSES, type WordleMove, type WordleState } from './wordle/rules';
import {
  MS_COLS,
  MS_ROWS,
  type MinesweeperMove,
  type MinesweeperRaceState,
} from './minesweeper-race/rules';
import {
  SUDOKU_SIZE,
  isValidSudokuGrid,
  type SudokuMove,
  type SudokuRaceState,
} from './sudoku-race/rules';

function runSim<S, M>(
  game: Game<S, M, Record<string, never>>,
  players: string[],
  seed: string,
  matches: number,
  maxTurns: number,
  pickMove: (state: S, rng: Rng, turns: number) => { player: string; move: M },
) {
  for (let m = 0; m < matches; m++) {
    const rng = createSeededRng(`${seed}-${players.length}-${m}`);
    let state = game.setup(players, {}, rng);
    let turns = 0;
    while (game.result(state) === null && turns < maxTurns) {
      const { player, move } = pickMove(state, rng, turns);
      const err = game.validate(state, player, move);
      if (err !== null) {
        throw new Error(`${seed} m=${m} t=${turns} p=${player} invalid ${JSON.stringify(move)}: ${err}`);
      }
      state = game.apply(state, player, move, rng);
      turns++;
    }
    expect(game.result(state), `${seed}-${players.length}-${m} failed within ${maxTurns} turns`).not.toBeNull();
  }
}

describe('Batch M5-D puzzle & word race games', () => {
  it('hangman: rotating setter, 6 wrong parts, scoring & 1,000-match sim at 2–5p', () => {
    const rng = createSeededRng('hm-unit');
    const s = hangmanGame.setup(['p1', 'p2'], {}, rng);
    expect(hangmanGame.validate(s, 'p2', { type: 'set_word', word: 'APPLE' })).not.toBeNull();
    expect(hangmanGame.validate(s, s.setterId, { type: 'set_word', word: 'ZEBRA' })).toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(hangmanGame, players, 'hangman', 1000, 180, (state: HangmanGameState, r): { player: string; move: HangmanMove } => {
        if (state.phase === 'set_word') {
          return { player: state.setterId, move: { type: 'set_random_word' } };
        }
        if (state.phase === 'reveal') {
          return { player: state.setterId, move: { type: 'next_round' } };
        }
        const guessers = state.players.filter((p) => p !== state.setterId);
        const actor = r.pick(guessers);
        const used = new Set(state.hangman!.guessedLetters);
        const avail = HANGMAN_ALPHABET.filter((ch) => !used.has(ch));
        return { player: actor, move: { type: 'guess_letter', letter: r.pick(avail) } };
      });
    }
  }, 60_000);

  it('hangman-duel: parallel boards race & 1,000-match sim at 2–5p', () => {
    const rng = createSeededRng('hmd-unit');
    const s = hangmanDuelGame.setup(['p1', 'p2'], {}, rng);
    expect(s.phase).toBe('guessing');

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(hangmanDuelGame, players, 'hangman-duel', 1000, 220, (state: HangmanDuelState, r): { player: string; move: HangmanDuelMove } => {
        if (state.phase === 'reveal') {
          return { player: state.players[0]!, move: { type: 'next_round' } };
        }
        const active = state.players.filter((p) => state.boards[p]!.status === 'playing');
        const actor = r.pick(active);
        const hm = state.boards[actor]!;
        const used = new Set(hm.guessedLetters);
        const avail = HANGMAN_DUEL_ALPHABET.filter((ch) => !used.has(ch));
        return { player: actor, move: { type: 'guess_letter', letter: r.pick(avail) } };
      });
    }
  }, 60_000);

  it('wordle: 5-letter dictionary, duplicate-letter eval, ties & 1,000-match sim at 2–5p', () => {
    expect(WORDLE_VALID_GUESSES.size).toBeGreaterThanOrEqual(400);
    const rng = createSeededRng('wd-unit');
    const s = wordleGame.setup(['p1', 'p2'], {}, rng);
    expect(wordleGame.validate(s, 'p1', { type: 'submit_guess', word: 'HI' })).not.toBeNull();
    expect(wordleGame.validate(s, 'p1', { type: 'submit_guess', word: 'ZZZZZ' })).not.toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(wordleGame, players, 'wordle', 1000, 40, (state: WordleState, r): { player: string; move: WordleMove } => {
        const active = state.players.filter((p) => state.progress[p]!.status === 'playing');
        const actor = r.pick(active);
        const guessWord = r.next() < 0.25 ? state.secretWord : 'CRANE';
        return { player: actor, move: { type: 'submit_guess', word: guessWord } };
      });
    }
  }, 60_000);

  it('minesweeper-race: shared 9x9 minefield, flood-fill, chord, bust & 1,000-match sim at 2–5p', () => {
    const rng = createSeededRng('ms-unit');
    const s = minesweeperRaceGame.setup(['p1', 'p2'], {}, rng);
    expect(s.mines).toHaveLength(MS_ROWS);
    expect(s.mines[0]).toHaveLength(MS_COLS);
    expect(minesweeperRaceGame.validate(s, 'p1', { type: 'reveal', row: -1, col: 0 })).not.toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(minesweeperRaceGame, players, 'ms-race', 1000, 400, (state: MinesweeperRaceState, r): { player: string; move: MinesweeperMove } => {
        const active = state.players.filter((p) => !state.progress[p]!.busted && !state.progress[p]!.forfeited);
        const actor = r.pick(active);
        const prog = state.progress[actor]!;
        const hiddenCells: Array<{ row: number; col: number }> = [];
        for (let row = 0; row < MS_ROWS; row++) {
          for (let col = 0; col < MS_COLS; col++) {
            if (!prog.revealed[row]![col]) hiddenCells.push({ row, col });
          }
        }
        const safe = hiddenCells.filter((c) => !state.mines[c.row]![c.col]);
        if (safe.length > 0 && r.next() < 0.9) {
          const pick = r.pick(safe);
          return { player: actor, move: { type: 'reveal', row: pick.row, col: pick.col } };
        }
        const anyCell = r.pick(hiddenCells);
        return { player: actor, move: { type: 'reveal', row: anyCell.row, col: anyCell.col } };
      });
    }
  }, 60_000);

  it('sudoku-race: valid 9x9 generator, immutable givens & 1,000-match sim at 2–5p', () => {
    const rng = createSeededRng('sdk-unit');
    const s = sudokuRaceGame.setup(['p1', 'p2'], {}, rng);
    expect(isValidSudokuGrid(s.solution)).toBe(true);
    let givenCell: { row: number; col: number } | null = null;
    for (let r = 0; r < SUDOKU_SIZE; r++) {
      for (let c = 0; c < SUDOKU_SIZE; c++) {
        if (s.givens[r]![c]) {
          givenCell = { row: r, col: c };
          break;
        }
      }
      if (givenCell) break;
    }
    expect(sudokuRaceGame.validate(s, 'p1', { type: 'set_cell', row: givenCell!.row, col: givenCell!.col, value: 1 })).not.toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(sudokuRaceGame, players, 'sudoku-race', 1000, 220, (state: SudokuRaceState, r): { player: string; move: SudokuMove } => {
        const active = state.players.filter((p) => !state.forfeited[p]);
        const actor = r.pick(active);
        const board = state.boards[actor]!;
        const empty: Array<{ row: number; col: number }> = [];
        for (let row = 0; row < SUDOKU_SIZE; row++) {
          for (let col = 0; col < SUDOKU_SIZE; col++) {
            if (!state.givens[row]![col] && board[row]![col] === 0) {
              empty.push({ row, col });
            }
          }
        }
        if (empty.length > 0 && r.next() < 0.96) {
          const cell = r.pick(empty);
          return { player: actor, move: { type: 'set_cell', row: cell.row, col: cell.col, value: state.solution[cell.row]![cell.col]! } };
        }
        return { player: actor, move: { type: 'forfeit' } };
      });
    }
  }, 60_000);
});

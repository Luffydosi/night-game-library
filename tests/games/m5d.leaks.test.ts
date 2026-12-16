import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import {
  hangmanGame,
  hangmanDuelGame,
  wordleGame,
  minesweeperRaceGame,
  sudokuRaceGame,
} from '../../packages/games/src/index';
import { assertNoHiddenInfoLeaks, createCanaryToken } from '../harness/leaks.harness';

describe('Batch M5-D hidden-information leak checks', () => {
  it('never leaks Hangman secretWord to guessers or spectators while guessing', () => {
    const rng = createSeededRng('hm-leak');
    const players = ['p1', 'p2', 'p3'];
    let s = hangmanGame.setup(players, {}, rng);
    s = hangmanGame.apply(s, s.setterId, { type: 'set_word', word: 'ORCHESTRA' }, rng);

    expect(JSON.stringify(hangmanGame.view(s, 'spec1'))).not.toContain('ORCHESTRA');
    assertNoHiddenInfoLeaks({
      game: hangmanGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const secretCanary = createCanaryToken(clone.setterId, 'hm_secret', 0);
        clone.hangman = { ...clone.hangman!, secretWord: secretCanary };
        return {
          stateWithCanaries: clone,
          canariesByPlayer: {
            p1: clone.setterId === 'p1' ? [secretCanary] : [],
            p2: clone.setterId === 'p2' ? [secretCanary] : [],
            p3: clone.setterId === 'p3' ? [secretCanary] : [],
          },
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Hangman Duel secretWord or rival guessed letters before reveal', () => {
    const rng = createSeededRng('hmd-leak');
    const players = ['p1', 'p2', 'p3'];
    let s = hangmanDuelGame.setup(players, {}, rng);
    s = hangmanDuelGame.apply(s, 'p1', { type: 'guess_letter', letter: 'Q' }, rng);

    expect(JSON.stringify(hangmanDuelGame.view(s, 'p1'))).not.toContain(s.secretWord);
    expect(JSON.stringify(hangmanDuelGame.view(s, 'spec1'))).not.toContain(s.secretWord);
    assertNoHiddenInfoLeaks({
      game: hangmanDuelGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const wordCanary = createCanaryToken('shared', 'hmd_word', 0);
        const letterCanary = createCanaryToken('p1', 'hmd_guess', 0);
        clone.secretWord = wordCanary;
        clone.boards.p1 = { ...clone.boards.p1!, guessedLetters: [letterCanary] };
        return {
          stateWithCanaries: clone,
          canariesByPlayer: { p1: [letterCanary], p2: [], p3: [] },
          sharedCanaries: [wordCanary],
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Wordle secretWord or rival guess words before done', () => {
    const rng = createSeededRng('wd-leak');
    const players = ['p1', 'p2', 'p3'];
    let s = wordleGame.setup(players, {}, rng);
    s = wordleGame.apply(s, 'p1', { type: 'submit_guess', word: 'CRANE' }, rng);

    expect(JSON.stringify(wordleGame.view(s, 'p2'))).not.toContain('CRANE');
    expect(JSON.stringify(wordleGame.view(s, 'spec1'))).not.toContain('CRANE');
    assertNoHiddenInfoLeaks({
      game: wordleGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const secretCanary = createCanaryToken('shared', 'wd_secret', 0);
        const guessCanary = createCanaryToken('p1', 'wd_guess', 0);
        clone.secretWord = secretCanary;
        clone.progress.p1!.guesses[0]!.word = guessCanary;
        return {
          stateWithCanaries: clone,
          canariesByPlayer: { p1: [guessCanary], p2: [], p3: [] },
          sharedCanaries: [secretCanary],
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never exposes Minesweeper Race mine layout or Sudoku Race solution before done', () => {
    const rng = createSeededRng('ms-sdk-leak');
    const players = ['p1', 'p2', 'p3'];

    const ms = minesweeperRaceGame.setup(players, {}, rng);
    for (const viewer of [...players, 'spec1']) {
      const v = minesweeperRaceGame.view(ms, viewer) as Record<string, unknown>;
      expect(v.mines).toBeUndefined();
      expect(JSON.stringify(v)).not.toContain('"mine"');
    }

    const sdk = sudokuRaceGame.setup(players, {}, rng);
    for (const viewer of [...players, 'spec1']) {
      const v = sudokuRaceGame.view(sdk, viewer) as Record<string, unknown>;
      expect(v.solution).toBeNull();
      expect(v.boards).toBeUndefined();
    }
  });
});

import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../core/rng';
import {
  createHangmanState,
  createScrabbleBag,
  detectTabooViolation,
  drawScrabbleTiles,
  evaluateWordleGuess,
  generateCodenamesDuetKey,
  generateCodenamesKey,
  getHangmanMaskedWord,
  guessHangmanLetter,
  isKnownEnglishWord,
  scoreWordTiles,
  WORDLE_ANSWER_WORDS,
} from './index';

describe('word engine', () => {
  it('bundles clean English words and 5-letter Wordle bank', () => {
    expect(WORDLE_ANSWER_WORDS.length).toBeGreaterThanOrEqual(400);
    for (const w of WORDLE_ANSWER_WORDS) {
      expect(w).toMatch(/^[A-Z]{5}$/);
    }
    expect(isKnownEnglishWord('apple')).toBe(true);
    expect(isKnownEnglishWord('elephant')).toBe(true);
    expect(isKnownEnglishWord('zzzzqqqx')).toBe(false);
  });

  it('evaluates Wordle guesses accurately including duplicate letters', () => {
    expect(evaluateWordleGuess('APPLE', 'APPLE')).toEqual([
      'green',
      'green',
      'green',
      'green',
      'green',
    ]);

    // Target APPLE (two P's at 1,2); Guess POPPY -> P(0)=yellow, O(1)=grey, P(2)=green, P(3)=grey, Y(4)=grey
    expect(evaluateWordleGuess('POPPY', 'APPLE')).toEqual([
      'yellow',
      'grey',
      'green',
      'grey',
      'grey',
    ]);

    // Target ROBOT (two O's at 1,3); Guess FLOOR -> F=grey, L=grey, O(2)=yellow, O(3)=green, R(4)=yellow
    expect(evaluateWordleGuess('FLOOR', 'ROBOT')).toEqual([
      'grey',
      'grey',
      'yellow',
      'green',
      'yellow',
    ]);

    // Target CRANE (one A at 2); Guess ALONE -> A(0)=yellow, L(1)=grey, O(2)=grey, N(3)=green, E(4)=green
    expect(evaluateWordleGuess('ALONE', 'CRANE')).toEqual([
      'yellow',
      'grey',
      'grey',
      'green',
      'green',
    ]);
  });

  it('builds a 100-tile Scrabble bag and scores tiles correctly', () => {
    const rng = createSeededRng('scrabble');
    const bag = createScrabbleBag(rng);
    expect(bag).toHaveLength(100);
    expect(bag.filter((t) => t.isBlank)).toHaveLength(2);
    expect(scoreWordTiles('QUIZ')).toBe(22);

    const draw = drawScrabbleTiles(bag, 7);
    expect(draw.drawn).toHaveLength(7);
    expect(draw.bag).toHaveLength(93);
  });

  it('tracks Hangman guesses, masked word, win, and loss', () => {
    let h = createHangmanState('CAT', 2);
    expect(getHangmanMaskedWord(h)).toBe('___');

    h = guessHangmanLetter(h, 'c');
    expect(getHangmanMaskedWord(h)).toBe('C__');
    h = guessHangmanLetter(h, 'z');
    expect(h.wrongGuesses).toBe(1);
    expect(h.status).toBe('playing');

    h = guessHangmanLetter(h, 'a');
    h = guessHangmanLetter(h, 't');
    expect(h.status).toBe('won');

    let lost = createHangmanState('CAT', 2);
    lost = guessHangmanLetter(lost, 'x');
    lost = guessHangmanLetter(lost, 'y');
    expect(lost.status).toBe('lost');
  });

  it('detects Taboo forbidden-word and target-word violations', () => {
    const clean = detectTabooViolation(
      'An orange crunchy vegetable bunnies love',
      'CARROT',
      ['root', 'garden', 'soup', 'salad', 'stew']
    );
    expect(clean.violated).toBe(false);

    const dirty = detectTabooViolation(
      'Bunnies eat this garden vegetable',
      'CARROT',
      ['root', 'garden', 'soup', 'salad', 'stew']
    );
    expect(dirty.violated).toBe(true);
    expect(dirty.matchedWords).toContain('garden');

    const rootMatch = detectTabooViolation(
      'Lots of carrots in a bowl',
      'CARROT',
      ['root']
    );
    expect(rootMatch.violated).toBe(true);
  });

  it('generates valid Codenames 5x5 and Duet keys', () => {
    const rng = createSeededRng('codenames');
    const key = generateCodenamesKey('red', rng);
    expect(key.board).toHaveLength(25);
    expect(key.board.filter((c) => c === 'red')).toHaveLength(9);
    expect(key.board.filter((c) => c === 'blue')).toHaveLength(8);
    expect(key.board.filter((c) => c === 'neutral')).toHaveLength(7);
    expect(key.board.filter((c) => c === 'assassin')).toHaveLength(1);

    const duet = generateCodenamesDuetKey(rng);
    expect(duet.sideA).toHaveLength(25);
    expect(duet.sideB).toHaveLength(25);
    expect(duet.sideA.filter((c) => c === 'green')).toHaveLength(9);
    expect(duet.sideB.filter((c) => c === 'green')).toHaveLength(9);
    expect(duet.sideA.filter((c) => c === 'assassin')).toHaveLength(3);
    expect(duet.sideB.filter((c) => c === 'assassin')).toHaveLength(3);

    let totalUniqueGreen = 0;
    for (let i = 0; i < 25; i++) {
      if (duet.sideA[i] === 'green' || duet.sideB[i] === 'green') {
        totalUniqueGreen++;
      }
    }
    expect(totalUniqueGreen).toBe(15);
  });
});

import { describe, expect, it } from 'vitest';
import {
  addStroke,
  advanceTelephoneRound,
  canAddStroke,
  clearStrokes,
  createDrawState,
  createTelephoneBook,
  getAssignedChainOwner,
  isFuzzyGuessMatch,
  isTelephoneRoundComplete,
  levenshteinDistance,
  resetTurnStrokeCounts,
  submitTelephoneEntry,
  undoLastStroke,
} from './index';

describe('draw engine', () => {
  it('stores normalized [0..1] strokes, supports undo/clear, and enforces 1-stroke-per-turn guard', () => {
    let draw = createDrawState({ strokesPerTurnLimit: 1 });
    expect(canAddStroke(draw, 'p1')).toBeNull();

    draw = addStroke(draw, {
      playerId: 'p1',
      color: '#ff0000',
      width: 4,
      points: [
        { x: -0.2, y: 0.5 },
        { x: 1.4, y: 0.9 },
      ],
    });
    expect(draw.strokes).toHaveLength(1);
    expect(draw.strokes[0]!.points).toEqual([
      { x: 0, y: 0.5 },
      { x: 1, y: 0.9 },
    ]);
    expect(canAddStroke(draw, 'p1')).not.toBeNull();
    expect(() =>
      addStroke(draw, {
        playerId: 'p1',
        color: '#000',
        width: 2,
        points: [{ x: 0.2, y: 0.2 }],
      })
    ).toThrow();

    draw = undoLastStroke(draw, 'p1');
    expect(draw.strokes).toHaveLength(0);
    expect(canAddStroke(draw, 'p1')).toBeNull();

    draw = addStroke(draw, {
      playerId: 'p1',
      color: '#000',
      width: 2,
      points: [{ x: 0.1, y: 0.1 }],
    });
    draw = resetTurnStrokeCounts(draw);
    expect(canAddStroke(draw, 'p1')).toBeNull();

    draw = clearStrokes(draw);
    expect(draw.strokes).toHaveLength(0);
  });

  it('rotates Gartic Phone telephone book chains across rounds', () => {
    let book = createTelephoneBook(['p1', 'p2', 'p3']);
    expect(getAssignedChainOwner(book, 'p1')).toBe('p1');
    expect(getAssignedChainOwner(book, 'p2')).toBe('p2');

    book = submitTelephoneEntry(book, 'p1', { kind: 'prompt', text: 'flying cat' });
    book = submitTelephoneEntry(book, 'p2', { kind: 'prompt', text: 'disco frog' });
    expect(isTelephoneRoundComplete(book)).toBe(false);
    book = submitTelephoneEntry(book, 'p3', { kind: 'prompt', text: 'lava lamp' });
    expect(isTelephoneRoundComplete(book)).toBe(true);

    book = advanceTelephoneRound(book);
    expect(book.round).toBe(1);
    expect(getAssignedChainOwner(book, 'p2')).toBe('p1');
    expect(getAssignedChainOwner(book, 'p3')).toBe('p2');
    expect(getAssignedChainOwner(book, 'p1')).toBe('p3');
  });

  it('performs fuzzy guess matching via normalization & Levenshtein distance', () => {
    expect(levenshteinDistance('elephant', 'elefant')).toBe(2);
    expect(isFuzzyGuessMatch('  Pizza! ', 'pizza')).toBe(true);
    expect(isFuzzyGuessMatch('elephnt', 'elephant')).toBe(true);
    expect(isFuzzyGuessMatch('banana', 'elephant')).toBe(false);
    expect(isFuzzyGuessMatch('the Eiffel Tower', 'eiffel tower', { allowSubstring: true })).toBe(true);
  });
});

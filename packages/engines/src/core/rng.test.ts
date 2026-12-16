import { describe, expect, it } from 'vitest';
import { createCryptoRng, createSeededRng } from './rng';

describe('RNG utilities', () => {
  it('produces identical sequences for identical string and numeric seeds', () => {
    const a = createSeededRng('night-game-library');
    const b = createSeededRng('night-game-library');
    const c = createSeededRng('different-seed');

    const seqA = Array.from({ length: 20 }, () => a.next());
    const seqB = Array.from({ length: 20 }, () => b.next());
    const seqC = Array.from({ length: 20 }, () => c.next());

    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);

    const n1 = createSeededRng(42);
    const n2 = createSeededRng(42);
    expect(Array.from({ length: 10 }, () => n1.int(1000))).toEqual(
      Array.from({ length: 10 }, () => n2.int(1000))
    );
  });

  it('bounds next() to [0, 1) and int(max) to [0, max)', () => {
    const rng = createSeededRng(123456);
    for (let i = 0; i < 2000; i++) {
      const f = rng.next();
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThan(1);

      const n = rng.int(7);
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(7);
    }

    expect(() => rng.int(0)).toThrow(RangeError);
    expect(() => rng.int(-3)).toThrow(RangeError);
    expect(() => rng.int(2.5)).toThrow(RangeError);
  });

  it('shuffles without mutating input and preserves all elements', () => {
    const rng = createSeededRng('shuffle-test');
    const original = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const shuffled = rng.shuffle(original);

    expect(original).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(shuffled).toHaveLength(original.length);
    expect([...shuffled].sort((x, y) => x - y)).toEqual(original);
    expect(shuffled).not.toEqual(original);
  });

  it('throws on pick from empty array and picks valid items otherwise', () => {
    const rng = createSeededRng('pick-test');
    expect(() => rng.pick([])).toThrow(RangeError);
    const items = ['a', 'b', 'c'] as const;
    for (let i = 0; i < 50; i++) {
      expect(items).toContain(rng.pick(items));
    }
  });

  it('provides a functional Web Crypto RNG', () => {
    const rng = createCryptoRng();
    for (let i = 0; i < 100; i++) {
      const v = rng.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      const roll = rng.int(6);
      expect(roll).toBeGreaterThanOrEqual(0);
      expect(roll).toBeLessThan(6);
    }
    const deck = [1, 2, 3, 4, 5];
    const shuffled = rng.shuffle(deck);
    expect(shuffled.sort((a, b) => a - b)).toEqual(deck);
  });
});

import { describe, expect, it } from 'vitest';
import {
  computeLockoutRemainingMs,
  formatCountdownMmSs,
  generatePassphrase,
  PASSPHRASE_WORDS,
  secureRandomInt,
} from './passphrase';

describe('passphrase generator & lockout helpers', () => {
  it('has a curated dictionary of at least 256 unique lowercase words', () => {
    expect(PASSPHRASE_WORDS.length).toBeGreaterThanOrEqual(256);
    const unique = new Set(PASSPHRASE_WORDS);
    expect(unique.size).toBe(PASSPHRASE_WORDS.length);
    for (const w of PASSPHRASE_WORDS) {
      expect(w).toMatch(/^[a-z]+$/);
    }
  });

  it('generates a 4-word passphrase by default using crypto.getRandomValues', () => {
    const phrase = generatePassphrase();
    const parts = phrase.split('-');
    expect(parts).toHaveLength(4);
    for (const word of parts) {
      expect(PASSPHRASE_WORDS).toContain(word);
    }
  });

  it('rejects out-of-range word counts', () => {
    expect(() => generatePassphrase(2)).toThrow(RangeError);
    expect(() => generatePassphrase(13)).toThrow(RangeError);
  });

  it('performs unbiased rejection sampling without modulo bias', () => {
    // For maxExclusive = 1_000_000_000, limit = 4_000_000_000 (< 2^32)
    const maxExclusive = 1_000_000_000;
    const limit = 0x1_0000_0000 - (0x1_0000_0000 % maxExclusive);
    const sequence = [limit, limit + 42, 5];
    let cursor = 0;
    const mockCrypto = {
      getRandomValues<T extends ArrayBufferView<ArrayBuffer>>(arr: T): T {
        const view = new Uint32Array(arr.buffer, arr.byteOffset, 1);
        view[0] = sequence[cursor++] ?? 0;
        return arr;
      },
    };
    expect(secureRandomInt(maxExclusive, mockCrypto)).toBe(5);
    expect(cursor).toBe(3);
  });

  it('computes and formats lockout countdown cleanly', () => {
    expect(computeLockoutRemainingMs(null, 1000)).toBe(0);
    expect(computeLockoutRemainingMs(1000, 1500)).toBe(0);
    expect(computeLockoutRemainingMs(65_500, 1000)).toBe(64_500);
    expect(formatCountdownMmSs(64_500)).toBe('01:05');
    expect(formatCountdownMmSs(0)).toBe('00:00');
  });
});

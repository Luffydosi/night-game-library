import type { Rng } from './types';

function fnv1a32(input: string, initialSeed = 0x811c9dc5): number {
  let hash = initialSeed >>> 0;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

function splitMix32(stateRef: { v: number }): number {
  stateRef.v = (stateRef.v + 0x9e3779b9) >>> 0;
  let z = stateRef.v;
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
  return (z ^ (z >>> 16)) >>> 0;
}

function seedToFourWords(seed: string | number): [number, number, number, number] {
  let base: number;
  let salt: number;
  if (typeof seed === 'string') {
    base = fnv1a32(seed, 0x811c9dc5);
    salt = fnv1a32(seed, 0x9e3779b1);
  } else {
    const normalized = Number.isFinite(seed) ? seed : 0;
    const intPart = Math.trunc(normalized) >>> 0;
    const fracPart = Math.trunc((normalized - Math.trunc(normalized)) * 4294967296) >>> 0;
    base = (intPart ^ Math.imul(fracPart, 0x85ebca6b)) >>> 0;
    salt = (fracPart ^ 0x9e3779b9) >>> 0;
  }

  const ref = { v: (base ^ Math.imul(salt, 0xc2b2ae35)) >>> 0 };
  let s0 = splitMix32(ref);
  let s1 = splitMix32(ref);
  let s2 = splitMix32(ref);
  let s3 = splitMix32(ref);

  if ((s0 | s1 | s2 | s3) === 0) {
    s0 = 0x6d2b79f5;
    s1 = 0x9e3779b9;
    s2 = 0x85ebca6b;
    s3 = 0xc2b2ae35;
  }
  return [s0, s1, s2, s3];
}

function buildRngHelpers(nextUint32: () => number): Rng {
  const next = (): number => nextUint32() / 4294967296;

  const int = (maxExclusive: number): number => {
    if (!Number.isInteger(maxExclusive) || maxExclusive <= 0 || maxExclusive > 0x1_0000_0000) {
      throw new RangeError(
        `Rng.int expects a positive integer <= 2^32, received ${String(maxExclusive)}`
      );
    }
    if (maxExclusive === 1) return 0;

    // Rejection sampling avoids modulo bias across the full 32-bit range.
    const range = 0x1_0000_0000;
    const limit = range - (range % maxExclusive);
    let sample = nextUint32();
    while (sample >= limit) {
      sample = nextUint32();
    }
    return sample % maxExclusive;
  };

  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) {
      throw new RangeError('Rng.pick requires a non-empty array');
    }
    return items[int(items.length)]!;
  };

  const shuffle = <T>(items: readonly T[]): T[] => {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(i + 1);
      const tmp = out[i]!;
      out[i] = out[j]!;
      out[j] = tmp;
    }
    return out;
  };

  return { next, int, pick, shuffle };
}

/**
 * Deterministic xorshift128 PRNG for unit tests and 1,000-match simulations.
 */
export function createSeededRng(seed: string | number): Rng {
  let [s0, s1, s2, s3] = seedToFourWords(seed);

  const nextUint32 = (): number => {
    const t = (s0 ^ (s0 << 11)) >>> 0;
    s0 = s1;
    s1 = s2;
    s2 = s3;
    s3 = (s3 ^ (s3 >>> 19) ^ t ^ (t >>> 8)) >>> 0;
    return s3;
  };

  return buildRngHelpers(nextUint32);
}

/**
 * Cryptographically strong PRNG backed by Web Crypto API for server production.
 */
export function createCryptoRng(): Rng {
  const cryptoObj = (
    globalThis as {
      crypto?: { getRandomValues?: <T extends ArrayBufferView>(array: T) => T };
    }
  ).crypto;
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
    throw new Error('Web Crypto getRandomValues is not available in this runtime');
  }

  const buf = new Uint32Array(1);
  const nextUint32 = (): number => {
    cryptoObj.getRandomValues!(buf);
    return buf[0]!;
  };

  return buildRngHelpers(nextUint32);
}

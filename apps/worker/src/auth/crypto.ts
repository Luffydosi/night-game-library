import { PLAYER_BADGE_PALETTE } from '@ngl/engines';
import type { Env } from '../env';

export const DEFAULT_PBKDF2_ITERATIONS = 50_000;

const encoder = new TextEncoder();

export function getPbkdf2Iterations(env?: Pick<Env, 'PBKDF2_ITERATIONS'>): number {
  const raw = env?.PBKDF2_ITERATIONS;
  if (!raw) return DEFAULT_PBKDF2_ITERATIONS;
  const parsed = Number(raw);
  if (Number.isInteger(parsed) && parsed >= 1_000 && parsed <= 200_000) {
    return parsed;
  }
  return DEFAULT_PBKDF2_ITERATIONS;
}

export function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

export function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function toBase64Url(bytes: Uint8Array): string {
  return toBase64(bytes)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export function toHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i]!.toString(16).padStart(2, '0');
  }
  return out;
}

export function randomBytes(length: number): Uint8Array {
  const buf = new Uint8Array(length);
  crypto.getRandomValues(buf);
  return buf;
}

export function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i]! ^ b[i]!;
  }
  return diff === 0;
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
  return toHex(new Uint8Array(digest));
}

export async function hashPassphrase(
  passphrase: string,
  options?: {
    saltBase64?: string;
    iterations?: number;
  }
): Promise<{ passHash: string; salt: string; iterations: number }> {
  const iterations = options?.iterations ?? DEFAULT_PBKDF2_ITERATIONS;
  const saltBytes = options?.saltBase64
    ? fromBase64(options.saltBase64)
    : randomBytes(16);
  const salt = options?.saltBase64 ?? toBase64(saltBytes);

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  const derivedB64 = toBase64(new Uint8Array(bits));
  return {
    passHash: `pbkdf2$${iterations}$${derivedB64}`,
    salt,
    iterations,
  };
}

export async function verifyPassphrase(
  passphrase: string,
  storedHash: string,
  storedSalt: string,
  fallbackIterations = DEFAULT_PBKDF2_ITERATIONS
): Promise<boolean> {
  let iterations = fallbackIterations;
  let expectedB64 = storedHash;

  if (storedHash.startsWith('pbkdf2$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 3) return false;
    const parsedIter = Number(parts[1]);
    if (!Number.isInteger(parsedIter) || parsedIter < 1) return false;
    iterations = parsedIter;
    expectedB64 = parts[2]!;
  }

  let expectedBytes: Uint8Array;
  let saltBytes: Uint8Array;
  try {
    expectedBytes = fromBase64(expectedB64);
    saltBytes = fromBase64(storedSalt);
  } catch {
    return false;
  }

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    expectedBytes.length * 8
  );

  return timingSafeEqualBytes(new Uint8Array(bits), expectedBytes);
}

/**
 * Normalize recovery/invite codes for user ergonomics (case-insensitive, ignore whitespace/hyphens).
 */
export function normalizeSecretCode(code: string): string {
  return code.trim().replace(/[\s-]+/g, '').toLowerCase();
}

/**
 * Generates a 128-bit high-entropy printed recovery code formatted in 4-char groups.
 */
export function generateRecoveryCode(): string {
  const hex = toHex(randomBytes(16)).toUpperCase();
  return hex.match(/.{1,4}/g)!.join('-');
}

/**
 * Generates a 128-bit one-time invite code formatted in 4-char groups.
 */
export function generateInviteCode(): string {
  const hex = toHex(randomBytes(16)).toUpperCase();
  return hex.match(/.{1,4}/g)!.join('-');
}

/**
 * Hashes a high-entropy recovery code using salted HMAC-SHA-256 (<0.1ms CPU).
 */
export async function hashRecoveryCode(
  recoveryCode: string,
  saltBase64?: string
): Promise<{ recoveryHash: string; recoverySalt: string }> {
  const normalized = normalizeSecretCode(recoveryCode);
  const saltBytes = saltBase64 ? fromBase64(saltBase64) : randomBytes(16);
  const recoverySalt = saltBase64 ?? toBase64(saltBytes);

  const hmacKey = await crypto.subtle.importKey(
    'raw',
    saltBytes as BufferSource,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', hmacKey, encoder.encode(normalized));
  return {
    recoveryHash: toBase64(new Uint8Array(sig)),
    recoverySalt,
  };
}

export async function verifyRecoveryCode(
  recoveryCode: string,
  storedHash: string,
  storedSalt: string
): Promise<boolean> {
  const normalized = normalizeSecretCode(recoveryCode);
  if (!normalized) return false;
  let expectedBytes: Uint8Array;
  let saltBytes: Uint8Array;
  try {
    expectedBytes = fromBase64(storedHash);
    saltBytes = fromBase64(storedSalt);
  } catch {
    return false;
  }

  const hmacKey = await crypto.subtle.importKey(
    'raw',
    saltBytes as BufferSource,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', hmacKey, encoder.encode(normalized));
  return timingSafeEqualBytes(new Uint8Array(sig), expectedBytes);
}

export function generateSessionToken(): string {
  return toBase64Url(randomBytes(32));
}

export function normalizeUsername(raw: string): string | null {
  const normalized = raw.trim().toLowerCase();
  if (!/^[a-z0-9_-]{2,24}$/.test(normalized)) {
    return null;
  }
  return normalized;
}

export function pickDefaultAvatar(index: number): string {
  const badge = PLAYER_BADGE_PALETTE[index % PLAYER_BADGE_PALETTE.length]!;
  return badge.token;
}

export function isValidAvatar(avatar: string): boolean {
  return PLAYER_BADGE_PALETTE.some((b) => b.token === avatar);
}

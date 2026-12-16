import type { AuthUserDto } from '@ngl/engines';
import type { Env } from '../env';
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  parseCookies,
} from '../http';
import { generateSessionToken, sha256Hex } from './crypto';

export interface UserRow {
  id: string;
  username: string;
  display_name: string;
  pass_hash: string;
  salt: string;
  avatar: string;
  recovery_hash: string;
  recovery_salt: string;
  failed_attempts: number;
  locked_until: number;
  created_at: number;
}

export interface AuthenticatedSession {
  user: AuthUserDto;
  tokenHash: string;
  deviceName: string;
  expiresAt: number;
}

export function toAuthUserDto(row: Pick<UserRow, 'id' | 'username' | 'display_name' | 'avatar' | 'created_at'>): AuthUserDto {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    avatar: row.avatar,
    createdAt: row.created_at,
  };
}

export async function createSessionRecord(
  db: D1Database,
  userId: string,
  deviceName: string,
  nowMs = Date.now()
): Promise<{ token: string; tokenHash: string; expiresAt: number }> {
  const token = generateSessionToken();
  const tokenHash = await sha256Hex(token);
  const expiresAt = nowMs + SESSION_DURATION_MS;
  const cleanDevice = deviceName.trim().slice(0, 64) || 'Web Browser';

  await db
    .prepare(
      'INSERT INTO sessions (token_hash, user_id, expires_at, device_name, created_at) VALUES (?, ?, ?, ?, ?)'
    )
    .bind(tokenHash, userId, expiresAt, cleanDevice, nowMs)
    .run();

  return { token, tokenHash, expiresAt };
}

export async function authenticateRequest(
  request: Request,
  env: Env,
  nowMs = Date.now()
): Promise<AuthenticatedSession | null> {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;

  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT
      s.token_hash,
      s.expires_at,
      s.device_name,
      u.id,
      u.username,
      u.display_name,
      u.avatar,
      u.created_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?`
  )
    .bind(tokenHash, nowMs)
    .first<{
      token_hash: string;
      expires_at: number;
      device_name: string;
      id: string;
      username: string;
      display_name: string;
      avatar: string;
      created_at: number;
    }>();

  if (!row) return null;

  return {
    user: toAuthUserDto(row),
    tokenHash: row.token_hash,
    deviceName: row.device_name,
    expiresAt: row.expires_at,
  };
}

export async function deleteSessionByHash(
  db: D1Database,
  tokenHash: string
): Promise<void> {
  await db
    .prepare('DELETE FROM sessions WHERE token_hash = ?')
    .bind(tokenHash)
    .run();
}

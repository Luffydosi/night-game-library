import type { Env } from '../env';
import {
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  errorJson,
  json,
  parseJsonBody,
} from '../http';
import {
  generateInviteCode,
  generateRecoveryCode,
  getPbkdf2Iterations,
  hashPassphrase,
  hashRecoveryCode,
  isValidAvatar,
  normalizeSecretCode,
  normalizeUsername,
  pickDefaultAvatar,
  sha256Hex,
  verifyPassphrase,
  verifyRecoveryCode,
} from '../auth/crypto';
import {
  authenticateRequest,
  createSessionRecord,
  deleteSessionByHash,
  toAuthUserDto,
  type UserRow,
} from '../auth/session';

export const MAX_GROUP_MEMBERS = 5;
export const LOCKOUT_MAX_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

interface AuthPayload {
  username?: unknown;
  displayName?: unknown;
  passphrase?: unknown;
  inviteCode?: unknown;
  deviceName?: unknown;
  avatar?: unknown;
  recoveryCode?: unknown;
  newPassphrase?: unknown;
}

function validatePassphrase(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (raw.length < 4 || raw.length > 256) return null;
  return raw;
}

function cleanDisplayName(raw: unknown, fallbackUsername: string): string {
  if (typeof raw === 'string') {
    const trimmed = raw.trim().slice(0, 32);
    if (trimmed.length >= 1) return trimmed;
  }
  return fallbackUsername;
}

function cleanDeviceName(raw: unknown, request: Request): string {
  if (typeof raw === 'string') {
    const trimmed = raw.trim().slice(0, 64);
    if (trimmed.length >= 1) return trimmed;
  }
  const ua = request.headers.get('User-Agent');
  if (ua && ua.trim()) return ua.trim().slice(0, 64);
  return 'Web Browser';
}

export async function handleAuthRoutes(
  request: Request,
  env: Env,
  pathname: string
): Promise<Response | null> {
  const method = request.method.toUpperCase();

  if (pathname === '/api/auth/status' && method === 'GET') {
    const row = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM users').first<{
      cnt: number;
    }>();
    const memberCount = Number(row?.cnt ?? 0);
    return json({
      initialized: memberCount > 0,
      memberCount,
      maxMembers: MAX_GROUP_MEMBERS,
    });
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return errorJson(401, 'UNAUTHORIZED', 'Authentication required');
    }
    return json({ user: session.user });
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    const session = await authenticateRequest(request, env);
    if (session) {
      await deleteSessionByHash(env.DB, session.tokenHash);
    }
    return json(
      { ok: true },
      {
        headers: {
          'Set-Cookie': buildClearSessionCookieHeader(request),
        },
      }
    );
  }

  if (pathname === '/api/auth/setup' && method === 'POST') {
    const body = await parseJsonBody<AuthPayload>(request);
    if (!body) {
      return errorJson(400, 'INVALID_JSON', 'Expected JSON object body');
    }

    const username =
      typeof body.username === 'string' ? normalizeUsername(body.username) : null;
    if (!username) {
      return errorJson(
        400,
        'INVALID_USERNAME',
        'Username must be 2-24 chars [a-z0-9_-]'
      );
    }

    const passphrase = validatePassphrase(body.passphrase);
    if (!passphrase) {
      return errorJson(
        400,
        'INVALID_PASSPHRASE',
        'Passphrase must be 4-256 characters'
      );
    }

    const displayName = cleanDisplayName(body.displayName, username);
    const deviceName = cleanDeviceName(body.deviceName, request);
    const avatar =
      typeof body.avatar === 'string' && isValidAvatar(body.avatar)
        ? body.avatar
        : pickDefaultAvatar(0);

    const userId = crypto.randomUUID();
    const now = Date.now();
    const iterations = getPbkdf2Iterations(env);
    const recoveryCode = generateRecoveryCode();

    const [{ passHash, salt }, { recoveryHash, recoverySalt }] = await Promise.all([
      hashPassphrase(passphrase, { iterations }),
      hashRecoveryCode(recoveryCode),
    ]);

    const insertResult = await env.DB.prepare(
      `INSERT INTO users (
        id, username, display_name, pass_hash, salt, avatar,
        recovery_hash, recovery_salt, failed_attempts, locked_until, created_at
      )
      SELECT ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?
      WHERE (SELECT COUNT(*) FROM users) = 0`
    )
      .bind(
        userId,
        username,
        displayName,
        passHash,
        salt,
        avatar,
        recoveryHash,
        recoverySalt,
        now
      )
      .run();

    if ((insertResult.meta.changes ?? 0) === 0) {
      return errorJson(
        409,
        'ALREADY_INITIALIZED',
        'Group is already initialized; registration requires an invite code'
      );
    }

    const session = await createSessionRecord(env.DB, userId, deviceName, now);
    const user = toAuthUserDto({
      id: userId,
      username,
      display_name: displayName,
      avatar,
      created_at: now,
    });

    return json(
      { user, recoveryCode },
      {
        status: 201,
        headers: {
          'Set-Cookie': buildSessionCookieHeader(session.token, request),
        },
      }
    );
  }

  if (pathname === '/api/auth/register' && method === 'POST') {
    const body = await parseJsonBody<AuthPayload>(request);
    if (!body) {
      return errorJson(400, 'INVALID_JSON', 'Expected JSON object body');
    }

    const username =
      typeof body.username === 'string' ? normalizeUsername(body.username) : null;
    if (!username) {
      return errorJson(
        400,
        'INVALID_USERNAME',
        'Username must be 2-24 chars [a-z0-9_-]'
      );
    }

    const passphrase = validatePassphrase(body.passphrase);
    if (!passphrase) {
      return errorJson(
        400,
        'INVALID_PASSPHRASE',
        'Passphrase must be 4-256 characters'
      );
    }

    const rawInvite =
      typeof body.inviteCode === 'string' ? normalizeSecretCode(body.inviteCode) : '';
    if (!rawInvite) {
      return errorJson(400, 'INVALID_INVITE', 'A valid one-time invite code is required');
    }

    const codeHash = await sha256Hex(rawInvite);
    const displayName = cleanDisplayName(body.displayName, username);
    const deviceName = cleanDeviceName(body.deviceName, request);

    const countRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM users').first<{
      cnt: number;
    }>();
    const currentCount = Number(countRow?.cnt ?? 0);
    if (currentCount >= MAX_GROUP_MEMBERS) {
      return errorJson(
        403,
        'GROUP_FULL',
        `This private group already has the maximum ${MAX_GROUP_MEMBERS} accounts`
      );
    }

    const avatar =
      typeof body.avatar === 'string' && isValidAvatar(body.avatar)
        ? body.avatar
        : pickDefaultAvatar(currentCount);

    const userId = crypto.randomUUID();
    const now = Date.now();
    const iterations = getPbkdf2Iterations(env);
    const recoveryCode = generateRecoveryCode();

    const [{ passHash, salt }, { recoveryHash, recoverySalt }] = await Promise.all([
      hashPassphrase(passphrase, { iterations }),
      hashRecoveryCode(recoveryCode),
    ]);

    const batchResults = await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO users (
          id, username, display_name, pass_hash, salt, avatar,
          recovery_hash, recovery_salt, failed_attempts, locked_until, created_at
        )
        SELECT ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?
        WHERE (SELECT COUNT(*) FROM users) < ?
          AND EXISTS (SELECT 1 FROM invites WHERE code_hash = ? AND used_by IS NULL)
          AND NOT EXISTS (SELECT 1 FROM users WHERE username = ?)`
      ).bind(
        userId,
        username,
        displayName,
        passHash,
        salt,
        avatar,
        recoveryHash,
        recoverySalt,
        now,
        MAX_GROUP_MEMBERS,
        codeHash,
        username
      ),
      env.DB.prepare(
        `UPDATE invites
         SET used_by = ?, used_at = ?
         WHERE code_hash = ?
           AND used_by IS NULL
           AND EXISTS (SELECT 1 FROM users WHERE id = ?)`
      ).bind(userId, now, codeHash, userId),
    ]);

    const userChanges = batchResults[0]?.meta.changes ?? 0;
    const inviteChanges = batchResults[1]?.meta.changes ?? 0;

    if (userChanges !== 1 || inviteChanges !== 1) {
      if (userChanges === 1 && inviteChanges !== 1) {
        await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(userId).run();
      }

      const [recheckCount, existingUser, existingInvite] = await Promise.all([
        env.DB.prepare('SELECT COUNT(*) AS cnt FROM users').first<{ cnt: number }>(),
        env.DB.prepare('SELECT id FROM users WHERE username = ?').bind(username).first<{ id: string }>(),
        env.DB.prepare('SELECT used_by FROM invites WHERE code_hash = ?')
          .bind(codeHash)
          .first<{ used_by: string | null }>(),
      ]);

      if (Number(recheckCount?.cnt ?? 0) >= MAX_GROUP_MEMBERS) {
        return errorJson(
          403,
          'GROUP_FULL',
          `This private group already has the maximum ${MAX_GROUP_MEMBERS} accounts`
        );
      }
      if (existingUser) {
        return errorJson(409, 'USERNAME_TAKEN', 'Username is already taken');
      }
      if (!existingInvite || existingInvite.used_by !== null) {
        return errorJson(400, 'INVALID_INVITE', 'Invite code is invalid or already used');
      }
      return errorJson(400, 'REGISTER_FAILED', 'Unable to register account');
    }

    const session = await createSessionRecord(env.DB, userId, deviceName, now);
    const user = toAuthUserDto({
      id: userId,
      username,
      display_name: displayName,
      avatar,
      created_at: now,
    });

    return json(
      { user, recoveryCode },
      {
        status: 201,
        headers: {
          'Set-Cookie': buildSessionCookieHeader(session.token, request),
        },
      }
    );
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = await parseJsonBody<AuthPayload>(request);
    if (!body) {
      return errorJson(400, 'INVALID_JSON', 'Expected JSON object body');
    }

    const username =
      typeof body.username === 'string' ? normalizeUsername(body.username) : null;
    const passphrase = typeof body.passphrase === 'string' ? body.passphrase : '';
    if (!username || !passphrase) {
      return errorJson(400, 'INVALID_INPUT', 'Username and passphrase are required');
    }

    const userRow = await env.DB.prepare(
      'SELECT * FROM users WHERE username = ?'
    )
      .bind(username)
      .first<UserRow>();

    if (!userRow) {
      return errorJson(401, 'INVALID_CREDENTIALS', 'Invalid username or passphrase');
    }

    const now = Date.now();
    if (userRow.locked_until > now) {
      const retryAfterMs = userRow.locked_until - now;
      return errorJson(
        429,
        'ACCOUNT_LOCKED',
        'Account temporarily locked due to too many failed attempts',
        { retryAfterMs, lockedUntil: userRow.locked_until },
        { 'Retry-After': String(Math.ceil(retryAfterMs / 1000)) }
      );
    }

    let currentFailed = userRow.failed_attempts;
    if (userRow.locked_until > 0 && now >= userRow.locked_until) {
      currentFailed = 0;
      await env.DB.prepare(
        'UPDATE users SET failed_attempts = 0, locked_until = 0 WHERE id = ?'
      )
        .bind(userRow.id)
        .run();
    }

    const valid = await verifyPassphrase(
      passphrase,
      userRow.pass_hash,
      userRow.salt,
      getPbkdf2Iterations(env)
    );

    if (!valid) {
      const nextFailed = currentFailed + 1;
      if (nextFailed >= LOCKOUT_MAX_ATTEMPTS) {
        const lockedUntil = now + LOCKOUT_DURATION_MS;
        await env.DB.prepare(
          'UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?'
        )
          .bind(nextFailed, lockedUntil, userRow.id)
          .run();
        return errorJson(
          429,
          'ACCOUNT_LOCKED',
          'Account temporarily locked due to too many failed attempts',
          { retryAfterMs: LOCKOUT_DURATION_MS, lockedUntil },
          { 'Retry-After': String(Math.ceil(LOCKOUT_DURATION_MS / 1000)) }
        );
      }

      await env.DB.prepare(
        'UPDATE users SET failed_attempts = ?, locked_until = 0 WHERE id = ?'
      )
        .bind(nextFailed, userRow.id)
        .run();

      return errorJson(401, 'INVALID_CREDENTIALS', 'Invalid username or passphrase', {
        attemptsRemaining: LOCKOUT_MAX_ATTEMPTS - nextFailed,
      });
    }

    await env.DB.prepare(
      'UPDATE users SET failed_attempts = 0, locked_until = 0 WHERE id = ?'
    )
      .bind(userRow.id)
      .run();

    const deviceName = cleanDeviceName(body.deviceName, request);
    const session = await createSessionRecord(env.DB, userRow.id, deviceName, now);

    return json(
      { user: toAuthUserDto(userRow) },
      {
        headers: {
          'Set-Cookie': buildSessionCookieHeader(session.token, request),
        },
      }
    );
  }

  if (pathname === '/api/auth/reset-passphrase' && method === 'POST') {
    const body = await parseJsonBody<AuthPayload>(request);
    if (!body) {
      return errorJson(400, 'INVALID_JSON', 'Expected JSON object body');
    }

    const username =
      typeof body.username === 'string' ? normalizeUsername(body.username) : null;
    const recoveryCode =
      typeof body.recoveryCode === 'string' ? body.recoveryCode : '';
    const newPassphrase = validatePassphrase(body.newPassphrase);

    if (!username || !recoveryCode || !newPassphrase) {
      return errorJson(
        400,
        'INVALID_INPUT',
        'Username, recoveryCode, and valid newPassphrase (4-256 chars) are required'
      );
    }

    const userRow = await env.DB.prepare(
      'SELECT * FROM users WHERE username = ?'
    )
      .bind(username)
      .first<UserRow>();

    if (!userRow) {
      return errorJson(401, 'INVALID_RECOVERY_CODE', 'Invalid username or recovery code');
    }

    const now = Date.now();
    if (userRow.locked_until > now) {
      const retryAfterMs = userRow.locked_until - now;
      return errorJson(
        429,
        'ACCOUNT_LOCKED',
        'Account temporarily locked due to too many failed attempts',
        { retryAfterMs, lockedUntil: userRow.locked_until },
        { 'Retry-After': String(Math.ceil(retryAfterMs / 1000)) }
      );
    }

    let currentFailed = userRow.failed_attempts;
    if (userRow.locked_until > 0 && now >= userRow.locked_until) {
      currentFailed = 0;
      await env.DB.prepare(
        'UPDATE users SET failed_attempts = 0, locked_until = 0 WHERE id = ?'
      )
        .bind(userRow.id)
        .run();
    }

    const validRecovery = await verifyRecoveryCode(
      recoveryCode,
      userRow.recovery_hash,
      userRow.recovery_salt
    );

    if (!validRecovery) {
      const nextFailed = currentFailed + 1;
      if (nextFailed >= LOCKOUT_MAX_ATTEMPTS) {
        const lockedUntil = now + LOCKOUT_DURATION_MS;
        await env.DB.prepare(
          'UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?'
        )
          .bind(nextFailed, lockedUntil, userRow.id)
          .run();
        return errorJson(
          429,
          'ACCOUNT_LOCKED',
          'Account temporarily locked due to too many failed attempts',
          { retryAfterMs: LOCKOUT_DURATION_MS, lockedUntil },
          { 'Retry-After': String(Math.ceil(LOCKOUT_DURATION_MS / 1000)) }
        );
      }

      await env.DB.prepare(
        'UPDATE users SET failed_attempts = ?, locked_until = 0 WHERE id = ?'
      )
        .bind(nextFailed, userRow.id)
        .run();

      return errorJson(401, 'INVALID_RECOVERY_CODE', 'Invalid username or recovery code', {
        attemptsRemaining: LOCKOUT_MAX_ATTEMPTS - nextFailed,
      });
    }

    const iterations = getPbkdf2Iterations(env);
    const newRecoveryCode = generateRecoveryCode();
    const [{ passHash, salt }, { recoveryHash, recoverySalt }] = await Promise.all([
      hashPassphrase(newPassphrase, { iterations }),
      hashRecoveryCode(newRecoveryCode),
    ]);

    await env.DB.batch([
      env.DB.prepare(
        `UPDATE users
         SET pass_hash = ?, salt = ?, recovery_hash = ?, recovery_salt = ?,
             failed_attempts = 0, locked_until = 0
         WHERE id = ?`
      ).bind(passHash, salt, recoveryHash, recoverySalt, userRow.id),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userRow.id),
    ]);

    return json(
      { ok: true, recoveryCode: newRecoveryCode },
      {
        headers: {
          'Set-Cookie': buildClearSessionCookieHeader(request),
        },
      }
    );
  }

  if (pathname === '/api/auth/logout-all' && method === 'POST') {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return errorJson(401, 'UNAUTHORIZED', 'Authentication required');
    }
    await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?')
      .bind(session.user.id)
      .run();
    return json(
      { ok: true, revokedAllDevices: true },
      {
        headers: {
          'Set-Cookie': buildClearSessionCookieHeader(request),
        },
      }
    );
  }

  if (pathname === '/api/invites' && method === 'POST') {
    const session = await authenticateRequest(request, env);
    if (!session) {
      return errorJson(401, 'UNAUTHORIZED', 'Authentication required');
    }

    const countRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM users').first<{
      cnt: number;
    }>();
    if (Number(countRow?.cnt ?? 0) >= MAX_GROUP_MEMBERS) {
      return errorJson(
        403,
        'GROUP_FULL',
        `This private group already has the maximum ${MAX_GROUP_MEMBERS} accounts`
      );
    }

    const inviteCode = generateInviteCode();
    const codeHash = await sha256Hex(normalizeSecretCode(inviteCode));
    const now = Date.now();

    await env.DB.prepare(
      'INSERT INTO invites (code_hash, created_by, used_by, created_at, used_at) VALUES (?, ?, NULL, ?, NULL)'
    )
      .bind(codeHash, session.user.id, now)
      .run();

    return json({ inviteCode }, { status: 201 });
  }

  return null;
}

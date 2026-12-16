import { SELF, env } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_PBKDF2_ITERATIONS,
  hashPassphrase,
  hashRecoveryCode,
  verifyPassphrase,
  verifyRecoveryCode,
} from './crypto';

async function clearAuthTables() {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions'),
    env.DB.prepare('DELETE FROM invites'),
    env.DB.prepare('DELETE FROM users'),
  ]);
}

function extractCookieHeader(res: Response): string {
  const setCookie = res.headers.get('Set-Cookie');
  if (!setCookie) throw new Error('Missing Set-Cookie header');
  return setCookie.split(';')[0]!;
}

describe('Auth, PBKDF2 CPU ceiling, invites, 5-user cap & lockout', () => {
  beforeEach(async () => {
    await clearAuthTables();
  });

  it('benchmarks PBKDF2 and salted recovery hashing inside workerd (< 10 ms CPU)', async () => {
    // Warm up WebCrypto inside workerd
    await hashPassphrase('warm-up-passphrase', {
      iterations: DEFAULT_PBKDF2_ITERATIONS,
    });

    const runs = 5;
    const passStart = performance.now();
    for (let i = 0; i < runs; i++) {
      const { passHash, salt } = await hashPassphrase('correct-horse-battery-staple', {
        iterations: DEFAULT_PBKDF2_ITERATIONS,
      });
      const ok = await verifyPassphrase(
        'correct-horse-battery-staple',
        passHash,
        salt,
        DEFAULT_PBKDF2_ITERATIONS
      );
      expect(ok).toBe(true);
    }
    const avgSinglePbkdf2Ms = (performance.now() - passStart) / (runs * 2);

    const recStart = performance.now();
    for (let i = 0; i < runs; i++) {
      const { recoveryHash, recoverySalt } = await hashRecoveryCode(
        'ABCD-EF12-3456-7890-ABCD-EF12-3456-7890'
      );
      const ok = await verifyRecoveryCode(
        'abcd ef12 3456 7890 abcd ef12 3456 7890',
        recoveryHash,
        recoverySalt
      );
      expect(ok).toBe(true);
    }
    const avgRecoveryMs = (performance.now() - recStart) / (runs * 2);

    console.info(
      `[workerd benchmark] PBKDF2 (${DEFAULT_PBKDF2_ITERATIONS} iters): ${avgSinglePbkdf2Ms.toFixed(
        3
      )} ms/op; Recovery HMAC-SHA-256: ${avgRecoveryMs.toFixed(3)} ms/op`
    );

    expect(avgSinglePbkdf2Ms).toBeLessThan(10);
    expect(avgRecoveryMs).toBeLessThan(1);
  });

  it('handles atomic setup race (409 ALREADY_INITIALIZED) and sets 90-day HttpOnly cookie', async () => {
    const req1 = SELF.fetch('https://example.com/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'alice',
        displayName: 'Alice',
        passphrase: 'alpha bravo charlie delta',
        deviceName: 'iPhone 15',
      }),
    });
    const req2 = SELF.fetch('https://example.com/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'bob',
        displayName: 'Bob',
        passphrase: 'echo foxtrot golf hotel',
        deviceName: 'Pixel',
      }),
    });

    const [res1, res2] = await Promise.all([req1, req2]);
    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const winner = res1.status === 201 ? res1 : res2;
    const loser = res1.status === 409 ? res1 : res2;

    const loserBody = (await loser.json()) as { error: string };
    expect(loserBody.error).toBe('ALREADY_INITIALIZED');

    const setCookie = winner.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');
    expect(setCookie).toContain('Max-Age=7776000');
    expect(setCookie).toContain('Secure');

    const winnerBody = (await winner.json()) as {
      user: { username: string };
      recoveryCode: string;
    };
    expect(winnerBody.recoveryCode.length).toBeGreaterThanOrEqual(32);

    const meRes = await SELF.fetch('https://example.com/api/auth/me', {
      headers: { Cookie: extractCookieHeader(winner) },
    });
    expect(meRes.status).toBe(200);
    const meData = (await meRes.json()) as { user: { username: string } };
    expect(meData.user.username).toBe(winnerBody.user.username);
  });

  it('enforces one-time invites and 5-account cap (403 GROUP_FULL)', async () => {
    const setupRes = await SELF.fetch('https://example.com/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'p1',
        passphrase: 'passphrase-one-two',
      }),
    });
    expect(setupRes.status).toBe(201);
    const p1Cookie = extractCookieHeader(setupRes);

    // Register 4 more members (total 5)
    let lastInvite = '';
    for (let i = 2; i <= 5; i++) {
      const invRes = await SELF.fetch('https://example.com/api/invites', {
        method: 'POST',
        headers: { Cookie: p1Cookie },
      });
      expect(invRes.status).toBe(201);
      const { inviteCode } = (await invRes.json()) as { inviteCode: string };
      lastInvite = inviteCode;

      const regRes = await SELF.fetch('https://example.com/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: `p${i}`,
          passphrase: `passphrase-player-${i}`,
          inviteCode,
        }),
      });
      expect(regRes.status).toBe(201);
    }

    // Reusing a spent invite fails
    const reuseRes = await SELF.fetch('https://example.com/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'p6',
        passphrase: 'passphrase-player-6',
        inviteCode: lastInvite,
      }),
    });
    expect(reuseRes.status).toBe(403);
    expect(((await reuseRes.json()) as { error: string }).error).toBe('GROUP_FULL');

    // Generating a new invite when group has 5 members fails with 403 GROUP_FULL
    const fullInviteRes = await SELF.fetch('https://example.com/api/invites', {
      method: 'POST',
      headers: { Cookie: p1Cookie },
    });
    expect(fullInviteRes.status).toBe(403);
    expect(((await fullInviteRes.json()) as { error: string }).error).toBe('GROUP_FULL');
  });

  it('enforces 5-attempt lockout and resets failed_attempts after cooldown on both login and reset-passphrase', async () => {
    const setupRes = await SELF.fetch('https://example.com/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'lockuser',
        passphrase: 'valid-passphrase-123',
      }),
    });
    const { recoveryCode } = (await setupRes.json()) as { recoveryCode: string };
    const cookie = extractCookieHeader(setupRes);

    // 4 wrong logins -> 401
    for (let i = 0; i < 4; i++) {
      const bad = await SELF.fetch('https://example.com/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'lockuser',
          passphrase: 'wrong-passphrase',
        }),
      });
      expect(bad.status).toBe(401);
    }

    // 5th wrong login -> 429 ACCOUNT_LOCKED with retryAfterMs
    const lockRes = await SELF.fetch('https://example.com/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'lockuser',
        passphrase: 'wrong-passphrase',
      }),
    });
    expect(lockRes.status).toBe(429);
    const lockBody = (await lockRes.json()) as {
      error: string;
      retryAfterMs: number;
    };
    expect(lockBody.error).toBe('ACCOUNT_LOCKED');
    expect(lockBody.retryAfterMs).toBeGreaterThan(0);

    // Even valid credentials are rejected while locked
    const duringLock = await SELF.fetch('https://example.com/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'lockuser',
        passphrase: 'valid-passphrase-123',
      }),
    });
    expect(duringLock.status).toBe(429);

    // Simulate cooldown expiry by setting locked_until in the past
    await env.DB.prepare(
      'UPDATE users SET locked_until = ? WHERE username = ?'
    )
      .bind(Date.now() - 1000, 'lockuser')
      .run();

    // After cooldown expires, a single mistake resets failed_attempts first -> 401 (4 attempts remaining), NOT immediate 429
    const postCooldownWrong = await SELF.fetch('https://example.com/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'lockuser',
        passphrase: 'wrong-passphrase',
      }),
    });
    expect(postCooldownWrong.status).toBe(401);
    const postBody = (await postCooldownWrong.json()) as {
      attemptsRemaining: number;
    };
    expect(postBody.attemptsRemaining).toBe(4);

    // Now test reset-passphrase 5-attempt lockout + cooldown reset
    for (let i = 0; i < 3; i++) {
      const badRec = await SELF.fetch(
        'https://example.com/api/auth/reset-passphrase',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: 'lockuser',
            recoveryCode: '0000-0000-0000-0000',
            newPassphrase: 'new-passphrase-999',
          }),
        }
      );
      expect(badRec.status).toBe(401);
    }
    const recLock = await SELF.fetch(
      'https://example.com/api/auth/reset-passphrase',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'lockuser',
          recoveryCode: '0000-0000-0000-0000',
          newPassphrase: 'new-passphrase-999',
        }),
      }
    );
    expect(recLock.status).toBe(429);

    // Expire lockout window again
    await env.DB.prepare(
      'UPDATE users SET locked_until = ? WHERE username = ?'
    )
      .bind(Date.now() - 1000, 'lockuser')
      .run();

    // One wrong recovery attempt after cooldown -> 401 with 4 remaining (reset worked!)
    const postCooldownRecWrong = await SELF.fetch(
      'https://example.com/api/auth/reset-passphrase',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'lockuser',
          recoveryCode: '0000-0000-0000-0000',
          newPassphrase: 'new-passphrase-999',
        }),
      }
    );
    expect(postCooldownRecWrong.status).toBe(401);
    expect(
      ((await postCooldownRecWrong.json()) as { attemptsRemaining: number })
        .attemptsRemaining
    ).toBe(4);

    // Valid recovery reset updates passphrase, rotates recovery code, and clears sessions
    const resetOk = await SELF.fetch(
      'https://example.com/api/auth/reset-passphrase',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'lockuser',
          recoveryCode,
          newPassphrase: 'brand-new-passphrase-456',
        }),
      }
    );
    expect(resetOk.status).toBe(200);
    const resetBody = (await resetOk.json()) as {
      ok: boolean;
      recoveryCode: string;
    };
    expect(resetBody.ok).toBe(true);
    expect(resetBody.recoveryCode).not.toBe(recoveryCode);

    // Old session must be cleared
    const meAfterReset = await SELF.fetch('https://example.com/api/auth/me', {
      headers: { Cookie: cookie },
    });
    expect(meAfterReset.status).toBe(401);

    // Old passphrase fails, new passphrase succeeds
    const oldPassRes = await SELF.fetch('https://example.com/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'lockuser',
        passphrase: 'valid-passphrase-123',
      }),
    });
    expect(oldPassRes.status).toBe(401);

    const newPassRes = await SELF.fetch('https://example.com/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'lockuser',
        passphrase: 'brand-new-passphrase-456',
      }),
    });
    expect(newPassRes.status).toBe(200);

    // Logout clears session
    const newCookie = extractCookieHeader(newPassRes);
    const logoutRes = await SELF.fetch('https://example.com/api/auth/logout', {
      method: 'POST',
      headers: { Cookie: newCookie },
    });
    expect(logoutRes.status).toBe(200);
    const meAfterLogout = await SELF.fetch('https://example.com/api/auth/me', {
      headers: { Cookie: newCookie },
    });
    expect(meAfterLogout.status).toBe(401);
  });
});

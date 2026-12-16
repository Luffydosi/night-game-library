import { SELF, env } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';

async function clearDynamicTables() {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM problem_reports'),
    env.DB.prepare('DELETE FROM memory_album'),
    env.DB.prepare('DELETE FROM capsule_entries'),
    env.DB.prepare('DELETE FROM time_capsules'),
    env.DB.prepare('DELETE FROM custom_games'),
    env.DB.prepare('DELETE FROM card_history'),
    env.DB.prepare('DELETE FROM card_seen'),
    env.DB.prepare('DELETE FROM matches'),
    env.DB.prepare('DELETE FROM sessions'),
    env.DB.prepare('DELETE FROM invites'),
    env.DB.prepare('DELETE FROM users'),
    env.DB.prepare("DELETE FROM cards WHERE author_id IS NOT NULL OR game = 'test-custom-pack'"),
  ]);
}

function cookieFrom(res: Response): string {
  return (res.headers.get('Set-Cookie') ?? '').split(';')[0]!;
}

async function setupTwoUsers() {
  const s1 = await SELF.fetch('https://example.com/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'host1',
      displayName: 'Host One',
      passphrase: 'alpha bravo charlie delta',
    }),
  });
  const c1 = cookieFrom(s1);
  const u1 = ((await s1.json()) as { user: { id: string } }).user;

  const invRes = await SELF.fetch('https://example.com/api/invites', {
    method: 'POST',
    headers: { Cookie: c1 },
  });
  const { inviteCode } = (await invRes.json()) as { inviteCode: string };

  const s2 = await SELF.fetch('https://example.com/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'guest2',
      displayName: 'Guest Two',
      passphrase: 'echo foxtrot golf hotel',
      inviteCode,
    }),
  });
  const c2 = cookieFrom(s2);
  const u2 = ((await s2.json()) as { user: { id: string } }).user;

  return { u1, c1, u2, c2 };
}

describe('D1 REST routes: cards, custom-games, capsules, memory-album, leaderboard, reports, export', () => {
  beforeEach(async () => {
    await clearDynamicTables();
  });

  it('manages question cards with expanded bank, norm_text dedup, wild=nonveg, and <30 warnings', async () => {
    const { c1 } = await setupTwoUsers();

    // Insert 8-card test-custom-pack to verify <30 lowCardWarning threshold in /api/cards/status
    for (let i = 1; i <= 8; i++) {
      await env.DB.prepare(
        "INSERT INTO cards (id, game, level, mode, kind, text, norm_text, author_id, is_reserve, created_at) VALUES (?, 'test-custom-pack', 'easy', 'veg', 'prompt', ?, ?, NULL, 0, 1765843200000)"
      )
        .bind(`tcp-${i}`, `Custom Prompt #${i}`, `custom prompt #${i}`)
        .run();
    }

    // Seeded expanded cards + test-custom-pack queryable via /api/cards/status
    const statusRes = await SELF.fetch('https://example.com/api/cards/status', {
      headers: { Cookie: c1 },
    });
    expect(statusRes.status).toBe(200);
    const statusBody = (await statusRes.json()) as {
      buckets: Array<{ game: string; level: string; mode: string; unseen: number; lowWarning: boolean }>;
      lowCardWarnings: Array<{ game: string; level: string; mode: string; remaining: number }>;
    };
    expect(statusBody.buckets.length).toBeGreaterThan(0);
    // Expanded never-have-i-ever easy veg has 100 seeded cards -> no lowCardWarning
    expect(
      statusBody.buckets.some(
        (b) => b.game === 'never-have-i-ever' && b.level === 'easy' && b.mode === 'veg' && b.unseen === 100 && !b.lowWarning
      )
    ).toBe(true);
    // test-custom-pack easy veg has 8 cards -> < 30 lowCardWarning
    expect(
      statusBody.lowCardWarnings.some(
        (w) => w.game === 'test-custom-pack' && w.level === 'easy' && w.mode === 'veg' && w.remaining === 8
      )
    ).toBe(true);

    // wild + veg must be rejected
    const badWild = await SELF.fetch('https://example.com/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify({
        game: 'truth-or-dare',
        level: 'wild',
        mode: 'veg',
        kind: 'truth',
        text: 'Should fail',
      }),
    });
    expect(badWild.status).toBe(400);
    expect(((await badWild.json()) as { error: string }).error).toBe('WILD_REQUIRES_NONVEG');

    // Create valid card
    const createRes = await SELF.fetch('https://example.com/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify({
        game: 'truth-or-dare',
        level: 'easy',
        mode: 'veg',
        kind: 'truth',
        text: '  What   is your   favorite midnight snack?  ',
      }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { card: { id: string; normText: string } };
    expect(created.card.normText).toBe('what is your favorite midnight snack?');

    // Duplicate norm_text in same bucket -> 409 DUPLICATE_CARD
    const dupRes = await SELF.fetch('https://example.com/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify({
        game: 'truth-or-dare',
        level: 'easy',
        mode: 'veg',
        kind: 'truth',
        text: 'what is your FAVORITE midnight snack?',
      }),
    });
    expect(dupRes.status).toBe(409);

    // Update & Delete card
    const putRes = await SELF.fetch(`https://example.com/api/cards/${created.card.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify({ text: 'What is your go-to tea order?' }),
    });
    expect(putRes.status).toBe(200);
    const delRes = await SELF.fetch(`https://example.com/api/cards/${created.card.id}`, {
      method: 'DELETE',
      headers: { Cookie: c1 },
    });
    expect(delRes.status).toBe(200);
  });

  it('CRUDs custom_games and enforces time_capsules unlock privacy, unanimous pre-unlock delete, and judging', async () => {
    const { c1, c2 } = await setupTwoUsers();

    // Custom games CRUD
    const cgCreate = await SELF.fetch('https://example.com/api/custom-games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify({
        name: 'House Bluff',
        rulesText: 'Draw 3, bluff on pairs.',
        settings: {
          deckType: 'standard-52',
          handSize: 3,
          visibility: 'hidden',
          turnOrder: 'clockwise',
        },
      }),
    });
    expect(cgCreate.status).toBe(201);
    const cgId = ((await cgCreate.json()) as { customGame: { id: string } }).customGame.id;

    const cgList = await SELF.fetch('https://example.com/api/custom-games', {
      headers: { Cookie: c2 },
    });
    expect(cgList.status).toBe(200);
    expect(((await cgList.json()) as { customGames: unknown[] }).customGames).toHaveLength(1);

    // Time capsule: reject < 1 day unlock
    const tooSoon = await SELF.fetch('https://example.com/api/capsules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify({
        title: 'Tomorrow',
        unlockAt: Date.now() + 60_000,
      }),
    });
    expect(tooSoon.status).toBe(400);

    // Valid capsule >= 1 day ahead
    const capRes = await SELF.fetch('https://example.com/api/capsules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify({
        title: 'Next Year',
        unlockAt: Date.now() + 2 * 86_400_000,
      }),
    });
    expect(capRes.status).toBe(201);
    const capsuleId = ((await capRes.json()) as { capsule: { id: string } }).capsule.id;

    // Add entries from both users
    const e1Res = await SELF.fetch(`https://example.com/api/capsules/${capsuleId}/entries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify({ kind: 'letter', content: 'Secret note 1' }),
    });
    expect(e1Res.status).toBe(201);

    const e2Res = await SELF.fetch(`https://example.com/api/capsules/${capsuleId}/entries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c2 },
      body: JSON.stringify({ kind: 'prediction', content: 'We hit 100 games' }),
    });
    expect(e2Res.status).toBe(201);
    const predEntryId = ((await e2Res.json()) as { entry: { id: string } }).entry.id;

    // Pre-unlock GET MUST hide content_json
    const lockedList = await SELF.fetch('https://example.com/api/capsules', {
      headers: { Cookie: c1 },
    });
    const lockedCapsules = (await lockedList.json()) as {
      capsules: Array<{ status: string; entries: Array<{ content: unknown; locked: boolean }> }>;
    };
    expect(lockedCapsules.capsules[0]!.status).toBe('locked');
    for (const e of lockedCapsules.capsules[0]!.entries) {
      expect(e.locked).toBe(true);
      expect(e.content).toBeNull();
    }

    // Export MUST also redact locked capsule entry content_json!
    const exportPre = await SELF.fetch('https://example.com/api/admin/export', {
      headers: { Cookie: c1 },
    });
    const exportPreData = (await exportPre.json()) as {
      tables: {
        users: Array<Record<string, unknown>>;
        capsule_entries: Array<{ content_json: string | null; locked: boolean }>;
      };
    };
    for (const u of exportPreData.tables.users) {
      expect(u).not.toHaveProperty('pass_hash');
      expect(u).not.toHaveProperty('recovery_hash');
      expect(u).not.toHaveProperty('salt');
      expect(u).not.toHaveProperty('recovery_salt');
    }
    expect(exportPreData.tables).not.toHaveProperty('sessions');
    expect(exportPreData.tables.capsule_entries[0]!.content_json).toBeNull();
    expect(exportPreData.tables.capsule_entries[0]!.locked).toBe(true);

    // Partial vote-delete does NOT delete
    const v1 = await SELF.fetch(`https://example.com/api/capsules/${capsuleId}/vote-delete`, {
      method: 'POST',
      headers: { Cookie: c1 },
    });
    expect(v1.status).toBe(200);
    expect(((await v1.json()) as { deleted: boolean }).deleted).toBe(false);

    // Advance server unlock_at into past -> entries become visible & judging works
    await env.DB.prepare('UPDATE time_capsules SET unlock_at = ? WHERE id = ?')
      .bind(Date.now() - 1000, capsuleId)
      .run();

    const unlockedList = await SELF.fetch('https://example.com/api/capsules', {
      headers: { Cookie: c1 },
    });
    const unlockedData = (await unlockedList.json()) as {
      capsules: Array<{ status: string; entries: Array<{ content: unknown; locked: boolean }> }>;
    };
    expect(unlockedData.capsules[0]!.status).toBe('opened');
    expect(unlockedData.capsules[0]!.entries[0]!.locked).toBe(false);
    expect(unlockedData.capsules[0]!.entries[0]!.content).toBe('Secret note 1');

    // Judge prediction with both players agreeing -> 2 points
    await SELF.fetch(`https://example.com/api/capsules/${capsuleId}/judge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify({ entryId: predEntryId, verdict: true }),
    });
    const j2 = await SELF.fetch(`https://example.com/api/capsules/${capsuleId}/judge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c2 },
      body: JSON.stringify({ entryId: predEntryId, verdict: true }),
    });
    expect(j2.status).toBe(200);
    const j2Body = (await j2.json()) as { cameTrue: boolean; pointsAwarded: number };
    expect(j2Body.cameTrue).toBe(true);
    expect(j2Body.pointsAwarded).toBe(2);

    // Unanimous pre-unlock deletion test on a fresh capsule
    const cap2Res = await SELF.fetch('https://example.com/api/capsules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify({
        title: 'Deletable',
        unlockAt: Date.now() + 2 * 86_400_000,
      }),
    });
    const cap2Id = ((await cap2Res.json()) as { capsule: { id: string } }).capsule.id;
    await SELF.fetch(`https://example.com/api/capsules/${cap2Id}/entries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c2 },
      body: JSON.stringify({ kind: 'letter', content: 'Draft' }),
    });
    await SELF.fetch(`https://example.com/api/capsules/${cap2Id}/vote-delete`, {
      method: 'POST',
      headers: { Cookie: c1 },
    });
    const delVote2 = await SELF.fetch(`https://example.com/api/capsules/${cap2Id}/vote-delete`, {
      method: 'POST',
      headers: { Cookie: c2 },
    });
    expect(((await delVote2.json()) as { deleted: boolean }).deleted).toBe(true);

    // Cleanup custom game
    const cgDel = await SELF.fetch(`https://example.com/api/custom-games/${cgId}`, {
      method: 'DELETE',
      headers: { Cookie: c1 },
    });
    expect(cgDel.status).toBe(200);
  });

  it('enforces unanimous approval on memory_album, computes average leaderboard, and saves problem reports', async () => {
    const { u1, c1, u2, c2 } = await setupTwoUsers();

    // Reject memory album without all authors' approval
    const badAlbum = await SELF.fetch('https://example.com/api/memory-album', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify({
        question: 'Funniest trip?',
        entries: [
          { authorId: u1.id, displayName: 'Host One', answer: 'Lost the map' },
          { authorId: u2.id, displayName: 'Guest Two', answer: 'Missed the ferry' },
        ],
        approvedBy: [u1.id],
      }),
    });
    expect(badAlbum.status).toBe(400);

    const goodAlbum = await SELF.fetch('https://example.com/api/memory-album', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify({
        question: 'Funniest trip?',
        entries: [
          { authorId: u1.id, displayName: 'Host One', answer: 'Lost the map' },
          { authorId: u2.id, displayName: 'Guest Two', answer: 'Missed the ferry' },
        ],
        approvedBy: [u1.id, u2.id],
      }),
    });
    expect(goodAlbum.status).toBe(201);

    // Insert 2 matches to verify average Night Points leaderboard
    await env.DB.batch([
      env.DB.prepare(
        'INSERT INTO matches (id, game, settings_json, scores_json, night_points_json, played_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).bind(
        'm1',
        'connect-four',
        '{}',
        JSON.stringify({ [u1.id]: 1, [u2.id]: 0 }),
        JSON.stringify({ [u1.id]: 2, [u2.id]: 1 }),
        Date.now() - 2000
      ),
      env.DB.prepare(
        'INSERT INTO matches (id, game, settings_json, scores_json, night_points_json, played_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).bind(
        'm2',
        'tic-tac-toe',
        '{}',
        JSON.stringify({ [u1.id]: 1, [u2.id]: 1 }),
        JSON.stringify({ [u1.id]: 1.5, [u2.id]: 1.5 }),
        Date.now() - 1000
      ),
    ]);

    const lbRes = await SELF.fetch('https://example.com/api/stats/leaderboard', {
      headers: { Cookie: c2 },
    });
    expect(lbRes.status).toBe(200);
    const lbData = (await lbRes.json()) as {
      leaderboard: Array<{ userId: string; avgNightPoints: number; gamesPlayed: number }>;
    };
    expect(lbData.leaderboard[0]!.userId).toBe(u1.id);
    expect(lbData.leaderboard[0]!.avgNightPoints).toBe(1.75);
    expect(lbData.leaderboard[1]!.avgNightPoints).toBe(1.25);

    // Report a problem saves room snapshot
    const repRes = await SELF.fetch('https://example.com/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify({
        game: 'connect-four',
        matchId: 'm1',
        note: 'Disc stuck test report',
        viewport: { width: 393, height: 852 },
        clientVersion: '1.0.0',
      }),
    });
    expect(repRes.status).toBe(201);
  });

  it('enforces security & noindex headers, redacts error logs, supports logout-all, quota & full DB restore', async () => {
    const { u1, c1, c2 } = await setupTwoUsers();

    // 1. HTTP Security & noindex headers
    const healthRes = await SELF.fetch('https://example.com/api/health');
    expect(healthRes.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(healthRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(healthRes.headers.get('X-Frame-Options')).toBe('DENY');
    expect(healthRes.headers.get('Referrer-Policy')).toBe('no-referrer');
    expect(healthRes.headers.get('Content-Security-Policy')).toContain("default-src 'self'");

    // 2. Sanitized report telemetry (never stores raw personal chat or answers)
    const repRes = await SELF.fetch('https://example.com/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify({
        game: 'truth-or-dare',
        note: 'Layout check',
        clientVersion: '1.0.0',
        viewport: { width: 390, height: 844 },
        extraLog: {
          seq: 4,
          device: { platform: 'iPhone', touch: true },
          recentLog: [
            { ts: 100, kind: 'chat_message', detail: 'SECRET PRIVATE CHAT TEXT' },
            { ts: 101, kind: 'move_sent', detail: 'answer=secret-answer-here' },
          ],
        },
      }),
    });
    expect(repRes.status).toBe(201);
    const { id: repId } = (await repRes.json()) as { id: string };
    const repRow = await env.DB.prepare(
      'SELECT match_log_json FROM problem_reports WHERE id = ?'
    )
      .bind(repId)
      .first<{ match_log_json: string }>();
    expect(repRow?.match_log_json).not.toContain('SECRET PRIVATE CHAT TEXT');
    expect(repRow?.match_log_json).not.toContain('secret-answer-here');
    expect(repRow?.match_log_json).toContain('[redacted]');
    expect(repRow?.match_log_json).toContain('truth-or-dare');

    // 3. Quota endpoint check
    const quotaRes = await SELF.fetch('https://example.com/api/admin/quota', {
      headers: { Cookie: c1 },
    });
    expect(quotaRes.status).toBe(200);
    const quotaData = (await quotaRes.json()) as {
      requestsToday: number;
      dailyLimit: number;
      nearLimit: boolean;
    };
    expect(quotaData.dailyLimit).toBe(90000);
    expect(quotaData.nearLimit).toBe(false);

    // 4. DB Export -> Clear Data -> Restore -> Verify recovery
    await env.DB.prepare(
      `INSERT INTO custom_games (id, name, rules_text, settings_json, author_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind('cg-backup', 'Backup Card Game', 'Draw two and pass', '{}', u1.id, 1000, 1000)
      .run();
    await env.DB.prepare(
      `INSERT INTO matches (id, game, settings_json, scores_json, night_points_json, played_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind('m-backup', 'chess', '{}', JSON.stringify({ [u1.id]: 1 }), JSON.stringify({ [u1.id]: 2 }), 2000)
      .run();

    const exportRes = await SELF.fetch('https://example.com/api/admin/export', {
      headers: { Cookie: c1 },
    });
    expect(exportRes.status).toBe(200);
    const backupJson = await exportRes.json();

    // Wipe dynamic non-user tables cleanly inside test DB
    await env.DB.batch([
      env.DB.prepare('DELETE FROM problem_reports'),
      env.DB.prepare('DELETE FROM custom_games'),
      env.DB.prepare('DELETE FROM matches'),
    ]);
    const goneCheck = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM matches').first<{ cnt: number }>();
    expect(Number(goneCheck?.cnt ?? 0)).toBe(0);

    const restoreRes = await SELF.fetch('https://example.com/api/admin/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: c1 },
      body: JSON.stringify(backupJson),
    });
    expect(restoreRes.status).toBe(200);
    const restoredMatch = await env.DB.prepare('SELECT game FROM matches WHERE id = ?')
      .bind('m-backup')
      .first<{ game: string }>();
    const restoredCustom = await env.DB.prepare('SELECT name FROM custom_games WHERE id = ?')
      .bind('cg-backup')
      .first<{ name: string }>();
    expect(restoredMatch?.game).toBe('chess');
    expect(restoredCustom?.name).toBe('Backup Card Game');

    // 5. Logout from all devices revokes multiple sessions for same user
    const login2 = await SELF.fetch('https://example.com/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'host1',
        passphrase: 'alpha bravo charlie delta',
        deviceName: 'Phone 2',
      }),
    });
    expect(login2.status).toBe(200);
    const c1SecondDevice = cookieFrom(login2);

    const logoutAll = await SELF.fetch('https://example.com/api/auth/logout-all', {
      method: 'POST',
      headers: { Cookie: c1 },
    });
    expect(logoutAll.status).toBe(200);

    const meOld = await SELF.fetch('https://example.com/api/auth/me', { headers: { Cookie: c1 } });
    const meSecond = await SELF.fetch('https://example.com/api/auth/me', { headers: { Cookie: c1SecondDevice } });
    expect(meOld.status).toBe(401);
    expect(meSecond.status).toBe(401);

    // Other user c2 stays logged in cleanly
    const meC2 = await SELF.fetch('https://example.com/api/auth/me', { headers: { Cookie: c2 } });
    expect(meC2.status).toBe(200);
  });
});

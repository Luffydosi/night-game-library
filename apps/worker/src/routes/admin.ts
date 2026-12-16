import type { AuthenticatedSession } from '../auth/session';
import type { Env } from '../env';
import { errorJson, json, parseJsonBody } from '../http';
import { getDailyQuotaLimit, getUtcDateKey } from '../quota';

export async function handleAdminRoutes(
  request: Request,
  env: Env,
  pathname: string,
  session: AuthenticatedSession
): Promise<Response | null> {
  if (pathname === '/api/admin/quota' && request.method.toUpperCase() === 'GET') {
    const stub = env.ROOM.get(env.ROOM.idFromName('main-room'));
    const quotaRes = await stub.fetch('https://room.internal/internal/quota');
    if (quotaRes.ok) {
      return json(await quotaRes.json());
    }
    const dailyLimit = getDailyQuotaLimit(env.DAILY_QUOTA_LIMIT);
    return json({
      dateKey: getUtcDateKey(),
      requestsToday: 0,
      dailyLimit,
      warningThreshold: Math.floor(dailyLimit * 0.8),
      nearLimit: false,
    });
  }

  if (pathname === '/api/admin/restore' && request.method.toUpperCase() === 'POST') {
    const body = await parseJsonBody<{
      version?: number;
      tables?: Record<string, unknown[]>;
    }>(request);
    if (!body || typeof body.tables !== 'object' || body.tables === null) {
      return errorJson(400, 'INVALID_BACKUP', 'Expected exported backup payload with tables');
    }

    const tables = body.tables;
    const stmts: D1PreparedStatement[] = [];
    const counts: Record<string, number> = {};

    const addRestored = (name: string, list: unknown, insertFn: (row: Record<string, unknown>) => D1PreparedStatement | null) => {
      if (!Array.isArray(list)) return;
      let applied = 0;
      for (const item of list) {
        if (!item || typeof item !== 'object') continue;
        const stmt = insertFn(item as Record<string, unknown>);
        if (stmt) {
          stmts.push(stmt);
          applied += 1;
        }
      }
      counts[name] = applied;
    };

    addRestored('cards', tables.cards, (r) =>
      typeof r.id === 'string' && typeof r.game === 'string' && typeof r.text === 'string' && typeof r.norm_text === 'string'
        ? env.DB.prepare(
            `INSERT OR REPLACE INTO cards (id, game, level, mode, kind, text, norm_text, author_id, is_reserve, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            r.id,
            r.game,
            String(r.level ?? 'easy'),
            String(r.mode ?? 'veg'),
            String(r.kind ?? 'prompt'),
            r.text,
            r.norm_text,
            typeof r.author_id === 'string' ? r.author_id : null,
            Number(r.is_reserve ?? 0),
            Number(r.created_at ?? Date.now())
          )
        : null
    );

    addRestored('custom_games', tables.custom_games, (r) =>
      typeof r.id === 'string' && typeof r.name === 'string' && typeof r.author_id === 'string'
        ? env.DB.prepare(
            `INSERT OR REPLACE INTO custom_games (id, name, rules_text, settings_json, author_id, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            r.id,
            r.name,
            String(r.rules_text ?? ''),
            String(r.settings_json ?? '{}'),
            r.author_id,
            Number(r.created_at ?? Date.now()),
            Number(r.updated_at ?? Date.now())
          )
        : null
    );

    addRestored('matches', tables.matches, (r) =>
      typeof r.id === 'string' && typeof r.game === 'string'
        ? env.DB.prepare(
            `INSERT OR REPLACE INTO matches (id, game, settings_json, scores_json, night_points_json, played_at)
             VALUES (?, ?, ?, ?, ?, ?)`
          ).bind(
            r.id,
            r.game,
            String(r.settings_json ?? '{}'),
            String(r.scores_json ?? '{}'),
            String(r.night_points_json ?? '{}'),
            Number(r.played_at ?? Date.now())
          )
        : null
    );

    addRestored('time_capsules', tables.time_capsules, (r) =>
      typeof r.id === 'string' && typeof r.title === 'string' && typeof r.created_by === 'string'
        ? env.DB.prepare(
            `INSERT OR REPLACE INTO time_capsules (id, title, unlock_at, status, delete_votes_json, created_by, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            r.id,
            r.title,
            Number(r.unlock_at ?? Date.now() + 86_400_000),
            String(r.status ?? 'locked'),
            String(r.delete_votes_json ?? '[]'),
            r.created_by,
            Number(r.created_at ?? Date.now())
          )
        : null
    );

    addRestored('capsule_entries', tables.capsule_entries, (r) =>
      typeof r.id === 'string' &&
      typeof r.capsule_id === 'string' &&
      typeof r.author_id === 'string' &&
      typeof r.content_json === 'string'
        ? env.DB.prepare(
            `INSERT OR REPLACE INTO capsule_entries (id, capsule_id, author_id, kind, content_json, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`
          ).bind(
            r.id,
            r.capsule_id,
            r.author_id,
            String(r.kind ?? 'letter'),
            r.content_json,
            Number(r.created_at ?? Date.now())
          )
        : null
    );

    addRestored('memory_album', tables.memory_album, (r) =>
      typeof r.id === 'string' && typeof r.question === 'string'
        ? env.DB.prepare(
            `INSERT OR REPLACE INTO memory_album (id, question, entries_json, approved_by_json, created_at)
             VALUES (?, ?, ?, ?, ?)`
          ).bind(
            r.id,
            r.question,
            String(r.entries_json ?? '[]'),
            String(r.approved_by_json ?? '[]'),
            Number(r.created_at ?? Date.now())
          )
        : null
    );

    addRestored('card_seen', tables.card_seen, (r) =>
      typeof r.user_id === 'string' && typeof r.card_id === 'string'
        ? env.DB.prepare(
            `INSERT OR IGNORE INTO card_seen (user_id, card_id, seen_at) VALUES (?, ?, ?)`
          ).bind(r.user_id, r.card_id, Number(r.seen_at ?? Date.now()))
        : null
    );

    addRestored('problem_reports', tables.problem_reports, (r) =>
      typeof r.id === 'string' && typeof r.game === 'string' && typeof r.reporter_id === 'string'
        ? env.DB.prepare(
            `INSERT OR REPLACE INTO problem_reports (id, game, match_id, reporter_id, note, match_log_json, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            r.id,
            r.game,
            typeof r.match_id === 'string' ? r.match_id : null,
            r.reporter_id,
            String(r.note ?? ''),
            String(r.match_log_json ?? '{}'),
            Number(r.created_at ?? Date.now())
          )
        : null
    );

    for (let i = 0; i < stmts.length; i += 80) {
      await env.DB.batch(stmts.slice(i, i + 80));
    }

    return json({ ok: true, restoredCounts: counts });
  }

  if (pathname === '/api/admin/export' && request.method.toUpperCase() === 'GET') {
    const now = Date.now();

    const [
      users,
      matches,
      cards,
      cardSeen,
      cardHistory,
      customGames,
      timeCapsules,
      capsuleEntries,
      memoryAlbum,
      problemReports,
    ] = await Promise.all([
      env.DB.prepare(
        'SELECT id, username, display_name, avatar, created_at FROM users ORDER BY created_at ASC'
      ).all(),
      env.DB.prepare('SELECT * FROM matches ORDER BY played_at DESC').all(),
      env.DB.prepare('SELECT * FROM cards ORDER BY created_at ASC').all(),
      env.DB.prepare('SELECT * FROM card_seen ORDER BY seen_at DESC').all(),
      env.DB.prepare('SELECT * FROM card_history ORDER BY played_at DESC').all(),
      env.DB.prepare('SELECT * FROM custom_games ORDER BY updated_at DESC').all(),
      env.DB.prepare('SELECT * FROM time_capsules ORDER BY created_at DESC').all(),
      env.DB.prepare('SELECT * FROM capsule_entries ORDER BY created_at ASC').all(),
      env.DB.prepare('SELECT * FROM memory_album ORDER BY created_at DESC').all(),
      env.DB.prepare('SELECT * FROM problem_reports ORDER BY created_at DESC').all(),
    ]);

    const capsuleById = new Map<
      string,
      { unlock_at: number; status: string }
    >();
    for (const c of (timeCapsules.results ?? []) as Array<{
      id: string;
      unlock_at: number;
      status: string;
    }>) {
      capsuleById.set(c.id, { unlock_at: c.unlock_at, status: c.status });
    }

    // Preserve time-capsule lock privacy in exports as well
    const safeCapsuleEntries = (
      (capsuleEntries.results ?? []) as Array<{
        id: string;
        capsule_id: string;
        author_id: string;
        kind: string;
        content_json: string;
        created_at: number;
      }>
    ).map((e) => {
      const cap = capsuleById.get(e.capsule_id);
      const isUnlocked = cap && cap.status !== 'deleted' && now >= cap.unlock_at;
      return {
        id: e.id,
        capsule_id: e.capsule_id,
        author_id: e.author_id,
        kind: e.kind,
        content_json: isUnlocked ? e.content_json : null,
        locked: !isUnlocked,
        created_at: e.created_at,
      };
    });

    const payload = {
      exportedAt: now,
      exportedBy: session.user.id,
      tables: {
        users: users.results ?? [],
        matches: matches.results ?? [],
        cards: cards.results ?? [],
        card_seen: cardSeen.results ?? [],
        card_history: cardHistory.results ?? [],
        custom_games: customGames.results ?? [],
        time_capsules: timeCapsules.results ?? [],
        capsule_entries: safeCapsuleEntries,
        memory_album: memoryAlbum.results ?? [],
        problem_reports: problemReports.results ?? [],
      },
    };

    return json(payload, {
      headers: {
        'Content-Disposition': `attachment; filename="ngl-export-${new Date(now).toISOString().slice(0, 10)}.json"`,
      },
    });
  }

  return null;
}

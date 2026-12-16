import type { AuthenticatedSession } from '../auth/session';
import type { Env } from '../env';
import { json } from '../http';

export async function handleAdminRoutes(
  request: Request,
  env: Env,
  pathname: string,
  session: AuthenticatedSession
): Promise<Response | null> {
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

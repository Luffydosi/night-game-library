import type { LeaderboardEntryDto } from '@ngl/engines';
import type { AuthenticatedSession } from '../auth/session';
import type { Env } from '../env';
import { json } from '../http';

interface UserIdentityRow {
  id: string;
  username: string;
  display_name: string;
  avatar: string;
}

interface MatchRow {
  id: string;
  game: string;
  settings_json: string;
  scores_json: string;
  night_points_json: string;
  played_at: number;
}

export async function handleStatsRoutes(
  request: Request,
  env: Env,
  pathname: string,
  _session: AuthenticatedSession
): Promise<Response | null> {
  if (pathname === '/api/stats/leaderboard' && request.method.toUpperCase() === 'GET') {
    const [usersRes, matchesRes] = await Promise.all([
      env.DB.prepare(
        'SELECT id, username, display_name, avatar FROM users ORDER BY created_at ASC'
      ).all<UserIdentityRow>(),
      env.DB.prepare(
        'SELECT id, game, settings_json, scores_json, night_points_json, played_at FROM matches ORDER BY played_at DESC LIMIT 200'
      ).all<MatchRow>(),
    ]);

    const statsByUser = new Map<
      string,
      {
        userId: string;
        username: string;
        displayName: string;
        avatar: string;
        gamesPlayed: number;
        totalNightPoints: number;
        wins: number;
      }
    >();

    for (const u of usersRes.results ?? []) {
      statsByUser.set(u.id, {
        userId: u.id,
        username: u.username,
        displayName: u.display_name,
        avatar: u.avatar,
        gamesPlayed: 0,
        totalNightPoints: 0,
        wins: 0,
      });
    }

    const recentMatches = (matchesRes.results ?? []).map((m) => {
      const scores = JSON.parse(m.scores_json) as Record<string, number>;
      const nightPoints = JSON.parse(m.night_points_json) as Record<string, number>;
      let maxPts = -Infinity;
      for (const pts of Object.values(nightPoints)) {
        if (pts > maxPts) maxPts = pts;
      }

      for (const [uid, pts] of Object.entries(nightPoints)) {
        const entry = statsByUser.get(uid);
        if (!entry) continue;
        entry.gamesPlayed += 1;
        entry.totalNightPoints += Number(pts) || 0;
        if (maxPts > 0 && pts === maxPts) {
          entry.wins += 1;
        }
      }

      return {
        id: m.id,
        game: m.game,
        settings: JSON.parse(m.settings_json) as Record<string, unknown>,
        scores,
        nightPoints,
        playedAt: m.played_at,
      };
    });

    const leaderboard: LeaderboardEntryDto[] = Array.from(statsByUser.values())
      .map((s) => ({
        userId: s.userId,
        username: s.username,
        displayName: s.displayName,
        avatar: s.avatar,
        gamesPlayed: s.gamesPlayed,
        totalNightPoints: Math.round(s.totalNightPoints * 100) / 100,
        avgNightPoints:
          s.gamesPlayed > 0
            ? Math.round((s.totalNightPoints / s.gamesPlayed) * 100) / 100
            : 0,
        wins: s.wins,
      }))
      .sort(
        (a, b) =>
          b.avgNightPoints - a.avgNightPoints ||
          b.totalNightPoints - a.totalNightPoints ||
          b.wins - a.wins
      );

    return json({ leaderboard, recentMatches: recentMatches.slice(0, 50) });
  }

  return null;
}

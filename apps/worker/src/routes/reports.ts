import type { ProblemReportRequest } from '@ngl/engines';
import type { AuthenticatedSession } from '../auth/session';
import type { Env } from '../env';
import { errorJson, json, parseJsonBody } from '../http';
import { sanitizeReportExtraLog } from '../security';

export async function handleReportRoutes(
  request: Request,
  env: Env,
  pathname: string,
  session: AuthenticatedSession
): Promise<Response | null> {
  if (pathname === '/api/reports' && request.method.toUpperCase() === 'POST') {
    const body = await parseJsonBody<Partial<ProblemReportRequest>>(request);
    if (!body) {
      return errorJson(400, 'INVALID_JSON', 'Expected JSON object body');
    }

    const game = typeof body.game === 'string' ? body.game.trim().slice(0, 80) : '';
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 4000) : '';
    if (!game || !note) {
      return errorJson(400, 'INVALID_INPUT', 'game and note are required');
    }

    let roomSnapshot: unknown = null;
    try {
      const roomStub = env.ROOM.get(env.ROOM.idFromName('main-room'));
      const snapUrl = new URL('https://room.internal/internal/report-snapshot');
      if (typeof body.matchId === 'string' && body.matchId) {
        snapUrl.searchParams.set('matchId', body.matchId);
      }
      const res = await roomStub.fetch(snapUrl.toString());
      if (res.ok) {
        roomSnapshot = await res.json();
      }
    } catch {
      roomSnapshot = { unavailable: true };
    }

    const matchLog = {
      reportedAt: Date.now(),
      reporterId: session.user.id,
      game,
      matchId: typeof body.matchId === 'string' ? body.matchId : null,
      clientVersion: typeof body.clientVersion === 'string' ? body.clientVersion : null,
      viewport: body.viewport ?? null,
      extraLog: sanitizeReportExtraLog(body.extraLog),
      roomSnapshot,
    };

    const id = crypto.randomUUID();
    const now = Date.now();
    await env.DB.prepare(
      `INSERT INTO problem_reports (id, game, match_id, reporter_id, note, match_log_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        id,
        game,
        typeof body.matchId === 'string' ? body.matchId : null,
        session.user.id,
        note,
        JSON.stringify(matchLog),
        now
      )
      .run();

    return json({ id, createdAt: now }, { status: 201 });
  }

  return null;
}

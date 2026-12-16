import type { MemoryAlbumEntryDto } from '@ngl/engines';
import type { AuthenticatedSession } from '../auth/session';
import type { Env } from '../env';
import { errorJson, json, parseJsonBody } from '../http';

interface MemoryAlbumRow {
  id: string;
  question: string;
  entries_json: string;
  approved_by_json: string;
  created_at: number;
}

function toMemoryAlbumDto(row: MemoryAlbumRow): MemoryAlbumEntryDto {
  return {
    id: row.id,
    question: row.question,
    entries: JSON.parse(row.entries_json) as MemoryAlbumEntryDto['entries'],
    approvedBy: JSON.parse(row.approved_by_json) as string[],
    createdAt: row.created_at,
  };
}

export async function handleMemoryAlbumRoutes(
  request: Request,
  env: Env,
  pathname: string,
  _session: AuthenticatedSession
): Promise<Response | null> {
  const method = request.method.toUpperCase();

  if (pathname === '/api/memory-album' && method === 'GET') {
    const rows = await env.DB.prepare(
      'SELECT * FROM memory_album ORDER BY created_at DESC'
    ).all<MemoryAlbumRow>();
    return json({
      items: (rows.results ?? []).map(toMemoryAlbumDto),
    });
  }

  if (pathname === '/api/memory-album' && method === 'POST') {
    const body = await parseJsonBody<{
      question?: unknown;
      entries?: unknown;
      approvedBy?: unknown;
    }>(request);
    if (!body) {
      return errorJson(400, 'INVALID_JSON', 'Expected JSON object body');
    }

    const question =
      typeof body.question === 'string' ? body.question.trim().slice(0, 500) : '';
    if (!question) {
      return errorJson(400, 'INVALID_QUESTION', 'Question text is required');
    }

    if (!Array.isArray(body.entries) || body.entries.length === 0) {
      return errorJson(400, 'INVALID_ENTRIES', 'At least one entry is required');
    }

    const cleanedEntries: Array<{
      authorId: string;
      displayName: string;
      answer: string;
      anonymous?: boolean;
    }> = [];
    const authorIds = new Set<string>();

    for (const rawEntry of body.entries) {
      if (typeof rawEntry !== 'object' || rawEntry === null) {
        return errorJson(400, 'INVALID_ENTRIES', 'Each entry must be an object');
      }
      const e = rawEntry as Record<string, unknown>;
      const authorId = typeof e.authorId === 'string' ? e.authorId.trim() : '';
      const displayName =
        typeof e.displayName === 'string' ? e.displayName.trim().slice(0, 64) : '';
      const answer = typeof e.answer === 'string' ? e.answer.trim().slice(0, 2000) : '';
      if (!authorId || !answer) {
        return errorJson(400, 'INVALID_ENTRIES', 'Each entry requires authorId and answer');
      }
      authorIds.add(authorId);
      cleanedEntries.push({
        authorId,
        displayName: displayName || authorId,
        answer,
        ...(typeof e.anonymous === 'boolean' ? { anonymous: e.anonymous } : {}),
      });
    }

    if (!Array.isArray(body.approvedBy)) {
      return errorJson(
        400,
        'APPROVAL_REQUIRED',
        'Every contributing author must approve before saving to the memory album'
      );
    }

    const approvedSet = new Set(
      body.approvedBy.filter((id): id is string => typeof id === 'string')
    );
    const missingApprovals = Array.from(authorIds).filter((id) => !approvedSet.has(id));
    if (missingApprovals.length > 0) {
      return errorJson(
        400,
        'APPROVAL_REQUIRED',
        'All contributing authors must agree before saving to the memory album',
        { missingApprovals }
      );
    }

    const id = crypto.randomUUID();
    const now = Date.now();
    const approvedBy = Array.from(approvedSet);

    await env.DB.prepare(
      `INSERT INTO memory_album (id, question, entries_json, approved_by_json, created_at)
       VALUES (?, ?, ?, ?, ?)`
    )
      .bind(id, question, JSON.stringify(cleanedEntries), JSON.stringify(approvedBy), now)
      .run();

    const item: MemoryAlbumEntryDto = {
      id,
      question,
      entries: cleanedEntries,
      approvedBy,
      createdAt: now,
    };

    return json({ item }, { status: 201 });
  }

  return null;
}

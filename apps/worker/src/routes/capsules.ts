import type { CapsuleEntryDto, TimeCapsuleDto } from '@ngl/engines';
import type { AuthenticatedSession } from '../auth/session';
import type { Env } from '../env';
import { errorJson, json, parseJsonBody } from '../http';

const ONE_DAY_MS = 86_400_000;
const MAX_PREDICTIONS_PER_AUTHOR = 5;

interface CapsuleRow {
  id: string;
  title: string;
  unlock_at: number;
  status: 'locked' | 'opened' | 'deleted';
  delete_votes_json: string;
  created_by: string;
  created_at: number;
}

interface CapsuleEntryRow {
  id: string;
  capsule_id: string;
  author_id: string;
  kind: 'letter' | 'prediction';
  content_json: string;
  created_at: number;
}

interface StoredEntryWrapper {
  __nglCapsuleContent: true;
  payload: unknown;
  judgeVotes?: Record<string, boolean>;
}

function unwrapContent(rawJson: string): {
  payload: unknown;
  judgeVotes: Record<string, boolean>;
} {
  const parsed = JSON.parse(rawJson) as unknown;
  if (
    typeof parsed === 'object' &&
    parsed !== null &&
    !Array.isArray(parsed) &&
    (parsed as StoredEntryWrapper).__nglCapsuleContent === true
  ) {
    const w = parsed as StoredEntryWrapper;
    return {
      payload: w.payload,
      judgeVotes: w.judgeVotes ?? {},
    };
  }
  return { payload: parsed, judgeVotes: {} };
}

function wrapContent(
  payload: unknown,
  judgeVotes?: Record<string, boolean>
): string {
  const wrapped: StoredEntryWrapper = {
    __nglCapsuleContent: true,
    payload,
    ...(judgeVotes ? { judgeVotes } : {}),
  };
  return JSON.stringify(wrapped);
}

export async function handleCapsuleRoutes(
  request: Request,
  env: Env,
  pathname: string,
  session: AuthenticatedSession
): Promise<Response | null> {
  const method = request.method.toUpperCase();
  const now = Date.now();

  if (pathname === '/api/capsules' && method === 'GET') {
    const url = new URL(request.url);
    const includeDeleted = url.searchParams.get('includeDeleted') === 'true';

    const capsuleRows = await env.DB.prepare(
      includeDeleted
        ? 'SELECT * FROM time_capsules ORDER BY created_at DESC'
        : "SELECT * FROM time_capsules WHERE status != 'deleted' ORDER BY created_at DESC"
    ).all<CapsuleRow>();

    const capsules = capsuleRows.results ?? [];
    const toOpenIds: string[] = [];

    for (const c of capsules) {
      if (c.status === 'locked' && now >= c.unlock_at) {
        c.status = 'opened';
        toOpenIds.push(c.id);
      }
    }

    if (toOpenIds.length > 0) {
      await env.DB.batch(
        toOpenIds.map((id) =>
          env.DB.prepare(
            "UPDATE time_capsules SET status = 'opened' WHERE id = ? AND status = 'locked'"
          ).bind(id)
        )
      );
    }

    const entryRows = await env.DB.prepare(
      'SELECT * FROM capsule_entries ORDER BY created_at ASC'
    ).all<CapsuleEntryRow>();

    const entriesByCapsule = new Map<string, CapsuleEntryRow[]>();
    for (const e of entryRows.results ?? []) {
      const list = entriesByCapsule.get(e.capsule_id) ?? [];
      list.push(e);
      entriesByCapsule.set(e.capsule_id, list);
    }

    const result: TimeCapsuleDto[] = capsules.map((c) => {
      const unlocked = c.status !== 'deleted' && now >= c.unlock_at;
      const rawEntries = entriesByCapsule.get(c.id) ?? [];
      const entries: CapsuleEntryDto[] = rawEntries.map((e) => {
        if (!unlocked) {
          return {
            id: e.id,
            capsuleId: e.capsule_id,
            authorId: e.author_id,
            kind: e.kind,
            content: null,
            createdAt: e.created_at,
            locked: true,
          };
        }
        const { payload } = unwrapContent(e.content_json);
        return {
          id: e.id,
          capsuleId: e.capsule_id,
          authorId: e.author_id,
          kind: e.kind,
          content: payload,
          createdAt: e.created_at,
          locked: false,
        };
      });

      return {
        id: c.id,
        title: c.title,
        unlockAt: c.unlock_at,
        status: c.status,
        deleteVotes: JSON.parse(c.delete_votes_json) as string[],
        createdBy: c.created_by,
        createdAt: c.created_at,
        entries,
      };
    });

    return json({ capsules: result, serverNow: now });
  }

  if (pathname === '/api/capsules' && method === 'POST') {
    const body = await parseJsonBody<{
      title?: unknown;
      unlockAt?: unknown;
    }>(request);
    if (!body) {
      return errorJson(400, 'INVALID_JSON', 'Expected JSON object body');
    }

    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
    const unlockAt = Number(body.unlockAt);
    if (!title) {
      return errorJson(400, 'INVALID_TITLE', 'Capsule title is required');
    }
    if (!Number.isFinite(unlockAt) || unlockAt < now + ONE_DAY_MS) {
      return errorJson(
        400,
        'UNLOCK_TOO_SOON',
        'Time capsule unlockAt must be at least 1 day (86,400,000 ms) in the future'
      );
    }

    const id = crypto.randomUUID();
    await env.DB.prepare(
      `INSERT INTO time_capsules (id, title, unlock_at, status, delete_votes_json, created_by, created_at)
       VALUES (?, ?, ?, 'locked', '[]', ?, ?)`
    )
      .bind(id, title, Math.trunc(unlockAt), session.user.id, now)
      .run();

    const capsule: TimeCapsuleDto = {
      id,
      title,
      unlockAt: Math.trunc(unlockAt),
      status: 'locked',
      deleteVotes: [],
      createdBy: session.user.id,
      createdAt: now,
      entries: [],
    };
    return json({ capsule }, { status: 201 });
  }

  const entriesMatch = pathname.match(/^\/api\/capsules\/([^/]+)\/entries$/);
  if (entriesMatch && method === 'POST') {
    const capsuleId = decodeURIComponent(entriesMatch[1]!);
    const capsule = await env.DB.prepare(
      'SELECT * FROM time_capsules WHERE id = ?'
    )
      .bind(capsuleId)
      .first<CapsuleRow>();
    if (!capsule || capsule.status === 'deleted') {
      return errorJson(404, 'NOT_FOUND', 'Time capsule not found');
    }
    if (now >= capsule.unlock_at || capsule.status !== 'locked') {
      return errorJson(400, 'CAPSULE_LOCKED_CLOSED', 'Capsule is already unlocked');
    }

    const body = await parseJsonBody<{
      kind?: unknown;
      content?: unknown;
    }>(request);
    if (!body) {
      return errorJson(400, 'INVALID_JSON', 'Expected JSON object body');
    }

    const kind = body.kind;
    if (kind !== 'letter' && kind !== 'prediction') {
      return errorJson(400, 'INVALID_KIND', 'Kind must be letter or prediction');
    }
    if (body.content === undefined || body.content === null || body.content === '') {
      return errorJson(400, 'INVALID_CONTENT', 'Entry content is required');
    }

    if (kind === 'prediction') {
      const existingRows = await env.DB.prepare(
        "SELECT content_json FROM capsule_entries WHERE capsule_id = ? AND author_id = ? AND kind = 'prediction'"
      )
        .bind(capsuleId, session.user.id)
        .all<{ content_json: string }>();

      let existingCount = 0;
      for (const row of existingRows.results ?? []) {
        const { payload } = unwrapContent(row.content_json);
        existingCount += Array.isArray(payload) ? payload.length : 1;
      }

      const incomingCount = Array.isArray(body.content) ? body.content.length : 1;
      if (incomingCount === 0 || existingCount + incomingCount > MAX_PREDICTIONS_PER_AUTHOR) {
        return errorJson(
          400,
          'PREDICTION_LIMIT',
          `At most ${MAX_PREDICTIONS_PER_AUTHOR} predictions allowed per player per capsule`
        );
      }
    }

    const entryId = crypto.randomUUID();
    const contentJson = wrapContent(body.content);
    await env.DB.prepare(
      `INSERT INTO capsule_entries (id, capsule_id, author_id, kind, content_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(entryId, capsuleId, session.user.id, kind, contentJson, now)
      .run();

    const entry: CapsuleEntryDto = {
      id: entryId,
      capsuleId,
      authorId: session.user.id,
      kind,
      content: null,
      createdAt: now,
      locked: true,
    };

    return json({ entry }, { status: 201 });
  }

  const voteDeleteMatch = pathname.match(/^\/api\/capsules\/([^/]+)\/vote-delete$/);
  if (voteDeleteMatch && method === 'POST') {
    const capsuleId = decodeURIComponent(voteDeleteMatch[1]!);
    const capsule = await env.DB.prepare(
      'SELECT * FROM time_capsules WHERE id = ?'
    )
      .bind(capsuleId)
      .first<CapsuleRow>();
    if (!capsule || capsule.status === 'deleted') {
      return errorJson(404, 'NOT_FOUND', 'Time capsule not found');
    }
    if (now >= capsule.unlock_at || capsule.status !== 'locked') {
      return errorJson(
        400,
        'ALREADY_UNLOCKED',
        'Pre-unlock deletion is only allowed before unlock time'
      );
    }

    const entryAuthors = await env.DB.prepare(
      'SELECT DISTINCT author_id FROM capsule_entries WHERE capsule_id = ?'
    )
      .bind(capsuleId)
      .all<{ author_id: string }>();

    const contributors = new Set<string>([capsule.created_by]);
    for (const row of entryAuthors.results ?? []) {
      contributors.add(row.author_id);
    }

    if (!contributors.has(session.user.id)) {
      return errorJson(
        403,
        'NOT_CONTRIBUTOR',
        'Only contributors to this capsule may vote to delete it'
      );
    }

    const votes = new Set<string>(JSON.parse(capsule.delete_votes_json) as string[]);
    votes.add(session.user.id);
    const nextVotes = Array.from(votes);
    const allAgreed = Array.from(contributors).every((id) => votes.has(id));
    const nextStatus = allAgreed ? 'deleted' : 'locked';

    await env.DB.prepare(
      'UPDATE time_capsules SET delete_votes_json = ?, status = ? WHERE id = ?'
    )
      .bind(JSON.stringify(nextVotes), nextStatus, capsuleId)
      .run();

    return json({
      ok: true,
      deleted: nextStatus === 'deleted',
      status: nextStatus,
      deleteVotes: nextVotes,
      requiredContributors: Array.from(contributors),
    });
  }

  const judgeMatch = pathname.match(/^\/api\/capsules\/([^/]+)\/judge$/);
  if (judgeMatch && method === 'POST') {
    const capsuleId = decodeURIComponent(judgeMatch[1]!);
    const capsule = await env.DB.prepare(
      'SELECT * FROM time_capsules WHERE id = ?'
    )
      .bind(capsuleId)
      .first<CapsuleRow>();
    if (!capsule || capsule.status === 'deleted') {
      return errorJson(404, 'NOT_FOUND', 'Time capsule not found');
    }
    if (now < capsule.unlock_at) {
      return errorJson(
        403,
        'CAPSULE_LOCKED',
        'Cannot judge capsule predictions before server unlock time'
      );
    }

    const body = await parseJsonBody<{
      entryId?: unknown;
      verdict?: unknown;
    }>(request);
    if (!body || typeof body.entryId !== 'string' || typeof body.verdict !== 'boolean') {
      return errorJson(400, 'INVALID_INPUT', 'entryId and boolean verdict are required');
    }

    const entry = await env.DB.prepare(
      'SELECT * FROM capsule_entries WHERE id = ? AND capsule_id = ?'
    )
      .bind(body.entryId, capsuleId)
      .first<CapsuleEntryRow>();
    if (!entry) {
      return errorJson(404, 'ENTRY_NOT_FOUND', 'Capsule entry not found');
    }
    if (entry.kind !== 'prediction') {
      return errorJson(400, 'NOT_A_PREDICTION', 'Only predictions can be judged');
    }

    const { payload, judgeVotes } = unwrapContent(entry.content_json);
    const updatedVotes: Record<string, boolean> = {
      ...judgeVotes,
      [session.user.id]: body.verdict,
    };

    if (capsule.status === 'locked') {
      await env.DB.prepare("UPDATE time_capsules SET status = 'opened' WHERE id = ?")
        .bind(capsuleId)
        .run();
    }

    await env.DB.prepare('UPDATE capsule_entries SET content_json = ? WHERE id = ?')
      .bind(wrapContent(payload, updatedVotes), entry.id)
      .run();

    const voteValues = Object.values(updatedVotes);
    const trueVotes = voteValues.filter((v) => v === true).length;
    const falseVotes = voteValues.filter((v) => v === false).length;
    const userCountRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM users').first<{
      cnt: number;
    }>();
    const totalMembers = Number(userCountRow?.cnt ?? 0);
    const cameTrue =
      totalMembers <= 2
        ? trueVotes >= 2 && falseVotes === 0
        : trueVotes > falseVotes;

    return json({
      ok: true,
      entryId: entry.id,
      votes: updatedVotes,
      cameTrue,
      pointsAwarded: cameTrue ? 2 : 0,
    });
  }

  return null;
}

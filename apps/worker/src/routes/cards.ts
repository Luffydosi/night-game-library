import {
  cleanCardText,
  normalizeCardText,
  type CardKind,
  type CardLevel,
  type CardMode,
} from '@ngl/content/utils';
import { LOW_CARD_WARNING_THRESHOLD, type CardDto } from '@ngl/engines';
import type { AuthenticatedSession } from '../auth/session';
import type { Env } from '../env';
import { errorJson, json, parseJsonBody } from '../http';

const VALID_LEVELS = new Set<CardLevel>(['easy', 'medium', 'hard', 'wild']);
const VALID_MODES = new Set<CardMode>(['veg', 'nonveg']);
const VALID_KINDS = new Set<CardKind>(['truth', 'dare', 'prompt']);

interface CardRow {
  id: string;
  game: string;
  level: CardLevel;
  mode: CardMode;
  kind: CardKind;
  text: string;
  norm_text: string;
  author_id: string | null;
  is_reserve: number;
  created_at: number;
}

function toCardDto(row: CardRow): CardDto {
  return {
    id: row.id,
    game: row.game,
    level: row.level,
    mode: row.mode,
    kind: row.kind,
    text: row.text,
    normText: row.norm_text,
    authorId: row.author_id,
    isReserve: row.is_reserve === 1,
    createdAt: row.created_at,
  };
}

interface CardInputBody {
  game?: unknown;
  level?: unknown;
  mode?: unknown;
  kind?: unknown;
  text?: unknown;
  isReserve?: unknown;
}

function validateCardInput(raw: CardInputBody):
  | {
      ok: true;
      data: {
        game: string;
        level: CardLevel;
        mode: CardMode;
        kind: CardKind;
        text: string;
        normText: string;
        isReserve: 0 | 1;
      };
    }
  | { ok: false; code: string; message: string } {
  const game = typeof raw.game === 'string' ? raw.game.trim().toLowerCase() : '';
  if (!game || !/^[a-z0-9-]+$/.test(game)) {
    return { ok: false, code: 'INVALID_GAME', message: 'Valid game slug is required' };
  }
  const level = raw.level as CardLevel;
  if (!VALID_LEVELS.has(level)) {
    return { ok: false, code: 'INVALID_LEVEL', message: 'Level must be easy, medium, hard, or wild' };
  }
  const mode = raw.mode as CardMode;
  if (!VALID_MODES.has(mode)) {
    return { ok: false, code: 'INVALID_MODE', message: 'Mode must be veg or nonveg' };
  }
  if (level === 'wild' && mode !== 'nonveg') {
    return {
      ok: false,
      code: 'WILD_REQUIRES_NONVEG',
      message: 'Wild level cards must have mode "nonveg"',
    };
  }
  const kind = raw.kind as CardKind;
  if (!VALID_KINDS.has(kind)) {
    return { ok: false, code: 'INVALID_KIND', message: 'Kind must be truth, dare, or prompt' };
  }
  const text = typeof raw.text === 'string' ? cleanCardText(raw.text) : '';
  if (!text || text.length > 500) {
    return {
      ok: false,
      code: 'INVALID_TEXT',
      message: 'Card text must be 1-500 characters',
    };
  }
  const normText = normalizeCardText(text);
  const isReserve: 0 | 1 = raw.isReserve === true || raw.isReserve === 1 ? 1 : 0;

  return {
    ok: true,
    data: { game, level, mode, kind, text, normText, isReserve },
  };
}

export async function handleCardRoutes(
  request: Request,
  env: Env,
  pathname: string,
  session: AuthenticatedSession
): Promise<Response | null> {
  const method = request.method.toUpperCase();
  const url = new URL(request.url);

  if (pathname === '/api/cards/status' && method === 'GET') {
    const gameFilter = url.searchParams.get('game')?.trim().toLowerCase() || null;
    const scope = url.searchParams.get('scope') === 'group' ? 'group' : 'self';

    const params: unknown[] = [];
    let where = '';
    if (gameFilter) {
      where = 'WHERE c.game = ?';
      params.push(gameFilter);
    }

    const seenSubquery =
      scope === 'group'
        ? 'EXISTS (SELECT 1 FROM card_seen cs WHERE cs.card_id = c.id)'
        : 'EXISTS (SELECT 1 FROM card_seen cs WHERE cs.card_id = c.id AND cs.user_id = ?)';
    const queryParams = scope === 'group' ? params : [session.user.id, ...params];

    const rows = await env.DB.prepare(
      `SELECT
        c.game,
        c.level,
        c.mode,
        COUNT(*) AS total_count,
        SUM(CASE WHEN c.is_reserve = 0 THEN 1 ELSE 0 END) AS active_count,
        SUM(CASE WHEN c.is_reserve = 1 THEN 1 ELSE 0 END) AS reserve_count,
        SUM(CASE WHEN NOT ${seenSubquery} THEN 1 ELSE 0 END) AS unseen_count
      FROM cards c
      ${where}
      GROUP BY c.game, c.level, c.mode
      ORDER BY c.game, c.level, c.mode`
    )
      .bind(...queryParams)
      .all<{
        game: string;
        level: CardLevel;
        mode: CardMode;
        total_count: number;
        active_count: number;
        reserve_count: number;
        unseen_count: number;
      }>();

    const buckets = (rows.results ?? []).map((r) => ({
      game: r.game,
      level: r.level,
      mode: r.mode,
      total: Number(r.total_count),
      active: Number(r.active_count),
      reserve: Number(r.reserve_count),
      unseen: Number(r.unseen_count),
      lowWarning: Number(r.unseen_count) < LOW_CARD_WARNING_THRESHOLD,
    }));

    const lowCardWarnings = buckets
      .filter((b) => b.lowWarning)
      .map((b) => ({
        game: b.game,
        level: b.level,
        mode: b.mode,
        remaining: b.unseen,
      }));

    return json({ buckets, lowCardWarnings, threshold: LOW_CARD_WARNING_THRESHOLD });
  }

  if (pathname === '/api/cards' && method === 'GET') {
    const game = url.searchParams.get('game')?.trim().toLowerCase();
    const level = url.searchParams.get('level')?.trim();
    const mode = url.searchParams.get('mode')?.trim();
    const kind = url.searchParams.get('kind')?.trim();
    const isReserveParam = url.searchParams.get('isReserve');
    const search = url.searchParams.get('search')?.trim().toLowerCase();
    const limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit') ?? 100) || 100));
    const offset = Math.max(0, Number(url.searchParams.get('offset') ?? 0) || 0);

    const conditions: string[] = [];
    const bindings: unknown[] = [];

    if (game) {
      conditions.push('game = ?');
      bindings.push(game);
    }
    if (level && VALID_LEVELS.has(level as CardLevel)) {
      conditions.push('level = ?');
      bindings.push(level);
    }
    if (mode && VALID_MODES.has(mode as CardMode)) {
      conditions.push('mode = ?');
      bindings.push(mode);
    }
    if (kind && VALID_KINDS.has(kind as CardKind)) {
      conditions.push('kind = ?');
      bindings.push(kind);
    }
    if (isReserveParam === 'true' || isReserveParam === '1') {
      conditions.push('is_reserve = 1');
    } else if (isReserveParam === 'false' || isReserveParam === '0') {
      conditions.push('is_reserve = 0');
    }
    if (search) {
      conditions.push('norm_text LIKE ?');
      bindings.push(`%${search}%`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await env.DB.prepare(
      `SELECT * FROM cards ${where} ORDER BY created_at DESC, id ASC LIMIT ? OFFSET ?`
    )
      .bind(...bindings, limit, offset)
      .all<CardRow>();

    return json({
      cards: (rows.results ?? []).map(toCardDto),
    });
  }

  if (pathname === '/api/cards' && method === 'POST') {
    const body = await parseJsonBody<CardInputBody & { cards?: unknown }>(request);
    if (!body) {
      return errorJson(400, 'INVALID_JSON', 'Expected JSON object body');
    }

    if (Array.isArray(body.cards)) {
      const now = Date.now();
      const validated: Array<ReturnType<typeof validateCardInput> & { ok: true }> = [];
      for (let i = 0; i < body.cards.length; i++) {
        const res = validateCardInput((body.cards[i] ?? {}) as CardInputBody);
        if (!res.ok) {
          return errorJson(400, res.code, `Card #${i + 1}: ${res.message}`);
        }
        validated.push(res);
      }

      if (validated.length === 0) {
        return json({ inserted: 0, skippedDuplicates: 0, cards: [] }, { status: 201 });
      }

      const createdCards: CardDto[] = [];
      const stmts = validated.map((item) => {
        const id = crypto.randomUUID();
        createdCards.push({
          id,
          game: item.data.game,
          level: item.data.level,
          mode: item.data.mode,
          kind: item.data.kind,
          text: item.data.text,
          normText: item.data.normText,
          authorId: session.user.id,
          isReserve: item.data.isReserve === 1,
          createdAt: now,
        });
        return env.DB.prepare(
          `INSERT OR IGNORE INTO cards (id, game, level, mode, kind, text, norm_text, author_id, is_reserve, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          id,
          item.data.game,
          item.data.level,
          item.data.mode,
          item.data.kind,
          item.data.text,
          item.data.normText,
          session.user.id,
          item.data.isReserve,
          now
        );
      });

      const results = await env.DB.batch(stmts);
      const insertedCards: CardDto[] = [];
      let skippedDuplicates = 0;
      for (let i = 0; i < results.length; i++) {
        if ((results[i]?.meta.changes ?? 0) === 1) {
          insertedCards.push(createdCards[i]!);
        } else {
          skippedDuplicates++;
        }
      }

      return json(
        {
          inserted: insertedCards.length,
          skippedDuplicates,
          cards: insertedCards,
        },
        { status: 201 }
      );
    }

    const valid = validateCardInput(body);
    if (!valid.ok) {
      return errorJson(400, valid.code, valid.message);
    }

    const id = crypto.randomUUID();
    const now = Date.now();
    const res = await env.DB.prepare(
      `INSERT OR IGNORE INTO cards (id, game, level, mode, kind, text, norm_text, author_id, is_reserve, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        id,
        valid.data.game,
        valid.data.level,
        valid.data.mode,
        valid.data.kind,
        valid.data.text,
        valid.data.normText,
        session.user.id,
        valid.data.isReserve,
        now
      )
      .run();

    if ((res.meta.changes ?? 0) === 0) {
      return errorJson(
        409,
        'DUPLICATE_CARD',
        'An identical card already exists in this game/level/mode/kind bucket'
      );
    }

    const card: CardDto = {
      id,
      game: valid.data.game,
      level: valid.data.level,
      mode: valid.data.mode,
      kind: valid.data.kind,
      text: valid.data.text,
      normText: valid.data.normText,
      authorId: session.user.id,
      isReserve: valid.data.isReserve === 1,
      createdAt: now,
    };

    return json({ card }, { status: 201 });
  }

  const idMatch = pathname.match(/^\/api\/cards\/([^/]+)$/);
  if (idMatch) {
    const cardId = decodeURIComponent(idMatch[1]!);

    if (method === 'PUT') {
      const existing = await env.DB.prepare('SELECT * FROM cards WHERE id = ?')
        .bind(cardId)
        .first<CardRow>();
      if (!existing) {
        return errorJson(404, 'NOT_FOUND', 'Card not found');
      }

      const body = await parseJsonBody<CardInputBody>(request);
      if (!body) {
        return errorJson(400, 'INVALID_JSON', 'Expected JSON object body');
      }

      const merged: CardInputBody = {
        game: body.game ?? existing.game,
        level: body.level ?? existing.level,
        mode: body.mode ?? existing.mode,
        kind: body.kind ?? existing.kind,
        text: body.text ?? existing.text,
        isReserve: body.isReserve ?? existing.is_reserve,
      };
      const valid = validateCardInput(merged);
      if (!valid.ok) {
        return errorJson(400, valid.code, valid.message);
      }

      try {
        await env.DB.prepare(
          `UPDATE cards
           SET game = ?, level = ?, mode = ?, kind = ?, text = ?, norm_text = ?, is_reserve = ?
           WHERE id = ?`
        )
          .bind(
            valid.data.game,
            valid.data.level,
            valid.data.mode,
            valid.data.kind,
            valid.data.text,
            valid.data.normText,
            valid.data.isReserve,
            cardId
          )
          .run();
      } catch (err) {
        if (err instanceof Error && err.message.toLowerCase().includes('unique')) {
          return errorJson(
            409,
            'DUPLICATE_CARD',
            'Another card with identical text already exists in this bucket'
          );
        }
        throw err;
      }

      const updated = await env.DB.prepare('SELECT * FROM cards WHERE id = ?')
        .bind(cardId)
        .first<CardRow>();

      return json({ card: toCardDto(updated!) });
    }

    if (method === 'DELETE') {
      const del = await env.DB.prepare('DELETE FROM cards WHERE id = ?')
        .bind(cardId)
        .run();
      if ((del.meta.changes ?? 0) === 0) {
        return errorJson(404, 'NOT_FOUND', 'Card not found');
      }
      return json({ ok: true, id: cardId });
    }
  }

  return null;
}

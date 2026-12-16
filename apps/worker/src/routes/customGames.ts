import type { CustomGameDto, CustomGameSettingsDto } from '@ngl/engines';
import type { AuthenticatedSession } from '../auth/session';
import type { Env } from '../env';
import { errorJson, json, parseJsonBody } from '../http';

interface CustomGameRow {
  id: string;
  name: string;
  rules_text: string;
  settings_json: string;
  author_id: string;
  created_at: number;
  updated_at: number;
}

const VALID_DECK_TYPES = new Set(['standard-52', 'double-52', 'custom-text']);
const VALID_VISIBILITIES = new Set(['hidden', 'open']);
const VALID_TURN_ORDERS = new Set(['clockwise', 'free']);

function validateCustomGameSettings(raw: unknown): CustomGameSettingsDto | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const s = raw as Record<string, unknown>;
  const deckType = s.deckType as CustomGameSettingsDto['deckType'];
  const visibility = s.visibility as CustomGameSettingsDto['visibility'];
  const turnOrder = s.turnOrder as CustomGameSettingsDto['turnOrder'];
  const handSize = Number(s.handSize);

  if (!VALID_DECK_TYPES.has(deckType)) return null;
  if (!VALID_VISIBILITIES.has(visibility)) return null;
  if (!VALID_TURN_ORDERS.has(turnOrder)) return null;
  if (!Number.isInteger(handSize) || handSize < 0 || handSize > 26) return null;

  let customCards: string[] | undefined;
  if (s.customCards !== undefined) {
    if (!Array.isArray(s.customCards)) return null;
    customCards = s.customCards
      .filter((c): c is string => typeof c === 'string')
      .map((c) => c.trim())
      .filter((c) => c.length > 0)
      .slice(0, 200);
  }
  if (deckType === 'custom-text' && (!customCards || customCards.length === 0)) {
    return null;
  }

  return {
    deckType,
    handSize,
    visibility,
    turnOrder,
    ...(customCards ? { customCards } : {}),
  };
}

function toCustomGameDto(row: CustomGameRow): CustomGameDto {
  return {
    id: row.id,
    name: row.name,
    rulesText: row.rules_text,
    settings: JSON.parse(row.settings_json) as CustomGameSettingsDto,
    authorId: row.author_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function handleCustomGameRoutes(
  request: Request,
  env: Env,
  pathname: string,
  session: AuthenticatedSession
): Promise<Response | null> {
  const method = request.method.toUpperCase();

  if (pathname === '/api/custom-games' && method === 'GET') {
    const rows = await env.DB.prepare(
      'SELECT * FROM custom_games ORDER BY updated_at DESC, created_at DESC'
    ).all<CustomGameRow>();
    return json({ customGames: (rows.results ?? []).map(toCustomGameDto) });
  }

  if (pathname === '/api/custom-games' && method === 'POST') {
    const body = await parseJsonBody<{
      name?: unknown;
      rulesText?: unknown;
      settings?: unknown;
    }>(request);
    if (!body) {
      return errorJson(400, 'INVALID_JSON', 'Expected JSON object body');
    }

    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
    const rulesText =
      typeof body.rulesText === 'string' ? body.rulesText.trim().slice(0, 4000) : '';
    const settings = validateCustomGameSettings(body.settings);

    if (!name) {
      return errorJson(400, 'INVALID_NAME', 'Game name is required');
    }
    if (!rulesText) {
      return errorJson(400, 'INVALID_RULES', 'Rules text is required');
    }
    if (!settings) {
      return errorJson(
        400,
        'INVALID_SETTINGS',
        'Valid custom game settings (deckType, handSize, visibility, turnOrder) are required'
      );
    }

    const id = crypto.randomUUID();
    const now = Date.now();
    await env.DB.prepare(
      `INSERT INTO custom_games (id, name, rules_text, settings_json, author_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(id, name, rulesText, JSON.stringify(settings), session.user.id, now, now)
      .run();

    const customGame: CustomGameDto = {
      id,
      name,
      rulesText,
      settings,
      authorId: session.user.id,
      createdAt: now,
      updatedAt: now,
    };
    return json({ customGame }, { status: 201 });
  }

  const idMatch = pathname.match(/^\/api\/custom-games\/([^/]+)$/);
  if (idMatch) {
    const gameId = decodeURIComponent(idMatch[1]!);

    if (method === 'PUT') {
      const existing = await env.DB.prepare(
        'SELECT * FROM custom_games WHERE id = ?'
      )
        .bind(gameId)
        .first<CustomGameRow>();
      if (!existing) {
        return errorJson(404, 'NOT_FOUND', 'Custom game not found');
      }

      const body = await parseJsonBody<{
        name?: unknown;
        rulesText?: unknown;
        settings?: unknown;
      }>(request);
      if (!body) {
        return errorJson(400, 'INVALID_JSON', 'Expected JSON object body');
      }

      const name =
        body.name !== undefined
          ? typeof body.name === 'string'
            ? body.name.trim().slice(0, 80)
            : ''
          : existing.name;
      const rulesText =
        body.rulesText !== undefined
          ? typeof body.rulesText === 'string'
            ? body.rulesText.trim().slice(0, 4000)
            : ''
          : existing.rules_text;
      const settings =
        body.settings !== undefined
          ? validateCustomGameSettings(body.settings)
          : (JSON.parse(existing.settings_json) as CustomGameSettingsDto);

      if (!name || !rulesText || !settings) {
        return errorJson(400, 'INVALID_INPUT', 'Invalid custom game fields');
      }

      const now = Date.now();
      await env.DB.prepare(
        `UPDATE custom_games
         SET name = ?, rules_text = ?, settings_json = ?, updated_at = ?
         WHERE id = ?`
      )
        .bind(name, rulesText, JSON.stringify(settings), now, gameId)
        .run();

      return json({
        customGame: {
          id: gameId,
          name,
          rulesText,
          settings,
          authorId: existing.author_id,
          createdAt: existing.created_at,
          updatedAt: now,
        } satisfies CustomGameDto,
      });
    }

    if (method === 'DELETE') {
      const del = await env.DB.prepare('DELETE FROM custom_games WHERE id = ?')
        .bind(gameId)
        .run();
      if ((del.meta.changes ?? 0) === 0) {
        return errorJson(404, 'NOT_FOUND', 'Custom game not found');
      }
      return json({ ok: true, id: gameId });
    }
  }

  return null;
}

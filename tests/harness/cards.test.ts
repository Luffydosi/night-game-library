import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  ALL_QUESTION_CARDS,
  normalizeCardText,
  type QuestionCardInput,
} from '../../packages/content/src/index';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const CARDS_JSON_PATH = path.join(ROOT, 'cards.json');
const CONTENT_CARDS_DIR = path.join(ROOT, 'packages', 'content', 'cards');
const MIGRATIONS_DIR = path.join(ROOT, 'migrations');
const INIT_SQL_PATH = path.join(MIGRATIONS_DIR, '0001_init.sql');
const SEED_SQL_PATH = path.join(MIGRATIONS_DIR, '0002_seed_cards.sql');

interface SqlCardRow {
  id: string;
  game: string;
  level: string;
  mode: string;
  kind: string;
  text: string;
  norm_text: string;
  author_id: string | null;
  is_reserve: number;
  created_at: number;
}

/**
 * Minimal deterministic parser for SQL tuple rows produced by sync-card-migrations.mjs.
 * Handles SQLite single-quoted strings with escaped '' quotes.
 */
function parseSeedSqlRows(sql: string): SqlCardRow[] {
  const rows: SqlCardRow[] = [];
  let i = 0;

  const skipWhitespace = () => {
    while (i < sql.length && /\s/.test(sql[i]!)) i++;
  };

  const readString = (): string => {
    if (sql[i] !== "'") {
      throw new Error(`Expected "'" at offset ${i}`);
    }
    i++;
    let out = '';
    while (i < sql.length) {
      const ch = sql[i]!;
      if (ch === "'") {
        if (sql[i + 1] === "'") {
          out += "'";
          i += 2;
          continue;
        }
        i++;
        return out;
      }
      out += ch;
      i++;
    }
    throw new Error('Unterminated SQL string literal');
  };

  const readToken = (): string => {
    const start = i;
    while (i < sql.length && sql[i] !== ',' && sql[i] !== ')') {
      i++;
    }
    return sql.slice(start, i).trim();
  };

  const expectChar = (expected: string) => {
    skipWhitespace();
    if (sql[i] !== expected) {
      throw new Error(`Expected "${expected}" at offset ${i}, got "${sql[i]}"`);
    }
    i++;
  };

  while (i < sql.length) {
    const insertIdx = sql.indexOf('VALUES', i);
    if (insertIdx === -1) break;
    i = insertIdx + 'VALUES'.length;

    while (i < sql.length) {
      skipWhitespace();
      if (sql[i] !== '(') break;
      i++;

      skipWhitespace();
      const id = readString();
      expectChar(',');
      skipWhitespace();
      const game = readString();
      expectChar(',');
      skipWhitespace();
      const level = readString();
      expectChar(',');
      skipWhitespace();
      const mode = readString();
      expectChar(',');
      skipWhitespace();
      const kind = readString();
      expectChar(',');
      skipWhitespace();
      const text = readString();
      expectChar(',');
      skipWhitespace();
      const norm_text = readString();
      expectChar(',');
      skipWhitespace();
      const authorToken = readToken();
      const author_id = authorToken === 'NULL' ? null : authorToken;
      expectChar(',');
      skipWhitespace();
      const is_reserve = Number(readToken());
      expectChar(',');
      skipWhitespace();
      const created_at = Number(readToken());
      expectChar(')');

      rows.push({
        id,
        game,
        level,
        mode,
        kind,
        text,
        norm_text,
        author_id,
        is_reserve,
        created_at,
      });

      skipWhitespace();
      if (sql[i] === ',') {
        i++;
        continue;
      }
      if (sql[i] === ';') {
        i++;
        break;
      }
    }
  }

  return rows;
}

describe('cards.json import, constraints, and D1 migration integrity', () => {
  it('imports all 418 cards from root cards.json into packages/content without loss or duplicates', () => {
    const rawJson = JSON.parse(fs.readFileSync(CARDS_JSON_PATH, 'utf8')) as QuestionCardInput[];
    expect(Array.isArray(rawJson)).toBe(true);
    expect(rawJson).toHaveLength(418);
    expect(ALL_QUESTION_CARDS.length).toBeGreaterThanOrEqual(418);

    const rawIds = new Set<string>();
    const rawKeys = new Set<string>();
    const byId = new Map(ALL_QUESTION_CARDS.map((c) => [c.id, c]));

    for (const entry of rawJson) {
      expect(rawIds.has(entry.id)).toBe(false);
      rawIds.add(entry.id);

      const norm = normalizeCardText(entry.text);
      const key = `${entry.game}|${entry.level}|${entry.mode}|${entry.kind}|${norm}`;
      expect(rawKeys.has(key)).toBe(false);
      rawKeys.add(key);

      if (entry.level === 'wild') {
        expect(entry.mode).toBe('nonveg');
      }

      const imported = byId.get(entry.id);
      expect(imported).toBeDefined();
      expect(imported!.game).toBe(entry.game);
      expect(imported!.level).toBe(entry.level);
      expect(imported!.mode).toBe(entry.mode);
      expect(imported!.kind).toBe(entry.kind);
      expect(imported!.normText).toBe(norm);
    }
  });

  it('stores matching normalized JSON packs under packages/content/cards/', () => {
    const jsonFiles = (fs.readdirSync(CONTENT_CARDS_DIR) as string[])
      .filter((f: string) => f.endsWith('.json'))
      .sort();

    expect(jsonFiles).toHaveLength(17);
    expect(jsonFiles).toContain('truth-or-dare.json');
    expect(jsonFiles).toContain('never-have-i-ever.json');
    expect(jsonFiles).toContain('would-you-rather.json');

    const loadedCount = jsonFiles.reduce((sum: number, file: string) => {
      const items = JSON.parse(
        fs.readFileSync(path.join(CONTENT_CARDS_DIR, file), 'utf8')
      ) as unknown[];
      return sum + items.length;
    }, 0);

    expect(loadedCount).toBe(ALL_QUESTION_CARDS.length);
  });

  it('passes scripts/sync-card-migrations.mjs --check cleanly', () => {
    const output = execFileSync('node', ['scripts/sync-card-migrations.mjs', '--check'], {
      cwd: ROOT,
      encoding: 'utf8',
    });

    expect(output).toContain(`OK: All ${ALL_QUESTION_CARDS.length} cards validated (0 duplicates) and synced in migrations.`);
  });

  it('enforces schema constraints in 0001_init.sql and seeds all cards idempotently in D1 SQL', () => {
    const initSql = fs.readFileSync(INIT_SQL_PATH, 'utf8');
    expect(initSql).toContain('CREATE TABLE cards');
    expect(initSql).toContain('UNIQUE(game, level, mode, kind, norm_text)');
    expect(initSql).toContain("CHECK (level != 'wild' OR mode = 'nonveg')");
    expect(initSql).toContain('CREATE TABLE card_seen');
    expect(initSql).toContain('CREATE TABLE card_history');

    const cardMigrationFiles = (fs.readdirSync(MIGRATIONS_DIR) as string[])
      .filter((f: string) => /^\d+_(seed|sync)_cards.*\.sql$/.test(f))
      .sort();
    expect(cardMigrationFiles.length).toBeGreaterThanOrEqual(1);
    expect(fs.existsSync(SEED_SQL_PATH)).toBe(true);

    const allSqlRows: SqlCardRow[] = [];
    for (const file of cardMigrationFiles) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      expect(sql).toContain('INSERT OR IGNORE INTO cards');
      allSqlRows.push(...parseSeedSqlRows(sql));
    }

    expect(allSqlRows).toHaveLength(ALL_QUESTION_CARDS.length);

    const seenIds = new Set<string>();
    const seenKeys = new Set<string>();
    const cardById = new Map(ALL_QUESTION_CARDS.map((c) => [c.id, c]));

    for (const row of allSqlRows) {
      expect(seenIds.has(row.id)).toBe(false);
      seenIds.add(row.id);

      expect(['easy', 'medium', 'hard', 'wild']).toContain(row.level);
      expect(['veg', 'nonveg']).toContain(row.mode);
      expect(['truth', 'dare', 'prompt']).toContain(row.kind);
      if (row.level === 'wild') {
        expect(row.mode).toBe('nonveg');
      }
      expect([0, 1]).toContain(row.is_reserve);
      expect(Number.isFinite(row.created_at)).toBe(true);

      const dedupKey = `${row.game}|${row.level}|${row.mode}|${row.kind}|${row.norm_text}`;
      expect(seenKeys.has(dedupKey)).toBe(false);
      seenKeys.add(dedupKey);

      const expected = cardById.get(row.id);
      expect(expected).toBeDefined();
      expect(row.game).toBe(expected!.game);
      expect(row.level).toBe(expected!.level);
      expect(row.mode).toBe(expected!.mode);
      expect(row.kind).toBe(expected!.kind);
      expect(row.text).toBe(expected!.text);
      expect(row.norm_text).toBe(expected!.normText);
      expect(row.is_reserve).toBe(expected!.isReserve ? 1 : 0);
    }
  });
});

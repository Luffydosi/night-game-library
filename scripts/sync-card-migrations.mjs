#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CARDS_DIR = path.join(ROOT, 'packages', 'content', 'cards');
const MIGRATIONS_DIR = path.join(ROOT, 'migrations');
const SEED_FILE = path.join(MIGRATIONS_DIR, '0002_seed_cards.sql');

const LEVELS = new Set(['easy', 'medium', 'hard', 'wild']);
const MODES = new Set(['veg', 'nonveg']);
const KINDS = new Set(['truth', 'dare', 'prompt']);
const SEED_CREATED_AT = 1765843200000; // 2025-12-16T00:00:00.000Z deterministic pack timestamp

export function normalizeCardText(text) {
  return String(text).trim().replace(/\s+/g, ' ').toLowerCase();
}

export function cleanCardDisplayText(text) {
  return String(text).trim().replace(/\s+/g, ' ');
}

function sqlString(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function loadAndValidateCards() {
  if (!fs.existsSync(CARDS_DIR)) {
    throw new Error(`Cards directory not found: ${CARDS_DIR}`);
  }
  const files = fs
    .readdirSync(CARDS_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();

  const allCards = [];
  const seenIds = new Set();
  const seenKeys = new Set();

  for (const file of files) {
    const filePath = path.join(CARDS_DIR, file);
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!Array.isArray(raw)) {
      throw new Error(`Expected array in ${file}`);
    }
    for (const entry of raw) {
      if (!entry || typeof entry !== 'object') {
        throw new Error(`Invalid card object in ${file}`);
      }
      const id = String(entry.id || '').trim();
      const game = String(entry.game || '').trim();
      const level = String(entry.level || '').trim();
      const mode = String(entry.mode || '').trim();
      const kind = String(entry.kind || '').trim();
      const text = cleanCardDisplayText(entry.text || '');
      const isReserve = entry.is_reserve === 1 || entry.isReserve === true ? 1 : 0;

      if (!id || !game || !text) {
        throw new Error(`Missing required field in card ${JSON.stringify(entry)} (${file})`);
      }
      if (!LEVELS.has(level)) {
        throw new Error(`Invalid level "${level}" for card ${id} (${file})`);
      }
      if (!MODES.has(mode)) {
        throw new Error(`Invalid mode "${mode}" for card ${id} (${file})`);
      }
      if (!KINDS.has(kind)) {
        throw new Error(`Invalid kind "${kind}" for card ${id} (${file})`);
      }
      if (level === 'wild' && mode !== 'nonveg') {
        throw new Error(`Wild card "${id}" must have mode="nonveg" (${file})`);
      }

      const normText = normalizeCardText(text);
      const dedupKey = `${game}|${level}|${mode}|${kind}|${normText}`;

      if (seenIds.has(id)) {
        throw new Error(`Duplicate card id detected: ${id}`);
      }
      if (seenKeys.has(dedupKey)) {
        throw new Error(`Duplicate card key detected: ${dedupKey} (id: ${id})`);
      }

      seenIds.add(id);
      seenKeys.add(dedupKey);
      allCards.push({
        id,
        game,
        level,
        mode,
        kind,
        text,
        norm_text: normText,
        is_reserve: isReserve,
      });
    }
  }

  return allCards;
}

function formatInsertBlock(cards) {
  if (cards.length === 0) return '';
  const chunks = [];
  const BATCH_SIZE = 250;
  for (let i = 0; i < cards.length; i += BATCH_SIZE) {
    const slice = cards.slice(i, i + BATCH_SIZE);
    const values = slice
      .map(
        (c) =>
          `  (${sqlString(c.id)}, ${sqlString(c.game)}, ${sqlString(c.level)}, ${sqlString(c.mode)}, ${sqlString(c.kind)}, ${sqlString(c.text)}, ${sqlString(c.norm_text)}, NULL, ${c.is_reserve}, ${SEED_CREATED_AT})`
      )
      .join(',\n');
    chunks.push(
      `INSERT OR IGNORE INTO cards (id, game, level, mode, kind, text, norm_text, author_id, is_reserve, created_at)\nVALUES\n${values};`
    );
  }
  return chunks.join('\n\n') + '\n';
}

function extractSeededIdsFromMigrations() {
  const migrationFiles = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => /^\d+_(seed|sync)_cards.*\.sql$/.test(f))
    .sort();

  const coveredIds = new Set();
  const idRegex = /^\s*\('([^']+)',\s*'/gm;

  let maxMigrationNum = 1;
  for (const file of fs.readdirSync(MIGRATIONS_DIR)) {
    const match = file.match(/^(\d+)_/);
    if (match) {
      maxMigrationNum = Math.max(maxMigrationNum, Number(match[1]));
    }
  }

  for (const file of migrationFiles) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    let match;
    while ((match = idRegex.exec(sql)) !== null) {
      coveredIds.add(match[1].replace(/''/g, "'"));
    }
  }

  return { coveredIds, maxMigrationNum, migrationFiles };
}

function main() {
  const args = new Set(process.argv.slice(2));
  const checkOnly = args.has('--check');
  const rebuildSeed = args.has('--rebuild-seed');

  const cards = loadAndValidateCards();

  if (rebuildSeed || !fs.existsSync(SEED_FILE)) {
    if (checkOnly) {
      console.error(`Missing ${path.relative(ROOT, SEED_FILE)}`);
      process.exit(1);
    }
    const header = `-- Auto-generated by scripts/sync-card-migrations.mjs (${cards.length} cards, 0 duplicates)\n-- Idempotent D1 seed using INSERT OR IGNORE\n\n`;
    fs.writeFileSync(SEED_FILE, header + formatInsertBlock(cards), 'utf8');
    console.log(`Wrote ${cards.length} cards to ${path.relative(ROOT, SEED_FILE)}`);
    return;
  }

  const { coveredIds, maxMigrationNum } = extractSeededIdsFromMigrations();
  const missingCards = cards.filter((c) => !coveredIds.has(c.id));

  if (checkOnly) {
    if (missingCards.length > 0) {
      console.error(
        `Card migration sync out of date: ${missingCards.length} cards in packages/content/cards/*.json are not yet in migrations/. Run "pnpm db:sync:cards".`
      );
      process.exit(1);
    }
    console.log(`OK: All ${cards.length} cards validated (0 duplicates) and synced in migrations.`);
    return;
  }

  if (missingCards.length === 0) {
    console.log(`All ${cards.length} cards already synced in migrations (0 new cards).`);
    return;
  }

  const nextNum = String(maxMigrationNum + 1).padStart(4, '0');
  const nextFile = path.join(MIGRATIONS_DIR, `${nextNum}_sync_cards.sql`);
  const header = `-- Auto-generated by scripts/sync-card-migrations.mjs (${missingCards.length} new cards, 0 duplicates)\n-- Idempotent D1 seed using INSERT OR IGNORE\n\n`;
  fs.writeFileSync(nextFile, header + formatInsertBlock(missingCards), 'utf8');
  console.log(`Wrote ${missingCards.length} new cards to ${path.relative(ROOT, nextFile)}`);
}

main();

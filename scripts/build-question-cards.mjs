#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOD_EXTRA, NHIE_EXTRA, WYR_EXTRA } from './card-pools-1.mjs';
import { POOL_2 } from './card-pools-2.mjs';
import {
  POOL_3_BASE,
  CAH_WHITE_CARDS,
  LIFEBOAT_PACK,
  KINGS_CUP_PACK,
} from './card-pools-3.mjs';
import { FIBBAGE_POOL } from './card-pools-fibbage.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ROOT_CARDS_JSON = path.join(ROOT, 'cards.json');
const CARDS_OUT_DIR = path.join(ROOT, 'packages', 'content', 'cards');
const PACKS_OUT_DIR = path.join(ROOT, 'packages', 'content', 'packs');

const BUCKETS = [
  ['easy', 'veg'],
  ['easy', 'nonveg'],
  ['medium', 'veg'],
  ['medium', 'nonveg'],
  ['hard', 'veg'],
  ['hard', 'nonveg'],
  ['wild', 'nonveg'],
];

function normText(text) {
  return String(text).trim().replace(/\s+/g, ' ').toLowerCase();
}

function cleanText(text) {
  return String(text).trim().replace(/\s+/g, ' ');
}

function addCardsUnique(existing, additions, game, level, mode, kind, targetCount, activeTarget = 70) {
  const out = existing.slice();
  const seenIds = new Set(out.map((c) => c.id));
  const seenNorms = new Set(out.map((c) => normText(c.text)));

  let seq = 1;
  for (const rawText of additions) {
    if (out.length >= targetCount) break;
    const text = cleanText(rawText);
    const norm = normText(text);
    if (!text || seenNorms.has(norm)) continue;

    let id;
    do {
      id = `${game}-${level}-${mode}-${kind}-x${String(seq).padStart(3, '0')}`;
      seq++;
    } while (seenIds.has(id));

    seenIds.add(id);
    seenNorms.add(norm);
    const isReserve = out.length >= activeTarget ? 1 : 0;
    out.push({
      id,
      game,
      level,
      mode,
      kind,
      text,
      is_reserve: isReserve,
    });
  }

  return out;
}

function main() {
  fs.mkdirSync(CARDS_OUT_DIR, { recursive: true });
  fs.mkdirSync(PACKS_OUT_DIR, { recursive: true });

  const original418 = JSON.parse(fs.readFileSync(ROOT_CARDS_JSON, 'utf8'));
  const origByGame = new Map();
  for (const c of original418) {
    const arr = origByGame.get(c.game) ?? [];
    arr.push({ ...c, is_reserve: c.is_reserve === 1 ? 1 : 0 });
    origByGame.set(c.game, arr);
  }

  // 1. truth-or-dare: keep all 322 original cards, expand each of 7 buckets to 50 truths + 50 dares = 100 per bucket (700 total)
  const todOut = [];
  const origTod = origByGame.get('truth-or-dare') ?? [];
  for (const [level, mode] of BUCKETS) {
    const origT = origTod.filter((c) => c.level === level && c.mode === mode && c.kind === 'truth');
    const origD = origTod.filter((c) => c.level === level && c.mode === mode && c.kind === 'dare');
    const extraT = TOD_EXTRA[level][mode].truths;
    const extraD = TOD_EXTRA[level][mode].dares;
    const truths = addCardsUnique(origT, extraT, 'truth-or-dare', level, mode, 'truth', 50, 35);
    const dares = addCardsUnique(origD, extraD, 'truth-or-dare', level, mode, 'dare', 50, 35);
    todOut.push(...truths, ...dares);
  }

  // 2. never-have-i-ever: keep all 48 original cards, expand all 7 buckets (including wild!) to 100/bucket
  const nhieOut = [];
  const origNhie = origByGame.get('never-have-i-ever') ?? [];
  for (const [level, mode] of BUCKETS) {
    const origBucket = origNhie.filter((c) => c.level === level && c.mode === mode);
    const extra = NHIE_EXTRA[level][mode];
    const filled = addCardsUnique(origBucket, extra, 'never-have-i-ever', level, mode, 'prompt', 100, 70);
    nhieOut.push(...filled);
  }

  // 3. would-you-rather: keep all 48 original cards, expand all 7 buckets (including wild!) to 100/bucket
  const wyrOut = [];
  const origWyr = origByGame.get('would-you-rather') ?? [];
  for (const [level, mode] of BUCKETS) {
    const origBucket = origWyr.filter((c) => c.level === level && c.mode === mode);
    const extra = WYR_EXTRA[level][mode];
    const filled = addCardsUnique(origBucket, extra, 'would-you-rather', level, mode, 'prompt', 100, 70);
    wyrOut.push(...filled);
  }

  const allPacks = {
    'truth-or-dare': todOut,
    'never-have-i-ever': nhieOut,
    'would-you-rather': wyrOut,
  };

  const combinedExtraGames = {
    ...POOL_2,
    ...POOL_3_BASE,
    fibbage: FIBBAGE_POOL,
  };

  for (const [game, bucketsObj] of Object.entries(combinedExtraGames)) {
    const gameCards = [];
    for (const [level, mode] of BUCKETS) {
      const items = bucketsObj[level]?.[mode] ?? [];
      const filled = addCardsUnique([], items, game, level, mode, 'prompt', 100, 70);
      if (filled.length < 100) {
        throw new Error(`Bucket ${game}|${level}|${mode} only has ${filled.length} cards (expected 100)`);
      }
      gameCards.push(...filled);
    }
    allPacks[game] = gameCards;
  }

  // Validate all buckets across all 17 games >= 100 cards and 0 duplicates
  let grandTotal = 0;
  for (const [game, cards] of Object.entries(allPacks)) {
    for (const [level, mode] of BUCKETS) {
      const count = cards.filter((c) => c.level === level && c.mode === mode).length;
      if (count < 100) {
        throw new Error(`Game ${game} bucket ${level}|${mode} has ${count} < 100 cards`);
      }
    }
    const outPath = path.join(CARDS_OUT_DIR, `${game}.json`);
    fs.writeFileSync(outPath, JSON.stringify(cards, null, 2) + '\n', 'utf8');
    grandTotal += cards.length;
  }

  // Write structured packs
  fs.writeFileSync(
    path.join(PACKS_OUT_DIR, 'cards-against-humanity-white.json'),
    JSON.stringify(CAH_WHITE_CARDS, null, 2) + '\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(PACKS_OUT_DIR, 'lifeboat-story.json'),
    JSON.stringify(LIFEBOAT_PACK, null, 2) + '\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(PACKS_OUT_DIR, 'kings-cup.json'),
    JSON.stringify(KINGS_CUP_PACK, null, 2) + '\n',
    'utf8'
  );

  console.log(`Generated ${Object.keys(allPacks).length} question-card JSON files (${grandTotal} total cards).`);
}

main();

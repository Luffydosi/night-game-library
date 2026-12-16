import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ALL_QUESTION_CARDS } from '../../packages/content/src/index';
import {
  LOW_CARD_WARNING_THRESHOLD,
  applyImpulse,
  collectSeenCardIds,
  computeNightPoints,
  createPhysicsWorld,
  createSeededRng,
  drawQuestionCard,
  launchProjectile,
  releaseReserveCard,
  stepPhysicsWorld,
  stepWithMatter,
  type GameResult,
  type QuestionCard,
  type QuestionPlayer,
} from '../../packages/engines/src/index';
import { GAME_CATALOG, GAME_CATALOG_BY_SLUG } from '../../packages/games/src/registry';
import { assertJsonSerializable } from './sim.harness';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const STATUS_MD_PATH = path.join(ROOT, 'docs', 'status.md');

describe('computeNightPoints edge cases', () => {
  it.each<{
    name: string;
    players: string[];
    result: GameResult;
    expected: Record<string, number>;
  }>([
    {
      name: 'empty player list',
      players: [],
      result: { scores: {} },
      expected: {},
    },
    {
      name: 'nonCompetitive awards 0 to everyone',
      players: ['p1', 'p2', 'p3'],
      result: { scores: { p1: 10, p2: 5, p3: 1 }, nonCompetitive: true },
      expected: { p1: 0, p2: 0, p3: 0 },
    },
    {
      name: 'coopWin=true awards 2 to everyone',
      players: ['p1', 'p2', 'p3', 'p4'],
      result: { scores: { p1: 1, p2: 1, p3: 1, p4: 1 }, coopWin: true },
      expected: { p1: 2, p2: 2, p3: 2, p4: 2 },
    },
    {
      name: 'coopWin=false awards 0 to everyone',
      players: ['p1', 'p2'],
      result: { scores: { p1: 0, p2: 0 }, coopWin: false },
      expected: { p1: 0, p2: 0 },
    },
    {
      name: '5-player descending distinct scores',
      players: ['p1', 'p2', 'p3', 'p4', 'p5'],
      result: { scores: { p1: 40, p2: 100, p3: 20, p4: 80, p5: 60 }, rankOrder: 'desc' },
      expected: { p2: 5, p4: 4, p5: 3, p1: 2, p3: 1 },
    },
    {
      name: '4-player ascending (low-score-wins like Hearts / Mini Golf)',
      players: ['p1', 'p2', 'p3', 'p4'],
      result: { scores: { p1: 12, p2: 4, p3: 26, p4: 4 }, rankOrder: 'asc' },
      expected: { p2: 3.5, p4: 3.5, p1: 2, p3: 1 },
    },
    {
      name: '3-way tie in middle of 5 players splits 4+3+2 = 9 / 3 = 3',
      players: ['p1', 'p2', 'p3', 'p4', 'p5'],
      result: { scores: { p1: 50, p2: 30, p3: 30, p4: 30, p5: 10 } },
      expected: { p1: 5, p2: 3, p3: 3, p4: 3, p5: 1 },
    },
    {
      name: 'all 4 players tied share (4+3+2+1)/4 = 2.5',
      players: ['p1', 'p2', 'p3', 'p4'],
      result: { scores: { p1: 7, p2: 7, p3: 7, p4: 7 } },
      expected: { p1: 2.5, p2: 2.5, p3: 2.5, p4: 2.5 },
    },
    {
      name: 'explicit placements tie-groups with missing player appended last',
      players: ['p1', 'p2', 'p3', 'p4'],
      result: {
        scores: { p1: 0, p2: 0, p3: 0, p4: 0 },
        placements: [['p3'], ['p1', 'p2']],
      },
      expected: { p3: 4, p1: 2.5, p2: 2.5, p4: 1 },
    },
    {
      name: 'deduplicates repeated player ids in input list',
      players: ['p1', 'p1', 'p2'],
      result: { scores: { p1: 10, p2: 5 } },
      expected: { p1: 2, p2: 1 },
    },
  ])('$name', ({ players, result, expected }) => {
    expect(computeNightPoints(players, result)).toEqual(expected);
  });
});

describe('GAME_CATALOG parity with docs/status.md', () => {
  it('matches all 117 slugs, engines, and metadata between docs/status.md and GAME_CATALOG', () => {
    const statusMd = fs.readFileSync(STATUS_MD_PATH, 'utf8');
    const rowPattern = /^\|\s*([0-9]+[a-z]?)\s*\|\s*`([a-z0-9-]+)`\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*`([a-z]+)`\s*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|\s*`(ready|beta|todo)`\s*\|/gm;

    const statusRows: Array<{
      num: string;
      slug: string;
      name: string;
      section: string;
      engine: string;
      status: string;
    }> = [];

    let match: RegExpExecArray | null;
    while ((match = rowPattern.exec(statusMd)) !== null) {
      statusRows.push({
        num: match[1]!.trim(),
        slug: match[2]!.trim(),
        name: match[3]!.trim(),
        section: match[4]!.trim(),
        engine: match[5]!.trim(),
        status: match[6]!.trim(),
      });
    }

    expect(statusRows).toHaveLength(117);
    expect(GAME_CATALOG).toHaveLength(117);
    expect(GAME_CATALOG_BY_SLUG.size).toBe(117);

    // Confirm exact 1-to-1 slug and engine parity
    expect(statusRows.map((r) => r.slug)).toEqual(GAME_CATALOG.map((g) => g.slug));

    for (const row of statusRows) {
      const meta = GAME_CATALOG_BY_SLUG.get(row.slug);
      expect(meta).toBeDefined();
      expect(meta!.engine).toBe(row.engine);
      expect(meta!.section).toBe(row.section);
      expect(meta!.status).toBe(row.status);
    }

    // Confirm canonical 112 bible entries (rows without 'a'/'b' split or with '17a' counted once)
    const canonicalEntryNumbers = new Set(
      statusRows
        .map((r) => r.num.replace(/[ab]$/, ''))
        .filter((n, idx, arr) => {
          // 1a, 2a, 33a, 51a are inline variants (+4), while 17a+17b is 1 shared row (#17)
          const rawNum = statusRows[idx]!.num;
          return rawNum === '17a' || !/[ab]$/.test(rawNum) || arr.indexOf(n) === idx;
        })
    );
    expect(canonicalEntryNumbers.size).toBe(112);
  });
});

describe('questionBank 70/30 split, wild downgrade, <30 warning, and seen/reserve rules', () => {
  const fullPlayers: QuestionPlayer[] = [
    { id: 'p1', nonvegOk: true },
    { id: 'p2', nonvegOk: true },
  ];
  const optOutPlayers: QuestionPlayer[] = [
    { id: 'p1', nonvegOk: true },
    { id: 'p2', nonvegOk: false },
  ];

  it('downgrades wild + nonveg to hard + veg when any player opts out', () => {
    const rng = createSeededRng('wild-downgrade');
    const res = drawQuestionCard(
      ALL_QUESTION_CARDS,
      { game: 'truth-or-dare', level: 'wild', mode: 'nonveg', kind: 'truth' },
      optOutPlayers,
      new Set(),
      rng
    );

    expect(res.adult).toBe(false);
    expect(res.effectiveLevel).toBe('hard');
    expect(res.effectiveMode).toBe('veg');
    expect(res.card).not.toBeNull();
    expect(res.card!.level).toBe('hard');
    expect(res.card!.mode).toBe('veg');
  });

  it('draws approximately 70% nonveg and 30% veg in adult mode', () => {
    const rng = createSeededRng('70-30-distribution');
    let nonvegCount = 0;
    const trials = 1000;

    for (let i = 0; i < trials; i++) {
      const res = drawQuestionCard(
        ALL_QUESTION_CARDS,
        { game: 'truth-or-dare', level: 'medium', mode: 'nonveg', kind: 'truth' },
        fullPlayers,
        new Set(),
        rng
      );
      expect(res.adult).toBe(true);
      expect(res.card).not.toBeNull();
      if (res.card!.mode === 'nonveg') {
        nonvegCount++;
      }
    }

    const ratio = nonvegCount / trials;
    expect(ratio).toBeGreaterThan(0.64);
    expect(ratio).toBeLessThan(0.76);
  });

  it('emits lowCardWarning strictly when remaining unseen cards drop below 30', () => {
    const makeBank = (count: number): QuestionCard[] =>
      Array.from({ length: count }, (_, i) => ({
        id: `q-${i}`,
        game: 'hot-takes',
        level: 'easy',
        mode: 'veg',
        kind: 'prompt',
        text: `Hot take #${i}`,
      }));

    // 31 cards -> draw 1 -> 30 remaining -> NO warning
    const atBoundary = drawQuestionCard(
      makeBank(31),
      { game: 'hot-takes', level: 'easy', mode: 'veg', kind: 'prompt' },
      fullPlayers,
      new Set(),
      createSeededRng(1)
    );
    expect(atBoundary.remaining).toBe(LOW_CARD_WARNING_THRESHOLD);
    expect(atBoundary.lowCardWarning).toBeNull();

    // 30 cards -> draw 1 -> 29 remaining -> warning emitted
    const belowBoundary = drawQuestionCard(
      makeBank(30),
      { game: 'hot-takes', level: 'easy', mode: 'veg', kind: 'prompt' },
      fullPlayers,
      new Set(),
      createSeededRng(1)
    );
    expect(belowBoundary.remaining).toBe(29);
    expect(belowBoundary.lowCardWarning).toEqual({
      game: 'hot-takes',
      level: 'easy',
      mode: 'veg',
      remaining: 29,
    });
  });

  it('handles single-target vs group-wide seen sets and kind-aware reserve release', () => {
    const seenByUser = {
      p1: new Set(['c-p1']),
      p2: new Set(['c-p2']),
    };

    const singleTargetSeen = collectSeenCardIds('truth-or-dare', 'p1', ['p1', 'p2'], seenByUser);
    expect(Array.from(singleTargetSeen)).toEqual(['c-p1']);

    const groupWideSeen = collectSeenCardIds('never-have-i-ever', 'p1', ['p1', 'p2'], seenByUser);
    expect(Array.from(groupWideSeen).sort()).toEqual(['c-p1', 'c-p2']);

    const bank: QuestionCard[] = [
      {
        id: 'active-truth',
        game: 'truth-or-dare',
        level: 'easy',
        mode: 'veg',
        kind: 'truth',
        text: 'Active truth',
        isReserve: false,
      },
      {
        id: 'reserve-dare-first',
        game: 'truth-or-dare',
        level: 'easy',
        mode: 'veg',
        kind: 'dare',
        text: 'Reserve dare (wrong kind)',
        isReserve: true,
      },
      {
        id: 'reserve-truth-b',
        game: 'truth-or-dare',
        level: 'easy',
        mode: 'veg',
        kind: 'truth',
        text: 'Reserve truth B',
        isReserve: true,
      },
      {
        id: 'reserve-truth-a',
        game: 'truth-or-dare',
        level: 'easy',
        mode: 'veg',
        kind: 'truth',
        text: 'Reserve truth A',
        isReserve: true,
      },
    ];

    const drawn = drawQuestionCard(
      bank,
      { game: 'truth-or-dare', level: 'easy', mode: 'veg', kind: 'truth' },
      fullPlayers,
      new Set(),
      createSeededRng(42)
    );
    expect(drawn.card?.id).toBe('active-truth');
    expect(drawn.releasedReserveCardId).toBe('reserve-truth-a');

    const releasedBank = releaseReserveCard(bank, drawn.releasedReserveCardId!);
    expect(releasedBank.find((c) => c.id === 'reserve-truth-a')?.isReserve).toBe(false);
    expect(releasedBank.find((c) => c.id === 'reserve-dare-first')?.isReserve).toBe(true);
  });
});

describe('physics engine JSON serializability', () => {
  it('keeps stepPhysicsWorld and stepWithMatter states 100% plain JSON-serializable', () => {
    const initial = createPhysicsWorld({
      width: 800,
      height: 500,
      gravity: { x: 0, y: 120 },
      wind: { x: 15, y: 0 },
      pockets: [{ id: 'pocket-1', x: 760, y: 460, radius: 24 }],
      walls: [{ id: 'ramp', x1: 150, y1: 350, x2: 450, y2: 320 }],
      bodies: [
        {
          id: 'cue',
          shape: 'circle',
          x: 100,
          y: 250,
          vx: 0,
          vy: 0,
          angle: 0,
          angularVelocity: 0,
          radius: 14,
          mass: 1,
          restitution: 0.9,
          friction: 0.05,
          linearDamping: 0.02,
          isStatic: false,
        },
        {
          id: 'crate',
          shape: 'box',
          x: 260,
          y: 250,
          vx: 0,
          vy: 0,
          angle: 0,
          angularVelocity: 0,
          width: 36,
          height: 36,
          mass: 2,
          restitution: 0.7,
          friction: 0.1,
          linearDamping: 0.05,
          isStatic: false,
        },
      ],
    });

    assertJsonSerializable(initial, 'initial physics world');

    let customWorld = launchProjectile(initial, 'cue', 420, 0.15);
    customWorld = applyImpulse(customWorld, 'crate', -40, 20);
    assertJsonSerializable(customWorld, 'after impulse/launch');

    for (let i = 0; i < 60; i++) {
      customWorld = stepPhysicsWorld(customWorld, 1);
      assertJsonSerializable(customWorld, `stepPhysicsWorld tick=${i + 1}`);
    }

    let matterWorld = launchProjectile(initial, 'cue', 380, -0.1);
    for (let i = 0; i < 60; i++) {
      matterWorld = stepWithMatter(matterWorld, 1);
      assertJsonSerializable(matterWorld, `stepWithMatter tick=${i + 1}`);
    }

    expect(customWorld.tickCount).toBe(60);
    expect(matterWorld.tickCount).toBe(60);
  });
});

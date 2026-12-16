import { describe, expect, it } from 'vitest';
import {
  ALL_QUESTION_CARDS,
  CAH_WHITE_CARDS_PACK,
  KINGS_CUP_RULES_PACK,
  LIFEBOAT_STORY_PACK,
  NEVER_HAVE_I_EVER_CARDS,
  QUESTION_CARD_PACKS,
  TRUTH_OR_DARE_CARDS,
  WOULD_YOU_RATHER_CARDS,
  cardDeduplicationKey,
  cleanCardText,
  normalizeCard,
  normalizeCardPack,
  normalizeCardText,
  type CardKind,
  type CardLevel,
  type CardMode,
  type QuestionCardInput,
} from './index';

describe('@ngl/content question card packs', () => {
  it('imports all 17 question-card games totaling 11,900 cards cleanly', () => {
    expect(Object.keys(QUESTION_CARD_PACKS)).toHaveLength(17);
    expect(TRUTH_OR_DARE_CARDS).toHaveLength(700);
    expect(NEVER_HAVE_I_EVER_CARDS).toHaveLength(700);
    expect(WOULD_YOU_RATHER_CARDS).toHaveLength(700);
    expect(ALL_QUESTION_CARDS).toHaveLength(11_900);

    const packTotal = Object.values(QUESTION_CARD_PACKS).reduce(
      (sum, pack) => sum + pack.length,
      0
    );
    expect(packTotal).toBe(11_900);
  });

  it('meets >= 100 cards per (game, level, mode) bucket with active + reserve split', () => {
    const buckets: Array<[CardLevel, CardMode]> = [
      ['easy', 'veg'],
      ['easy', 'nonveg'],
      ['medium', 'veg'],
      ['medium', 'nonveg'],
      ['hard', 'veg'],
      ['hard', 'nonveg'],
      ['wild', 'nonveg'],
    ];

    for (const [game, cards] of Object.entries(QUESTION_CARD_PACKS)) {
      for (const [level, mode] of buckets) {
        const bucket = cards.filter((c) => c.level === level && c.mode === mode);
        expect(bucket.length, `${game}|${level}|${mode} count`).toBeGreaterThanOrEqual(100);
        const activeCount = bucket.filter((c) => !c.isReserve).length;
        const reserveCount = bucket.filter((c) => c.isReserve).length;
        expect(activeCount).toBeGreaterThanOrEqual(70);
        expect(reserveCount).toBeGreaterThanOrEqual(30);

        if (game === 'truth-or-dare') {
          expect(bucket.filter((c) => c.kind === 'truth')).toHaveLength(50);
          expect(bucket.filter((c) => c.kind === 'dare')).toHaveLength(50);
        }
      }
      expect(cards.filter((c) => c.level === 'wild' && c.mode === 'veg')).toHaveLength(0);
    }
  });

  it('contains zero duplicate IDs and zero duplicate normalized content keys', () => {
    const ids = new Set<string>();
    const keys = new Set<string>();

    for (const card of ALL_QUESTION_CARDS) {
      expect(ids.has(card.id)).toBe(false);
      ids.add(card.id);

      const key = `${card.game}|${card.level}|${card.mode}|${card.kind}|${card.normText}`;
      expect(keys.has(key)).toBe(false);
      keys.add(key);

      expect(card.text.length).toBeGreaterThan(0);
      expect(card.normText).toBe(normalizeCardText(card.text));
    }
  });

  it('enforces wild === nonveg invariant across all imported cards and validates structured packs', () => {
    const wildCards = ALL_QUESTION_CARDS.filter((c) => c.level === 'wild');
    expect(wildCards.length).toBe(17 * 100);
    for (const card of wildCards) {
      expect(card.mode).toBe('nonveg');
    }

    expect(CAH_WHITE_CARDS_PACK.veg.length).toBeGreaterThanOrEqual(100);
    expect(CAH_WHITE_CARDS_PACK.nonveg.length).toBeGreaterThanOrEqual(100);
    expect(LIFEBOAT_STORY_PACK.disasters.length).toBeGreaterThanOrEqual(10);
    expect(LIFEBOAT_STORY_PACK.items.easy.length).toBeGreaterThanOrEqual(12);
    expect(LIFEBOAT_STORY_PACK.items.medium.length).toBeGreaterThanOrEqual(12);
    expect(LIFEBOAT_STORY_PACK.items.hard.length).toBeGreaterThanOrEqual(12);
    expect(Object.keys(KINGS_CUP_RULES_PACK.rules)).toHaveLength(13);
  });
});

describe('card normalization and validation helpers', () => {
  it('cleans whitespace and builds canonical deduplication keys', () => {
    expect(cleanCardText('  Hello   world \n  here  ')).toBe('Hello world here');
    expect(normalizeCardText('  Hello   WORLD  ')).toBe('hello world');
    expect(
      cardDeduplicationKey({
        game: 'truth-or-dare',
        level: 'easy',
        mode: 'veg',
        kind: 'truth',
        text: '  Hello   WORLD  ',
      })
    ).toBe('truth-or-dare|easy|veg|truth|hello world');
  });

  it('normalizes valid cards and maps is_reserve flag', () => {
    const active = normalizeCard({
      id: ' c1 ',
      game: ' truth-or-dare ',
      level: 'easy',
      mode: 'veg',
      kind: 'truth',
      text: '  What   is   up? ',
    });
    expect(active).toEqual({
      id: 'c1',
      game: 'truth-or-dare',
      level: 'easy',
      mode: 'veg',
      kind: 'truth',
      text: 'What is up?',
      normText: 'what is up?',
      isReserve: false,
    });

    const reserve = normalizeCard({
      id: 'c2',
      game: 'truth-or-dare',
      level: 'wild',
      mode: 'nonveg',
      kind: 'dare',
      text: 'Sing loudly',
      is_reserve: 1,
    });
    expect(reserve.isReserve).toBe(true);
  });

  it.each<{ name: string; input: QuestionCardInput; expectedError: RegExp }>([
    {
      name: 'empty id',
      input: {
        id: '   ',
        game: 'truth-or-dare',
        level: 'easy',
        mode: 'veg',
        kind: 'truth',
        text: 'Valid text',
      },
      expectedError: /id must not be empty/i,
    },
    {
      name: 'empty game',
      input: {
        id: 'c1',
        game: '  ',
        level: 'easy',
        mode: 'veg',
        kind: 'truth',
        text: 'Valid text',
      },
      expectedError: /game must not be empty/i,
    },
    {
      name: 'empty text',
      input: {
        id: 'c1',
        game: 'truth-or-dare',
        level: 'easy',
        mode: 'veg',
        kind: 'truth',
        text: '  \n\t ',
      },
      expectedError: /text must not be empty/i,
    },
    {
      name: 'invalid level',
      input: {
        id: 'c1',
        game: 'truth-or-dare',
        level: 'extreme' as CardLevel,
        mode: 'veg',
        kind: 'truth',
        text: 'Valid text',
      },
      expectedError: /invalid level/i,
    },
    {
      name: 'invalid mode',
      input: {
        id: 'c1',
        game: 'truth-or-dare',
        level: 'easy',
        mode: 'spicy' as CardMode,
        kind: 'truth',
        text: 'Valid text',
      },
      expectedError: /invalid mode/i,
    },
    {
      name: 'invalid kind',
      input: {
        id: 'c1',
        game: 'truth-or-dare',
        level: 'easy',
        mode: 'veg',
        kind: 'trivia' as CardKind,
        text: 'Valid text',
      },
      expectedError: /invalid kind/i,
    },
    {
      name: 'wild card with veg mode',
      input: {
        id: 'c1',
        game: 'truth-or-dare',
        level: 'wild',
        mode: 'veg',
        kind: 'truth',
        text: 'Valid text',
      },
      expectedError: /wild card.*nonveg/i,
    },
  ])('rejects invalid card input: $name', ({ input, expectedError }) => {
    expect(() => normalizeCard(input)).toThrow(expectedError);
  });

  it('rejects duplicate ids and duplicate normalized content in normalizeCardPack', () => {
    const base: QuestionCardInput = {
      id: 'id-1',
      game: 'truth-or-dare',
      level: 'easy',
      mode: 'veg',
      kind: 'truth',
      text: 'Favorite snack?',
    };

    expect(() =>
      normalizeCardPack([base, { ...base, text: 'Different text' }])
    ).toThrow(/Duplicate card id/i);

    expect(() =>
      normalizeCardPack([
        base,
        { ...base, id: 'id-2', text: '  favorite   SNACK?  ' },
      ])
    ).toThrow(/Duplicate card content key/i);
  });
});

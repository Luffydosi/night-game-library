import neverHaveIEverRaw from '../cards/never-have-i-ever.json' with { type: 'json' };
import truthOrDareRaw from '../cards/truth-or-dare.json' with { type: 'json' };
import wouldYouRatherRaw from '../cards/would-you-rather.json' with { type: 'json' };

export type CardLevel = 'easy' | 'medium' | 'hard' | 'wild';
export type CardMode = 'veg' | 'nonveg';
export type CardKind = 'truth' | 'dare' | 'prompt';

export interface QuestionCardInput {
  readonly id: string;
  readonly game: string;
  readonly level: CardLevel;
  readonly mode: CardMode;
  readonly kind: CardKind;
  readonly text: string;
  readonly is_reserve?: 0 | 1;
}

export interface NormalizedQuestionCard {
  readonly id: string;
  readonly game: string;
  readonly level: CardLevel;
  readonly mode: CardMode;
  readonly kind: CardKind;
  readonly text: string;
  readonly normText: string;
  readonly isReserve: boolean;
}

const VALID_LEVELS: ReadonlySet<string> = new Set(['easy', 'medium', 'hard', 'wild']);
const VALID_MODES: ReadonlySet<string> = new Set(['veg', 'nonveg']);
const VALID_KINDS: ReadonlySet<string> = new Set(['truth', 'dare', 'prompt']);

/**
 * Clean display text by trimming ends and collapsing internal whitespace.
 */
export function cleanCardText(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

/**
 * Canonical deduplication normalization: trim, collapse whitespace, lowercase.
 */
export function normalizeCardText(text: string): string {
  return cleanCardText(text).toLowerCase();
}

/**
 * Compute the deduplication key matching D1's UNIQUE(game, level, mode, kind, norm_text).
 */
export function cardDeduplicationKey(card: {
  game: string;
  level: CardLevel;
  mode: CardMode;
  kind: CardKind;
  text: string;
}): string {
  return `${card.game}|${card.level}|${card.mode}|${card.kind}|${normalizeCardText(card.text)}`;
}

/**
 * Validate and normalize a raw card entry (e.g., from cards.json or user import).
 */
export function normalizeCard(raw: QuestionCardInput): NormalizedQuestionCard {
  const id = raw.id.trim();
  const game = raw.game.trim();
  const text = cleanCardText(raw.text);

  if (!id) throw new Error('Card id must not be empty');
  if (!game) throw new Error(`Card "${id}" game must not be empty`);
  if (!text) throw new Error(`Card "${id}" text must not be empty`);
  if (!VALID_LEVELS.has(raw.level)) {
    throw new Error(`Card "${id}" has invalid level "${String(raw.level)}"`);
  }
  if (!VALID_MODES.has(raw.mode)) {
    throw new Error(`Card "${id}" has invalid mode "${String(raw.mode)}"`);
  }
  if (!VALID_KINDS.has(raw.kind)) {
    throw new Error(`Card "${id}" has invalid kind "${String(raw.kind)}"`);
  }
  if (raw.level === 'wild' && raw.mode !== 'nonveg') {
    throw new Error(`Wild card "${id}" must use mode "nonveg"`);
  }

  return {
    id,
    game,
    level: raw.level,
    mode: raw.mode,
    kind: raw.kind,
    text,
    normText: normalizeCardText(text),
    isReserve: raw.is_reserve === 1,
  };
}

/**
 * Normalize and deduplicate a list of cards, throwing if duplicate IDs or keys are found.
 */
export function normalizeCardPack(rawCards: readonly QuestionCardInput[]): NormalizedQuestionCard[] {
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const result: NormalizedQuestionCard[] = [];

  for (const raw of rawCards) {
    const card = normalizeCard(raw);
    if (seenIds.has(card.id)) {
      throw new Error(`Duplicate card id: ${card.id}`);
    }
    const key = `${card.game}|${card.level}|${card.mode}|${card.kind}|${card.normText}`;
    if (seenKeys.has(key)) {
      throw new Error(`Duplicate card content key: ${key} (id: ${card.id})`);
    }
    seenIds.add(card.id);
    seenKeys.add(key);
    result.push(card);
  }

  return result;
}

export const TRUTH_OR_DARE_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  truthOrDareRaw as QuestionCardInput[]
);

export const NEVER_HAVE_I_EVER_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  neverHaveIEverRaw as QuestionCardInput[]
);

export const WOULD_YOU_RATHER_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  wouldYouRatherRaw as QuestionCardInput[]
);

export const QUESTION_CARD_PACKS: Readonly<Record<string, readonly NormalizedQuestionCard[]>> = {
  'truth-or-dare': TRUTH_OR_DARE_CARDS,
  'never-have-i-ever': NEVER_HAVE_I_EVER_CARDS,
  'would-you-rather': WOULD_YOU_RATHER_CARDS,
};

export const ALL_QUESTION_CARDS: readonly NormalizedQuestionCard[] = [
  ...TRUTH_OR_DARE_CARDS,
  ...NEVER_HAVE_I_EVER_CARDS,
  ...WOULD_YOU_RATHER_CARDS,
];

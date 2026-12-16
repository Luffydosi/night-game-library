/**
 * Curated 256-word EFF-style passphrase dictionary (distinct, easy-to-type lowercase words).
 */
export const PASSPHRASE_WORDS: readonly string[] = [
  'acorn', 'after', 'agate', 'amber', 'anchor', 'angel', 'apple', 'apron',
  'arena', 'arrow', 'aspen', 'atlas', 'audio', 'avocado', 'badge', 'bagel',
  'baker', 'bamboo', 'banjo', 'barge', 'basil', 'beacon', 'berry', 'bison',
  'blade', 'blaze', 'bloom', 'bluff', 'board', 'boulder', 'boxer', 'braid',
  'brass', 'bread', 'brick', 'brief', 'brisk', 'bronze', 'brook', 'brush',
  'bubble', 'bucket', 'cabin', 'cactus', 'camel', 'candle', 'cannon', 'canoe',
  'canyon', 'caper', 'carpet', 'carrot', 'castle', 'cedar', 'cello', 'chalk',
  'charm', 'cheese', 'cherry', 'chess', 'chime', 'cider', 'cipher', 'circle',
  'citrus', 'clover', 'cobalt', 'coffee', 'comet', 'compass', 'copper', 'coral',
  'corner', 'cotton', 'cougar', 'crane', 'crater', 'crayon', 'creek', 'cricket',
  'crown', 'crystal', 'curtain', 'custom', 'dagger', 'daisy', 'dancer', 'daring',
  'dawn', 'delta', 'denim', 'desert', 'dial', 'diamond', 'dimple', 'dinghy',
  'dolphin', 'domino', 'donkey', 'dragon', 'drawer', 'drift', 'drizzle', 'drum',
  'eagle', 'easel', 'echo', 'ember', 'emerald', 'engine', 'falcon', 'feather',
  'fennel', 'fern', 'fiddle', 'field', 'fig', 'filter', 'fin', 'firefly',
  'flannel', 'flask', 'flint', 'flora', 'flute', 'forest', 'fossil', 'fountain',
  'fox', 'frost', 'funnel', 'galaxy', 'garlic', 'garnet', 'gazebo', 'gecko',
  'geyser', 'ginger', 'glacier', 'glider', 'globe', 'goblet', 'goldfish', 'gopher',
  'granite', 'grape', 'gravel', 'griffin', 'groove', 'guitar', 'harbor', 'harvest',
  'hawk', 'hazel', 'hearth', 'helmet', 'heron', 'hickory', 'hollow', 'honey',
  'horizon', 'hornet', 'iceberg', 'igloo', 'indigo', 'inkwell', 'island', 'ivory',
  'jacket', 'jade', 'jaguar', 'jasper', 'javel', 'jester', 'jigsaw', 'jockey',
  'juniper', 'kayak', 'kelp', 'kennel', 'kettle', 'keyhole', 'kindred', 'kitten',
  'knight', 'koala', 'ladder', 'lagoon', 'lantern', 'lapis', 'larch', 'laser',
  'laurel', 'lava', 'lemon', 'leopard', 'lichen', 'lilac', 'linen', 'lizard',
  'llama', 'lobster', 'locket', 'lotus', 'lumber', 'lunar', 'lynx', 'magnet',
  'magpie', 'mahogany', 'mango', 'mantis', 'maple', 'marble', 'margin', 'marigold',
  'marmot', 'meadow', 'melon', 'mercury', 'meteor', 'mint', 'mirror', 'mitten',
  'monarch', 'monkey', 'moonbeam', 'mosaic', 'moss', 'muffin', 'mulberry', 'mustard',
  'myrtle', 'narwhal', 'nebula', 'nectar', 'needle', 'nettle', 'nickel', 'nimbus',
  'noodle', 'north', 'nutmeg', 'oak', 'oasis', 'oatmeal', 'obsidian', 'ocean',
  'orchid', 'otter', 'paddle', 'panda', 'papaya', 'pebble', 'pelican', 'pepper',
  'petal', 'phoenix', 'pickle', 'pine', 'planet', 'plaza', 'plum', 'pocket',
] as const;

export interface RandomBytesProvider {
  getRandomValues<T extends ArrayBufferView<ArrayBuffer>>(array: T): T;
}

/**
 * Unbiased random integer in [0, maxExclusive) using rejection sampling over crypto.getRandomValues.
 */
export function secureRandomInt(
  maxExclusive: number,
  cryptoProvider: RandomBytesProvider = globalThis.crypto
): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new RangeError(`maxExclusive must be a positive integer, got ${maxExclusive}`);
  }
  const range = 0x1_0000_0000;
  const limit = range - (range % maxExclusive);
  const buf = new Uint32Array(1);
  while (true) {
    cryptoProvider.getRandomValues(buf);
    const val = buf[0]!;
    if (val < limit) {
      return val % maxExclusive;
    }
  }
}

/**
 * Generate a client-side N-word passphrase (default 4 words) using crypto.getRandomValues.
 */
export function generatePassphrase(
  wordCount = 4,
  cryptoProvider: RandomBytesProvider = globalThis.crypto
): string {
  if (!Number.isInteger(wordCount) || wordCount < 3 || wordCount > 12) {
    throw new RangeError(`wordCount must be between 3 and 12, got ${wordCount}`);
  }
  const chosen: string[] = [];
  for (let i = 0; i < wordCount; i++) {
    const idx = secureRandomInt(PASSPHRASE_WORDS.length, cryptoProvider);
    chosen.push(PASSPHRASE_WORDS[idx]!);
  }
  return chosen.join('-');
}

export function computeLockoutRemainingMs(
  lockedUntilMs: number | null,
  nowMs: number = Date.now()
): number {
  if (!lockedUntilMs || !Number.isFinite(lockedUntilMs)) return 0;
  return Math.max(0, lockedUntilMs - nowMs);
}

export function formatCountdownMmSs(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

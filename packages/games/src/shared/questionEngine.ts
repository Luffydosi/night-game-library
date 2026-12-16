import type { Rng } from '@ngl/engines';
import {
  collectSeenCardIds,
  drawQuestionCard,
  resolveEffectiveModeAndLevel,
  type CardKind,
  type QuestionCard,
  type QuestionFilter,
  type QuestionPlayer,
} from '@ngl/engines';

export type QuestionLevel = QuestionCard['level'];
export type QuestionMode = QuestionCard['mode'];

export interface QuestionSettingsInput {
  level?: QuestionLevel | 'mixed';
  mode?: QuestionMode;
  effectiveMode?: QuestionMode;
  questionBank?: QuestionCard[];
  seenByUser?: Record<string, string[]>;
  questionPlayers?: QuestionPlayer[];
  targetRounds?: number;
}

export interface FallbackSpec {
  level: QuestionLevel;
  mode: QuestionMode;
  kind?: CardKind;
  text: string;
}

export function buildFallbackCards(game: string, specs: FallbackSpec[]): QuestionCard[] {
  return specs.map((spec, idx) => ({
    id: `${game}__fb_${spec.level}_${spec.mode}_${spec.kind ?? 'prompt'}_${idx}`,
    game,
    level: spec.level,
    mode: spec.mode,
    kind: spec.kind ?? 'prompt',
    text: spec.text,
    isReserve: false,
  }));
}

export function resolveQuestionConfig(
  game: string,
  playerIds: string[],
  settings: QuestionSettingsInput | undefined,
  fallbackCards: QuestionCard[]
): {
  level: QuestionLevel | 'mixed';
  mode: QuestionMode;
  effectiveLevel: QuestionLevel | 'mixed';
  effectiveMode: QuestionMode;
  bank: QuestionCard[];
  seenByUser: Record<string, string[]>;
  seenCardIds: string[];
  questionPlayers: QuestionPlayer[];
} {
  const rawLevel: QuestionLevel | 'mixed' = settings?.level ?? 'medium';
  const rawMode: QuestionMode = settings?.effectiveMode ?? settings?.mode ?? 'veg';
  const questionPlayers: QuestionPlayer[] =
    Array.isArray(settings?.questionPlayers) && settings.questionPlayers.length > 0
      ? settings.questionPlayers
      : playerIds.map((id) => ({ id, nonvegOk: rawMode === 'nonveg' }));

  const resolved = resolveEffectiveModeAndLevel(
    rawLevel === 'mixed' ? 'medium' : rawLevel,
    rawMode,
    questionPlayers
  );

  const rawBank =
    Array.isArray(settings?.questionBank) && settings.questionBank.length > 0
      ? settings.questionBank.filter(
          (c) => c.game === game || (game === 'spin-the-bottle' && c.game === 'truth-or-dare')
        )
      : fallbackCards;

  const seenByUser = settings?.seenByUser ?? {};
  const initialSeen = collectSeenCardIds(game, playerIds[0] ?? null, playerIds, seenByUser);
  const fullBank = rawBank.length > 0 ? rawBank : fallbackCards;
  // Keep state compact while prioritizing unseen D1 cards and preserving veg/nonveg/reserve mix
  let bank: QuestionCard[];
  if (fullBank.length <= 96) {
    bank = fullBank;
  } else {
    const bucketCounts = new Map<string, number>();
    bank = [];
    // Pass 1: prioritize unseen cards in matching level/mode first
    for (const passUnseenOnly of [true, false]) {
      for (const c of fullBank) {
        if (bank.length >= 96) break;
        if (rawLevel !== 'mixed' && c.level !== resolved.effectiveLevel) continue;
        if (resolved.effectiveMode === 'veg' && c.mode !== 'veg') continue;
        const alreadySeen = initialSeen.has(c.id);
        if (passUnseenOnly && alreadySeen) continue;
        if (!passUnseenOnly && !alreadySeen) continue;
        const key = `${c.level}|${c.mode}|${c.kind}|${c.isReserve ? 'r' : 'a'}`;
        const count = bucketCounts.get(key) ?? 0;
        const limit = c.isReserve ? 20 : 48;
        if (count < limit) {
          bucketCounts.set(key, count + 1);
          bank.push(c);
        }
      }
    }
    if (bank.length === 0) bank = fullBank.slice(0, 64);
  }
  return {
    level: rawLevel,
    mode: rawMode,
    effectiveLevel: rawLevel === 'mixed' ? 'mixed' : resolved.effectiveLevel,
    effectiveMode: resolved.effectiveMode,
    bank,
    seenByUser,
    seenCardIds: Array.from(initialSeen),
    questionPlayers,
  };
}

export function drawNextQuestion(args: {
  game: string;
  playerIds: string[];
  targetPlayerId?: string | null;
  bank: QuestionCard[];
  fallbackCards: QuestionCard[];
  seenByUser?: Record<string, string[]>;
  seenCardIds: string[];
  level: QuestionLevel | 'mixed';
  mode: QuestionMode;
  questionPlayers: QuestionPlayer[];
  kind?: CardKind;
  rng: Rng;
}): {
  card: QuestionCard;
  seenCardIds: string[];
  effectiveLevel: QuestionLevel;
  effectiveMode: QuestionMode;
  lowCardWarning: string | null;
} {
  const {
    game,
    playerIds,
    targetPlayerId = null,
    bank,
    fallbackCards,
    seenByUser = {},
    seenCardIds,
    level,
    mode,
    questionPlayers,
    kind = 'prompt',
    rng,
  } = args;

  const chosenLevel: QuestionLevel =
    level === 'mixed'
      ? (['easy', 'medium', 'hard'] as const)[rng.int(3)] ?? 'medium'
      : level;

  const filterGame =
    game === 'spin-the-bottle' && bank[0]?.game === 'truth-or-dare' ? 'truth-or-dare' : game;

  const filter: QuestionFilter = {
    game: filterGame,
    level: chosenLevel,
    mode,
    kind,
  };

  const mergedSeen = collectSeenCardIds(game, targetPlayerId, playerIds, seenByUser);
  for (const id of seenCardIds) {
    mergedSeen.add(id);
  }

  const draw = drawQuestionCard(bank, filter, questionPlayers, mergedSeen, rng);
  const warningMsg = draw.lowCardWarning
    ? `Low cards (${draw.lowCardWarning.remaining} left in ${draw.lowCardWarning.level}/${draw.lowCardWarning.mode})`
    : null;
  if (draw.card) {
    return {
      card: draw.card,
      seenCardIds: seenCardIds.includes(draw.card.id)
        ? seenCardIds
        : [...seenCardIds, draw.card.id],
      effectiveLevel: draw.effectiveLevel,
      effectiveMode: draw.effectiveMode,
      lowCardWarning: warningMsg,
    };
  }

  // Fallback within caller's bank across other levels (respecting veg gate + unseen), then fallbackCards
  const bankAlt = bank.filter(
    (c) =>
      (!kind || c.kind === kind) &&
      (draw.effectiveMode === 'veg' ? c.mode === 'veg' : true) &&
      !mergedSeen.has(c.id)
  );
  if (bankAlt.length > 0) {
    const card = bankAlt[rng.int(bankAlt.length)]!;
    return {
      card,
      seenCardIds: seenCardIds.includes(card.id) ? seenCardIds : [...seenCardIds, card.id],
      effectiveLevel: draw.effectiveLevel,
      effectiveMode: draw.effectiveMode,
      lowCardWarning: warningMsg,
    };
  }

  // Fallback within fallbackCards (prefers unseen matching kind/mode)
  const matching = fallbackCards.filter(
    (c) =>
      (!kind || c.kind === kind) &&
      (draw.effectiveMode === 'veg' ? c.mode === 'veg' : true)
  );
  const pool = matching.length > 0 ? matching : fallbackCards;
  const unseenPool = pool.filter((c) => !mergedSeen.has(c.id));
  const finalPool = unseenPool.length > 0 ? unseenPool : pool;
  const card = finalPool[rng.int(Math.max(1, finalPool.length))] ?? fallbackCards[0];

  return {
    card,
    seenCardIds: seenCardIds.includes(card.id) ? seenCardIds : [...seenCardIds, card.id],
    effectiveLevel: draw.effectiveLevel,
    effectiveMode: draw.effectiveMode,
    lowCardWarning: warningMsg,
  };
}

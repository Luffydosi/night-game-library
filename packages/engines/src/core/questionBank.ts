import type { CardKind, CardLevel, CardMode } from '@ngl/content';
import type { Rng } from './types';

export type { CardKind, CardLevel, CardMode };

export const NONVEG_SHARE_PERCENT = 70;
export const LOW_CARD_WARNING_THRESHOLD = 30;

/**
 * Games where `card_seen` applies only to the answering/target player (SPEC.md §2.6).
 */
export const SINGLE_TARGET_QUESTION_GAMES: ReadonlySet<string> = new Set([
  'truth-or-dare',
  'spin-the-bottle',
  'hot-seat',
  '20-questions',
  'heads-up',
]);

export interface QuestionCard {
  readonly id: string;
  readonly game: string;
  readonly level: CardLevel;
  readonly mode: CardMode;
  readonly kind: CardKind;
  readonly text: string;
  readonly normText?: string;
  readonly isReserve?: boolean;
}

export interface QuestionFilter {
  readonly game: string;
  readonly level: CardLevel;
  readonly mode: CardMode;
  readonly kind: CardKind;
}

export interface QuestionPlayer {
  readonly id: string;
  readonly nonvegOk: boolean;
}

export interface LowCardWarning {
  readonly game: string;
  readonly level: CardLevel;
  readonly mode: CardMode;
  readonly remaining: number;
}

export interface DrawQuestionResult {
  readonly card: QuestionCard | null;
  readonly effectiveLevel: CardLevel;
  readonly effectiveMode: CardMode;
  readonly adult: boolean;
  readonly remaining: number;
  readonly lowCardWarning: LowCardWarning | null;
  readonly releasedReserveCardId: string | null;
}

export interface DrawQuestionOptions {
  /** Whether cards marked `isReserve: true` may be drawn directly if active pool is empty. Defaults to false. */
  readonly includeReserve?: boolean;
}

/**
 * Returns true if `card_seen` tracks only the target player for this game slug,
 * or false if unseen filtering checks the union across all active players.
 */
export function isSingleTargetQuestionGame(gameSlug: string): boolean {
  return SINGLE_TARGET_QUESTION_GAMES.has(gameSlug);
}

/**
 * Compute the effective `seen` Set for a draw based on single-target vs group-wide rules.
 */
export function collectSeenCardIds(
  gameSlug: string,
  targetPlayerId: string | null,
  activePlayerIds: readonly string[],
  seenByUser: Readonly<Record<string, ReadonlySet<string> | readonly string[]>>
): Set<string> {
  const seen = new Set<string>();
  const targetList =
    isSingleTargetQuestionGame(gameSlug) && targetPlayerId
      ? [targetPlayerId]
      : activePlayerIds;

  for (const playerId of targetList) {
    const entries = seenByUser[playerId];
    if (!entries) continue;
    for (const cardId of entries) {
      seen.add(cardId);
    }
  }
  return seen;
}

/**
 * Resolve room-wide Non-veg opt-in gate and Wild -> Hard downgrade.
 */
export function resolveEffectiveModeAndLevel(
  requestedLevel: CardLevel,
  requestedMode: CardMode,
  players: readonly QuestionPlayer[]
): {
  adult: boolean;
  effectiveMode: CardMode;
  effectiveLevel: CardLevel;
} {
  const adult =
    requestedMode === 'nonveg' &&
    players.length > 0 &&
    players.every((p) => p.nonvegOk);
  const effectiveLevel: CardLevel =
    !adult && requestedLevel === 'wild' ? 'hard' : requestedLevel;
  const effectiveMode: CardMode = adult ? 'nonveg' : 'veg';

  return { adult, effectiveMode, effectiveLevel };
}

/**
 * Draw an unseen question card using Sec 16 + Sec 19 rules:
 * - Non-veg activates only when `filter.mode === 'nonveg'` and every player opts in.
 * - Wild downgrades to Hard (`veg`) when `!adult`.
 * - In adult mode, draws `nonveg` with 70% probability and `veg` with 30% probability,
 *   falling back to whichever mode still has unseen cards.
 * - Never repeats any ID in `seen`.
 * - Emits `releasedReserveCardId` (first unseen reserve card matching `(game, level, mode, kind)`)
 *   and `lowCardWarning` when unseen active+reserve cards in `(game, effectiveLevel, effectiveMode)` < 30.
 */
export function drawQuestionCard(
  bank: readonly QuestionCard[],
  filter: QuestionFilter,
  players: readonly QuestionPlayer[],
  seen: ReadonlySet<string>,
  rng: Rng,
  options?: DrawQuestionOptions
): DrawQuestionResult {
  const { adult, effectiveMode, effectiveLevel } = resolveEffectiveModeAndLevel(
    filter.level,
    filter.mode,
    players
  );

  const includeReserve = options?.includeReserve ?? false;

  const eligibleForDraw = bank.filter(
    (c) =>
      c.game === filter.game &&
      c.kind === filter.kind &&
      c.level === effectiveLevel &&
      !seen.has(c.id) &&
      (includeReserve || c.isReserve !== true)
  );

  const vegPool = eligibleForDraw.filter((c) => c.mode === 'veg');
  const nonvegPool = adult ? eligibleForDraw.filter((c) => c.mode === 'nonveg') : [];

  let chosenPool =
    adult && rng.int(100) < NONVEG_SHARE_PERCENT ? nonvegPool : vegPool;
  if (chosenPool.length === 0) {
    chosenPool = adult && nonvegPool.length > 0 ? nonvegPool : vegPool;
  }

  const card = chosenPool.length > 0 ? chosenPool[rng.int(chosenPool.length)]! : null;

  let releasedReserveCardId: string | null = null;
  if (card !== null) {
    const matchingReserves = bank
      .filter(
        (c) =>
          c.isReserve === true &&
          c.id !== card.id &&
          c.game === card.game &&
          c.level === card.level &&
          c.mode === card.mode &&
          c.kind === card.kind &&
          !seen.has(c.id)
      )
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

    if (matchingReserves.length > 0) {
      releasedReserveCardId = matchingReserves[0]!.id;
    }
  }

  // Remaining unseen active + reserve count for (game, effectiveLevel, effectiveMode)
  const remaining = bank.filter(
    (c) =>
      c.game === filter.game &&
      c.level === effectiveLevel &&
      c.mode === effectiveMode &&
      !seen.has(c.id) &&
      (card === null || c.id !== card.id)
  ).length;

  const lowCardWarning: LowCardWarning | null =
    remaining < LOW_CARD_WARNING_THRESHOLD
      ? {
          game: filter.game,
          level: effectiveLevel,
          mode: effectiveMode,
          remaining,
        }
      : null;

  return {
    card,
    effectiveLevel,
    effectiveMode,
    adult,
    remaining,
    lowCardWarning,
    releasedReserveCardId,
  };
}

/**
 * Pure helper to release a reserve card in an in-memory card bank.
 */
export function releaseReserveCard<T extends QuestionCard>(
  bank: readonly T[],
  cardId: string
): T[] {
  return bank.map((c) => (c.id === cardId ? { ...c, isReserve: false } : c));
}

export interface SkipVoteState {
  readonly requesterId: string;
  readonly eligibleVoterIds: readonly string[];
  readonly votes: Readonly<Record<string, boolean>>;
  readonly status: 'pending' | 'accepted' | 'declined';
}

export function createSkipVote(
  requesterId: string,
  activePlayerIds: readonly string[]
): SkipVoteState {
  const eligibleVoterIds = activePlayerIds.filter((id) => id !== requesterId);
  return {
    requesterId,
    eligibleVoterIds,
    votes: {},
    status: eligibleVoterIds.length === 0 ? 'accepted' : 'pending',
  };
}

export function resolveSkipVoteStatus(
  eligibleVoterIds: readonly string[],
  votes: Readonly<Record<string, boolean>>
): 'pending' | 'accepted' | 'declined' {
  const total = eligibleVoterIds.length;
  if (total === 0) return 'accepted';

  let accepts = 0;
  let declines = 0;
  for (const id of eligibleVoterIds) {
    const v = votes[id];
    if (v === true) accepts++;
    else if (v === false) declines++;
  }

  const neededAccepts = Math.floor(total / 2) + 1;
  if (accepts >= neededAccepts) return 'accepted';

  const remaining = total - accepts - declines;
  if (accepts + remaining < neededAccepts) return 'declined';

  return 'pending';
}

export function castSkipVote(
  state: SkipVoteState,
  voterId: string,
  accept: boolean
): SkipVoteState {
  if (state.status !== 'pending') return state;
  if (!state.eligibleVoterIds.includes(voterId)) return state;

  const votes = { ...state.votes, [voterId]: accept };
  const status = resolveSkipVoteStatus(state.eligibleVoterIds, votes);
  return {
    ...state,
    votes,
    status,
  };
}

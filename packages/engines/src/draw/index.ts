export interface StrokePoint {
  readonly x: number;
  readonly y: number;
}

export interface DrawStroke {
  readonly id: string;
  readonly playerId: string;
  readonly color: string;
  readonly width: number;
  readonly points: readonly StrokePoint[];
}

export interface DrawCanvasState {
  readonly strokes: readonly DrawStroke[];
  readonly nextStrokeSeq: number;
  readonly strokesPerTurnLimit: number | null;
  readonly strokesThisTurnByPlayer: Readonly<Record<string, number>>;
}

export function clampNormalizedCoord(value: number): number {
  if (!Number.isFinite(value)) {
    throw new RangeError(`Stroke coordinate must be a finite number, got ${value}`);
  }
  return Math.max(0, Math.min(1, value));
}

export function normalizePoints(points: readonly StrokePoint[]): StrokePoint[] {
  if (points.length === 0) {
    throw new RangeError('Stroke must contain at least 1 point');
  }
  return points.map((pt) => ({
    x: clampNormalizedCoord(pt.x),
    y: clampNormalizedCoord(pt.y),
  }));
}

export function createDrawState(options?: {
  strokesPerTurnLimit?: number | null;
}): DrawCanvasState {
  return {
    strokes: [],
    nextStrokeSeq: 1,
    strokesPerTurnLimit: options?.strokesPerTurnLimit ?? null,
    strokesThisTurnByPlayer: {},
  };
}

export function canAddStroke(state: DrawCanvasState, playerId: string): string | null {
  if (state.strokesPerTurnLimit !== null) {
    const used = state.strokesThisTurnByPlayer[playerId] ?? 0;
    if (used >= state.strokesPerTurnLimit) {
      return `Turn stroke limit (${state.strokesPerTurnLimit}) reached for player "${playerId}"`;
    }
  }
  return null;
}

export function addStroke(
  state: DrawCanvasState,
  input: {
    playerId: string;
    color: string;
    width: number;
    points: readonly StrokePoint[];
  }
): DrawCanvasState {
  const err = canAddStroke(state, input.playerId);
  if (err !== null) {
    throw new Error(err);
  }
  if (!Number.isFinite(input.width) || input.width <= 0) {
    throw new RangeError(`Stroke width must be > 0, got ${input.width}`);
  }

  const normalized = normalizePoints(input.points);
  const stroke: DrawStroke = {
    id: `s-${state.nextStrokeSeq}`,
    playerId: input.playerId,
    color: input.color,
    width: input.width,
    points: normalized,
  };

  return {
    ...state,
    strokes: [...state.strokes, stroke],
    nextStrokeSeq: state.nextStrokeSeq + 1,
    strokesThisTurnByPlayer: {
      ...state.strokesThisTurnByPlayer,
      [input.playerId]: (state.strokesThisTurnByPlayer[input.playerId] ?? 0) + 1,
    },
  };
}

export function undoLastStroke(
  state: DrawCanvasState,
  playerId?: string
): DrawCanvasState {
  if (state.strokes.length === 0) return state;

  let removeIdx = -1;
  if (playerId === undefined) {
    removeIdx = state.strokes.length - 1;
  } else {
    for (let i = state.strokes.length - 1; i >= 0; i--) {
      if (state.strokes[i]!.playerId === playerId) {
        removeIdx = i;
        break;
      }
    }
  }

  if (removeIdx === -1) return state;

  const removed = state.strokes[removeIdx]!;
  const nextStrokes = [
    ...state.strokes.slice(0, removeIdx),
    ...state.strokes.slice(removeIdx + 1),
  ];

  const prevCount = state.strokesThisTurnByPlayer[removed.playerId] ?? 0;
  return {
    ...state,
    strokes: nextStrokes,
    strokesThisTurnByPlayer: {
      ...state.strokesThisTurnByPlayer,
      [removed.playerId]: Math.max(0, prevCount - 1),
    },
  };
}

export function clearStrokes(state: DrawCanvasState): DrawCanvasState {
  return {
    ...state,
    strokes: [],
    strokesThisTurnByPlayer: {},
  };
}

export function resetTurnStrokeCounts(state: DrawCanvasState): DrawCanvasState {
  return {
    ...state,
    strokesThisTurnByPlayer: {},
  };
}

export type TelephoneStepKind = 'prompt' | 'drawing' | 'guess';

export interface TelephoneEntry {
  readonly round: number;
  readonly authorId: string;
  readonly kind: TelephoneStepKind;
  readonly text?: string;
  readonly strokes?: readonly DrawStroke[];
}

export interface TelephoneChain {
  readonly ownerId: string;
  readonly entries: readonly TelephoneEntry[];
}

export interface TelephoneBookState {
  readonly players: readonly string[];
  readonly round: number;
  readonly totalRounds: number;
  readonly chains: Readonly<Record<string, TelephoneChain>>;
}

export function createTelephoneBook(
  players: readonly string[]
): TelephoneBookState {
  if (players.length < 2) {
    throw new RangeError('createTelephoneBook requires at least 2 players');
  }
  const chains: Record<string, TelephoneChain> = {};
  for (const p of players) {
    chains[p] = { ownerId: p, entries: [] };
  }
  return {
    players: players.slice(),
    round: 0,
    totalRounds: players.length,
    chains,
  };
}

export function getAssignedChainOwner(
  state: TelephoneBookState,
  actorId: string
): string {
  const actorIndex = state.players.indexOf(actorId);
  if (actorIndex === -1) {
    throw new Error(`Unknown player "${actorId}"`);
  }
  const ownerIndex =
    (actorIndex - (state.round % state.players.length) + state.players.length) %
    state.players.length;
  return state.players[ownerIndex]!;
}

export function submitTelephoneEntry(
  state: TelephoneBookState,
  actorId: string,
  entry: Omit<TelephoneEntry, 'round' | 'authorId'>
): TelephoneBookState {
  if (state.round >= state.totalRounds) {
    throw new Error('Telephone book is already complete');
  }
  const ownerId = getAssignedChainOwner(state, actorId);
  const chain = state.chains[ownerId]!;
  if (chain.entries.some((e) => e.round === state.round)) {
    throw new Error(`Entry already submitted for round ${state.round} by "${actorId}"`);
  }

  const nextEntry: TelephoneEntry = {
    round: state.round,
    authorId: actorId,
    kind: entry.kind,
    ...(entry.text !== undefined ? { text: entry.text } : {}),
    ...(entry.strokes !== undefined ? { strokes: entry.strokes.slice() } : {}),
  };

  return {
    ...state,
    chains: {
      ...state.chains,
      [ownerId]: {
        ...chain,
        entries: [...chain.entries, nextEntry],
      },
    },
  };
}

export function isTelephoneRoundComplete(state: TelephoneBookState): boolean {
  return state.players.every((ownerId) =>
    state.chains[ownerId]!.entries.some((e) => e.round === state.round)
  );
}

export function advanceTelephoneRound(
  state: TelephoneBookState
): TelephoneBookState {
  if (!isTelephoneRoundComplete(state)) {
    throw new Error('Cannot advance telephone round until all players submit');
  }
  return {
    ...state,
    round: Math.min(state.totalRounds, state.round + 1),
  };
}

export function normalizeGuess(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  let curr = new Array<number>(n + 1);

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(
        prev[j]! + 1,
        curr[j - 1]! + 1,
        prev[j - 1]! + cost
      );
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[n]!;
}

export function isFuzzyGuessMatch(
  guess: string,
  target: string,
  options?: { maxEditDistance?: number; allowSubstring?: boolean }
): boolean {
  const normGuess = normalizeGuess(guess);
  const normTarget = normalizeGuess(target);
  if (!normGuess || !normTarget) return false;
  if (normGuess === normTarget) return true;

  const allowSubstring = options?.allowSubstring ?? false;
  if (
    allowSubstring &&
    normTarget.length >= 4 &&
    (normGuess.includes(normTarget) ||
      (normGuess.length >= 4 && normTarget.includes(normGuess)))
  ) {
    return true;
  }

  const defaultMax =
    normTarget.length <= 4 ? 0 : normTarget.length <= 7 ? 1 : 2;
  const maxDistance = options?.maxEditDistance ?? defaultMax;
  return levenshteinDistance(normGuess, normTarget) <= maxDistance;
}

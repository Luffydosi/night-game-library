/**
 * Pure contract-based 1,000-match simulator harness matching SPEC.md §2.5.
 * Zero dependency on @ngl/engines internals so any Game<State, Move, Settings>
 * implementation can be verified independently.
 */

export interface Rng {
  next(): number; // [0, 1)
  int(maxExclusive: number): number;
  pick<T>(items: readonly T[]): T;
  shuffle<T>(items: readonly T[]): T[]; // Fisher-Yates
}

export interface GameResult {
  scores: Record<string, number>;
  rankOrder?: 'desc' | 'asc';
  placements?: string[][];
  coopWin?: boolean;
  nonCompetitive?: boolean;
  winnerIds?: string[];
}

export interface Game<State, Move, Settings> {
  setup(players: string[], s: Settings, rng: Rng): State;
  validate(state: State, player: string, move: Move): string | null;
  apply(state: State, player: string, move: Move, rng: Rng): State;
  view(state: State, player: string): unknown;
  result(state: State): GameResult | null;
  onTimeout?(state: State, rng: Rng): State;
  tick?(state: State, dtMs: number, rng: Rng): State;
}

export function createSeededRng(seed: number): Rng {
  let state = (seed >>> 0) || 1;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const int = (maxExclusive: number): number => {
    if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
      throw new Error(`Rng.int requires a positive integer bound, got ${maxExclusive}`);
    }
    return Math.floor(next() * maxExclusive);
  };

  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) {
      throw new Error('Rng.pick cannot select from an empty list');
    }
    return items[int(items.length)]!;
  };

  const shuffle = <T>(items: readonly T[]): T[] => {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = int(i + 1);
      const tmp = copy[i]!;
      copy[i] = copy[j]!;
      copy[j] = tmp;
    }
    return copy;
  };

  return { next, int, pick, shuffle };
}

function assertPlainJsonValue(value: unknown, path: string, seen: Set<object>): void {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`Non-finite number (${value}) at ${path}`);
    }
    return;
  }
  if (typeof value === 'undefined') {
    return;
  }
  if (typeof value === 'bigint' || typeof value === 'function' || typeof value === 'symbol') {
    throw new Error(`Non-JSON value of type ${typeof value} at ${path}`);
  }
  if (typeof value === 'object') {
    if (seen.has(value)) {
      throw new Error(`Circular reference detected at ${path}`);
    }
    seen.add(value);
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) {
        assertPlainJsonValue(value[i], `${path}[${i}]`, seen);
      }
    } else {
      const proto = Object.getPrototypeOf(value);
      if (proto !== Object.prototype && proto !== null) {
        const name = (value as { constructor?: { name?: string } }).constructor?.name ?? 'Object';
        throw new Error(`Non-plain class instance (${name}) at ${path}`);
      }
      for (const [key, entry] of Object.entries(value)) {
        assertPlainJsonValue(entry, `${path}.${key}`, seen);
      }
    }
    seen.delete(value);
  }
}

export function assertJsonSerializable(value: unknown, context = 'state'): void {
  assertPlainJsonValue(value, context, new Set());
  try {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) {
      throw new Error(`${context} serialized to undefined`);
    }
    JSON.parse(serialized);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`JSON serialization failed for ${context}: ${message}`);
  }
}

export function validateGameResult(
  res: GameResult,
  players: readonly string[],
  context = 'result'
): void {
  if (!res || typeof res !== 'object') {
    throw new Error(`${context}: expected GameResult object`);
  }
  if (!res.scores || typeof res.scores !== 'object' || Array.isArray(res.scores)) {
    throw new Error(`${context}: result.scores must be a plain Record<string, number>`);
  }
  for (const player of players) {
    const score = res.scores[player];
    if (typeof score !== 'number' || !Number.isFinite(score)) {
      throw new Error(`${context}: invalid score for player "${player}": ${String(score)}`);
    }
  }
  if (res.rankOrder !== undefined && res.rankOrder !== 'desc' && res.rankOrder !== 'asc') {
    throw new Error(`${context}: invalid rankOrder "${String(res.rankOrder)}"`);
  }
  if (res.placements !== undefined) {
    if (!Array.isArray(res.placements) || res.placements.length === 0) {
      throw new Error(`${context}: placements must be a non-empty string[][]`);
    }
    for (const group of res.placements) {
      if (!Array.isArray(group) || group.length === 0) {
        throw new Error(`${context}: each placement tie-group must be a non-empty array`);
      }
    }
  }
  if (res.winnerIds !== undefined && !Array.isArray(res.winnerIds)) {
    throw new Error(`${context}: winnerIds must be an array`);
  }
}

export interface PlayerMove<Move> {
  player: string;
  move: Move;
}

export interface RandomMatchOptions<State, Move, Settings> {
  game: Game<State, Move, Settings>;
  players: readonly string[];
  settings: Settings;
  seed: number;
  maxSteps?: number;
  pickMove?: (state: State, players: readonly string[], rng: Rng, step: number) => PlayerMove<Move> | null;
  enumerateMoves?: (state: State, player: string, rng: Rng, step: number) => readonly Move[];
  tickMs?: number;
  allowTimeoutOnNoMoves?: boolean;
  verifyJsonEveryStep?: boolean;
  verifyViewEveryStep?: boolean;
}

export interface MatchRunSummary {
  steps: number;
  result: GameResult;
  finalState: unknown;
}

function defaultPlayerList(count: number): string[] {
  return Array.from({ length: count }, (_, idx) => `p${idx + 1}`);
}

export function runRandomMatch<State, Move, Settings>(
  options: RandomMatchOptions<State, Move, Settings>
): MatchRunSummary {
  const {
    game,
    players,
    settings,
    seed,
    maxSteps = 2000,
    pickMove,
    enumerateMoves,
    tickMs,
    allowTimeoutOnNoMoves = true,
    verifyJsonEveryStep = true,
    verifyViewEveryStep = false,
  } = options;

  if (!pickMove && !enumerateMoves && !(tickMs && game.tick)) {
    throw new Error('runRandomMatch requires pickMove, enumerateMoves, or tickMs + game.tick');
  }

  const rng = createSeededRng(seed);
  const playerList = players.slice();
  let state = game.setup(playerList, settings, rng);

  assertJsonSerializable(state, `setup(seed=${seed})`);
  for (const player of playerList) {
    game.view(state, player);
  }

  let steps = 0;
  let result = game.result(state);

  while (result === null && steps < maxSteps) {
    let chosen: PlayerMove<Move> | null = null;

    if (pickMove) {
      chosen = pickMove(state, playerList, rng, steps);
    } else if (enumerateMoves) {
      const candidates: PlayerMove<Move>[] = [];
      for (const player of playerList) {
        const moves = enumerateMoves(state, player, rng, steps);
        for (const move of moves) {
          if (game.validate(state, player, move) === null) {
            candidates.push({ player, move });
          }
        }
      }
      if (candidates.length > 0) {
        chosen = rng.pick(candidates);
      }
    }

    if (chosen !== null) {
      const validationError = game.validate(state, chosen.player, chosen.move);
      if (validationError !== null) {
        throw new Error(
          `Illegal move selected at step=${steps}, seed=${seed}, player=${chosen.player}: ${validationError}`
        );
      }
      state = game.apply(state, chosen.player, chosen.move, rng);
    } else if (tickMs !== undefined && game.tick) {
      state = game.tick(state, tickMs, rng);
    } else if (allowTimeoutOnNoMoves && game.onTimeout) {
      state = game.onTimeout(state, rng);
    } else {
      throw new Error(
        `Stuck state at step=${steps}, seed=${seed}, players=${playerList.join(',')}: no legal moves available`
      );
    }

    steps++;
    if (verifyJsonEveryStep) {
      assertJsonSerializable(state, `state(seed=${seed}, step=${steps})`);
    }
    if (verifyViewEveryStep) {
      for (const player of playerList) {
        game.view(state, player);
      }
    }
    result = game.result(state);
  }

  if (result === null) {
    throw new Error(
      `Stuck state: match did not finish within maxSteps=${maxSteps} (seed=${seed}, players=${playerList.join(',')})`
    );
  }

  if (!verifyJsonEveryStep) {
    assertJsonSerializable(state, `finalState(seed=${seed})`);
  }
  for (const player of playerList) {
    game.view(state, player);
  }
  validateGameResult(result, playerList, `result(seed=${seed})`);

  return { steps, result, finalState: state };
}

export interface MultiCountSimOptions<State, Move, Settings> {
  game: Game<State, Move, Settings>;
  minPlayers: number;
  maxPlayers: number;
  playerCounts?: readonly number[];
  matchesPerCount?: number;
  maxStepsPerMatch?: number;
  seedBase?: number;
  getSettings: (playerCount: number, matchIndex: number, rng: Rng) => Settings;
  pickMove?: (state: State, players: readonly string[], rng: Rng, step: number) => PlayerMove<Move> | null;
  enumerateMoves?: (state: State, player: string, rng: Rng, step: number) => readonly Move[];
  tickMs?: number;
  allowTimeoutOnNoMoves?: boolean;
  verifyJsonEveryStep?: boolean;
  verifyViewEveryStep?: boolean;
}

export interface PlayerCountStats {
  matches: number;
  totalSteps: number;
  minSteps: number;
  maxSteps: number;
  avgSteps: number;
}

export interface SimulationReport {
  totalMatches: number;
  byPlayerCount: Record<number, PlayerCountStats>;
}

export function run1000RandomMatches<State, Move, Settings>(
  options: MultiCountSimOptions<State, Move, Settings>
): SimulationReport {
  const {
    game,
    minPlayers,
    maxPlayers,
    playerCounts,
    matchesPerCount = 1000,
    maxStepsPerMatch = 2000,
    seedBase = 0x5eed0001,
    getSettings,
    pickMove,
    enumerateMoves,
    tickMs,
    allowTimeoutOnNoMoves = true,
    verifyJsonEveryStep = true,
    verifyViewEveryStep = false,
  } = options;

  const counts =
    playerCounts ??
    Array.from({ length: maxPlayers - minPlayers + 1 }, (_, i) => minPlayers + i);

  if (counts.length === 0) {
    throw new Error(`No player counts specified (min=${minPlayers}, max=${maxPlayers})`);
  }

  const byPlayerCount: Record<number, PlayerCountStats> = {};
  let totalMatches = 0;

  for (const count of counts) {
    const players = defaultPlayerList(count);
    let totalSteps = 0;
    let minSteps = Infinity;
    let maxSteps = 0;

    for (let i = 0; i < matchesPerCount; i++) {
      const seed = (seedBase + count * 100_003 + i * 7_919) >>> 0;
      const settingsRng = createSeededRng(seed ^ 0x9e3779b9);
      const settings = getSettings(count, i, settingsRng);

      const summary = runRandomMatch({
        game,
        players,
        settings,
        seed,
        maxSteps: maxStepsPerMatch,
        pickMove,
        enumerateMoves,
        tickMs,
        allowTimeoutOnNoMoves,
        verifyJsonEveryStep,
        verifyViewEveryStep,
      });

      totalMatches++;
      totalSteps += summary.steps;
      minSteps = Math.min(minSteps, summary.steps);
      maxSteps = Math.max(maxSteps, summary.steps);
    }

    byPlayerCount[count] = {
      matches: matchesPerCount,
      totalSteps,
      minSteps: matchesPerCount > 0 ? minSteps : 0,
      maxSteps,
      avgSteps: matchesPerCount > 0 ? totalSteps / matchesPerCount : 0,
    };
  }

  return { totalMatches, byPlayerCount };
}

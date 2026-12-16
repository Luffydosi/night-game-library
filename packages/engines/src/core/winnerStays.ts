export interface WinnerStaysState {
  readonly seatCount: number;
  readonly activePlayers: readonly string[];
  readonly waitingQueue: readonly string[];
  readonly round: number;
  readonly streaks: Readonly<Record<string, number>>;
}

export function createWinnerStaysQueue(
  players: readonly string[],
  seatCount: number
): WinnerStaysState {
  if (!Number.isInteger(seatCount) || seatCount < 1) {
    throw new RangeError(`seatCount must be >= 1, got ${seatCount}`);
  }
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const p of players) {
    if (!seen.has(p)) {
      seen.add(p);
      unique.push(p);
    }
  }

  const activePlayers = unique.slice(0, seatCount);
  const waitingQueue = unique.slice(seatCount);
  const streaks: Record<string, number> = {};
  for (const p of unique) {
    streaks[p] = 0;
  }

  return {
    seatCount,
    activePlayers,
    waitingQueue,
    round: 1,
    streaks,
  };
}

/**
 * Rotate active seats after a match finishes:
 * - Winners stay seated (up to seatCount; on a full-table tie while players wait,
 *   rotate out enough trailing players so waiting players enter without starving).
 * - Rotated-out players join the back of `waitingQueue`.
 * - Next challengers enter from the front of `waitingQueue`.
 */
export function rotateWinnerStays(
  state: WinnerStaysState,
  winnerIds: readonly string[]
): WinnerStaysState {
  const activeSet = new Set(state.activePlayers);
  const uniqueWinners = winnerIds.filter((id, idx) => activeSet.has(id) && winnerIds.indexOf(id) === idx);

  let staying: string[];
  if (uniqueWinners.length === 0) {
    // No winners (e.g., mutual forfeit/draw with no winnerIds): keep first seat if fewer waiting than seats
    const rotateOutCount = Math.min(state.activePlayers.length, Math.max(1, state.waitingQueue.length));
    staying = state.activePlayers.slice(0, state.activePlayers.length - rotateOutCount);
  } else if (
    uniqueWinners.length >= state.activePlayers.length &&
    state.waitingQueue.length > 0 &&
    state.seatCount >= 2
  ) {
    // Full tie while challengers wait: keep primary winner(s), rotate at least 1 seat
    const keepCount = Math.max(1, state.seatCount - Math.min(state.waitingQueue.length, state.seatCount - 1));
    staying = uniqueWinners.slice(0, keepCount);
  } else {
    staying = uniqueWinners.slice(0, state.seatCount);
  }

  const stayingSet = new Set(staying);
  const rotatedOut = state.activePlayers.filter((p) => !stayingSet.has(p));

  const nextQueue = [...state.waitingQueue, ...rotatedOut];
  const openSeats = Math.max(0, state.seatCount - staying.length);
  const entering = nextQueue.slice(0, openSeats);
  const remainingQueue = nextQueue.slice(openSeats);

  const nextStreaks: Record<string, number> = { ...state.streaks };
  for (const p of staying) {
    nextStreaks[p] = (nextStreaks[p] ?? 0) + 1;
  }
  for (const p of rotatedOut) {
    nextStreaks[p] = 0;
  }
  for (const p of entering) {
    nextStreaks[p] = nextStreaks[p] ?? 0;
  }

  return {
    seatCount: state.seatCount,
    activePlayers: [...staying, ...entering],
    waitingQueue: remainingQueue,
    round: state.round + 1,
    streaks: nextStreaks,
  };
}

export function addPlayerToWinnerStays(
  state: WinnerStaysState,
  playerId: string
): WinnerStaysState {
  if (
    state.activePlayers.includes(playerId) ||
    state.waitingQueue.includes(playerId)
  ) {
    return state;
  }

  const nextStreaks = { ...state.streaks, [playerId]: 0 };
  if (state.activePlayers.length < state.seatCount) {
    return {
      ...state,
      activePlayers: [...state.activePlayers, playerId],
      streaks: nextStreaks,
    };
  }
  return {
    ...state,
    waitingQueue: [...state.waitingQueue, playerId],
    streaks: nextStreaks,
  };
}

export function removePlayerFromWinnerStays(
  state: WinnerStaysState,
  playerId: string
): WinnerStaysState {
  const nextActive = state.activePlayers.filter((p) => p !== playerId);
  const nextQueue = state.waitingQueue.filter((p) => p !== playerId);
  const openSeats = Math.max(0, state.seatCount - nextActive.length);
  const promoted = nextQueue.slice(0, openSeats);
  const remainingQueue = nextQueue.slice(openSeats);

  const nextStreaks = { ...state.streaks };
  delete nextStreaks[playerId];

  return {
    ...state,
    activePlayers: [...nextActive, ...promoted],
    waitingQueue: remainingQueue,
    streaks: nextStreaks,
  };
}

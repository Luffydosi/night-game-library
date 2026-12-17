export const LIVE_TICK_MS = 50; // 20 Hz server-authoritative loop

export interface LiveInputPayload {
  readonly dx: number;
  readonly dy: number;
  readonly aimX?: number;
  readonly aimY?: number;
  readonly fire?: boolean;
  readonly ability?: boolean;
  readonly hold?: boolean;
}

export interface LiveInputFrame {
  readonly seq: number;
  readonly clientTimeMs: number;
  readonly input: LiveInputPayload;
}

export interface StepFixedTicksOptions {
  readonly fixedDtMs?: number;
  readonly maxSubsteps?: number;
}

export function stepFixedTicks<S>(
  state: S,
  elapsedMs: number,
  accumulatorMs: number,
  stepTick: (state: S, dtMs: number) => S,
  options?: StepFixedTicksOptions
): { state: S; accumulatorMs: number; ticksRun: number } {
  const fixedDtMs = options?.fixedDtMs ?? LIVE_TICK_MS;
  const maxSubsteps = options?.maxSubsteps ?? 10;
  if (fixedDtMs <= 0) {
    throw new RangeError(`fixedDtMs must be > 0, got ${fixedDtMs}`);
  }

  let acc = Math.max(0, accumulatorMs) + Math.max(0, elapsedMs);
  let nextState = state;
  let ticksRun = 0;

  while (acc >= fixedDtMs && ticksRun < maxSubsteps) {
    nextState = stepTick(nextState, fixedDtMs);
    acc -= fixedDtMs;
    ticksRun++;
  }

  // Clamp residual accumulator if maxSubsteps prevented a spiral of death
  if (ticksRun === maxSubsteps && acc >= fixedDtMs) {
    acc = acc % fixedDtMs;
  }

  return {
    state: nextState,
    accumulatorMs: acc,
    ticksRun,
  };
}

export interface InputSequenceBuffer {
  readonly maxSize: number;
  readonly queuesByPlayer: Readonly<Record<string, readonly LiveInputFrame[]>>;
  readonly lastAckSeq: Readonly<Record<string, number>>;
}

export function createInputBuffer(
  players: readonly string[],
  maxSize = 64
): InputSequenceBuffer {
  const queuesByPlayer: Record<string, LiveInputFrame[]> = {};
  const lastAckSeq: Record<string, number> = {};
  for (const p of players) {
    queuesByPlayer[p] = [];
    lastAckSeq[p] = 0;
  }
  return { maxSize, queuesByPlayer, lastAckSeq };
}

export function pushPlayerInput(
  buffer: InputSequenceBuffer,
  playerId: string,
  frame: LiveInputFrame
): InputSequenceBuffer {
  const existing = buffer.queuesByPlayer[playerId];
  if (!existing) return buffer;

  const ack = buffer.lastAckSeq[playerId] ?? 0;
  if (frame.seq <= ack) return buffer;
  if (existing.some((f) => f.seq === frame.seq)) return buffer;

  const clampedFrame: LiveInputFrame = {
    seq: frame.seq,
    clientTimeMs: frame.clientTimeMs,
    input: {
      dx: Math.max(-1, Math.min(1, frame.input.dx)),
      dy: Math.max(-1, Math.min(1, frame.input.dy)),
      ...(frame.input.aimX !== undefined ? { aimX: frame.input.aimX } : {}),
      ...(frame.input.aimY !== undefined ? { aimY: frame.input.aimY } : {}),
      ...(frame.input.fire !== undefined ? { fire: frame.input.fire } : {}),
      ...(frame.input.ability !== undefined ? { ability: frame.input.ability } : {}),
    },
  };

  const merged = [...existing, clampedFrame].sort((a, b) => a.seq - b.seq);
  const trimmed =
    merged.length > buffer.maxSize
      ? merged.slice(merged.length - buffer.maxSize)
      : merged;

  return {
    ...buffer,
    queuesByPlayer: {
      ...buffer.queuesByPlayer,
      [playerId]: trimmed,
    },
  };
}

export function consumeNextInput(
  buffer: InputSequenceBuffer,
  playerId: string
): { frame: LiveInputFrame | null; buffer: InputSequenceBuffer } {
  const queue = buffer.queuesByPlayer[playerId];
  if (!queue || queue.length === 0) {
    return { frame: null, buffer };
  }
  const [frame, ...rest] = queue;
  return {
    frame: frame!,
    buffer: {
      ...buffer,
      queuesByPlayer: {
        ...buffer.queuesByPlayer,
        [playerId]: rest,
      },
      lastAckSeq: {
        ...buffer.lastAckSeq,
        [playerId]: frame!.seq,
      },
    },
  };
}

export interface AabbRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface CircleBounds {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export function checkAabbCollision(a: AabbRect, b: AabbRect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function checkCircleCollision(a: CircleBounds, b: CircleBounds): boolean {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const rSum = a.radius + b.radius;
  return dx * dx + dy * dy <= rSum * rSum;
}

export function checkCircleAabbCollision(
  circle: CircleBounds,
  rect: AabbRect
): boolean {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

export function clampToArenaBounds(
  x: number,
  y: number,
  radius: number,
  width: number,
  height: number
): { x: number; y: number } {
  return {
    x: Math.max(radius, Math.min(width - radius, x)),
    y: Math.max(radius, Math.min(height - radius, y)),
  };
}

export interface WaveSpawnerState {
  readonly wave: number;
  readonly remainingToSpawn: number;
  readonly spawnCooldownMs: number;
  readonly intervalMs: number;
  readonly baseCount: number;
  readonly countGrowth: number;
}

export function createWaveSpawner(options?: {
  baseCount?: number;
  countGrowth?: number;
  intervalMs?: number;
}): WaveSpawnerState {
  const baseCount = options?.baseCount ?? 5;
  return {
    wave: 1,
    remainingToSpawn: baseCount,
    spawnCooldownMs: 0,
    intervalMs: options?.intervalMs ?? 1200,
    baseCount,
    countGrowth: options?.countGrowth ?? 3,
  };
}

export function advanceWaveSpawner(
  state: WaveSpawnerState,
  dtMs: number,
  activeEnemiesCount: number
): { state: WaveSpawnerState; shouldSpawn: boolean } {
  if (state.remainingToSpawn === 0 && activeEnemiesCount === 0) {
    const nextWave = state.wave + 1;
    const nextCount = state.baseCount + (nextWave - 1) * state.countGrowth;
    return {
      state: {
        ...state,
        wave: nextWave,
        remainingToSpawn: nextCount,
        spawnCooldownMs: state.intervalMs,
      },
      shouldSpawn: false,
    };
  }

  if (state.remainingToSpawn > 0) {
    const nextCooldown = state.spawnCooldownMs - dtMs;
    if (nextCooldown <= 0) {
      return {
        state: {
          ...state,
          remainingToSpawn: state.remainingToSpawn - 1,
          spawnCooldownMs: state.intervalMs,
        },
        shouldSpawn: true,
      };
    }
    return {
      state: {
        ...state,
        spawnCooldownMs: nextCooldown,
      },
      shouldSpawn: false,
    };
  }

  return { state, shouldSpawn: false };
}

/**
 * Reconcile client-predicted state against a newly arrived authoritative server state:
 * Drops all buffered inputs up to `ackSeq` and replays unacknowledged inputs on top
 * of `authoritativeState`.
 */
export function reconcileClientPrediction<S>(
  authoritativeState: S,
  ackSeq: number,
  pendingInputs: readonly LiveInputFrame[],
  replayStep: (state: S, frame: LiveInputFrame) => S
): { state: S; remainingInputs: LiveInputFrame[] } {
  const remainingInputs = pendingInputs
    .filter((f) => f.seq > ackSeq)
    .sort((a, b) => a.seq - b.seq);

  let state = authoritativeState;
  for (const frame of remainingInputs) {
    state = replayStep(state, frame);
  }

  return { state, remainingInputs };
}

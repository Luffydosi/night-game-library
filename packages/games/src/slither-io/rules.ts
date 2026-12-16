import type { Game, GameResult, LiveInputFrame, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const SL_W = 1200;
export const SL_H = 840;
export const SL_SEGMENT_GAP = 10;

export interface SlitherPellet {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly value: number;
  readonly color: string;
}

export interface SlitherSnake {
  readonly playerId: string;
  readonly isBot: boolean;
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly targetLength: number;
  readonly segments: ReadonlyArray<{ x: number; y: number }>;
  readonly alive: boolean;
  readonly score: number;
  readonly color: string;
}

export interface SlitherInput {
  readonly dx: number;
  readonly aimX?: number | null;
  readonly aimY?: number | null;
  readonly boost: boolean;
}

export interface SlitherIoState {
  readonly players: string[];
  readonly snakes: readonly SlitherSnake[];
  readonly pellets: readonly SlitherPellet[];
  readonly inputs: Record<string, SlitherInput>;
  readonly nextId: number;
  readonly tickCount: number;
  readonly maxTicks: number;
  readonly winnerId: string | null;
  readonly done: boolean;
}

export type SlitherIoMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'forfeit' };

const SNAKE_COLORS = ['#ef4444', '#14b8a6', '#f59e0b', '#a855f7', '#3b82f6', '#ec4899', '#84cc16'] as const;

function spawnPellet(id: number, rng: Rng): SlitherPellet {
  return {
    id,
    x: 40 + rng.int(SL_W - 80),
    y: 40 + rng.int(SL_H - 80),
    value: rng.next() < 0.15 ? 2 : 1,
    color: SNAKE_COLORS[rng.int(SNAKE_COLORS.length)]!,
  };
}

function makeSnake(id: string, isBot: boolean, idx: number, rng: Rng): SlitherSnake {
  const x = 140 + rng.int(SL_W - 280);
  const y = 140 + rng.int(SL_H - 280);
  const angle = rng.next() * Math.PI * 2;
  const segments = Array.from({ length: 12 }, (_, k) => ({
    x: x - Math.cos(angle) * k * SL_SEGMENT_GAP,
    y: y - Math.sin(angle) * k * SL_SEGMENT_GAP,
  }));
  return {
    playerId: id,
    isBot,
    x,
    y,
    angle,
    targetLength: 12,
    segments,
    alive: true,
    score: 12,
    color: SNAKE_COLORS[idx % SNAKE_COLORS.length]!,
  };
}

export const slitherIoGame: Game<SlitherIoState, SlitherIoMove, { difficulty?: string }> = {
  setup(players, settings, rng) {
    let nextId = 1;
    const snakes: SlitherSnake[] = players.map((p, idx) => makeSnake(p, false, idx, rng));
    // Add 3 AI arena snakes for true Slither.io arcade feel
    for (let i = 0; i < 3; i++) {
      snakes.push(makeSnake(`bot-${i + 1}`, true, players.length + i, rng));
    }
    const pellets: SlitherPellet[] = [];
    for (let i = 0; i < 65; i++) pellets.push(spawnPellet(nextId++, rng));
    const inputs: Record<string, SlitherInput> = {};
    for (const p of players) inputs[p] = { dx: 0, aimX: null, aimY: null, boost: false };
    return {
      players: [...players],
      snakes,
      pellets,
      inputs,
      nextId,
      tickCount: 0,
      maxTicks: settings?.difficulty === 'easy' ? 600 : 900,
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match already ended';
    if (!state.players.includes(player)) return 'Not seated in Slither.io';
    if (move.type === 'forfeit') return null;
    if (move.type !== 'input' || !move.frame || typeof move.frame.input !== 'object') return 'Invalid input';
    return null;
  },

  apply(state, player, move) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const snakes = state.snakes.map((s) => (s.playerId === player ? { ...s, alive: false } : s));
      const aliveHumans = snakes.filter((s) => !s.isBot && s.alive);
      if (aliveHumans.length <= 1) {
        return {
          ...state,
          snakes,
          done: true,
          winnerId: aliveHumans[0]?.playerId ?? state.players.find((p) => p !== player) ?? null,
        };
      }
      return { ...state, snakes };
    }
    const raw = move.frame.input;
    return {
      ...state,
      inputs: {
        ...state.inputs,
        [player]: {
          dx: Number.isFinite(raw.dx) ? Math.max(-1, Math.min(1, raw.dx)) : 0,
          aimX: typeof raw.aimX === 'number' && Number.isFinite(raw.aimX) ? Math.max(0, Math.min(1, raw.aimX)) : null,
          aimY: typeof raw.aimY === 'number' && Number.isFinite(raw.aimY) ? Math.max(0, Math.min(1, raw.aimY)) : null,
          boost: Boolean(raw.fire) || Boolean(raw.ability),
        },
      },
    };
  },

  tick(state, dtMs, rng) {
    if (state.done) return state;
    const dt = Math.min(0.1, Math.max(0.01, dtMs / 1000));
    const nextTick = state.tickCount + 1;
    let nextId = state.nextId;
    let pellets = state.pellets.map((p) => ({ ...p }));

    // Move snakes
    const movedSnakes = state.snakes.map((s) => {
      if (!s.alive) return s;
      let angle = s.angle;
      let boost = false;
      if (s.isBot) {
        // Steer slightly inward if near border
        if (s.x < 120 || s.x > SL_W - 120 || s.y < 120 || s.y > SL_H - 120) {
          const toCenter = Math.atan2(SL_H / 2 - s.y, SL_W / 2 - s.x);
          const diff = Math.atan2(Math.sin(toCenter - angle), Math.cos(toCenter - angle));
          angle += Math.max(-3.2 * dt, Math.min(3.2 * dt, diff));
        } else if (nextTick % 12 === 0) {
          angle += (rng.next() - 0.5) * 0.6;
        }
      } else {
        const inp = state.inputs[s.playerId]!;
        if (inp.aimX !== null && inp.aimX !== undefined && inp.aimY !== null && inp.aimY !== undefined) {
          const desired = Math.atan2(inp.aimY * SL_H - s.y, inp.aimX * SL_W - s.x);
          const diff = Math.atan2(Math.sin(desired - angle), Math.cos(desired - angle));
          angle += Math.max(-4.2 * dt, Math.min(4.2 * dt, diff));
        } else {
          angle += inp.dx * 3.8 * dt;
        }
        boost = inp.boost && s.targetLength > 10;
      }

      const spd = boost ? 260 : 165;
      const nx = s.x + Math.cos(angle) * spd * dt;
      const ny = s.y + Math.sin(angle) * spd * dt;

      // Wall crash check
      if (nx < 16 || nx > SL_W - 16 || ny < 16 || ny > SL_H - 16) {
        return { ...s, x: nx, y: ny, alive: false };
      }

      let targetLength = s.targetLength;
      if (boost && nextTick % 8 === 0) {
        targetLength = Math.max(10, targetLength - 1);
      }

      // Eat pellets
      let score = s.score;
      const keptPellets: SlitherPellet[] = [];
      for (const p of pellets) {
        if (Math.hypot(nx - p.x, ny - p.y) <= 20) {
          targetLength = Math.min(75, targetLength + p.value);
          score += p.value * 5;
        } else {
          keptPellets.push(p);
        }
      }
      pellets = keptPellets;

      const prevHead = s.segments[0] ?? { x: s.x, y: s.y };
      const distMoved = Math.hypot(nx - prevHead.x, ny - prevHead.y);
      const nextSegs = distMoved >= 6 ? [{ x: nx, y: ny }, ...s.segments.slice(0, targetLength - 1)] : [{ x: nx, y: ny }, ...s.segments.slice(1, targetLength)];

      return { ...s, x: nx, y: ny, angle, targetLength, segments: nextSegs, score };
    });

    // Head-to-body crash check
    const crashedIds = new Set<string>();
    for (const headSnake of movedSnakes) {
      if (!headSnake.alive) continue;
      for (const other of movedSnakes) {
        if (!other.alive || other.playerId === headSnake.playerId) continue;
        for (const seg of other.segments) {
          if (Math.hypot(headSnake.x - seg.x, headSnake.y - seg.y) <= 15) {
            crashedIds.add(headSnake.playerId);
            break;
          }
        }
      }
    }

    const finalSnakes = movedSnakes.map((s) => {
      if (!s.alive || crashedIds.has(s.playerId)) {
        if (s.alive && crashedIds.has(s.playerId)) {
          for (let i = 0; i < s.segments.length; i += 2) {
            const seg = s.segments[i]!;
            pellets.push({ id: nextId++, x: seg.x, y: seg.y, value: 2, color: s.color });
          }
        }
        return { ...s, alive: false };
      }
      return s;
    });

    while (pellets.length < 60) pellets.push(spawnPellet(nextId++, rng));

    const aliveHumans = finalSnakes.filter((s) => !s.isBot && s.alive);
    const done = aliveHumans.length <= 1 || nextTick >= state.maxTicks;
    let winnerId: string | null = null;
    if (done) {
      if (aliveHumans.length === 1) winnerId = aliveHumans[0]!.playerId;
      else {
        const humanSnakes = finalSnakes.filter((s) => !s.isBot);
        const best = Math.max(...humanSnakes.map((s) => s.score));
        winnerId = humanSnakes.find((s) => s.score === best)?.playerId ?? null;
      }
    }

    return {
      ...state,
      snakes: finalSnakes,
      pellets,
      nextId,
      tickCount: nextTick,
      winnerId,
      done,
    };
  },

  view(state) {
    return state;
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const s of state.snakes) {
      if (!s.isBot) scores[s.playerId] = s.score + (s.alive ? 50 : 0);
    }
    return buildScoreResult(
      state.players,
      scores,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

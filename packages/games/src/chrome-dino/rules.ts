import type { Game, GameResult, LiveInputFrame, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const DINO_W = 800;
export const DINO_H = 300;
export const DINO_GROUND_Y = 248;
export const DINO_X = 92;

export interface DinoObstacle {
  readonly id: number;
  readonly kind: 'cactus-small' | 'cactus-tall' | 'ptero-high';
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface DinoRunner {
  readonly playerId: string;
  readonly y: number; // Foot baseline y (<= DINO_GROUND_Y)
  readonly vy: number;
  readonly ducking: boolean;
  readonly alive: boolean;
  readonly distance: number;
  readonly color: string;
}

export interface DinoInput {
  readonly jump: boolean;
  readonly duck: boolean;
}

export interface ChromeDinoState {
  readonly players: string[];
  readonly runners: readonly DinoRunner[];
  readonly obstacles: readonly DinoObstacle[];
  readonly inputs: Record<string, DinoInput>;
  readonly speed: number;
  readonly nextSpawnDist: number;
  readonly nextObstacleId: number;
  readonly tickCount: number;
  readonly winnerId: string | null;
  readonly done: boolean;
}

export type ChromeDinoMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'forfeit' };

const DINO_COLORS = ['#ef4444', '#14b8a6', '#f59e0b', '#a855f7', '#3b82f6'] as const;

export const chromeDinoGame: Game<ChromeDinoState, ChromeDinoMove, Record<string, unknown>> = {
  setup(players) {
    const runners: DinoRunner[] = players.map((playerId, idx) => ({
      playerId,
      y: DINO_GROUND_Y,
      vy: 0,
      ducking: false,
      alive: true,
      distance: 0,
      color: DINO_COLORS[idx % DINO_COLORS.length]!,
    }));
    const inputs: Record<string, DinoInput> = {};
    for (const p of players) inputs[p] = { jump: false, duck: false };
    return {
      players: [...players],
      runners,
      obstacles: [],
      inputs,
      speed: 290,
      nextSpawnDist: 260,
      nextObstacleId: 1,
      tickCount: 0,
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Race already finished';
    if (!state.players.includes(player)) return 'Not seated in Chrome Dino';
    if (move.type === 'forfeit') return null;
    if (move.type !== 'input' || !move.frame || typeof move.frame.input !== 'object') return 'Invalid input';
    return null;
  },

  apply(state, player, move) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const runners = state.runners.map((r) => (r.playerId === player ? { ...r, alive: false } : r));
      const alive = runners.filter((r) => r.alive);
      if (alive.length <= 1) {
        return {
          ...state,
          runners,
          done: true,
          winnerId: alive[0]?.playerId ?? state.players.find((p) => p !== player) ?? null,
        };
      }
      return { ...state, runners };
    }
    const raw = move.frame.input;
    return {
      ...state,
      inputs: {
        ...state.inputs,
        [player]: {
          jump: Boolean(raw.fire) || (Number.isFinite(raw.dy) && raw.dy < -0.4),
          duck: Number.isFinite(raw.dy) && raw.dy > 0.4,
        },
      },
    };
  },

  tick(state, dtMs, rng) {
    if (state.done) return state;
    const dt = Math.min(0.1, Math.max(0.01, dtMs / 1000));
    const nextTick = state.tickCount + 1;
    const speed = Math.min(560, state.speed + 4.5 * dt);
    const stepPx = speed * dt;

    // Scroll existing obstacles & spawn fresh ones
    const obstacles: DinoObstacle[] = state.obstacles
      .map((o) => ({ ...o, x: o.x - stepPx }))
      .filter((o) => o.x + o.w > -20);

    let nextSpawnDist = state.nextSpawnDist - stepPx;
    let nextObstacleId = state.nextObstacleId;
    if (nextSpawnDist <= 0) {
      const roll = rng.int(3);
      if (roll === 0) {
        obstacles.push({ id: nextObstacleId++, kind: 'cactus-small', x: DINO_W + 20, y: DINO_GROUND_Y - 34, w: 22, h: 34 });
      } else if (roll === 1) {
        obstacles.push({ id: nextObstacleId++, kind: 'cactus-tall', x: DINO_W + 20, y: DINO_GROUND_Y - 50, w: 28, h: 50 });
      } else {
        obstacles.push({ id: nextObstacleId++, kind: 'ptero-high', x: DINO_W + 20, y: DINO_GROUND_Y - 62, w: 36, h: 24 });
      }
      nextSpawnDist = 230 + rng.int(170);
    }

    const runners = state.runners.map((r) => {
      if (!r.alive) return r;
      const inp = state.inputs[r.playerId]!;
      let y = r.y;
      let vy = r.vy;
      const ducking = inp.duck && y >= DINO_GROUND_Y - 1;
      if (inp.jump && y >= DINO_GROUND_Y - 1) {
        vy = -470;
      }
      vy += 1250 * dt;
      y += vy * dt;
      if (y >= DINO_GROUND_Y) {
        y = DINO_GROUND_Y;
        vy = 0;
      }

      const hitboxW = 26;
      const hitboxH = ducking ? 24 : 42;
      const hx = DINO_X - hitboxW / 2;
      const hy = y - hitboxH;

      let hit = false;
      for (const o of obstacles) {
        if (hx < o.x + o.w - 3 && hx + hitboxW > o.x + 3 && hy < o.y + o.h - 3 && hy + hitboxH > o.y + 3) {
          hit = true;
          break;
        }
      }

      return {
        ...r,
        y,
        vy,
        ducking,
        alive: !hit,
        distance: r.distance + stepPx * 0.25,
      };
    });

    const alive = runners.filter((r) => r.alive);
    const done = alive.length <= 1 || nextTick >= 2000;
    let winnerId: string | null = null;
    if (done) {
      if (alive.length === 1) winnerId = alive[0]!.playerId;
      else {
        const best = Math.max(...runners.map((r) => r.distance));
        winnerId = runners.find((r) => r.distance === best)?.playerId ?? null;
      }
    }

    return {
      ...state,
      runners,
      obstacles,
      speed,
      nextSpawnDist,
      nextObstacleId,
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
    for (const r of state.runners) scores[r.playerId] = Math.round(r.distance);
    return buildScoreResult(
      state.players,
      scores,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

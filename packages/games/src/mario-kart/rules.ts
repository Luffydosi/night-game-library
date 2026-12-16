import type { Game, GameResult, LiveInputFrame, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const MK_W = 800;
export const MK_H = 520;
export const MK_LAPS = 3;

export type KartItem = 'mushroom' | 'banana' | 'shell' | null;

export interface KartRacer {
  readonly playerId: string;
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly speed: number;
  readonly lap: number;
  readonly checkpoint: number; // 0..3 around oval
  readonly progress: number;
  readonly finished: boolean;
  readonly item: KartItem;
  readonly boostTicks: number;
  readonly spinTicks: number;
  readonly color: string;
}

export interface KartHazard {
  readonly id: number;
  readonly kind: 'banana' | 'shell';
  readonly ownerId: string;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly ttl: number;
}

export interface KartInput {
  readonly steer: number;
  readonly throttle: number;
  readonly useItem: boolean;
}

export interface MarioKartState {
  readonly players: string[];
  readonly racers: readonly KartRacer[];
  readonly hazards: readonly KartHazard[];
  readonly inputs: Record<string, KartInput>;
  readonly prevUseItem: Record<string, boolean>;
  readonly nextId: number;
  readonly tickCount: number;
  readonly winnerId: string | null;
  readonly done: boolean;
}

export type MarioKartMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'forfeit' };

const KART_COLORS = ['#ef4444', '#14b8a6', '#f59e0b', '#a855f7', '#3b82f6'] as const;

// Stadium oval checkpoints clockwise starting at bottom straight center (400, 415) going right
const CHECKPOINTS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 640, y: 260 }, // CP 0: East curve
  { x: 400, y: 105 }, // CP 1: Top straight
  { x: 160, y: 260 }, // CP 2: West curve
  { x: 400, y: 415 }, // CP 3: Finish/Start line!
];

export const MK_ITEM_BOXES: ReadonlyArray<{ x: number; y: number }> = [
  { x: 400, y: 105 },
  { x: 645, y: 260 },
  { x: 155, y: 260 },
];

function isOnAsphalt(x: number, y: number): boolean {
  // Elliptical stadium track centered at (400, 260)
  const dx = (x - 400) / 265;
  const dy = (y - 260) / 165;
  const r = Math.hypot(dx, dy);
  return r >= 0.48 && r <= 1.22;
}

export const marioKartGame: Game<MarioKartState, MarioKartMove, { laps?: number; difficulty?: string }> = {
  setup(players, settings) {
    const racers: KartRacer[] = players.map((playerId, idx) => ({
      playerId,
      x: 340 - idx * 24,
      y: 392 + (idx % 2) * 30,
      angle: 0,
      speed: 0,
      lap: 1,
      checkpoint: 0,
      progress: 0,
      finished: false,
      item: null,
      boostTicks: 0,
      spinTicks: 0,
      color: KART_COLORS[idx % KART_COLORS.length]!,
    }));
    const inputs: Record<string, KartInput> = {};
    const prevUseItem: Record<string, boolean> = {};
    for (const p of players) {
      inputs[p] = { steer: 0, throttle: 0, useItem: false };
      prevUseItem[p] = false;
    }
    void settings;
    return {
      players: [...players],
      racers,
      hazards: [],
      inputs,
      prevUseItem,
      nextId: 1,
      tickCount: 0,
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Grand Prix finished';
    if (!state.players.includes(player)) return 'Not seated in Mario Kart';
    if (move.type === 'forfeit') return null;
    if (move.type !== 'input' || !move.frame || typeof move.frame.input !== 'object') return 'Invalid input';
    return null;
  },

  apply(state, player, move) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const winnerId = state.players.find((p) => p !== player) ?? state.players[0]!;
      return {
        ...state,
        racers: state.racers.map((r) => (r.playerId === player ? { ...r, spinTicks: 999 } : r)),
        winnerId,
        done: true,
      };
    }
    const raw = move.frame.input;
    const throttle = Boolean(raw.fire) ? 1 : Number.isFinite(raw.dy) ? -raw.dy : 0;
    return {
      ...state,
      inputs: {
        ...state.inputs,
        [player]: {
          steer: Number.isFinite(raw.dx) ? Math.max(-1, Math.min(1, raw.dx)) : 0,
          throttle: Math.max(-0.5, Math.min(1, throttle)),
          useItem: Boolean(raw.ability),
        },
      },
    };
  },

  tick(state, dtMs, rng) {
    if (state.done) return state;
    const dt = Math.min(0.1, Math.max(0.01, dtMs / 1000));
    let nextId = state.nextId;
    const hazards = state.hazards
      .map((h) => ({
        ...h,
        x: h.x + h.vx * dt,
        y: h.y + h.vy * dt,
        ttl: h.ttl - 1,
      }))
      .filter((h) => h.ttl > 0 && h.x > 0 && h.x < MK_W && h.y > 0 && h.y < MK_H);
    const prevUseItem = { ...state.prevUseItem };

    const consumedHazardIds = new Set<number>();
    const racers = state.racers.map((r) => {
      if (r.finished) return r;
      const inp = state.inputs[r.playerId]!;
      let angle = r.angle + inp.steer * 3.1 * dt;
      let speed = r.speed;
      let boostTicks = Math.max(0, r.boostTicks - 1);
      let spinTicks = Math.max(0, r.spinTicks - 1);
      let item = r.item;

      if (spinTicks > 0) {
        angle += 10 * dt;
        speed *= 0.85;
      } else {
        const onRoad = isOnAsphalt(r.x, r.y);
        const topSpd = boostTicks > 0 ? 340 : onRoad ? 245 : 135;
        if (inp.throttle > 0.1) {
          speed = Math.min(topSpd, speed + 280 * dt);
        } else if (inp.throttle < -0.1) {
          speed = Math.max(-110, speed - 260 * dt);
        } else {
          speed *= 0.92;
        }
        if (speed > topSpd) speed = topSpd;
      }

      const nx = Math.max(24, Math.min(MK_W - 24, r.x + Math.cos(angle) * speed * dt));
      const ny = Math.max(24, Math.min(MK_H - 24, r.y + Math.sin(angle) * speed * dt));

      // Pickup item box
      if (!item) {
        for (const box of MK_ITEM_BOXES) {
          if (Math.hypot(nx - box.x, ny - box.y) <= 28) {
            item = rng.pick(['mushroom', 'banana', 'shell'] as const);
            break;
          }
        }
      }

      // Use item
      if (inp.useItem && !prevUseItem[r.playerId] && item) {
        if (item === 'mushroom') {
          boostTicks = 30;
          speed = 340;
        } else if (item === 'banana') {
          hazards.push({
            id: nextId++,
            kind: 'banana',
            ownerId: r.playerId,
            x: nx - Math.cos(angle) * 26,
            y: ny - Math.sin(angle) * 26,
            vx: 0,
            vy: 0,
            ttl: 200,
          });
        } else {
          hazards.push({
            id: nextId++,
            kind: 'shell',
            ownerId: r.playerId,
            x: nx + Math.cos(angle) * 24,
            y: ny + Math.sin(angle) * 24,
            vx: Math.cos(angle) * 390,
            vy: Math.sin(angle) * 390,
            ttl: 60,
          });
        }
        item = null;
      }
      prevUseItem[r.playerId] = inp.useItem;

      // Hazard hit
      for (const h of hazards) {
        if (h.ownerId === r.playerId && h.kind === 'shell') continue;
        if (Math.hypot(nx - h.x, ny - h.y) <= 20) {
          spinTicks = 16;
          consumedHazardIds.add(h.id);
          break;
        }
      }

      // Checkpoint & Lap counter
      let cp = r.checkpoint;
      let lap = r.lap;
      let finished = false;
      const targetCp = CHECKPOINTS[cp]!;
      if (Math.hypot(nx - targetCp.x, ny - targetCp.y) <= 82) {
        cp = (cp + 1) % 4;
        if (cp === 0) {
          if (lap >= MK_LAPS) finished = true;
          else lap += 1;
        }
      }

      return {
        ...r,
        x: nx,
        y: ny,
        angle,
        speed,
        lap,
        checkpoint: cp,
        progress: (lap - 1) * 4 + cp + (finished ? 4 : 0),
        finished,
        item,
        boostTicks,
        spinTicks,
      };
    });

    const winner = racers.find((r) => r.finished);
    const done = Boolean(winner) || state.tickCount + 1 >= 1800;
    let winnerId: string | null = winner?.playerId ?? null;
    if (!winnerId && done) {
      const best = Math.max(...racers.map((r) => r.progress));
      winnerId = racers.find((r) => r.progress === best)?.playerId ?? null;
    }

    return {
      ...state,
      racers,
      hazards: hazards.filter((h) => !consumedHazardIds.has(h.id)),
      prevUseItem,
      nextId,
      tickCount: state.tickCount + 1,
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
    for (const r of state.racers) scores[r.playerId] = r.progress * 10 + (r.finished ? 25 : 0);
    return buildScoreResult(
      state.players,
      scores,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

import type { Game, GameResult, LiveInputFrame, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const MK_W = 800;
export const MK_H = 520;
export const MK_LAPS = 3;

export type KartTrackId = 'mario-circuit' | 'koopa-beach' | 'bowsers-castle' | 'rainbow-road';
export type KartCcClass = '50cc' | '100cc' | '150cc';
export type KartCharacterId = 'mario' | 'luigi' | 'peach' | 'yoshi' | 'toad' | 'bowser';
export type KartItem = 'mushroom' | 'triple-mushroom' | 'banana' | 'green-shell' | 'red-shell' | 'star' | null;

export interface KartTrackConfig {
  readonly id: KartTrackId;
  readonly name: string;
  readonly grassColor: string;
  readonly roadColor: string;
  readonly curbColor: string;
}

export const MK_TRACKS: Record<KartTrackId, KartTrackConfig> = {
  'mario-circuit': {
    id: 'mario-circuit',
    name: 'Mario Circuit',
    grassColor: '#166534',
    roadColor: '#334155',
    curbColor: '#ef4444',
  },
  'koopa-beach': {
    id: 'koopa-beach',
    name: 'Koopa Troopa Beach',
    grassColor: '#0284c7',
    roadColor: '#eab308',
    curbColor: '#f8fafc',
  },
  'bowsers-castle': {
    id: 'bowsers-castle',
    name: "Bowser's Castle",
    grassColor: '#450a0a',
    roadColor: '#27272a',
    curbColor: '#f97316',
  },
  'rainbow-road': {
    id: 'rainbow-road',
    name: 'Rainbow Road',
    grassColor: '#030712',
    roadColor: '#312e81',
    curbColor: '#ec4899',
  },
};

export interface KartCharacterDef {
  readonly id: KartCharacterId;
  readonly label: string;
  readonly color: string;
  readonly capColor: string;
}

export const MK_CHARACTERS: readonly KartCharacterDef[] = [
  { id: 'mario', label: 'Mario', color: '#dc2626', capColor: '#b91c1c' },
  { id: 'luigi', label: 'Luigi', color: '#16a34a', capColor: '#15803d' },
  { id: 'peach', label: 'Peach', color: '#ec4899', capColor: '#facc15' },
  { id: 'yoshi', label: 'Yoshi', color: '#22c55e', capColor: '#ffffff' },
  { id: 'toad', label: 'Toad', color: '#2563eb', capColor: '#ef4444' },
  { id: 'bowser', label: 'Bowser', color: '#d97706', capColor: '#16a34a' },
];

export interface KartCoin {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly cooldown: number;
}

export interface KartRacer {
  readonly playerId: string;
  readonly character: KartCharacterId;
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly speed: number;
  readonly lap: number;
  readonly checkpoint: number; // 0..3 around circuit
  readonly progress: number;
  readonly finished: boolean;
  readonly item: KartItem;
  readonly itemCharges: number;
  readonly coins: number;
  readonly driftCharge: number;
  readonly starTicks: number;
  readonly boostTicks: number;
  readonly spinTicks: number;
  readonly color: string;
}

export interface KartHazard {
  readonly id: number;
  readonly kind: 'banana' | 'green-shell' | 'red-shell';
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
  readonly trackId: KartTrackId;
  readonly cc: KartCcClass;
  readonly racers: readonly KartRacer[];
  readonly trackCoins: readonly KartCoin[];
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

const INITIAL_TRACK_COINS: readonly KartCoin[] = [
  { id: 1, x: 520, y: 412, cooldown: 0 },
  { id: 2, x: 642, y: 310, cooldown: 0 },
  { id: 3, x: 530, y: 112, cooldown: 0 },
  { id: 4, x: 270, y: 112, cooldown: 0 },
  { id: 5, x: 158, y: 310, cooldown: 0 },
  { id: 6, x: 275, y: 412, cooldown: 0 },
];

export const marioKartGame: Game<MarioKartState, MarioKartMove, { laps?: number; difficulty?: string; track?: KartTrackId; cc?: KartCcClass }> = {
  setup(players, settings, rng) {
    const cc: KartCcClass =
      settings?.cc ??
      (settings?.difficulty === 'hard'
        ? '150cc'
        : settings?.difficulty === 'easy'
          ? '50cc'
          : '100cc');
    const trackKeys = Object.keys(MK_TRACKS) as KartTrackId[];
    const trackId: KartTrackId =
      settings?.track && settings.track in MK_TRACKS
        ? settings.track
        : trackKeys[rng.int(trackKeys.length)]!;

    const racers: KartRacer[] = players.map((playerId, idx) => {
      const charDef = MK_CHARACTERS[idx % MK_CHARACTERS.length]!;
      return {
        playerId,
        character: charDef.id,
        x: 340 - idx * 24,
        y: 392 + (idx % 2) * 30,
        angle: 0,
        speed: 0,
        lap: 1,
        checkpoint: 0,
        progress: 0,
        finished: false,
        item: null,
        itemCharges: 0,
        coins: 0,
        driftCharge: 0,
        starTicks: 0,
        boostTicks: 0,
        spinTicks: 0,
        color: charDef.color,
      };
    });
    const inputs: Record<string, KartInput> = {};
    const prevUseItem: Record<string, boolean> = {};
    for (const p of players) {
      inputs[p] = { steer: 0, throttle: 0, useItem: false };
      prevUseItem[p] = false;
    }
    return {
      players: [...players],
      trackId,
      cc,
      racers,
      trackCoins: INITIAL_TRACK_COINS.map((c) => ({ ...c })),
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
    const ccMult = state.cc === '150cc' ? 1.18 : state.cc === '50cc' ? 0.86 : 1.0;
    let nextId = state.nextId;
    const trackCoins = (state.trackCoins ?? INITIAL_TRACK_COINS).map((c) => ({
      ...c,
      cooldown: Math.max(0, c.cooldown - 1),
    }));
    const hazards = state.hazards
      .map((h) => {
        let vx = h.vx;
        let vy = h.vy;
        if (h.kind === 'red-shell') {
          const target = state.racers
            .filter((r) => r.playerId !== h.ownerId && !r.finished)
            .sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
          if (target) {
            const ang = Math.atan2(target.y - h.y, target.x - h.x);
            vx = Math.cos(ang) * 340;
            vy = Math.sin(ang) * 340;
          }
        }
        return {
          ...h,
          x: h.x + vx * dt,
          y: h.y + vy * dt,
          vx,
          vy,
          ttl: h.ttl - 1,
        };
      })
      .filter((h) => h.ttl > 0 && h.x > 0 && h.x < MK_W && h.y > 0 && h.y < MK_H);
    const prevUseItem = { ...state.prevUseItem };

    const consumedHazardIds = new Set<number>();
    const racers = state.racers.map((r) => {
      if (r.finished) return r;
      const inp = state.inputs[r.playerId]!;
      let angle = r.angle + inp.steer * 3.1 * dt;
      let speed = r.speed;
      let boostTicks = Math.max(0, r.boostTicks - 1);
      let starTicks = Math.max(0, (r.starTicks ?? 0) - 1);
      let spinTicks = Math.max(0, r.spinTicks - 1);
      let coins = r.coins ?? 0;
      let driftCharge = r.driftCharge ?? 0;
      let item = r.item;
      let itemCharges = r.itemCharges ?? (item ? 1 : 0);

      if (spinTicks > 0 && starTicks === 0) {
        angle += 10 * dt;
        speed *= 0.85;
      } else {
        const onRoad = isOnAsphalt(r.x, r.y);
        const coinBonus = Math.min(10, coins) * 2.5;
        const baseRoad = (240 + coinBonus) * ccMult;
        const topSpd = starTicks > 0 ? 355 * ccMult : boostTicks > 0 ? 340 * ccMult : onRoad ? baseRoad : 135 * ccMult;
        if (inp.throttle > 0.1) {
          speed = Math.min(topSpd, speed + 280 * ccMult * dt);
        } else if (inp.throttle < -0.1) {
          speed = Math.max(-110, speed - 260 * dt);
        } else {
          speed *= 0.92;
        }
        if (speed > topSpd) speed = topSpd;

        // Corner drift mini-turbo
        if (Math.abs(inp.steer) > 0.65 && speed > 150) {
          driftCharge += 1;
        } else {
          if (driftCharge >= 16) {
            boostTicks = Math.max(boostTicks, 18);
          }
          driftCharge = 0;
        }
      }

      const nx = Math.max(24, Math.min(MK_W - 24, r.x + Math.cos(angle) * speed * dt));
      const ny = Math.max(24, Math.min(MK_H - 24, r.y + Math.sin(angle) * speed * dt));

      // Pickup track coins
      for (const tc of trackCoins) {
        if (tc.cooldown === 0 && Math.hypot(nx - tc.x, ny - tc.y) <= 24) {
          (tc as { cooldown: number }).cooldown = 160;
          coins = Math.min(10, coins + 1);
        }
      }

      // Pickup item box
      if (!item) {
        for (const box of MK_ITEM_BOXES) {
          if (Math.hypot(nx - box.x, ny - box.y) <= 28) {
            item = rng.pick(['mushroom', 'triple-mushroom', 'banana', 'green-shell', 'red-shell', 'star'] as const);
            itemCharges = item === 'triple-mushroom' ? 3 : 1;
            break;
          }
        }
      }

      // Use item
      if (inp.useItem && !prevUseItem[r.playerId] && item) {
        if (item === 'mushroom' || item === 'triple-mushroom') {
          boostTicks = 30;
          speed = 345 * ccMult;
        } else if (item === 'star') {
          starTicks = 100;
          boostTicks = 100;
        } else if (item === 'banana') {
          hazards.push({
            id: nextId++,
            kind: 'banana',
            ownerId: r.playerId,
            x: nx - Math.cos(angle) * 26,
            y: ny - Math.sin(angle) * 26,
            vx: 0,
            vy: 0,
            ttl: 220,
          });
        } else {
          hazards.push({
            id: nextId++,
            kind: item === 'red-shell' ? 'red-shell' : 'green-shell',
            ownerId: r.playerId,
            x: nx + Math.cos(angle) * 24,
            y: ny + Math.sin(angle) * 24,
            vx: Math.cos(angle) * 390,
            vy: Math.sin(angle) * 390,
            ttl: 75,
          });
        }
        itemCharges = Math.max(0, itemCharges - 1);
        if (itemCharges === 0) item = null;
      }
      prevUseItem[r.playerId] = inp.useItem;

      // Hazard hit (blocked if invincible Star)
      if (starTicks === 0) {
        for (const h of hazards) {
          if (h.ownerId === r.playerId && h.kind !== 'banana') continue;
          if (Math.hypot(nx - h.x, ny - h.y) <= 20) {
            spinTicks = 16;
            consumedHazardIds.add(h.id);
            break;
          }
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
        itemCharges,
        coins,
        driftCharge,
        starTicks,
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
      trackCoins,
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

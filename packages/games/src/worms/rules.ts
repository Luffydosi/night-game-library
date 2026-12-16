import type { Game, GameResult, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const WORMS_W = 800;
export const WORMS_H = 440;
export const WORMS_WATER_Y = 415;
export const WORMS_SAMPLES = 80; // Terrain sampled every 10 px

export type WormWeapon = 'bazooka' | 'grenade' | 'shotgun';

export interface WormUnit {
  readonly playerId: string;
  readonly x: number;
  readonly y: number;
  readonly hp: number;
  readonly color: string;
}

export interface WormsState {
  readonly players: string[];
  readonly turnIndex: number;
  readonly round: number;
  readonly wind: number; // -40..+40 px/s^2
  readonly terrainY: number[]; // Top y of ground at each x = i * 10
  readonly worms: readonly WormUnit[];
  readonly damageDealt: Record<string, number>;
  readonly lastPath: ReadonlyArray<{ x: number; y: number }>;
  readonly lastCrater: { x: number; y: number; r: number } | null;
  readonly lastMessage: string;
  readonly winnerId: string | null;
  readonly done: boolean;
}

export type WormsMove =
  | { type: 'fire'; weapon: WormWeapon; angleDeg: number; power: number; moveDx?: number }
  | { type: 'forfeit' };

const WORM_COLORS = ['#ef4444', '#14b8a6', '#f59e0b', '#a855f7', '#3b82f6'] as const;

export function sampleTerrainY(terrainY: readonly number[], x: number): number {
  const clamped = Math.max(0, Math.min(WORMS_W - 1, x));
  const idx = Math.min(WORMS_SAMPLES - 1, Math.floor(clamped / 10));
  return terrainY[idx] ?? WORMS_WATER_Y;
}

function generateTerrain(rng: Rng): number[] {
  const phase1 = rng.next() * Math.PI * 2;
  const phase2 = rng.next() * Math.PI * 2;
  const out: number[] = [];
  for (let i = 0; i < WORMS_SAMPLES; i++) {
    const t = i / (WORMS_SAMPLES - 1);
    const edgeDrop = Math.pow(Math.abs(t - 0.5) * 2, 3) * 95;
    const h =
      265 +
      Math.sin(t * Math.PI * 3 + phase1) * 42 +
      Math.cos(t * Math.PI * 6 + phase2) * 22 +
      edgeDrop;
    out.push(Number(Math.max(120, Math.min(WORMS_WATER_Y - 10, h)).toFixed(1)));
  }
  return out;
}

function carveCrater(terrainY: readonly number[], cx: number, cy: number, radius: number): number[] {
  return terrainY.map((gy, idx) => {
    const x = idx * 10 + 5;
    const dx = x - cx;
    if (Math.abs(dx) >= radius) return gy;
    const craterBottom = cy + Math.sqrt(Math.max(0, radius * radius - dx * dx));
    return Math.max(gy, Math.min(WORMS_H, Number(craterBottom.toFixed(1))));
  });
}

function advanceWormsTurn(
  state: WormsState,
  worms: readonly WormUnit[],
  terrainY: number[],
  damageDealt: Record<string, number>,
  lastPath: Array<{ x: number; y: number }>,
  lastCrater: { x: number; y: number; r: number } | null,
  msg: string,
  rng: Rng
): WormsState {
  // Drop worms onto updated terrain & eliminate drowned worms
  let nextWorms = worms.map((w) => {
    if (w.hp <= 0) return w;
    const gy = sampleTerrainY(terrainY, w.x);
    if (gy >= WORMS_WATER_Y) {
      return { ...w, y: WORMS_WATER_Y, hp: 0 };
    }
    return { ...w, y: gy };
  });

  const alive = nextWorms.filter((w) => w.hp > 0);
  if (alive.length <= 1) {
    return {
      ...state,
      terrainY,
      worms: nextWorms,
      damageDealt,
      lastPath,
      lastCrater,
      lastMessage: msg,
      winnerId: alive[0]?.playerId ?? null,
      done: true,
    };
  }

  let nextTurn = (state.turnIndex + 1) % state.players.length;
  for (let i = 0; i < state.players.length; i++) {
    const w = nextWorms.find((u) => u.playerId === state.players[nextTurn]!);
    if (w && w.hp > 0) break;
    nextTurn = (nextTurn + 1) % state.players.length;
  }

  const nextRound = nextTurn <= state.turnIndex ? state.round + 1 : state.round;
  // Sudden death water rise after round 18 guarantees brisk finish
  if (nextRound > 24) {
    const topHp = Math.max(...alive.map((w) => w.hp));
    const winners = alive.filter((w) => w.hp === topHp);
    return {
      ...state,
      round: 24,
      terrainY,
      worms: nextWorms,
      damageDealt,
      lastPath,
      lastCrater,
      lastMessage: msg + ' (Sudden Death ended)',
      winnerId: winners.length === 1 ? winners[0]!.playerId : null,
      done: true,
    };
  }

  // Wind shifts deterministically
  const wind = Number(((rng.next() * 2 - 1) * 40).toFixed(1));
  return {
    ...state,
    turnIndex: nextTurn,
    round: nextRound,
    wind,
    terrainY,
    worms: nextWorms,
    damageDealt,
    lastPath,
    lastCrater,
    lastMessage: msg,
  };
}

export const wormsGame: Game<WormsState, WormsMove, Record<string, unknown>> = {
  setup(players, _s, rng) {
    const terrainY = generateTerrain(rng);
    const worms: WormUnit[] = players.map((playerId, idx) => {
      const x = Math.round(90 + ((WORMS_W - 180) * (idx + 0.5)) / players.length);
      return {
        playerId,
        x,
        y: sampleTerrainY(terrainY, x),
        hp: 100,
        color: WORM_COLORS[idx % WORM_COLORS.length]!,
      };
    });
    const damageDealt: Record<string, number> = {};
    for (const p of players) damageDealt[p] = 0;
    return {
      players: [...players],
      turnIndex: 0,
      round: 1,
      wind: Number(((rng.next() * 2 - 1) * 32).toFixed(1)),
      terrainY,
      worms,
      damageDealt,
      lastPath: [],
      lastCrater: null,
      lastMessage: 'Turn 1: Aim across the island!',
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Skirmish ended';
    if (!state.players.includes(player)) return 'Not in Worms match';
    if (move.type === 'forfeit') return null;
    if (state.players[state.turnIndex] !== player) return 'Not your worm turn';
    if (move.type !== 'fire') return 'Invalid Worms move';
    if (!['bazooka', 'grenade', 'shotgun'].includes(move.weapon)) return 'Unknown weapon';
    if (!Number.isFinite(move.angleDeg) || !Number.isFinite(move.power)) return 'Invalid aim or power';
    return null;
  },

  apply(state, player, move, rng) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const nextWorms = state.worms.map((w) => (w.playerId === player ? { ...w, hp: 0 } : w));
      const alive = nextWorms.filter((w) => w.hp > 0);
      return {
        ...state,
        worms: nextWorms,
        done: alive.length <= 1,
        winnerId: alive.length === 1 ? alive[0]!.playerId : null,
        lastMessage: 'Worm surrendered!',
      };
    }

    const moveStep = Math.max(-45, Math.min(45, move.moveDx ?? 0));
    const movedWorms = state.worms.map((w) => {
      if (w.playerId !== player) return w;
      const nx = Math.max(30, Math.min(WORMS_W - 30, w.x + moveStep));
      return { ...w, x: nx, y: sampleTerrainY(state.terrainY, nx) };
    });

    const shooter = movedWorms.find((w) => w.playerId === player)!;
    const rad = (move.angleDeg * Math.PI) / 180;
    const power = Math.max(0.25, Math.min(1, move.power));
    const path: Array<{ x: number; y: number }> = [{ x: shooter.x, y: shooter.y - 12 }];

    let impact: { x: number; y: number } | null = null;
    const blastRadius = move.weapon === 'shotgun' ? 28 : 48;
    const maxDamage = move.weapon === 'shotgun' ? 32 : 48;

    if (move.weapon === 'shotgun') {
      const speed = 720;
      let px = shooter.x + Math.cos(rad) * 14;
      let py = shooter.y - 12 + Math.sin(rad) * 14;
      for (let step = 0; step < 30; step++) {
        px += (Math.cos(rad) * speed) / 60;
        py += (Math.sin(rad) * speed) / 60;
        path.push({ x: Number(px.toFixed(1)), y: Number(py.toFixed(1)) });
        const hitWorm = movedWorms.find((w) => w.playerId !== player && w.hp > 0 && Math.hypot(px - w.x, py - (w.y - 8)) <= 16);
        if (hitWorm || px < 0 || px > WORMS_W || py >= sampleTerrainY(state.terrainY, px) || py >= WORMS_WATER_Y) {
          impact = { x: Math.max(0, Math.min(WORMS_W, px)), y: Math.max(0, Math.min(WORMS_WATER_Y, py)) };
          break;
        }
      }
    } else {
      const speed = 260 + power * 430;
      let px = shooter.x + Math.cos(rad) * 14;
      let py = shooter.y - 12 + Math.sin(rad) * 14;
      let vx = Math.cos(rad) * speed;
      let vy = Math.sin(rad) * speed;
      const g = 420;
      const windAccel = move.weapon === 'bazooka' ? state.wind : 0;
      const dt = 0.04;
      let bounces = move.weapon === 'grenade' ? 1 : 0;

      for (let step = 0; step < 120; step++) {
        vx += windAccel * dt;
        vy += g * dt;
        px += vx * dt;
        py += vy * dt;
        if (step % 2 === 0) path.push({ x: Number(px.toFixed(1)), y: Number(py.toFixed(1)) });

        const hitEnemy = movedWorms.find(
          (w) => (step > 4 || w.playerId !== player) && w.hp > 0 && Math.hypot(px - w.x, py - (w.y - 8)) <= 16
        );
        if (hitEnemy) {
          impact = { x: px, y: py };
          break;
        }
        if (px < 0 || px > WORMS_W || py >= WORMS_WATER_Y) {
          if (py < WORMS_WATER_Y) impact = { x: Math.max(0, Math.min(WORMS_W, px)), y: py };
          break;
        }
        const gy = sampleTerrainY(state.terrainY, px);
        if (py >= gy) {
          if (bounces > 0) {
            py = gy - 2;
            vy = -Math.abs(vy) * 0.55;
            vx *= 0.72;
            bounces--;
          } else {
            impact = { x: px, y: gy };
            break;
          }
        }
      }
    }

    let nextTerrain = [...state.terrainY];
    const nextDamageDealt = { ...state.damageDealt };
    let updatedWorms = movedWorms;
    let totalHit = 0;

    if (impact) {
      nextTerrain = carveCrater(nextTerrain, impact.x, impact.y, blastRadius * 0.72);
      updatedWorms = movedWorms.map((w) => {
        if (w.hp <= 0) return w;
        const dist = Math.hypot(w.x - impact!.x, (w.y - 8) - impact!.y);
        if (dist > blastRadius) return w;
        const dmg = Math.max(4, Math.round(maxDamage * (1 - dist / (blastRadius + 6))));
        if (w.playerId !== player) {
          nextDamageDealt[player] = (nextDamageDealt[player] ?? 0) + Math.min(w.hp, dmg);
          totalHit += dmg;
        }
        const pushX = w.x >= impact!.x ? 12 : -12;
        return {
          ...w,
          x: Math.max(20, Math.min(WORMS_W - 20, w.x + pushX)),
          hp: Math.max(0, w.hp - dmg),
        };
      });
    }

    const msg = impact
      ? totalHit > 0
        ? `${move.weapon} direct blast! (${totalHit} dmg)`
        : `${move.weapon} carved a crater!`
      : 'Shot splashed out of bounds!';

    return advanceWormsTurn(
      state,
      updatedWorms,
      nextTerrain,
      nextDamageDealt,
      path,
      impact ? { x: impact.x, y: impact.y, r: blastRadius * 0.72 } : null,
      msg,
      rng
    );
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const shooterId = state.players[state.turnIndex]!;
    const shooter = state.worms.find((w) => w.playerId === shooterId)!;
    const target = state.worms.find((w) => w.playerId !== shooterId && w.hp > 0);
    const angleDeg = target && target.x >= shooter.x ? -45 : -135;
    return wormsGame.apply(
      state,
      shooterId,
      { type: 'fire', weapon: 'bazooka', angleDeg, power: 0.72 },
      rng
    );
  },

  view(state) {
    return state;
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const w of state.worms) {
      scores[w.playerId] = w.hp + (state.damageDealt[w.playerId] ?? 0);
    }
    return buildScoreResult(
      state.players,
      scores,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

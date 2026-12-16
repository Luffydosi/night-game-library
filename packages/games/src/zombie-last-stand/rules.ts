import type { Game, GameResult, LiveInputFrame, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const ZLS_W = 800;
export const ZLS_H = 500;
export const ZLS_MAX_WAVES = 10;

export type ZombieKind = 'walker' | 'runner' | 'brute';
export type ZombieUpgrade = 'heal' | 'fast-reload' | 'spread';

export interface ZlsSurvivor {
  readonly playerId: string;
  readonly x: number;
  readonly y: number;
  readonly hp: number;
  readonly ammo: number;
  readonly reloadTicks: number;
  readonly fireCooldown: number;
  readonly hurtCooldown: number;
  readonly downed: boolean;
  readonly downedTimerTicks: number;
  readonly reviveProgressTicks: number;
  readonly dead: boolean;
  readonly kills: number;
  readonly spreadWave: boolean;
  readonly fastReloadWave: boolean;
  readonly color: string;
}

export interface ZlsZombie {
  readonly id: number;
  readonly kind: ZombieKind;
  readonly x: number;
  readonly y: number;
  readonly hp: number;
  readonly speed: number;
  readonly damage: number;
}

export interface ZlsBullet {
  readonly id: number;
  readonly ownerId: string;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly ttl: number;
}

export interface ZlsInput {
  readonly dx: number;
  readonly dy: number;
  readonly aimX?: number | null;
  readonly aimY?: number | null;
  readonly fire: boolean;
  readonly ability: boolean;
}

export interface ZombieLastStandState {
  readonly players: string[];
  readonly wave: number;
  readonly betweenWaveTicks: number;
  readonly pendingSpawn: ZombieKind[];
  readonly dmgMult: number;
  readonly reviveWindowTicks: number;
  readonly survivors: readonly ZlsSurvivor[];
  readonly zombies: readonly ZlsZombie[];
  readonly bullets: readonly ZlsBullet[];
  readonly inputs: Record<string, ZlsInput>;
  readonly nextId: number;
  readonly tickCount: number;
  readonly coopWin: boolean;
  readonly done: boolean;
}

export type ZombieLastStandMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'upgrade'; choice: ZombieUpgrade }
  | { type: 'forfeit' };

const SURV_COLORS = ['#ef4444', '#14b8a6', '#f59e0b', '#a855f7', '#3b82f6'] as const;

function buildWaveQueue(wave: number, playerCount: number): ZombieKind[] {
  const count = Math.ceil((6 + 3 * wave) * (playerCount / 2));
  const queue: ZombieKind[] = [];
  for (let i = 0; i < count; i++) {
    if (wave >= 5 && i % 6 === 5) queue.push('brute');
    else if (wave >= 3 && i % 3 === 2) queue.push('runner');
    else queue.push('walker');
  }
  return queue;
}

function spawnZombieFromEdge(id: number, kind: ZombieKind, dmgMult: number, rng: Rng): ZlsZombie {
  const edge = rng.int(4);
  let x = 0;
  let y = 0;
  if (edge === 0) {
    x = rng.int(ZLS_W);
    y = 12;
  } else if (edge === 1) {
    x = rng.int(ZLS_W);
    y = ZLS_H - 12;
  } else if (edge === 2) {
    x = 12;
    y = rng.int(ZLS_H);
  } else {
    x = ZLS_W - 12;
    y = rng.int(ZLS_H);
  }
  const hp = kind === 'brute' ? 8 : kind === 'walker' ? 2 : 1;
  const speed = kind === 'runner' ? 115 : kind === 'brute' ? 46 : 72;
  const baseDmg = kind === 'brute' ? 25 : 10;
  return { id, kind, x, y, hp, speed, damage: Math.round(baseDmg * dmgMult) };
}

export const zombieLastStandGame: Game<ZombieLastStandState, ZombieLastStandMove, { difficulty?: string }> = {
  setup(players, settings) {
    const dmgMult = settings?.difficulty === 'easy' ? 0.75 : settings?.difficulty === 'hard' ? 1.5 : 1;
    const reviveWindowTicks = settings?.difficulty === 'hard' ? 200 : 400; // 10s on Hard, 20s otherwise
    const survivors: ZlsSurvivor[] = players.map((playerId, idx) => ({
      playerId,
      x: ZLS_W / 2 + (idx - (players.length - 1) / 2) * 44,
      y: ZLS_H / 2,
      hp: 100,
      ammo: 12,
      reloadTicks: 0,
      fireCooldown: 0,
      hurtCooldown: 0,
      downed: false,
      downedTimerTicks: 0,
      reviveProgressTicks: 0,
      dead: false,
      kills: 0,
      spreadWave: false,
      fastReloadWave: false,
      color: SURV_COLORS[idx % SURV_COLORS.length]!,
    }));
    const inputs: Record<string, ZlsInput> = {};
    for (const p of players) inputs[p] = { dx: 0, dy: 0, aimX: null, aimY: null, fire: false, ability: false };
    return {
      players: [...players],
      wave: 1,
      betweenWaveTicks: 0,
      pendingSpawn: buildWaveQueue(1, players.length),
      dmgMult,
      reviveWindowTicks,
      survivors,
      zombies: [],
      bullets: [],
      inputs,
      nextId: 1,
      tickCount: 0,
      coopWin: false,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Survival finished';
    if (!state.players.includes(player)) return 'Not seated in Zombie Last Stand';
    if (move.type === 'forfeit' || move.type === 'upgrade') return null;
    if (move.type !== 'input' || !move.frame || typeof move.frame.input !== 'object') return 'Invalid input';
    return null;
  },

  apply(state, player, move) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      return {
        ...state,
        survivors: state.survivors.map((s) => ({ ...s, hp: 0, dead: true })),
        coopWin: false,
        done: true,
      };
    }
    if (move.type === 'upgrade') {
      const survivors = state.survivors.map((s) => {
        if (s.playerId !== player || s.dead) return s;
        if (move.choice === 'heal') return { ...s, hp: Math.min(100, s.hp + 40) };
        if (move.choice === 'fast-reload') return { ...s, fastReloadWave: true };
        return { ...s, spreadWave: true };
      });
      return { ...state, survivors };
    }
    const raw = move.frame.input;
    return {
      ...state,
      inputs: {
        ...state.inputs,
        [player]: {
          dx: Number.isFinite(raw.dx) ? Math.max(-1, Math.min(1, raw.dx)) : 0,
          dy: Number.isFinite(raw.dy) ? Math.max(-1, Math.min(1, raw.dy)) : 0,
          aimX: typeof raw.aimX === 'number' && Number.isFinite(raw.aimX) ? Math.max(0, Math.min(1, raw.aimX)) : null,
          aimY: typeof raw.aimY === 'number' && Number.isFinite(raw.aimY) ? Math.max(0, Math.min(1, raw.aimY)) : null,
          fire: Boolean(raw.fire),
          ability: Boolean(raw.ability),
        },
      },
    };
  },

  tick(state, dtMs, rng) {
    if (state.done) return state;
    const dt = Math.min(0.1, Math.max(0.01, dtMs / 1000));
    const nextTick = state.tickCount + 1;
    let nextId = state.nextId;
    let wave = state.wave;
    let betweenWaveTicks = state.betweenWaveTicks;
    let pendingSpawn = [...state.pendingSpawn];
    let zombies = state.zombies.map((z) => ({ ...z }));
    const bullets = state.bullets.map((b) => ({ ...b }));

    if (betweenWaveTicks > 0) {
      betweenWaveTicks--;
      if (betweenWaveTicks === 0) {
        wave++;
        pendingSpawn = buildWaveQueue(wave, state.players.length);
      }
    } else if (pendingSpawn.length > 0 && nextTick % 8 === 0 && zombies.length < 18) {
      const nextKind = pendingSpawn.shift()!;
      zombies.push(spawnZombieFromEdge(nextId++, nextKind, state.dmgMult, rng));
    }

    // Move survivors & handle shooting + reloading + revive
    let survivors = state.survivors.map((s) => {
      if (s.dead) return s;
      if (s.downed) {
        const dticks = s.downedTimerTicks - 1;
        return {
          ...s,
          downedTimerTicks: dticks,
          dead: dticks <= 0,
        };
      }
      const inp = state.inputs[s.playerId]!;
      const spd = 165;
      const nx = Math.max(18, Math.min(ZLS_W - 18, s.x + inp.dx * spd * dt));
      const ny = Math.max(18, Math.min(ZLS_H - 18, s.y + inp.dy * spd * dt));
      let ammo = s.ammo;
      let reloadTicks = Math.max(0, s.reloadTicks - 1);
      if (s.reloadTicks > 0 && reloadTicks === 0) ammo = 12;

      const fireCooldown = Math.max(0, s.fireCooldown - 1);
      const hurtCooldown = Math.max(0, s.hurtCooldown - 1);

      let nextCooldown = fireCooldown;
      if (inp.fire && reloadTicks === 0 && fireCooldown === 0 && ammo > 0) {
        let aimAngle = 0;
        if (inp.aimX !== null && inp.aimX !== undefined && inp.aimY !== null && inp.aimY !== undefined) {
          aimAngle = Math.atan2(inp.aimY * ZLS_H - ny, inp.aimX * ZLS_W - nx);
        } else if (zombies.length > 0) {
          let bestZ = zombies[0]!;
          let bestD = Infinity;
          for (const z of zombies) {
            const d = Math.hypot(z.x - nx, z.y - ny);
            if (d < bestD) {
              bestD = d;
              bestZ = z;
            }
          }
          aimAngle = Math.atan2(bestZ.y - ny, bestZ.x - nx);
        }
        const angles = s.spreadWave ? [aimAngle - 0.16, aimAngle, aimAngle + 0.16] : [aimAngle];
        for (const a of angles) {
          bullets.push({
            id: nextId++,
            ownerId: s.playerId,
            x: nx + Math.cos(a) * 14,
            y: ny + Math.sin(a) * 14,
            vx: Math.cos(a) * 520,
            vy: Math.sin(a) * 520,
            ttl: 30,
          });
        }
        ammo--;
        nextCooldown = 4;
        if (ammo === 0) reloadTicks = s.fastReloadWave ? 20 : 40;
      }

      if (inp.ability && betweenWaveTicks > 0) {
        // Quick wave heal pulse via ability button
        return { ...s, x: nx, y: ny, hp: Math.min(100, s.hp + 40), ammo, reloadTicks, fireCooldown: nextCooldown, hurtCooldown };
      }

      return { ...s, x: nx, y: ny, ammo, reloadTicks, fireCooldown: nextCooldown, hurtCooldown };
    });

    // Teammate revive proximity check (3s = 60 ticks beside downed player)
    survivors = survivors.map((s) => {
      if (!s.downed || s.dead) return s;
      const helperNearby = survivors.some(
        (other) => other.playerId !== s.playerId && !other.downed && !other.dead && Math.hypot(other.x - s.x, other.y - s.y) <= 38
      );
      if (!helperNearby) return s;
      const prog = s.reviveProgressTicks + 1;
      if (prog >= 60) {
        return { ...s, hp: 50, downed: false, downedTimerTicks: 0, reviveProgressTicks: 0 };
      }
      return { ...s, reviveProgressTicks: prog };
    });

    // Advance bullets vs zombies
    const killCredit: Record<string, number> = {};
    for (const p of state.players) killCredit[p] = 0;

    const liveBullets: ZlsBullet[] = [];
    for (const b of bullets) {
      const ttl = b.ttl - 1;
      if (ttl <= 0) continue;
      const bx = b.x + b.vx * dt;
      const by = b.y + b.vy * dt;
      if (bx < 0 || bx > ZLS_W || by < 0 || by > ZLS_H) continue;
      const hitZ = zombies.find((z) => z.hp > 0 && Math.hypot(bx - z.x, by - z.y) <= 18);
      if (hitZ) {
        hitZ.hp -= 1;
        if (hitZ.hp <= 0) killCredit[b.ownerId] = (killCredit[b.ownerId] ?? 0) + 1;
        continue;
      }
      liveBullets.push({ ...b, x: bx, y: by, ttl });
    }
    zombies = zombies.filter((z) => z.hp > 0);

    // Move zombies toward nearest upright survivor & apply touch damage
    const activeTargets = survivors.filter((s) => !s.downed && !s.dead);
    for (const z of zombies) {
      if (activeTargets.length === 0) break;
      let nearest = activeTargets[0]!;
      let bestD = Infinity;
      for (const t of activeTargets) {
        const d = Math.hypot(t.x - z.x, t.y - z.y);
        if (d < bestD) {
          bestD = d;
          nearest = t;
        }
      }
      if (bestD > 1) {
        z.x += ((nearest.x - z.x) / bestD) * z.speed * dt;
        z.y += ((nearest.y - z.y) / bestD) * z.speed * dt;
      }
      if (bestD <= 22 && nearest.hurtCooldown === 0) {
        const idx = survivors.findIndex((s) => s.playerId === nearest.playerId);
        const target = survivors[idx]!;
        const nextHp = Math.max(0, target.hp - z.damage);
        const becomesDown = nextHp === 0;
        survivors[idx] = {
          ...target,
          hp: nextHp,
          hurtCooldown: 20, // Max 1 hit per second
          downed: becomesDown,
          downedTimerTicks: becomesDown ? state.reviveWindowTicks : 0,
        };
      }
    }

    survivors = survivors.map((s) => ({
      ...s,
      kills: s.kills + (killCredit[s.playerId] ?? 0),
      ...(betweenWaveTicks === 0 && pendingSpawn.length === 0 && zombies.length === 0
        ? { spreadWave: false, fastReloadWave: false }
        : {}),
    }));

    // Wave clear check
    if (betweenWaveTicks === 0 && pendingSpawn.length === 0 && zombies.length === 0) {
      if (wave >= ZLS_MAX_WAVES) {
        return {
          ...state,
          survivors,
          zombies: [],
          bullets: liveBullets,
          nextId,
          tickCount: nextTick,
          coopWin: true,
          done: true,
        };
      }
      betweenWaveTicks = 40;
    }

    const anyoneUpOrRevivable = survivors.some((s) => !s.downed && !s.dead);
    const done = !anyoneUpOrRevivable;

    return {
      ...state,
      wave,
      betweenWaveTicks,
      pendingSpawn,
      survivors,
      zombies,
      bullets: liveBullets,
      nextId,
      tickCount: nextTick,
      coopWin: false,
      done,
    };
  },

  view(state) {
    return state;
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const s of state.survivors) scores[s.playerId] = s.kills * 10 + (state.coopWin ? 100 : 0);
    return {
      ...buildScoreResult(state.players, scores),
      coopWin: state.coopWin,
    };
  },
};

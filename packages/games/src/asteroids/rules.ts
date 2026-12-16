import type { Game, GameResult, LiveInputFrame, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const AST_W = 800;
export const AST_H = 500;

export interface AsteroidsShip {
  readonly playerId: string;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly angle: number;
  readonly lives: number;
  readonly score: number;
  readonly cooldown: number;
  readonly invulnTicks: number;
  readonly color: string;
}

export interface RockBody {
  readonly id: number;
  readonly size: 3 | 2 | 1; // Large=30, Med=20, Small=11
  readonly radius: number;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
}

export interface SpaceShot {
  readonly id: number;
  readonly ownerId: string;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly ttl: number;
}

export interface AsteroidsInput {
  readonly dx: number;
  readonly dy: number;
  readonly fire: boolean;
  readonly ability: boolean;
}

export interface AsteroidsState {
  readonly players: string[];
  readonly ships: readonly AsteroidsShip[];
  readonly rocks: readonly RockBody[];
  readonly shots: readonly SpaceShot[];
  readonly inputs: Record<string, AsteroidsInput>;
  readonly prevFire: Record<string, boolean>;
  readonly prevWarp: Record<string, boolean>;
  readonly nextId: number;
  readonly tickCount: number;
  readonly winnerId: string | null;
  readonly done: boolean;
}

export type AsteroidsMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'forfeit' };

const SHIP_COLORS = ['#ef4444', '#14b8a6', '#f59e0b', '#a855f7', '#3b82f6'] as const;

function wrap(val: number, max: number): number {
  return ((val % max) + max) % max;
}

function spawnRocks(count: number, startId: number, rng: Rng): { rocks: RockBody[]; nextId: number } {
  let nextId = startId;
  const rocks: RockBody[] = [];
  for (let i = 0; i < count; i++) {
    const edge = rng.int(2);
    const x = edge === 0 ? rng.int(160) : AST_W - rng.int(160);
    const y = rng.int(AST_H);
    const a = rng.next() * Math.PI * 2;
    const spd = 65 + rng.next() * 55;
    rocks.push({
      id: nextId++,
      size: 3,
      radius: 30,
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
    });
  }
  return { rocks, nextId };
}

export const asteroidsGame: Game<AsteroidsState, AsteroidsMove, Record<string, unknown>> = {
  setup(players, _s, rng) {
    const ships: AsteroidsShip[] = players.map((playerId, idx) => {
      const a = (idx * Math.PI * 2) / players.length;
      return {
        playerId,
        x: AST_W / 2 + Math.cos(a) * 140,
        y: AST_H / 2 + Math.sin(a) * 110,
        vx: 0,
        vy: 0,
        angle: a + Math.PI,
        lives: 3,
        score: 0,
        cooldown: 0,
        invulnTicks: 20,
        color: SHIP_COLORS[idx % SHIP_COLORS.length]!,
      };
    });
    const { rocks, nextId } = spawnRocks(6, 1, rng);
    const inputs: Record<string, AsteroidsInput> = {};
    const prevFire: Record<string, boolean> = {};
    const prevWarp: Record<string, boolean> = {};
    for (const p of players) {
      inputs[p] = { dx: 0, dy: 0, fire: false, ability: false };
      prevFire[p] = false;
      prevWarp[p] = false;
    }
    return {
      players: [...players],
      ships,
      rocks,
      shots: [],
      inputs,
      prevFire,
      prevWarp,
      nextId,
      tickCount: 0,
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match already ended';
    if (!state.players.includes(player)) return 'Not seated in Asteroids';
    if (move.type === 'forfeit') return null;
    if (move.type !== 'input' || !move.frame || typeof move.frame.input !== 'object') return 'Invalid input';
    return null;
  },

  apply(state, player, move) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const ships = state.ships.map((s) => (s.playerId === player ? { ...s, lives: 0 } : s));
      const alive = ships.filter((s) => s.lives > 0);
      return {
        ...state,
        ships,
        done: alive.length <= 1,
        winnerId: alive[0]?.playerId ?? state.players.find((p) => p !== player) ?? null,
      };
    }
    const raw = move.frame.input;
    return {
      ...state,
      inputs: {
        ...state.inputs,
        [player]: {
          dx: Number.isFinite(raw.dx) ? Math.max(-1, Math.min(1, raw.dx)) : 0,
          dy: Number.isFinite(raw.dy) ? Math.max(-1, Math.min(1, raw.dy)) : 0,
          fire: Boolean(raw.fire),
          ability: Boolean(raw.ability),
        },
      },
    };
  },

  tick(state, dtMs, rng) {
    if (state.done) return state;
    const dt = Math.min(0.1, Math.max(0.01, dtMs / 1000));
    let nextId = state.nextId;
    const shots = state.shots.map((s) => ({ ...s }));
    const prevFire = { ...state.prevFire };
    const prevWarp = { ...state.prevWarp };

    const ships = state.ships.map((s) => {
      if (s.lives <= 0) return s;
      const inp = state.inputs[s.playerId]!;
      const angle = s.angle + inp.dx * 3.8 * dt;
      let vx = s.vx * Math.max(0, 1 - 0.5 * dt);
      let vy = s.vy * Math.max(0, 1 - 0.5 * dt);
      if (inp.dy < -0.2) {
        vx += Math.cos(angle) * 260 * dt;
        vy += Math.sin(angle) * 260 * dt;
      }
      let x = wrap(s.x + vx * dt, AST_W);
      let y = wrap(s.y + vy * dt, AST_H);
      let invulnTicks = Math.max(0, s.invulnTicks - 1);

      if (inp.ability && !prevWarp[s.playerId]) {
        x = rng.int(AST_W);
        y = rng.int(AST_H);
        invulnTicks = 10;
      }
      prevWarp[s.playerId] = inp.ability;

      let cooldown = Math.max(0, s.cooldown - 1);
      const ownedShots = shots.filter((sh) => sh.ownerId === s.playerId).length;
      if (inp.fire && (!prevFire[s.playerId] || cooldown === 0) && cooldown === 0 && ownedShots < 4) {
        shots.push({
          id: nextId++,
          ownerId: s.playerId,
          x: wrap(x + Math.cos(angle) * 18, AST_W),
          y: wrap(y + Math.sin(angle) * 18, AST_H),
          vx: Math.cos(angle) * 440 + vx * 0.3,
          vy: Math.sin(angle) * 440 + vy * 0.3,
          ttl: 28,
        });
        cooldown = 6;
      }
      prevFire[s.playerId] = inp.fire;

      return { ...s, x, y, vx, vy, angle, cooldown, invulnTicks };
    });

    // Advance rocks & shots
    let rocks = state.rocks.map((r) => ({
      ...r,
      x: wrap(r.x + r.vx * dt, AST_W),
      y: wrap(r.y + r.vy * dt, AST_H),
    }));

    const scoreBonus: Record<string, number> = {};
    for (const p of state.players) scoreBonus[p] = 0;

    const remainingShots: SpaceShot[] = [];
    for (const sh of shots) {
      const ttl = sh.ttl - 1;
      if (ttl <= 0) continue;
      const nx = wrap(sh.x + sh.vx * dt, AST_W);
      const ny = wrap(sh.y + sh.vy * dt, AST_H);

      const hitRockIdx = rocks.findIndex((r) => Math.hypot(nx - r.x, ny - r.y) <= r.radius + 4);
      if (hitRockIdx >= 0) {
        const rock = rocks[hitRockIdx]!;
        rocks.splice(hitRockIdx, 1);
        const pts = rock.size === 3 ? 20 : rock.size === 2 ? 50 : 100;
        scoreBonus[sh.ownerId] = (scoreBonus[sh.ownerId] ?? 0) + pts;
        if (rock.size > 1) {
          const nextSize = (rock.size - 1) as 2 | 1;
          const nextRadius = nextSize === 2 ? 20 : 11;
          for (const sign of [-1, 1]) {
            const a = rng.next() * Math.PI * 2;
            const spd = 95 + rng.next() * 65;
            rocks.push({
              id: nextId++,
              size: nextSize,
              radius: nextRadius,
              x: rock.x + sign * 8,
              y: rock.y,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd,
            });
          }
        }
        continue;
      }
      remainingShots.push({ ...sh, x: nx, y: ny, ttl });
    }

    if (rocks.length === 0) {
      const wave = spawnRocks(6, nextId, rng);
      rocks = wave.rocks;
      nextId = wave.nextId;
    }

    const updatedShips = ships.map((s) => {
      let lives = s.lives;
      let invulnTicks = s.invulnTicks;
      if (lives > 0 && invulnTicks === 0) {
        const hitRock = rocks.some((r) => Math.hypot(s.x - r.x, s.y - r.y) <= r.radius + 12);
        const hitShot = remainingShots.some((sh) => sh.ownerId !== s.playerId && Math.hypot(s.x - sh.x, s.y - sh.y) <= 14);
        if (hitRock || hitShot) {
          lives = Math.max(0, lives - 1);
          invulnTicks = 25;
        }
      }
      return {
        ...s,
        lives,
        invulnTicks,
        score: s.score + (scoreBonus[s.playerId] ?? 0),
      };
    });

    const alive = updatedShips.filter((s) => s.lives > 0);
    const done = alive.length <= 1 || state.tickCount + 1 >= 1800;
    let winnerId: string | null = null;
    if (done) {
      if (alive.length === 1) winnerId = alive[0]!.playerId;
      else {
        const best = Math.max(...updatedShips.map((s) => s.score));
        winnerId = updatedShips.find((s) => s.score === best)?.playerId ?? null;
      }
    }

    return {
      ...state,
      ships: updatedShips,
      rocks,
      shots: remainingShots,
      prevFire,
      prevWarp,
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
    for (const s of state.ships) scores[s.playerId] = s.score + s.lives * 100;
    return buildScoreResult(
      state.players,
      scores,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

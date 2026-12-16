import type { Game, GameResult, LiveInputFrame, PhysicsWall, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const TT_WIDTH = 800;
export const TT_HEIGHT = 500;
export const TT_COLS = 8;
export const TT_ROWS = 5;
export const TT_CELL = 100;
export const TT_TANK_R = 16;
export const TT_BULLET_R = 5;
export const TT_MAX_BULLETS = 4;
export const TT_TARGET_ROUNDS = 3;

export type TankWeaponKind = 'normal' | 'laser' | 'gatling' | 'mine' | 'missile' | 'frag';

export interface TankPickup {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly kind: Exclude<TankWeaponKind, 'normal'>;
}

export interface TankMine {
  readonly id: number;
  readonly ownerId: string;
  readonly x: number;
  readonly y: number;
  readonly armTicks: number;
}

export interface TankEntity {
  readonly playerId: string;
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly alive: boolean;
  readonly cooldownTicks: number;
  readonly color: string;
  readonly weapon?: TankWeaponKind;
  readonly weaponAmmo?: number;
}

export interface TankBullet {
  readonly id: number;
  readonly ownerId: string;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly ttlTicks: number;
  readonly graceTicks: number;
  readonly kind?: 'normal' | 'laser' | 'gatling' | 'missile' | 'frag' | 'shrapnel';
}

export interface TankInputState {
  readonly dx: number;
  readonly dy: number;
  readonly aimX?: number | null;
  readonly aimY?: number | null;
  readonly fire: boolean;
}

export interface TankTroubleState {
  readonly players: string[];
  readonly round: number;
  readonly targetRounds: number;
  readonly walls: readonly PhysicsWall[];
  readonly tanks: readonly TankEntity[];
  readonly bullets: readonly TankBullet[];
  readonly pickups: readonly TankPickup[];
  readonly mines: readonly TankMine[];
  readonly inputs: Record<string, TankInputState>;
  readonly prevFire: Record<string, boolean>;
  readonly roundWins: Record<string, number>;
  readonly nextBulletId: number;
  readonly roundPauseTicks: number;
  readonly tickCount: number;
  readonly winnerId: string | null;
  readonly done: boolean;
}

export type TankTroubleMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'forfeit' };

const TANK_COLORS = ['#ef4444', '#14b8a6', '#f59e0b', '#a855f7', '#3b82f6'] as const;

function buildMazeWalls(rng: Rng): PhysicsWall[] {
  const walls: PhysicsWall[] = [
    { id: 'b-top', x1: 0, y1: 0, x2: TT_WIDTH, y2: 0 },
    { id: 'b-bot', x1: 0, y1: TT_HEIGHT, x2: TT_WIDTH, y2: TT_HEIGHT },
    { id: 'b-left', x1: 0, y1: 0, x2: 0, y2: TT_HEIGHT },
    { id: 'b-right', x1: TT_WIDTH, y1: 0, x2: TT_WIDTH, y2: TT_HEIGHT },
  ];

  // Randomized DFS + braided openings so paths always stay connected with fun bank angles
  const visited: boolean[][] = Array.from({ length: TT_ROWS }, () => Array(TT_COLS).fill(false));
  const vWall: boolean[][] = Array.from({ length: TT_ROWS }, () => Array(TT_COLS - 1).fill(true));
  const hWall: boolean[][] = Array.from({ length: TT_ROWS - 1 }, () => Array(TT_COLS).fill(true));

  const stack: Array<[number, number]> = [[0, 0]];
  visited[0]![0] = true;
  while (stack.length > 0) {
    const [r, c] = stack[stack.length - 1]!;
    const neighbors: Array<{ nr: number; nc: number; dir: 'N' | 'S' | 'E' | 'W' }> = [];
    if (r > 0 && !visited[r - 1]![c]) neighbors.push({ nr: r - 1, nc: c, dir: 'N' });
    if (r + 1 < TT_ROWS && !visited[r + 1]![c]) neighbors.push({ nr: r + 1, nc: c, dir: 'S' });
    if (c > 0 && !visited[r]![c - 1]) neighbors.push({ nr: r, nc: c - 1, dir: 'W' });
    if (c + 1 < TT_COLS && !visited[r]![c + 1]) neighbors.push({ nr: r, nc: c + 1, dir: 'E' });

    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }
    const pick = rng.pick(neighbors);
    if (pick.dir === 'E') vWall[r]![c] = false;
    else if (pick.dir === 'W') vWall[r]![c - 1] = false;
    else if (pick.dir === 'S') hWall[r]![c] = false;
    else hWall[r - 1]![c] = false;
    visited[pick.nr]![pick.nc] = true;
    stack.push([pick.nr, pick.nc]);
  }

  // Open 30% extra walls to make combat fast and less cramped
  for (let r = 0; r < TT_ROWS; r++) {
    for (let c = 0; c < TT_COLS - 1; c++) {
      if (vWall[r]![c] && rng.next() < 0.35) vWall[r]![c] = false;
      if (vWall[r]![c]) {
        const x = (c + 1) * TT_CELL;
        walls.push({ id: `v-${r}-${c}`, x1: x, y1: r * TT_CELL, x2: x, y2: (r + 1) * TT_CELL });
      }
    }
  }
  for (let r = 0; r < TT_ROWS - 1; r++) {
    for (let c = 0; c < TT_COLS; c++) {
      if (hWall[r]![c] && rng.next() < 0.35) hWall[r]![c] = false;
      if (hWall[r]![c]) {
        const y = (r + 1) * TT_CELL;
        walls.push({ id: `h-${r}-${c}`, x1: c * TT_CELL, y1: y, x2: (c + 1) * TT_CELL, y2: y });
      }
    }
  }
  return walls;
}

const WEAPON_KINDS: readonly Exclude<TankWeaponKind, 'normal'>[] = [
  'laser',
  'gatling',
  'mine',
  'missile',
  'frag',
];

function spawnPickup(id: number, rng: Rng): TankPickup {
  const r = rng.int(TT_ROWS);
  const c = rng.int(TT_COLS);
  return {
    id,
    x: c * TT_CELL + TT_CELL / 2,
    y: r * TT_CELL + TT_CELL / 2,
    kind: WEAPON_KINDS[rng.int(WEAPON_KINDS.length)]!,
  };
}

function weaponAmmoFor(kind: TankWeaponKind): number {
  switch (kind) {
    case 'laser':
      return 2;
    case 'gatling':
      return 10;
    case 'mine':
      return 3;
    case 'missile':
      return 2;
    case 'frag':
      return 2;
    default:
      return 0;
  }
}

function spawnRoundTanks(players: readonly string[], rng: Rng): TankEntity[] {
  const cells: Array<[number, number]> = [];
  for (let r = 0; r < TT_ROWS; r++) {
    for (let c = 0; c < TT_COLS; c++) cells.push([r, c]);
  }
  const shuffled = rng.shuffle(cells);
  return players.map((playerId, idx) => {
    const [r, c] = shuffled[idx % shuffled.length]!;
    return {
      playerId,
      x: c * TT_CELL + TT_CELL / 2,
      y: r * TT_CELL + TT_CELL / 2,
      angle: rng.next() * Math.PI * 2,
      alive: true,
      cooldownTicks: 0,
      color: TANK_COLORS[idx % TANK_COLORS.length]!,
      weapon: 'normal',
      weaponAmmo: 0,
    };
  });
}

function resolveCircleVsWalls(x: number, y: number, radius: number, walls: readonly PhysicsWall[]): { x: number; y: number } {
  let px = x;
  let py = y;
  for (const w of walls) {
    const dx = w.x2 - w.x1;
    const dy = w.y2 - w.y1;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((px - w.x1) * dx + (py - w.y1) * dy) / lenSq));
    const cx = w.x1 + t * dx;
    const cy = w.y1 + t * dy;
    const ox = px - cx;
    const oy = py - cy;
    const dist = Math.hypot(ox, oy);
    if (dist < radius && dist > 1e-6) {
      const push = radius - dist;
      px += (ox / dist) * push;
      py += (oy / dist) * push;
    }
  }
  return {
    x: Math.max(radius, Math.min(TT_WIDTH - radius, px)),
    y: Math.max(radius, Math.min(TT_HEIGHT - radius, py)),
  };
}

export const tankTroubleGame: Game<TankTroubleState, TankTroubleMove, { difficulty?: string; targetRounds?: number }> = {
  setup(players, settings, rng) {
    const targetRounds =
      typeof settings?.targetRounds === 'number' && settings.targetRounds >= 1
        ? Math.min(7, Math.floor(settings.targetRounds))
        : settings?.difficulty === 'easy'
          ? 2
          : TT_TARGET_ROUNDS;
    const inputs: Record<string, TankInputState> = {};
    const prevFire: Record<string, boolean> = {};
    const roundWins: Record<string, number> = {};
    for (const p of players) {
      inputs[p] = { dx: 0, dy: 0, aimX: null, aimY: null, fire: false };
      prevFire[p] = false;
      roundWins[p] = 0;
    }
    return {
      players: [...players],
      round: 1,
      targetRounds,
      walls: buildMazeWalls(rng),
      tanks: spawnRoundTanks(players, rng),
      bullets: [],
      pickups: [spawnPickup(10, rng)],
      mines: [],
      inputs,
      prevFire,
      roundWins,
      nextBulletId: 20,
      roundPauseTicks: 4,
      tickCount: 0,
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match already ended';
    if (!state.players.includes(player)) return 'Not seated in Tank Trouble';
    if (move.type === 'forfeit') {
      const tk = state.tanks.find((t) => t.playerId === player);
      if (!tk?.alive) return 'Already eliminated';
      return null;
    }
    if (move.type !== 'input' || !move.frame || typeof move.frame.input !== 'object') {
      return 'Invalid live input';
    }
    return null;
  },

  apply(state, player, move) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const nextTanks = state.tanks.map((t) => (t.playerId === player ? { ...t, alive: false } : t));
      const alive = nextTanks.filter((t) => t.alive);
      if (alive.length <= 1) {
        const survId = alive[0]?.playerId ?? state.players.find((p) => p !== player) ?? state.players[0]!;
        return {
          ...state,
          tanks: nextTanks,
          roundWins: { ...state.roundWins, [survId]: state.targetRounds },
          winnerId: survId,
          done: true,
        };
      }
      return { ...state, tanks: nextTanks };
    }

    const raw = move.frame.input;
    const dx = Number.isFinite(raw.dx) ? Math.max(-1, Math.min(1, raw.dx)) : 0;
    const dy = Number.isFinite(raw.dy) ? Math.max(-1, Math.min(1, raw.dy)) : 0;
    const aimX = typeof raw.aimX === 'number' && Number.isFinite(raw.aimX) ? Math.max(0, Math.min(1, raw.aimX)) : null;
    const aimY = typeof raw.aimY === 'number' && Number.isFinite(raw.aimY) ? Math.max(0, Math.min(1, raw.aimY)) : null;
    const fire = Boolean(raw.fire);
    return {
      ...state,
      inputs: {
        ...state.inputs,
        [player]: { dx, dy, aimX, aimY, fire },
      },
    };
  },

  tick(state, dtMs, rng) {
    if (state.done) return state;
    const dt = Math.min(0.1, Math.max(0.01, dtMs / 1000));
    if (state.roundPauseTicks > 0) {
      return { ...state, roundPauseTicks: state.roundPauseTicks - 1, tickCount: state.tickCount + 1 };
    }

    const rotSpeed = 3.4;
    const driveSpeed = 165;
    let nextBulletId = state.nextBulletId;
    const bullets = state.bullets.map((b) => ({ ...b }));
    const prevFire = { ...state.prevFire };
    let pickups = [...(state.pickups ?? [])];
    if (pickups.length < 2 && state.tickCount % 120 === 0) {
      pickups.push(spawnPickup(nextBulletId++, rng));
    }
    const mines: TankMine[] = (state.mines ?? []).map((m) => ({
      ...m,
      armTicks: Math.max(0, m.armTicks - 1),
    }));
    const hitTankIds = new Set<string>();

    const nextTanks = state.tanks.map((t) => {
      if (!t.alive) return t;
      const inp = state.inputs[t.playerId];
      let angle = t.angle + (inp?.dx ?? 0) * rotSpeed * dt;
      let moveForward = -(inp?.dy ?? 0); // Up (dy=-1) -> +1 forward

      if (inp?.aimX !== null && inp?.aimX !== undefined && inp?.aimY !== null && inp?.aimY !== undefined) {
        const tx = inp.aimX * TT_WIDTH;
        const ty = inp.aimY * TT_HEIGHT;
        const dist = Math.hypot(tx - t.x, ty - t.y);
        if (dist > 14) {
          angle = Math.atan2(ty - t.y, tx - t.x);
          moveForward = 1;
        }
      }

      const movedX = t.x + Math.cos(angle) * moveForward * driveSpeed * dt;
      const movedY = t.y + Math.sin(angle) * moveForward * driveSpeed * dt;
      const resolved = resolveCircleVsWalls(movedX, movedY, TT_TANK_R, state.walls);
      let cooldownTicks = Math.max(0, t.cooldownTicks - 1);
      let weapon: TankWeaponKind = t.weapon ?? 'normal';
      let weaponAmmo = t.weaponAmmo ?? 0;

      // Collect pickup crate
      const picked = pickups.find((p) => Math.hypot(p.x - resolved.x, p.y - resolved.y) <= TT_TANK_R + 12);
      if (picked) {
        pickups = pickups.filter((p) => p.id !== picked.id);
        weapon = picked.kind;
        weaponAmmo = weaponAmmoFor(picked.kind);
      }

      const wantsFire = Boolean(inp?.fire);
      const ownedBullets = bullets.filter((b) => b.ownerId === t.playerId).length;
      if (wantsFire && (!prevFire[t.playerId] || weapon === 'gatling') && cooldownTicks === 0 && ownedBullets < (weapon === 'gatling' ? 10 : TT_MAX_BULLETS)) {
        const muzzleDist = TT_TANK_R + TT_BULLET_R + 3;
        const mx = resolved.x + Math.cos(angle) * muzzleDist;
        const my = resolved.y + Math.sin(angle) * muzzleDist;

        if (weapon === 'laser') {
          bullets.push({ id: nextBulletId++, ownerId: t.playerId, x: mx, y: my, vx: Math.cos(angle) * 680, vy: Math.sin(angle) * 680, ttlTicks: 38, graceTicks: 3, kind: 'laser' });
          cooldownTicks = 10;
        } else if (weapon === 'gatling') {
          const jitter = (rng.next() - 0.5) * 0.24;
          bullets.push({ id: nextBulletId++, ownerId: t.playerId, x: mx, y: my, vx: Math.cos(angle + jitter) * 390, vy: Math.sin(angle + jitter) * 390, ttlTicks: 60, graceTicks: 4, kind: 'gatling' });
          cooldownTicks = 2;
        } else if (weapon === 'mine') {
          mines.push({ id: nextBulletId++, ownerId: t.playerId, x: resolved.x, y: resolved.y, armTicks: 28 });
          cooldownTicks = 12;
        } else if (weapon === 'missile') {
          bullets.push({ id: nextBulletId++, ownerId: t.playerId, x: mx, y: my, vx: Math.cos(angle) * 260, vy: Math.sin(angle) * 260, ttlTicks: 150, graceTicks: 8, kind: 'missile' });
          cooldownTicks = 12;
        } else if (weapon === 'frag') {
          bullets.push({ id: nextBulletId++, ownerId: t.playerId, x: mx, y: my, vx: Math.cos(angle) * 240, vy: Math.sin(angle) * 240, ttlTicks: 45, graceTicks: 6, kind: 'frag' });
          cooldownTicks = 14;
        } else {
          bullets.push({
            id: nextBulletId++,
            ownerId: t.playerId,
            x: mx,
            y: my,
            vx: Math.cos(angle) * 280,
            vy: Math.sin(angle) * 280,
            ttlTicks: 140,
            graceTicks: 5,
            kind: 'normal',
          });
          cooldownTicks = 8;
        }

        if (weapon !== 'normal') {
          weaponAmmo -= 1;
          if (weaponAmmo <= 0) weapon = 'normal';
        }
      }
      prevFire[t.playerId] = wantsFire;

      return { ...t, x: resolved.x, y: resolved.y, angle, cooldownTicks, weapon, weaponAmmo };
    });

    // Trigger armed mines
    const remainingMines: TankMine[] = [];
    for (const m of mines) {
      let triggered = false;
      if (m.armTicks === 0) {
        for (const t of nextTanks) {
          if (t.alive && Math.hypot(t.x - m.x, t.y - m.y) <= TT_TANK_R + 12) {
            hitTankIds.add(t.playerId);
            triggered = true;
          }
        }
      }
      if (!triggered) remainingMines.push(m);
    }

    // Advance bullets with 2 substeps + homing/frag support
    const aliveBullets: TankBullet[] = [];
    const subDt = dt / 2;

    for (const b of bullets) {
      let bx = b.x;
      let by = b.y;
      let vx = b.vx;
      let vy = b.vy;
      let hitTank = false;
      const ttlTicks = b.ttlTicks - 1;
      const graceTicks = Math.max(0, b.graceTicks - 1);
      if (ttlTicks <= 0) {
        if (b.kind === 'frag') {
          for (let k = 0; k < 6; k++) {
            const ang = (Math.PI / 3) * k;
            aliveBullets.push({
              id: nextBulletId++,
              ownerId: b.ownerId,
              x: bx,
              y: by,
              vx: Math.cos(ang) * 320,
              vy: Math.sin(ang) * 320,
              ttlTicks: 40,
              graceTicks: 0,
              kind: 'shrapnel',
            });
          }
        }
        continue;
      }

      if (b.kind === 'missile') {
        const target = nextTanks
          .filter((t) => t.alive && t.playerId !== b.ownerId)
          .sort((a, z) => Math.hypot(a.x - bx, a.y - by) - Math.hypot(z.x - bx, z.y - by))[0];
        if (target) {
          const desired = Math.atan2(target.y - by, target.x - bx);
          const cur = Math.atan2(vy, vx);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const steered = cur + Math.max(-0.08, Math.min(0.08, diff));
          const spd = Math.hypot(vx, vy) || 260;
          vx = Math.cos(steered) * spd;
          vy = Math.sin(steered) * spd;
        }
      }

      for (let s = 0; s < 2 && !hitTank; s++) {
        bx += vx * subDt;
        by += vy * subDt;

        for (const w of state.walls) {
          const dx = w.x2 - w.x1;
          const dy = w.y2 - w.y1;
          const lenSq = dx * dx + dy * dy;
          const proj = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((bx - w.x1) * dx + (by - w.y1) * dy) / lenSq));
          const cx = w.x1 + proj * dx;
          const cy = w.y1 + proj * dy;
          const ox = bx - cx;
          const oy = by - cy;
          const dist = Math.hypot(ox, oy);
          if (dist < TT_BULLET_R + 1.5 && dist > 1e-6) {
            const nx = ox / dist;
            const ny = oy / dist;
            bx += nx * (TT_BULLET_R + 1.5 - dist);
            by += ny * (TT_BULLET_R + 1.5 - dist);
            const dot = vx * nx + vy * ny;
            if (dot < 0) {
              vx -= 2 * dot * nx;
              vy -= 2 * dot * ny;
            }
          }
        }

        for (const t of nextTanks) {
          if (!t.alive) continue;
          if (graceTicks > 0 && t.playerId === b.ownerId) continue;
          if (Math.hypot(bx - t.x, by - t.y) <= TT_TANK_R + TT_BULLET_R) {
            hitTankIds.add(t.playerId);
            hitTank = true;
            break;
          }
        }
      }

      if (!hitTank) {
        aliveBullets.push({ ...b, x: bx, y: by, vx, vy, ttlTicks, graceTicks });
      }
    }

    const updatedTanks = nextTanks.map((t) => (hitTankIds.has(t.playerId) ? { ...t, alive: false } : t));
    const survivors = updatedTanks.filter((t) => t.alive);
    if (survivors.length <= 1) {
      const roundWins = { ...state.roundWins };
      if (survivors.length === 1) {
        const wId = survivors[0]!.playerId;
        roundWins[wId] = (roundWins[wId] ?? 0) + 1;
        if (roundWins[wId]! >= state.targetRounds) {
          return {
            ...state,
            tanks: updatedTanks,
            bullets: aliveBullets,
            prevFire,
            roundWins,
            nextBulletId,
            tickCount: state.tickCount + 1,
            winnerId: wId,
            done: true,
          };
        }
      }
      // Start fresh maze round
      return {
        ...state,
        round: state.round + 1,
        walls: buildMazeWalls(rng),
        tanks: spawnRoundTanks(state.players, rng),
        bullets: [],
        pickups: [spawnPickup(nextBulletId++, rng)],
        mines: [],
        prevFire,
        roundWins,
        nextBulletId,
        roundPauseTicks: 10,
        tickCount: state.tickCount + 1,
      };
    }

    return {
      ...state,
      tanks: updatedTanks,
      bullets: aliveBullets,
      pickups,
      mines: remainingMines,
      prevFire,
      nextBulletId,
      tickCount: state.tickCount + 1,
    };
  },

  view(state) {
    return state;
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    return buildScoreResult(
      state.players,
      state.roundWins,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

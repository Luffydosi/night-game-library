import type { Game, GameResult, LiveInputFrame, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const AGAR_W = 1200;
export const AGAR_H = 840;

export interface AgarCell {
  readonly id: string;
  readonly ownerId: string;
  readonly isBot: boolean;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly mass: number;
  readonly splitCooldown: number;
  readonly color: string;
}

export interface AgarFood {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly mass: number;
  readonly color: string;
}

export interface AgarInput {
  readonly dx: number;
  readonly dy: number;
  readonly aimX?: number | null;
  readonly aimY?: number | null;
  readonly split: boolean;
  readonly eject: boolean;
}

export interface AgarVirus {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly mass: number;
}

export interface AgarIoState {
  readonly players: string[];
  readonly cells: readonly AgarCell[];
  readonly foods: readonly AgarFood[];
  readonly viruses: readonly AgarVirus[];
  readonly inputs: Record<string, AgarInput>;
  readonly prevEdges: Record<string, { split: boolean; eject: boolean }>;
  readonly eliminated: string[];
  readonly nextId: number;
  readonly tickCount: number;
  readonly maxTicks: number;
  readonly winnerId: string | null;
  readonly done: boolean;
}

export type AgarIoMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'forfeit' };

const AGAR_COLORS = ['#ef4444', '#14b8a6', '#f59e0b', '#a855f7', '#3b82f6', '#ec4899', '#22c55e'] as const;

export function massToRadius(mass: number): number {
  return Math.max(10, Math.sqrt(mass) * 3.6);
}

function spawnFood(id: number, rng: Rng): AgarFood {
  return {
    id,
    x: 30 + rng.int(AGAR_W - 60),
    y: 30 + rng.int(AGAR_H - 60),
    mass: 3,
    color: AGAR_COLORS[rng.int(AGAR_COLORS.length)]!,
  };
}

function spawnVirus(id: number, rng: Rng): AgarVirus {
  return {
    id,
    x: 110 + rng.int(AGAR_W - 220),
    y: 110 + rng.int(AGAR_H - 220),
    radius: 36,
    mass: 85,
  };
}

export const agarIoGame: Game<AgarIoState, AgarIoMove, { difficulty?: string }> = {
  setup(players, settings, rng) {
    let nextId = 1;
    const cells: AgarCell[] = players.map((playerId, idx) => ({
      id: `c-${nextId++}`,
      ownerId: playerId,
      isBot: false,
      x: 150 + rng.int(AGAR_W - 300),
      y: 150 + rng.int(AGAR_H - 300),
      vx: 0,
      vy: 0,
      mass: 30,
      splitCooldown: 0,
      color: AGAR_COLORS[idx % AGAR_COLORS.length]!,
    }));
    for (let i = 0; i < 4; i++) {
      cells.push({
        id: `bot-${nextId++}`,
        ownerId: `bot-${i + 1}`,
        isBot: true,
        x: 120 + rng.int(AGAR_W - 240),
        y: 120 + rng.int(AGAR_H - 240),
        vx: (rng.next() - 0.5) * 90,
        vy: (rng.next() - 0.5) * 90,
        mass: 18 + rng.int(12),
        splitCooldown: 0,
        color: AGAR_COLORS[(players.length + i) % AGAR_COLORS.length]!,
      });
    }
    const foods: AgarFood[] = [];
    for (let i = 0; i < 70; i++) foods.push(spawnFood(nextId++, rng));
    const viruses: AgarVirus[] = [];
    for (let i = 0; i < 5; i++) viruses.push(spawnVirus(nextId++, rng));
    const inputs: Record<string, AgarInput> = {};
    const prevEdges: Record<string, { split: boolean; eject: boolean }> = {};
    for (const p of players) {
      inputs[p] = { dx: 0, dy: 0, aimX: null, aimY: null, split: false, eject: false };
      prevEdges[p] = { split: false, eject: false };
    }
    return {
      players: [...players],
      cells,
      foods,
      viruses,
      inputs,
      prevEdges,
      eliminated: [],
      nextId,
      tickCount: 0,
      maxTicks: settings?.difficulty === 'easy' ? 600 : 900,
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match already ended';
    if (!state.players.includes(player)) return 'Not seated in Agar.io';
    if (move.type === 'forfeit') return null;
    if (move.type !== 'input' || !move.frame || typeof move.frame.input !== 'object') return 'Invalid input';
    return null;
  },

  apply(state, player, move) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const cells = state.cells.filter((c) => c.ownerId !== player);
      const eliminated = [...state.eliminated, player];
      const aliveHumans = state.players.filter((p) => !eliminated.includes(p));
      return {
        ...state,
        cells,
        eliminated,
        done: aliveHumans.length <= 1,
        winnerId: aliveHumans[0] ?? null,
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
          aimX: typeof raw.aimX === 'number' && Number.isFinite(raw.aimX) ? Math.max(0, Math.min(1, raw.aimX)) : null,
          aimY: typeof raw.aimY === 'number' && Number.isFinite(raw.aimY) ? Math.max(0, Math.min(1, raw.aimY)) : null,
          split: Boolean(raw.fire),
          eject: Boolean(raw.ability),
        },
      },
    };
  },

  tick(state, dtMs, rng) {
    if (state.done) return state;
    const dt = Math.min(0.1, Math.max(0.01, dtMs / 1000));
    const nextTick = state.tickCount + 1;
    let nextId = state.nextId;
    let foods = state.foods.map((f) => ({ ...f }));
    const prevEdges = { ...state.prevEdges };
    const nextCells: AgarCell[] = [];

    for (const c of state.cells) {
      let vx = c.vx * 0.92;
      let vy = c.vy * 0.92;
      let mass = c.mass;
      const spd = Math.max(85, 225 / Math.sqrt(Math.max(1, mass / 25)));

      if (c.isBot) {
        if (nextTick % 20 === 0 || c.x < 60 || c.x > AGAR_W - 60 || c.y < 60 || c.y > AGAR_H - 60) {
          const toC = Math.atan2(AGAR_H / 2 - c.y, AGAR_W / 2 - c.x) + (rng.next() - 0.5) * 1.4;
          vx = Math.cos(toC) * spd * 0.65;
          vy = Math.sin(toC) * spd * 0.65;
        }
      } else {
        const inp = state.inputs[c.ownerId]!;
        let mx = inp.dx;
        let my = inp.dy;
        if (inp.aimX !== null && inp.aimX !== undefined && inp.aimY !== null && inp.aimY !== undefined) {
          const ddx = inp.aimX * AGAR_W - c.x;
          const ddy = inp.aimY * AGAR_H - c.y;
          const dist = Math.hypot(ddx, ddy);
          if (dist > 6) {
            mx = ddx / dist;
            my = ddy / dist;
          } else {
            mx = 0;
            my = 0;
          }
        }
        vx += mx * spd * 0.35;
        vy += my * spd * 0.35;
        const mag = Math.hypot(vx, vy);
        if (mag > spd * 1.8) {
          // Keep lunge speed slightly capped
          vx = (vx / mag) * spd * 1.8;
          vy = (vy / mag) * spd * 1.8;
        }
      }

      const r = massToRadius(mass);
      const nx = Math.max(r, Math.min(AGAR_W - r, c.x + vx * dt));
      const ny = Math.max(r, Math.min(AGAR_H - r, c.y + vy * dt));

      // Split & Eject actions for human cells
      if (!c.isBot) {
        const inp = state.inputs[c.ownerId]!;
        const prev = prevEdges[c.ownerId]!;
        const aimAngle = Math.atan2(vy || 0.01, vx || 1);
        if (inp.split && !prev.split && mass >= 44 && state.cells.filter((k) => k.ownerId === c.ownerId).length < 4) {
          const half = Math.floor(mass / 2);
          mass = mass - half;
          nextCells.push({
            id: `c-${nextId++}`,
            ownerId: c.ownerId,
            isBot: false,
            x: Math.max(20, Math.min(AGAR_W - 20, nx + Math.cos(aimAngle) * (r + 16))),
            y: Math.max(20, Math.min(AGAR_H - 20, ny + Math.sin(aimAngle) * (r + 16))),
            vx: Math.cos(aimAngle) * 420,
            vy: Math.sin(aimAngle) * 420,
            mass: half,
            splitCooldown: 120,
            color: c.color,
          });
        }
        if (inp.eject && !prev.eject && mass >= 24) {
          mass -= 4;
          foods.push({
            id: nextId++,
            x: Math.max(20, Math.min(AGAR_W - 20, nx + Math.cos(aimAngle) * (r + 18))),
            y: Math.max(20, Math.min(AGAR_H - 20, ny + Math.sin(aimAngle) * (r + 18))),
            mass: 4,
            color: c.color,
          });
        }
      }

      nextCells.push({
        ...c,
        x: nx,
        y: ny,
        vx,
        vy,
        mass,
        splitCooldown: Math.max(0, c.splitCooldown - 1),
      });
    }

    for (const p of state.players) {
      const inp = state.inputs[p]!;
      prevEdges[p] = { split: inp.split, eject: inp.eject };
    }

    // Eat nutrient foods
    for (const c of nextCells) {
      const cr = massToRadius(c.mass);
      foods = foods.filter((f) => {
        if (Math.hypot(c.x - f.x, c.y - f.y) <= cr) {
          (c as { mass: number }).mass += f.mass;
          return false;
        }
        return true;
      });
    }

    // Cell-cell absorption & same-owner re-merge
    const consumed = new Set<string>();
    const sorted = [...nextCells].sort((a, b) => b.mass - a.mass);
    for (const a of sorted) {
      if (consumed.has(a.id)) continue;
      for (const b of sorted) {
        if (a.id === b.id || consumed.has(b.id)) continue;
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        const ra = massToRadius(a.mass);
        const rb = massToRadius(b.mass);
        if (a.ownerId === b.ownerId) {
          if (a.splitCooldown === 0 && b.splitCooldown === 0 && dist < ra + rb * 0.4) {
            (a as { mass: number }).mass += b.mass;
            consumed.add(b.id);
          }
        } else if (ra > rb * 1.15 && dist < ra) {
          (a as { mass: number }).mass += b.mass;
          consumed.add(b.id);
        }
      }
    }

    const survivingBeforeVirus = nextCells.filter((c) => !consumed.has(c.id));
    // Virus burst check: cells bigger than a virus burst into 4 pieces
    let viruses = [...(state.viruses ?? [])];
    const survivingCells: AgarCell[] = [];
    const poppedVirusIds = new Set<number>();
    for (const c of survivingBeforeVirus) {
      const cr = massToRadius(c.mass);
      const hitVirus = viruses.find(
        (v) =>
          !poppedVirusIds.has(v.id) &&
          c.mass > v.mass * 1.15 &&
          Math.hypot(c.x - v.x, c.y - v.y) <= cr
      );
      if (hitVirus && survivingBeforeVirus.filter((k) => k.ownerId === c.ownerId).length < 5) {
        poppedVirusIds.add(hitVirus.id);
        const totalMass = c.mass + 20;
        const pieceMass = Math.max(18, Math.floor(totalMass / 4));
        for (let k = 0; k < 4; k++) {
          const ang = (Math.PI / 2) * k + rng.next() * 0.4;
          survivingCells.push({
            id: `c-${nextId++}`,
            ownerId: c.ownerId,
            isBot: c.isBot,
            x: Math.max(20, Math.min(AGAR_W - 20, c.x + Math.cos(ang) * 24)),
            y: Math.max(20, Math.min(AGAR_H - 20, c.y + Math.sin(ang) * 24)),
            vx: Math.cos(ang) * 320,
            vy: Math.sin(ang) * 320,
            mass: pieceMass,
            splitCooldown: 140,
            color: c.color,
          });
        }
      } else {
        survivingCells.push(c);
      }
    }
    viruses = viruses.filter((v) => !poppedVirusIds.has(v.id));
    while (viruses.length < 5) viruses.push(spawnVirus(nextId++, rng));
    while (foods.length < 65) foods.push(spawnFood(nextId++, rng));

    const eliminated = [...state.eliminated];
    for (const p of state.players) {
      if (!eliminated.includes(p) && !survivingCells.some((c) => c.ownerId === p)) {
        eliminated.push(p);
      }
    }

    const aliveHumans = state.players.filter((p) => !eliminated.includes(p));
    const done = aliveHumans.length <= 1 || nextTick >= state.maxTicks;
    let winnerId: string | null = null;
    if (done) {
      if (aliveHumans.length === 1) winnerId = aliveHumans[0]!;
      else {
        const totals = Object.fromEntries(
          state.players.map((p) => [
            p,
            survivingCells.filter((c) => c.ownerId === p).reduce((sum, c) => sum + c.mass, 0),
          ])
        );
        const best = Math.max(...state.players.map((p) => totals[p] ?? 0));
        winnerId = state.players.find((p) => (totals[p] ?? 0) === best) ?? null;
      }
    }

    return {
      ...state,
      cells: survivingCells,
      foods,
      viruses,
      prevEdges,
      eliminated,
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
    for (const p of state.players) {
      scores[p] = state.cells.filter((c) => c.ownerId === p).reduce((sum, c) => sum + Math.round(c.mass), 0);
    }
    return buildScoreResult(
      state.players,
      scores,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

import type { Game, GameResult, LiveInputFrame, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const AU_W = 800;
export const AU_H = 480;

export interface ShipRoom {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly taskX: number;
  readonly taskY: number;
}

export const SKELD_ROOMS: readonly ShipRoom[] = [
  { id: 'cafeteria', name: 'Cafeteria', x: 310, y: 20, w: 180, h: 140, taskX: 400, taskY: 85 },
  { id: 'reactor', name: 'Reactor', x: 40, y: 160, w: 170, h: 160, taskX: 110, taskY: 240 },
  { id: 'medbay', name: 'MedBay', x: 240, y: 175, w: 130, h: 120, taskX: 295, taskY: 230 },
  { id: 'electrical', name: 'Electrical', x: 240, y: 315, w: 145, h: 140, taskX: 300, taskY: 390 },
  { id: 'storage', name: 'Storage', x: 410, y: 295, w: 165, h: 160, taskX: 485, taskY: 380 },
  { id: 'navigation', name: 'Nav', x: 600, y: 160, w: 165, h: 160, taskX: 690, taskY: 240 },
];

export interface CrewAvatar {
  readonly playerId: string;
  readonly x: number;
  readonly y: number;
  readonly alive: boolean;
  readonly color: string;
  readonly killCooldown: number;
}

export interface DeadBodyMarker {
  readonly victimId: string;
  readonly x: number;
  readonly y: number;
  readonly color: string;
}

export interface AuInput {
  readonly dx: number;
  readonly dy: number;
  readonly aimX?: number | null;
  readonly aimY?: number | null;
  readonly fire: boolean;
  readonly ability: boolean;
}

export interface AmongUsState {
  readonly players: string[];
  readonly phase: 'roam' | 'meeting' | 'ended';
  readonly impostorId: string;
  readonly tasksByPlayer: Record<string, string[]>; // Room ids still needed by each crewmate
  readonly completedTaskCount: number;
  readonly totalTaskCount: number;
  readonly avatars: readonly CrewAvatar[];
  readonly bodies: readonly DeadBodyMarker[];
  readonly inputs: Record<string, AuInput>;
  readonly prevEdges: Record<string, { fire: boolean; ability: boolean }>;
  readonly votes: Record<string, string>; // voter -> targetId | 'skip'
  readonly meetingTicksLeft: number;
  readonly ejectedId: string | null;
  readonly winnerSide: 'crew' | 'impostor' | null;
  readonly tickCount: number;
  readonly lastMessage: string;
}

export type AmongUsMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'vote'; targetId: string }
  | { type: 'forfeit' };

const CREW_COLORS = ['#ef4444', '#14b8a6', '#f59e0b', '#a855f7', '#3b82f6'] as const;

export const amongUsGame: Game<AmongUsState, AmongUsMove, Record<string, unknown>> = {
  setup(players, _s, rng) {
    const shuffled = rng.shuffle(players);
    const impostorId = shuffled[0]!;
    const roomIds = SKELD_ROOMS.map((r) => r.id);
    const tasksByPlayer: Record<string, string[]> = {};
    let totalTaskCount = 0;

    for (const p of players) {
      if (p === impostorId) {
        tasksByPlayer[p] = [];
      } else {
        const picked = rng.shuffle(roomIds).slice(0, 3);
        tasksByPlayer[p] = picked;
        totalTaskCount += 3;
      }
    }

    const avatars: CrewAvatar[] = players.map((playerId, idx) => ({
      playerId,
      x: 370 + ((idx % 3) - 1) * 32,
      y: 80 + Math.floor(idx / 3) * 32,
      alive: true,
      color: CREW_COLORS[idx % CREW_COLORS.length]!,
      killCooldown: 40,
    }));

    const inputs: Record<string, AuInput> = {};
    const prevEdges: Record<string, { fire: boolean; ability: boolean }> = {};
    for (const p of players) {
      inputs[p] = { dx: 0, dy: 0, aimX: null, aimY: null, fire: false, ability: false };
      prevEdges[p] = { fire: false, ability: false };
    }

    return {
      players: [...players],
      phase: 'roam',
      impostorId,
      tasksByPlayer,
      completedTaskCount: 0,
      totalTaskCount,
      avatars,
      bodies: [],
      inputs,
      prevEdges,
      votes: {},
      meetingTicksLeft: 0,
      ejectedId: null,
      winnerSide: null,
      tickCount: 0,
      lastMessage: 'Complete ship tasks or find the Impostor!',
    };
  },

  validate(state, player, move) {
    if (state.phase === 'ended') return 'Match already ended';
    if (!state.players.includes(player)) return 'Not aboard The Skeld';
    if (move.type === 'forfeit') return null;
    if (move.type === 'vote') {
      if (state.phase !== 'meeting') return 'No active emergency meeting';
      const av = state.avatars.find((a) => a.playerId === player);
      if (!av?.alive) return 'Ghosts cannot vote';
      if (move.targetId !== 'skip' && !state.players.includes(move.targetId)) return 'Invalid vote target';
      return null;
    }
    if (move.type !== 'input' || !move.frame || typeof move.frame.input !== 'object') return 'Invalid input';
    return null;
  },

  apply(state, player, move) {
    if (state.phase === 'ended') return state;
    if (move.type === 'forfeit') {
      if (player === state.impostorId) {
        return { ...state, phase: 'ended', winnerSide: 'crew', lastMessage: 'Impostor ejected/forfeited — Crewmates win!' };
      }
      const nextAvatars = state.avatars.map((a) => (a.playerId === player ? { ...a, alive: false } : a));
      const aliveCrew = nextAvatars.filter((a) => a.alive && a.playerId !== state.impostorId).length;
      if (aliveCrew <= 1) {
        return { ...state, avatars: nextAvatars, phase: 'ended', winnerSide: 'impostor', lastMessage: 'Impostor achieved parity!' };
      }
      return { ...state, avatars: nextAvatars };
    }

    if (move.type === 'vote') {
      const votes = { ...state.votes, [player]: move.targetId };
      const alivePlayers = state.avatars.filter((a) => a.alive);
      if (Object.keys(votes).length >= alivePlayers.length) {
        return resolveMeetingVotes({ ...state, votes });
      }
      return { ...state, votes };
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

  tick(state, dtMs) {
    if (state.phase === 'ended') return state;
    const nextTick = state.tickCount + 1;

    if (state.phase === 'meeting') {
      const left = state.meetingTicksLeft - 1;
      if (left <= 0) {
        return resolveMeetingVotes({ ...state, tickCount: nextTick });
      }
      return { ...state, meetingTicksLeft: left, tickCount: nextTick };
    }

    const dt = Math.min(0.1, Math.max(0.01, dtMs / 1000));
    const prevEdges = { ...state.prevEdges };
    const tasksByPlayer = { ...state.tasksByPlayer };
    let completedTaskCount = state.completedTaskCount;
    let bodies = [...state.bodies];
    let triggeredMeetingMsg: string | null = null;

    // Move crew & ghosts
    let avatars = state.avatars.map((a) => {
      const inp = state.inputs[a.playerId]!;
      let mx = inp.dx;
      let my = inp.dy;
      if (inp.aimX !== null && inp.aimX !== undefined && inp.aimY !== null && inp.aimY !== undefined) {
        const ddx = inp.aimX * AU_W - a.x;
        const ddy = inp.aimY * AU_H - a.y;
        const dist = Math.hypot(ddx, ddy);
        if (dist > 6) {
          mx = ddx / dist;
          my = ddy / dist;
        } else {
          mx = 0;
          my = 0;
        }
      }
      const spd = 175;
      const nx = Math.max(24, Math.min(AU_W - 24, a.x + mx * spd * dt));
      const ny = Math.max(24, Math.min(AU_H - 24, a.y + my * spd * dt));
      return {
        ...a,
        x: nx,
        y: ny,
        killCooldown: Math.max(0, a.killCooldown - 1),
      };
    });

    const killedVictims = new Set<string>();
    for (const a of avatars) {
      const inp = state.inputs[a.playerId]!;
      const prev = prevEdges[a.playerId]!;

      // Task completion (crew & ghosts)
      if (inp.ability && !prev.ability && a.playerId !== state.impostorId) {
        const pending = tasksByPlayer[a.playerId] ?? [];
        const nearRoom = SKELD_ROOMS.find(
          (r) => pending.includes(r.id) && Math.hypot(a.x - r.taskX, a.y - r.taskY) <= 55
        );
        if (nearRoom) {
          tasksByPlayer[a.playerId] = pending.filter((id) => id !== nearRoom.id);
          completedTaskCount++;
        }
      }

      // Impostor kill (fire) OR crew report/emergency meeting (fire)
      if (inp.fire && !prev.fire && a.alive && !triggeredMeetingMsg) {
        if (a.playerId === state.impostorId && a.killCooldown === 0) {
          const victim = avatars.find(
            (v) => v.alive && v.playerId !== state.impostorId && Math.hypot(v.x - a.x, v.y - a.y) <= 58
          );
          if (victim) {
            killedVictims.add(victim.playerId);
            bodies.push({ victimId: victim.playerId, x: victim.x, y: victim.y, color: victim.color });
            avatars = avatars.map((u) =>
              u.playerId === a.playerId ? { ...u, x: victim.x, y: victim.y, killCooldown: 120 } : u
            );
          }
        } else if (a.playerId !== state.impostorId) {
          const nearBody = bodies.some((b) => Math.hypot(b.x - a.x, b.y - a.y) <= 75);
          const nearCafTable = Math.hypot(a.x - 400, a.y - 85) <= 75;
          if (nearBody || nearCafTable) {
            triggeredMeetingMsg = nearBody ? 'Dead Body Reported!' : 'Emergency Meeting Called!';
          }
        }
      }

      prevEdges[a.playerId] = { fire: inp.fire, ability: inp.ability };
    }

    if (killedVictims.size > 0) {
      avatars = avatars.map((a) => (killedVictims.has(a.playerId) ? { ...a, alive: false } : a));
    }

    if (completedTaskCount >= state.totalTaskCount) {
      return {
        ...state,
        phase: 'ended',
        tasksByPlayer,
        completedTaskCount,
        avatars,
        bodies,
        prevEdges,
        winnerSide: 'crew',
        tickCount: nextTick,
        lastMessage: 'All ship tasks completed — Crewmates win!',
      };
    }

    const aliveCrew = avatars.filter((a) => a.alive && a.playerId !== state.impostorId).length;
    const aliveImp = avatars.find((a) => a.playerId === state.impostorId)?.alive ? 1 : 0;
    if (aliveImp > 0 && aliveCrew <= aliveImp) {
      return {
        ...state,
        phase: 'ended',
        tasksByPlayer,
        completedTaskCount,
        avatars,
        bodies,
        prevEdges,
        winnerSide: 'impostor',
        tickCount: nextTick,
        lastMessage: 'Impostor eliminated the crew!',
      };
    }

    if (triggeredMeetingMsg) {
      // Teleport living crew back around Cafeteria table for voting
      const seatedAvatars = avatars.map((a, idx) =>
        a.alive ? { ...a, x: 350 + (idx % 3) * 45, y: 65 + Math.floor(idx / 3) * 45 } : a
      );
      return {
        ...state,
        phase: 'meeting',
        tasksByPlayer,
        completedTaskCount,
        avatars: seatedAvatars,
        bodies: [],
        prevEdges,
        votes: {},
        meetingTicksLeft: 300,
        tickCount: nextTick,
        lastMessage: triggeredMeetingMsg,
      };
    }

    return {
      ...state,
      tasksByPlayer,
      completedTaskCount,
      avatars,
      bodies,
      prevEdges,
      tickCount: nextTick,
    };
  },

  view(state, player) {
    const isEnded = state.phase === 'ended';
    const isImpostor = player === state.impostorId;
    return {
      players: state.players,
      phase: state.phase,
      myRole: isEnded || isImpostor ? (isImpostor ? 'impostor' : 'crewmate') : 'crewmate',
      revealedImpostorId: isEnded || isImpostor ? state.impostorId : null,
      myTasks: state.tasksByPlayer[player] ?? [],
      completedTaskCount: state.completedTaskCount,
      totalTaskCount: state.totalTaskCount,
      avatars: state.avatars,
      bodies: state.bodies,
      votes: state.votes,
      meetingTicksLeft: state.meetingTicksLeft,
      ejectedId: state.ejectedId,
      winnerSide: state.winnerSide,
      lastMessage: state.lastMessage,
    };
  },

  result(state): GameResult | null {
    if (state.phase !== 'ended') return null;
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      const isImp = p === state.impostorId;
      const won = (state.winnerSide === 'impostor' && isImp) || (state.winnerSide === 'crew' && !isImp);
      scores[p] = won ? 10 : 0;
    }
    const winners = state.players.filter((p) => scores[p] === 10);
    return buildScoreResult(state.players, scores, { winnerIds: winners });
  },
};

function resolveMeetingVotes(state: AmongUsState): AmongUsState {
  const tally: Record<string, number> = {};
  for (const target of Object.values(state.votes)) {
    tally[target] = (tally[target] ?? 0) + 1;
  }
  let topKey = 'skip';
  let topCount = 0;
  let tie = false;
  for (const [k, cnt] of Object.entries(tally)) {
    if (cnt > topCount) {
      topKey = k;
      topCount = cnt;
      tie = false;
    } else if (cnt === topCount && cnt > 0) {
      tie = true;
    }
  }

  let ejectedId: string | null = null;
  let avatars = state.avatars;
  let msg = 'No one was ejected (Skipped/Tie).';

  if (!tie && topKey !== 'skip') {
    ejectedId = topKey;
    avatars = avatars.map((a) => (a.playerId === ejectedId ? { ...a, alive: false } : a));
    msg = ejectedId === state.impostorId ? 'Impostor was ejected!' : 'Crewmate was ejected!';
  }

  if (ejectedId === state.impostorId) {
    return {
      ...state,
      phase: 'ended',
      avatars,
      ejectedId,
      winnerSide: 'crew',
      lastMessage: 'Impostor was ejected — Crewmates win!',
    };
  }

  const aliveCrew = avatars.filter((a) => a.alive && a.playerId !== state.impostorId).length;
  if (aliveCrew <= 1) {
    return {
      ...state,
      phase: 'ended',
      avatars,
      ejectedId,
      winnerSide: 'impostor',
      lastMessage: 'Impostor outnumbers Crew!',
    };
  }

  return {
    ...state,
    phase: 'roam',
    avatars,
    votes: {},
    meetingTicksLeft: 0,
    ejectedId,
    lastMessage: msg,
  };
}

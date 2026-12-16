import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type MafiaRole = 'mafia' | 'doctor' | 'detective' | 'villager';

export interface MafiaElimination {
  playerId: string;
  role: MafiaRole;
  phase: 'night' | 'day';
  cycle: number;
}

export interface MafiaInvestigation {
  cycle: number;
  targetId: string;
  alignment: 'mafia' | 'innocent';
}

export interface MafiaState {
  players: string[];
  roles: Record<string, MafiaRole>;
  alive: Record<string, boolean>;
  cycle: number;
  phase: 'night' | 'day_vote' | 'finished';
  nightActions: {
    mafiaTarget?: string;
    doctorTarget?: string;
    detectiveTarget?: string;
  };
  dayVotes: Record<string, string | 'skip'>;
  investigations: MafiaInvestigation[];
  eliminated: MafiaElimination[];
  lastAnnouncement: string;
  winnerSide: 'town' | 'mafia' | null;
  done: boolean;
}

export type MafiaMove =
  | { type: 'night_action'; targetId: string }
  | { type: 'day_vote'; targetId: string | 'skip' };

const SPECIAL_ROLES: MafiaRole[] = ['mafia', 'doctor', 'detective'];

function getLivingByRole(state: MafiaState, role: MafiaRole): string | null {
  return state.players.find((p) => state.alive[p] && state.roles[p] === role) ?? null;
}

function getLivingPlayers(state: MafiaState): string[] {
  return state.players.filter((p) => state.alive[p]);
}

function checkWinner(state: MafiaState): 'town' | 'mafia' | null {
  const living = getLivingPlayers(state);
  const mafiaAlive = living.filter((p) => state.roles[p] === 'mafia').length;
  const townAlive = living.length - mafiaAlive;
  if (mafiaAlive === 0) return 'town';
  if (mafiaAlive >= townAlive) return 'mafia';
  return null;
}

function isNightComplete(state: MafiaState): boolean {
  const mafia = getLivingByRole(state, 'mafia');
  const doctor = getLivingByRole(state, 'doctor');
  const detective = getLivingByRole(state, 'detective');
  if (mafia && !state.nightActions.mafiaTarget) return false;
  if (doctor && !state.nightActions.doctorTarget) return false;
  if (detective && !state.nightActions.detectiveTarget) return false;
  return true;
}

function resolveNight(state: MafiaState): MafiaState {
  const killTarget = state.nightActions.mafiaTarget;
  const saveTarget = state.nightActions.doctorTarget;
  const detTarget = state.nightActions.detectiveTarget;

  const nextInvestigations = state.investigations.slice();
  if (detTarget) {
    nextInvestigations.push({
      cycle: state.cycle,
      targetId: detTarget,
      alignment: state.roles[detTarget] === 'mafia' ? 'mafia' : 'innocent',
    });
  }

  const nextAlive = { ...state.alive };
  const nextEliminated = state.eliminated.slice();
  let lastAnnouncement = 'Dawn breaks cleanly — no one died tonight.';

  if (killTarget && killTarget === saveTarget) {
    lastAnnouncement = 'Dawn breaks — the Doctor saved the Mafia target last night!';
  } else if (killTarget && nextAlive[killTarget]) {
    nextAlive[killTarget] = false;
    const role = state.roles[killTarget]!;
    nextEliminated.push({
      playerId: killTarget,
      role,
      phase: 'night',
      cycle: state.cycle,
    });
    lastAnnouncement = `${killTarget} was eliminated in the night (Role: ${role.toUpperCase()}).`;
  }

  const updated: MafiaState = {
    ...state,
    alive: nextAlive,
    investigations: nextInvestigations,
    eliminated: nextEliminated,
    nightActions: {},
    dayVotes: {},
    lastAnnouncement,
  };

  const winnerSide = checkWinner(updated);
  if (winnerSide) {
    return {
      ...updated,
      winnerSide,
      phase: 'finished',
      done: true,
    };
  }
  return {
    ...updated,
    phase: 'day_vote',
  };
}

function resolveDayVote(state: MafiaState): MafiaState {
  const counts: Record<string, number> = {};
  let skipCount = 0;
  for (const choice of Object.values(state.dayVotes)) {
    if (choice === 'skip') skipCount++;
    else counts[choice] = (counts[choice] ?? 0) + 1;
  }

  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const top = entries[0];
  const second = entries[1];
  const nextAlive = { ...state.alive };
  const nextEliminated = state.eliminated.slice();
  let lastAnnouncement = 'Town could not reach a majority — nobody was eliminated today.';

  if (top && top[1] > skipCount && (!second || top[1] > second[1])) {
    const eliminatedId = top[0];
    nextAlive[eliminatedId] = false;
    const role = state.roles[eliminatedId]!;
    nextEliminated.push({
      playerId: eliminatedId,
      role,
      phase: 'day',
      cycle: state.cycle,
    });
    lastAnnouncement = `Town voted out ${eliminatedId} (${top[1]} votes). Revealed role: ${role.toUpperCase()}.`;
  }

  const updated: MafiaState = {
    ...state,
    alive: nextAlive,
    eliminated: nextEliminated,
    dayVotes: {},
    nightActions: {},
    lastAnnouncement,
  };

  const winnerSide = checkWinner(updated);
  if (winnerSide) {
    return {
      ...updated,
      winnerSide,
      phase: 'finished',
      done: true,
    };
  }

  return {
    ...updated,
    cycle: state.cycle + 1,
    phase: 'night',
  };
}

export const mafiaGame: Game<MafiaState, MafiaMove, Record<string, unknown>> = {
  setup(players, _settings, rng) {
    const seated = players.slice(0, 5);
    const pool = rng.shuffle<MafiaRole>(['mafia', 'doctor', 'detective', 'villager', 'villager']);
    const roles: Record<string, MafiaRole> = {};
    const alive: Record<string, boolean> = {};
    for (let i = 0; i < seated.length; i++) {
      const p = seated[i]!;
      roles[p] = pool[i] ?? 'villager';
      alive[p] = true;
    }
    return {
      players: seated,
      roles,
      alive,
      cycle: 1,
      phase: 'night',
      nightActions: {},
      dayVotes: {},
      investigations: [],
      eliminated: [],
      lastAnnouncement: 'Night 1 falls on the town. Special roles act in secret.',
      winnerSide: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (!state.alive[player]) return 'Eliminated players watch until the end';

    if (state.phase === 'night') {
      const role = state.roles[player];
      if (!role || !SPECIAL_ROLES.includes(role)) {
        return 'Villagers sleep through the night';
      }
      if (move.type !== 'night_action') return 'Choose your night action target';
      if (!state.alive[move.targetId]) return 'Target must be alive';

      if (role === 'mafia') {
        if (state.nightActions.mafiaTarget) return 'Already selected tonight';
        if (move.targetId === player) return 'Mafia cannot target themselves';
      } else if (role === 'doctor') {
        if (state.nightActions.doctorTarget) return 'Already protected someone tonight';
      } else if (role === 'detective') {
        if (state.nightActions.detectiveTarget) return 'Already investigated tonight';
        if (move.targetId === player) return 'Investigate another player';
      }
      return null;
    }

    if (state.phase === 'day_vote') {
      if (move.type !== 'day_vote') return 'Vote to eliminate a player or skip';
      if (player in state.dayVotes) return 'Already voted today';
      if (move.targetId !== 'skip' && !state.alive[move.targetId]) {
        return 'Can only vote for living players';
      }
      return null;
    }

    return 'Invalid phase';
  },

  apply(state, player, move) {
    if (move.type === 'night_action') {
      const role = state.roles[player]!;
      const nightActions = { ...state.nightActions };
      if (role === 'mafia') nightActions.mafiaTarget = move.targetId;
      if (role === 'doctor') nightActions.doctorTarget = move.targetId;
      if (role === 'detective') nightActions.detectiveTarget = move.targetId;
      const updated = { ...state, nightActions };
      return isNightComplete(updated) ? resolveNight(updated) : updated;
    }

    const dayVotes = { ...state.dayVotes, [player]: move.targetId };
    const updated = { ...state, dayVotes };
    const allVoted = getLivingPlayers(updated).every((p) => p in dayVotes);
    return allVoted ? resolveDayVote(updated) : updated;
  },

  onTimeout(state, rng: Rng) {
    if (state.done || state.phase === 'finished') return state;
    if (state.phase === 'night') {
      let next = state;
      const mafia = getLivingByRole(next, 'mafia');
      if (mafia && !next.nightActions.mafiaTarget) {
        const targets = getLivingPlayers(next).filter((p) => p !== mafia);
        if (targets.length > 0) {
          next = mafiaGame.apply(next, mafia, { type: 'night_action', targetId: targets[0]! }, rng);
        }
      }
      const doctor = getLivingByRole(next, 'doctor');
      if (!next.done && next.phase === 'night' && doctor && !next.nightActions.doctorTarget) {
        next = mafiaGame.apply(next, doctor, { type: 'night_action', targetId: doctor }, rng);
      }
      const detective = getLivingByRole(next, 'detective');
      if (!next.done && next.phase === 'night' && detective && !next.nightActions.detectiveTarget) {
        const targets = getLivingPlayers(next).filter((p) => p !== detective);
        if (targets.length > 0) {
          next = mafiaGame.apply(next, detective, { type: 'night_action', targetId: targets[0]! }, rng);
        }
      }
      return next;
    }

    let next = state;
    for (const p of getLivingPlayers(next)) {
      if (!(p in next.dayVotes)) {
        next = mafiaGame.apply(next, p, { type: 'day_vote', targetId: 'skip' }, rng);
      }
    }
    return next;
  },

  view(state, player) {
    const myRole = state.roles[player] ?? null;
    const isFinished = state.phase === 'finished' || state.done;
    const pendingSpecialRoles: string[] = [];
    if (state.phase === 'night') {
      const m = getLivingByRole(state, 'mafia');
      const d = getLivingByRole(state, 'doctor');
      const det = getLivingByRole(state, 'detective');
      if (m && !state.nightActions.mafiaTarget) pendingSpecialRoles.push(m);
      if (d && !state.nightActions.doctorTarget) pendingSpecialRoles.push(d);
      if (det && !state.nightActions.detectiveTarget) pendingSpecialRoles.push(det);
    }

    let ownNightTarget: string | null = null;
    if (state.phase === 'night') {
      if (myRole === 'mafia') ownNightTarget = state.nightActions.mafiaTarget ?? null;
      else if (myRole === 'doctor') ownNightTarget = state.nightActions.doctorTarget ?? null;
      else if (myRole === 'detective') ownNightTarget = state.nightActions.detectiveTarget ?? null;
    }

    const result = state.done ? mafiaGame.result(state) : null;
    return {
      players: state.players,
      alive: state.alive,
      cycle: state.cycle,
      phase: state.phase,
      myRole,
      myAlive: Boolean(state.alive[player]),
      ownNightTarget,
      waitingNightCount: pendingSpecialRoles.length,
      ownDayVote: state.dayVotes[player] ?? null,
      votedPlayers: Object.keys(state.dayVotes),
      investigations: myRole === 'detective' || isFinished ? state.investigations : [],
      eliminated: state.eliminated,
      revealedRoles: isFinished ? state.roles : null,
      lastAnnouncement: state.lastAnnouncement,
      winnerSide: state.winnerSide,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done || !state.winnerSide) return null;
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      const won =
        (state.winnerSide === 'mafia' && state.roles[p] === 'mafia') ||
        (state.winnerSide === 'town' && state.roles[p] !== 'mafia');
      scores[p] = won ? 10 + (state.alive[p] ? 2 : 0) : 0;
    }
    return buildScoreResult(state.players, scores, { rankOrder: 'desc' });
  },
};

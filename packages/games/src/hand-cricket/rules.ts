import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type Fingers = 1 | 2 | 3 | 4 | 5 | 6;

export interface HandCricketBall {
  innings: 1 | 2;
  ball: number;
  batterId: string;
  bowlerId: string;
  batterThrow: Fingers;
  bowlerThrow: Fingers;
  outcome: 'out' | 'runs';
  runsAdded: number;
}

export interface HandCricketState {
  players: [string, string];
  phase: 'toss' | 'choose_role' | 'play' | 'innings_break' | 'finished';
  tossCallerId: string;
  tossCall: 'odd' | 'even' | null;
  tossThrows: Partial<Record<string, Fingers>>;
  tossWinnerId: string | null;
  innings: 1 | 2;
  batterId: string | null;
  bowlerId: string | null;
  maxWickets: number;
  maxBalls: number;
  runsByPlayer: Record<string, number>;
  wicketsLost: [number, number];
  ballsBowled: [number, number];
  pendingThrows: Partial<Record<string, Fingers>>;
  target: number | null;
  lastBall: HandCricketBall | null;
  done: boolean;
}

export type HandCricketMove =
  | { type: 'toss_throw'; fingers: Fingers; call?: 'odd' | 'even' }
  | { type: 'choose_role'; role: 'bat' | 'bowl' }
  | { type: 'throw_fingers'; fingers: Fingers }
  | { type: 'start_chase' };

export interface HandCricketSettings {
  wickets?: number;
  maxBalls?: number;
}

function isValidFingers(n: unknown): n is Fingers {
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 6;
}

function resolveToss(state: HandCricketState): HandCricketState {
  const [p0, p1] = state.players;
  const f0 = state.tossThrows[p0]!;
  const f1 = state.tossThrows[p1]!;
  const parity: 'odd' | 'even' = (f0 + f1) % 2 === 1 ? 'odd' : 'even';
  const call = state.tossCall ?? 'odd';
  const tossWinnerId = parity === call ? p0 : p1;
  return {
    ...state,
    tossCall: call,
    tossWinnerId,
    phase: 'choose_role',
  };
}

function resolveBall(state: HandCricketState): HandCricketState {
  const batterId = state.batterId!;
  const bowlerId = state.bowlerId!;
  const bThrow = state.pendingThrows[batterId]!;
  const wThrow = state.pendingThrows[bowlerId]!;
  const innIdx = state.innings - 1;
  const out = bThrow === wThrow;
  const runsAdded = out ? 0 : bThrow;

  const runsByPlayer = { ...state.runsByPlayer };
  runsByPlayer[batterId] = (runsByPlayer[batterId] ?? 0) + runsAdded;

  const wicketsLost: [number, number] = [state.wicketsLost[0], state.wicketsLost[1]];
  const ballsBowled: [number, number] = [state.ballsBowled[0], state.ballsBowled[1]];
  if (out) wicketsLost[innIdx]! += 1;
  ballsBowled[innIdx]! += 1;

  const ballRecord: HandCricketBall = {
    innings: state.innings,
    ball: ballsBowled[innIdx]!,
    batterId,
    bowlerId,
    batterThrow: bThrow,
    bowlerThrow: wThrow,
    outcome: out ? 'out' : 'runs',
    runsAdded,
  };

  if (state.innings === 1) {
    const innOver = wicketsLost[0] >= state.maxWickets || ballsBowled[0] >= state.maxBalls;
    return {
      ...state,
      runsByPlayer,
      wicketsLost,
      ballsBowled,
      pendingThrows: {},
      lastBall: ballRecord,
      target: innOver ? (runsByPlayer[batterId] ?? 0) + 1 : null,
      phase: innOver ? 'innings_break' : 'play',
    };
  }

  const chaserRuns = runsByPlayer[batterId] ?? 0;
  const chased = state.target !== null && chaserRuns >= state.target;
  const innOver = chased || wicketsLost[1] >= state.maxWickets || ballsBowled[1] >= state.maxBalls;
  return {
    ...state,
    runsByPlayer,
    wicketsLost,
    ballsBowled,
    pendingThrows: {},
    lastBall: ballRecord,
    phase: innOver ? 'finished' : 'play',
    done: innOver,
  };
}

export const handCricketGame: Game<HandCricketState, HandCricketMove, HandCricketSettings> = {
  setup(players, settings) {
    const active: [string, string] = [players[0]!, players[1]!];
    const maxWickets = Math.min(10, Math.max(1, settings?.wickets ?? 2));
    const maxBalls = Math.min(60, Math.max(6, settings?.maxBalls ?? 30));
    return {
      players: active,
      phase: 'toss',
      tossCallerId: active[0],
      tossCall: null,
      tossThrows: {},
      tossWinnerId: null,
      innings: 1,
      batterId: null,
      bowlerId: null,
      maxWickets,
      maxBalls,
      runsByPlayer: { [active[0]]: 0, [active[1]]: 0 },
      wicketsLost: [0, 0],
      ballsBowled: [0, 0],
      pendingThrows: {},
      target: null,
      lastBall: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (!state.players.includes(player)) return 'Wait for your turn in the active seat';

    if (state.phase === 'toss') {
      if (move.type !== 'toss_throw') return 'Throw 1-6 fingers for the toss';
      if (!isValidFingers(move.fingers)) return 'Choose 1 to 6 fingers';
      if (player in state.tossThrows) return 'Already threw for the toss';
      if (player === state.tossCallerId && move.call && move.call !== 'odd' && move.call !== 'even') {
        return 'Call must be odd or even';
      }
      return null;
    }

    if (state.phase === 'choose_role') {
      if (player !== state.tossWinnerId) return 'Wait for toss winner to choose Bat or Bowl';
      if (move.type !== 'choose_role') return 'Choose to bat or bowl';
      if (move.role !== 'bat' && move.role !== 'bowl') return 'Invalid role';
      return null;
    }

    if (state.phase === 'play') {
      if (move.type !== 'throw_fingers') return 'Pick 1 to 6 fingers';
      if (!isValidFingers(move.fingers)) return 'Choose 1 to 6 fingers';
      if (player in state.pendingThrows) return 'Already locked in for this ball';
      return null;
    }

    if (state.phase === 'innings_break') {
      return move.type === 'start_chase' ? null : 'Start the 2nd innings chase';
    }

    return 'Invalid phase';
  },

  apply(state, player, move) {
    if (move.type === 'toss_throw') {
      const tossThrows = { ...state.tossThrows, [player]: move.fingers };
      const tossCall =
        player === state.tossCallerId ? move.call ?? state.tossCall ?? 'odd' : state.tossCall;
      const updated = { ...state, tossThrows, tossCall };
      return state.players.every((p) => p in tossThrows) ? resolveToss(updated) : updated;
    }

    if (move.type === 'choose_role') {
      const other = state.players.find((p) => p !== player)!;
      const batterId = move.role === 'bat' ? player : other;
      const bowlerId = move.role === 'bat' ? other : player;
      return {
        ...state,
        phase: 'play',
        innings: 1,
        batterId,
        bowlerId,
      };
    }

    if (move.type === 'throw_fingers') {
      const pendingThrows = { ...state.pendingThrows, [player]: move.fingers };
      const updated = { ...state, pendingThrows };
      return state.players.every((p) => p in pendingThrows) ? resolveBall(updated) : updated;
    }

    // start_chase: swap batter & bowler for innings 2
    return {
      ...state,
      innings: 2,
      batterId: state.bowlerId,
      bowlerId: state.batterId,
      pendingThrows: {},
      phase: 'play',
    };
  },

  onTimeout(state, rng: Rng) {
    if (state.done || state.phase === 'finished') return state;
    if (state.phase === 'toss') {
      let next = state;
      for (const p of state.players) {
        if (!(p in next.tossThrows)) {
          const fingers = (rng.int(6) + 1) as Fingers;
          next = handCricketGame.apply(next, p, { type: 'toss_throw', fingers, call: 'odd' }, rng);
        }
      }
      return next;
    }
    if (state.phase === 'choose_role') {
      return handCricketGame.apply(state, state.tossWinnerId!, { type: 'choose_role', role: 'bat' }, rng);
    }
    if (state.phase === 'innings_break') {
      return handCricketGame.apply(state, state.players[0]!, { type: 'start_chase' }, rng);
    }
    let next = state;
    for (const p of state.players) {
      if (!(p in next.pendingThrows)) {
        const fingers = (rng.int(6) + 1) as Fingers;
        next = handCricketGame.apply(next, p, { type: 'throw_fingers', fingers }, rng);
      }
    }
    return next;
  },

  view(state, player) {
    const isActive = state.players.includes(player);
    const result = state.done ? handCricketGame.result(state) : null;
    return {
      players: state.players,
      phase: state.phase,
      tossCallerId: state.tossCallerId,
      tossCall: state.tossCall,
      tossWinnerId: state.tossWinnerId,
      tossLockedPlayers: state.players.filter((p) => p in state.tossThrows),
      ownTossThrow: isActive ? state.tossThrows[player] ?? null : null,
      innings: state.innings,
      batterId: state.batterId,
      bowlerId: state.bowlerId,
      maxWickets: state.maxWickets,
      maxBalls: state.maxBalls,
      runsByPlayer: state.runsByPlayer,
      wicketsLost: state.wicketsLost,
      ballsBowled: state.ballsBowled,
      target: state.target,
      lockedPlayers: state.players.filter((p) => p in state.pendingThrows),
      ownThrow: isActive ? state.pendingThrows[player] ?? null : null,
      lastBall: state.lastBall,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.runsByPlayer, { rankOrder: 'desc' });
  },
};

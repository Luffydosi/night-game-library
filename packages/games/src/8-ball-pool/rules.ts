import {
  createPhysicsWorld,
  stepPhysicsWorld,
  type Game,
  type GameResult,
  type PhysicsBody,
  type PhysicsPocket,
  type Rng,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const POOL_W = 800;
export const POOL_H = 420;
export const POOL_BALL_R = 11.5;
export const POOL_POCKET_R = 22;

const POCKETS: readonly PhysicsPocket[] = [
  { id: 'tl', x: 24, y: 24, radius: POOL_POCKET_R },
  { id: 'tc', x: POOL_W / 2, y: 18, radius: POOL_POCKET_R },
  { id: 'tr', x: POOL_W - 24, y: 24, radius: POOL_POCKET_R },
  { id: 'bl', x: 24, y: POOL_H - 24, radius: POOL_POCKET_R },
  { id: 'bc', x: POOL_W / 2, y: POOL_H - 18, radius: POOL_POCKET_R },
  { id: 'br', x: POOL_W - 24, y: POOL_H - 24, radius: POOL_POCKET_R },
];

export type PoolGroup = 'solid' | 'stripe';

export interface PoolBall {
  readonly num: number; // 0 = cue, 1..7 = solid, 8 = eight, 9..15 = stripe
  readonly x: number;
  readonly y: number;
  readonly pocketed: boolean;
}

export interface EightBallPoolState {
  readonly players: string[];
  readonly turnIndex: number;
  readonly shotCount: number;
  readonly balls: readonly PoolBall[];
  readonly groups: Record<string, PoolGroup | null>;
  readonly ballInHand: boolean;
  readonly breakTaken: boolean;
  readonly lastShotPath: ReadonlyArray<{ x: number; y: number }>;
  readonly lastMessage: string;
  readonly winnerId: string | null;
  readonly done: boolean;
}

export type EightBallMove =
  | { type: 'shot'; angleDeg: number; power: number; cueX?: number; cueY?: number }
  | { type: 'forfeit' };

function createRack(): PoolBall[] {
  const balls: PoolBall[] = [{ num: 0, x: 200, y: POOL_H / 2, pocketed: false }];
  // Standard 5-row triangle rack behind foot spot (x=575, y=210), with 8-ball at center & opposite corners solid/stripe
  const order = [1, 9, 2, 10, 8, 11, 3, 12, 4, 13, 5, 14, 6, 7, 15];
  let idx = 0;
  const startX = 570;
  const stepX = POOL_BALL_R * 1.78;
  const stepY = POOL_BALL_R * 2.08;
  for (let col = 0; col < 5; col++) {
    const x = startX + col * stepX;
    const topY = POOL_H / 2 - (col * stepY) / 2;
    for (let row = 0; row <= col; row++) {
      balls.push({
        num: order[idx++]!,
        x: Number(x.toFixed(1)),
        y: Number((topY + row * stepY).toFixed(1)),
        pocketed: false,
      });
    }
  }
  return balls;
}

function ballGroup(num: number): PoolGroup | 'eight' | 'cue' {
  if (num === 0) return 'cue';
  if (num === 8) return 'eight';
  return num <= 7 ? 'solid' : 'stripe';
}

export const eightBallPoolGame: Game<EightBallPoolState, EightBallMove, Record<string, unknown>> = {
  setup(players) {
    const p0 = players[0]!;
    const p1 = players[1]!;
    return {
      players: [p0, p1],
      turnIndex: 0,
      shotCount: 0,
      balls: createRack(),
      groups: { [p0]: null, [p1]: null },
      ballInHand: false,
      breakTaken: false,
      lastShotPath: [],
      lastMessage: 'Open break shot! Sink a ball cleanly to keep shooting.',
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Rack is already finished';
    if (!state.players.includes(player)) return 'Not seated at 8-Ball table';
    if (move.type === 'forfeit') return null;
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'shot') return 'Invalid pool move';
    if (!Number.isFinite(move.angleDeg) || !Number.isFinite(move.power)) {
      return 'Invalid aim or power';
    }
    return null;
  },

  apply(state, player, move, rng) {
    if (state.done) return state;
    const opponent = state.players.find((p) => p !== player)!;
    if (move.type === 'forfeit') {
      return {
        ...state,
        winnerId: opponent,
        done: true,
        lastMessage: 'Opponent conceded the rack.',
      };
    }

    let cueBall = state.balls.find((b) => b.num === 0)!;
    let cx = cueBall.pocketed ? 200 : cueBall.x;
    let cy = cueBall.pocketed ? POOL_H / 2 : cueBall.y;

    if (state.ballInHand && typeof move.cueX === 'number' && typeof move.cueY === 'number') {
      cx = Math.max(40, Math.min(POOL_W - 40, move.cueX));
      cy = Math.max(40, Math.min(POOL_H - 40, move.cueY));
    }
    // Ensure cue does not overlap any standing object ball
    while (
      state.balls.some((b) => b.num !== 0 && !b.pocketed && Math.hypot(b.x - cx, b.y - cy) < POOL_BALL_R * 2 + 2)
    ) {
      cx = cx > 120 ? cx - 24 : 200;
      cy = cy > 120 ? cy - 16 : POOL_H / 2;
    }

    const power = Math.max(0.3, Math.min(1, move.power));
    const speed = 360 + power * 660;
    const rad = ((move.angleDeg + (rng.next() - 0.5) * 0.9) * Math.PI) / 180;

    const bodies: PhysicsBody[] = state.balls
      .filter((b) => b.num === 0 || !b.pocketed)
      .map((b): PhysicsBody => ({
        id: b.num === 0 ? 'cue' : `ball-${b.num}`,
        shape: 'circle',
        x: b.num === 0 ? cx : b.x,
        y: b.num === 0 ? cy : b.y,
        vx: b.num === 0 ? Math.cos(rad) * speed : 0,
        vy: b.num === 0 ? Math.sin(rad) * speed : 0,
        angle: 0,
        angularVelocity: 0,
        radius: POOL_BALL_R,
        mass: 1,
        restitution: 0.92,
        friction: 0.65,
        linearDamping: 1.35,
        isStatic: false,
        kind: b.num === 0 ? 'cue' : 'object',
      }));

    let world = createPhysicsWorld({
      width: POOL_W,
      height: POOL_H,
      dtMs: 1000 / 30,
      wallRestitution: 0.88,
      encloseBounds: true,
      pockets: POCKETS,
      bodies,
    });

    const path: Array<{ x: number; y: number }> = [{ x: Number(cx.toFixed(1)), y: Number(cy.toFixed(1)) }];
    let scratched = false;
    let firstContactId: string | null = null;
    const pocketedNums: number[] = [];

    for (let step = 0; step < 30; step++) {
      world = stepPhysicsWorld(world, 1);
      for (const ev of world.events) {
        if (ev.type === 'body_hit' && !firstContactId) {
          if (ev.bodyId === 'cue' && ev.otherId) firstContactId = ev.otherId;
          else if (ev.otherId === 'cue') firstContactId = ev.bodyId;
        }
        if (ev.type === 'pocket') {
          if (ev.bodyId === 'cue') scratched = true;
          else {
            const num = Number(ev.bodyId.replace('ball-', ''));
            if (Number.isInteger(num) && !pocketedNums.includes(num)) pocketedNums.push(num);
          }
        }
      }
      const cBody = world.bodies.find((b) => b.id === 'cue');
      if (cBody && !cBody.pocketed && step % 3 === 0) {
        path.push({ x: Number(cBody.x.toFixed(1)), y: Number(cBody.y.toFixed(1)) });
      }
      const maxSpd = world.bodies.reduce(
        (mx, b) => (b.pocketed ? mx : Math.max(mx, Math.hypot(b.vx, b.vy))),
        0
      );
      if (maxSpd < 12) break;
    }

    let nextBalls: PoolBall[] = state.balls.map((b) => {
      if (b.num === 0) {
        const body = world.bodies.find((wb) => wb.id === 'cue');
        return {
          ...b,
          x: scratched || !body ? 200 : Number(Math.max(24, Math.min(POOL_W - 24, body.x)).toFixed(1)),
          y: scratched || !body ? POOL_H / 2 : Number(Math.max(24, Math.min(POOL_H - 24, body.y)).toFixed(1)),
          pocketed: scratched,
        };
      }
      if (b.pocketed) return b;
      const body = world.bodies.find((wb) => wb.id === `ball-${b.num}`);
      if (!body) return b;
      return {
        ...b,
        x: Number(Math.max(24, Math.min(POOL_W - 24, body.x)).toFixed(1)),
        y: Number(Math.max(24, Math.min(POOL_H - 24, body.y)).toFixed(1)),
        pocketed: Boolean(body.pocketed),
      };
    });

    const myGroupBefore = state.groups[player] ?? null;
    const myRemainingBefore = myGroupBefore
      ? state.balls.filter((b) => !b.pocketed && ballGroup(b.num) === myGroupBefore).length
      : 7;

    let groups = { ...state.groups };
    let foul = scratched;

    if (!firstContactId) {
      foul = true;
    } else if (myGroupBefore) {
      const hitNum = Number(firstContactId.replace('ball-', ''));
      const hitGroup = ballGroup(hitNum);
      if (myRemainingBefore > 0 && hitGroup !== myGroupBefore) foul = true;
      if (myRemainingBefore === 0 && hitGroup !== 'eight') foul = true;
    }

    // Assign groups on first clean object ball pocket after the break
    if (state.breakTaken && !myGroupBefore && !foul) {
      const firstLegal = pocketedNums.find((n) => n !== 8);
      if (firstLegal !== undefined) {
        const grp = ballGroup(firstLegal) as PoolGroup;
        groups = {
          [player]: grp,
          [opponent]: grp === 'solid' ? 'stripe' : 'solid',
        };
      }
    }

    const sunkEight = pocketedNums.includes(8);
    if (sunkEight) {
      // Legal 8-ball win only if player already cleared all 7 of their group & didn't scratch/foul
      const legalEight = myGroupBefore !== null && myRemainingBefore === 0 && !foul;
      return {
        ...state,
        shotCount: state.shotCount + 1,
        balls: nextBalls,
        groups,
        breakTaken: true,
        lastShotPath: path,
        winnerId: legalEight ? player : opponent,
        done: true,
        lastMessage: legalEight
          ? '8-Ball sunk legally — Rack Won!'
          : 'Illegal 8-Ball sink / scratch — Opponent wins rack!',
      };
    }

    const effectiveMyGroup = groups[player];
    const pocketedOwn = effectiveMyGroup
      ? pocketedNums.some((n) => ballGroup(n) === effectiveMyGroup)
      : pocketedNums.length > 0;
    const continueTurn = !foul && pocketedOwn;
    const nextTurn = continueTurn ? state.turnIndex : 1 - state.turnIndex;
    const shotCount = state.shotCount + 1;

    // Reset cue ball cleanly to head spot on scratch
    if (scratched) {
      nextBalls = nextBalls.map((b) => (b.num === 0 ? { ...b, x: 200, y: POOL_H / 2, pocketed: false } : b));
    }

    const hitCap = shotCount >= 55;
    let winnerId: string | null = null;
    if (hitCap) {
      const p0Rem = state.balls.filter((b) => !b.pocketed && ballGroup(b.num) === (groups[state.players[0]!] ?? 'solid')).length;
      const p1Rem = state.balls.filter((b) => !b.pocketed && ballGroup(b.num) === (groups[state.players[1]!] ?? 'stripe')).length;
      winnerId = p0Rem <= p1Rem ? state.players[0]! : state.players[1]!;
    }

    return {
      ...state,
      turnIndex: nextTurn,
      shotCount,
      balls: nextBalls,
      groups,
      ballInHand: foul,
      breakTaken: true,
      lastShotPath: path,
      winnerId,
      done: hitCap,
      lastMessage: foul
        ? 'Foul! Opponent has Ball-in-Hand.'
        : pocketedNums.length > 0
          ? `Pocketed #${pocketedNums.join(', #')}${continueTurn ? ' — shoot again!' : '.'}`
          : 'Clean shot — next player.',
    };
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const player = state.players[state.turnIndex]!;
    return eightBallPoolGame.apply(state, player, { type: 'shot', angleDeg: 0, power: 0.7 }, rng);
  },

  view(state) {
    return state;
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      const grp = state.groups[p] ?? (p === state.players[0] ? 'solid' : 'stripe');
      const sunk = state.balls.filter((b) => b.pocketed && ballGroup(b.num) === grp).length;
      scores[p] = sunk + (state.winnerId === p ? 10 : 0);
    }
    return buildScoreResult(
      state.players,
      scores,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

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

export const CARROM_SIZE = 600;
export const CARROM_POCKET_R = 24;
export const CARROM_COIN_R = 11.5;
export const CARROM_STRIKER_R = 16.5;

const POCKETS: readonly PhysicsPocket[] = [
  { id: 'tl', x: 32, y: 32, radius: CARROM_POCKET_R },
  { id: 'tr', x: CARROM_SIZE - 32, y: 32, radius: CARROM_POCKET_R },
  { id: 'bl', x: 32, y: CARROM_SIZE - 32, radius: CARROM_POCKET_R },
  { id: 'br', x: CARROM_SIZE - 32, y: CARROM_SIZE - 32, radius: CARROM_POCKET_R },
];

export type CarromSide = 'white' | 'black';

export interface CarromCoin {
  readonly id: string;
  readonly kind: 'white' | 'black' | 'queen';
  readonly x: number;
  readonly y: number;
  readonly pocketed: boolean;
}

export interface CarromState {
  readonly players: string[];
  readonly turnIndex: number;
  readonly shotCount: number;
  readonly coins: readonly CarromCoin[];
  readonly queenState: 'on-board' | 'pending-cover-white' | 'pending-cover-black' | 'covered-white' | 'covered-black';
  readonly whitePocketed: number;
  readonly blackPocketed: number;
  readonly lastShotPath: ReadonlyArray<{ x: number; y: number }>;
  readonly lastMessage: string;
  readonly winnerSide: CarromSide | null;
  readonly done: boolean;
}

export type CarromMove =
  | { type: 'strike'; baselineOffset: number; angleDeg: number; power: number }
  | { type: 'forfeit' };

function createInitialCoins(): CarromCoin[] {
  const coins: CarromCoin[] = [{ id: 'queen', kind: 'queen', x: 300, y: 300, pocketed: false }];
  let wIdx = 0;
  let bIdx = 0;
  // Inner ring of 6 alternating around Queen
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const isWhite = i % 2 === 0;
    coins.push({
      id: isWhite ? `w-${wIdx++}` : `b-${bIdx++}`,
      kind: isWhite ? 'white' : 'black',
      x: 300 + Math.cos(a) * (CARROM_COIN_R * 2 + 1.5),
      y: 300 + Math.sin(a) * (CARROM_COIN_R * 2 + 1.5),
      pocketed: false,
    });
  }
  // Outer ring of 12 around inner ring (6 white, 6 black)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const isWhite = i % 2 === 0;
    coins.push({
      id: isWhite ? `w-${wIdx++}` : `b-${bIdx++}`,
      kind: isWhite ? 'white' : 'black',
      x: 300 + Math.cos(a) * (CARROM_COIN_R * 4 + 3),
      y: 300 + Math.sin(a) * (CARROM_COIN_R * 4 + 3),
      pocketed: false,
    });
  }
  return coins;
}

export function playerSide(players: readonly string[], playerId: string): CarromSide {
  const idx = players.indexOf(playerId);
  return idx % 2 === 0 ? 'white' : 'black';
}

function strikerBaselinePos(playerIdx: number, totalPlayers: number, offset: number): { x: number; y: number; defaultDirDeg: number } {
  const clamped = Math.max(-155, Math.min(155, offset));
  if (totalPlayers === 2) {
    if (playerIdx === 0) return { x: 300 + clamped, y: 502, defaultDirDeg: -90 };
    return { x: 300 - clamped, y: 98, defaultDirDeg: 90 };
  }
  // 4-player cross-table baselines (Bottom, Right, Top, Left)
  switch (playerIdx % 4) {
    case 0:
      return { x: 300 + clamped, y: 502, defaultDirDeg: -90 };
    case 1:
      return { x: 502, y: 300 + clamped, defaultDirDeg: 180 };
    case 2:
      return { x: 300 - clamped, y: 98, defaultDirDeg: 90 };
    default:
      return { x: 98, y: 300 - clamped, defaultDirDeg: 0 };
  }
}

export const carromGame: Game<CarromState, CarromMove, Record<string, unknown>> = {
  setup(players) {
    return {
      players: [...players],
      turnIndex: 0,
      shotCount: 0,
      coins: createInitialCoins(),
      queenState: 'on-board',
      whitePocketed: 0,
      blackPocketed: 0,
      lastShotPath: [],
      lastMessage: 'Break shot — White to strike!',
      winnerSide: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Board is finished';
    if (!state.players.includes(player)) return 'Not seated at Carrom board';
    if (move.type === 'forfeit') return null;
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'strike') return 'Invalid Carrom move';
    if (!Number.isFinite(move.baselineOffset) || !Number.isFinite(move.angleDeg) || !Number.isFinite(move.power)) {
      return 'Invalid strike parameters';
    }
    return null;
  },

  apply(state, player, move, rng) {
    if (state.done) return state;
    const pIdx = state.players.indexOf(player);
    const side = playerSide(state.players, player);
    if (move.type === 'forfeit') {
      return {
        ...state,
        winnerSide: side === 'white' ? 'black' : 'white',
        done: true,
        lastMessage: `${side} conceded the Carrom board.`,
      };
    }

    const base = strikerBaselinePos(pIdx, state.players.length, move.baselineOffset);
    // Avoid spawning overlapping a stationary coin
    let sx = base.x;
    const sy = base.y;
    for (let shift = 0; shift <= 120; shift += 18) {
      const cand = Math.max(120, Math.min(480, sx + (shift === 0 ? 0 : (shift % 36 === 0 ? shift : -shift))));
      const collides = state.coins.some((c) => !c.pocketed && Math.hypot(c.x - cand, c.y - sy) < CARROM_COIN_R + CARROM_STRIKER_R + 2);
      if (!collides) {
        sx = cand;
        break;
      }
    }

    const power = Math.max(0.35, Math.min(1, move.power));
    const speed = 340 + power * 620;
    const rad = ((move.angleDeg + (rng.next() - 0.5) * 1.2) * Math.PI) / 180;

    const bodies: PhysicsBody[] = [
      {
        id: 'striker',
        shape: 'circle',
        x: sx,
        y: sy,
        vx: Math.cos(rad) * speed,
        vy: Math.sin(rad) * speed,
        angle: 0,
        angularVelocity: 0,
        radius: CARROM_STRIKER_R,
        mass: 2.6,
        restitution: 0.88,
        friction: 0.85,
        linearDamping: 1.85,
        isStatic: false,
        kind: 'striker',
      },
      ...state.coins
        .filter((c) => !c.pocketed)
        .map((c): PhysicsBody => ({
          id: c.id,
          shape: 'circle',
          x: c.x,
          y: c.y,
          vx: 0,
          vy: 0,
          angle: 0,
          angularVelocity: 0,
          radius: CARROM_COIN_R,
          mass: 1,
          restitution: 0.88,
          friction: 0.85,
          linearDamping: 1.85,
          isStatic: false,
          kind: c.kind,
        })),
    ];

    let world = createPhysicsWorld({
      width: CARROM_SIZE,
      height: CARROM_SIZE,
      dtMs: 1000 / 30,
      wallRestitution: 0.86,
      encloseBounds: true,
      pockets: POCKETS,
      bodies,
    });

    const path: Array<{ x: number; y: number }> = [{ x: Number(sx.toFixed(1)), y: Number(sy.toFixed(1)) }];
    let strikerPocketed = false;
    const pocketedThisShot: Array<{ id: string; kind: 'white' | 'black' | 'queen' }> = [];

    for (let step = 0; step < 20; step++) {
      world = stepPhysicsWorld(world, 1);
      for (const ev of world.events) {
        if (ev.type === 'pocket') {
          if (ev.bodyId === 'striker') {
            strikerPocketed = true;
          } else {
            const coin = state.coins.find((c) => c.id === ev.bodyId);
            if (coin && !pocketedThisShot.some((p) => p.id === coin.id)) {
              pocketedThisShot.push({ id: coin.id, kind: coin.kind });
            }
          }
        }
      }
      const strikerBody = world.bodies.find((b) => b.id === 'striker');
      if (strikerBody && !strikerBody.pocketed && step % 3 === 0) {
        path.push({ x: Number(strikerBody.x.toFixed(1)), y: Number(strikerBody.y.toFixed(1)) });
      }
      const maxSpd = world.bodies.reduce(
        (mx, b) => (b.pocketed ? mx : Math.max(mx, Math.hypot(b.vx, b.vy))),
        0
      );
      if (maxSpd < 12) break;
    }

    // Update coin positions from settled simulation
    let nextCoins: CarromCoin[] = state.coins.map((c) => {
      if (c.pocketed) return c;
      const body = world.bodies.find((b) => b.id === c.id);
      if (!body) return c;
      return {
        ...c,
        x: Number(Math.max(48, Math.min(CARROM_SIZE - 48, body.x)).toFixed(1)),
        y: Number(Math.max(48, Math.min(CARROM_SIZE - 48, body.y)).toFixed(1)),
        pocketed: Boolean(body.pocketed),
      };
    });

    const pocketedOwn = pocketedThisShot.some((p) => p.kind === side);
    const pocketedQueen = pocketedThisShot.some((p) => p.kind === 'queen');
    let nextQueenState = state.queenState;

    // Queen cover resolution
    if (nextQueenState === `pending-cover-${side}`) {
      if (pocketedOwn && !strikerPocketed) {
        nextQueenState = `covered-${side}`;
      } else {
        // Failed to cover Queen -> return Queen to center
        nextQueenState = 'on-board';
        nextCoins = nextCoins.map((c) =>
          c.id === 'queen' ? { ...c, x: 300, y: 300, pocketed: false } : c
        );
      }
    } else if (pocketedQueen) {
      if (strikerPocketed) {
        nextQueenState = 'on-board';
        nextCoins = nextCoins.map((c) =>
          c.id === 'queen' ? { ...c, x: 300, y: 300, pocketed: false } : c
        );
      } else if (pocketedOwn) {
        nextQueenState = `covered-${side}`;
      } else {
        nextQueenState = `pending-cover-${side}`;
      }
    }

    // Striker foul returns one pocketed own coin to center
    if (strikerPocketed) {
      const ownPocketedIdx = nextCoins.findIndex((c) => c.kind === side && c.pocketed);
      if (ownPocketedIdx >= 0) {
        nextCoins = nextCoins.map((c, idx) =>
          idx === ownPocketedIdx ? { ...c, x: 300 + (rng.next() - 0.5) * 18, y: 300 + (rng.next() - 0.5) * 18, pocketed: false } : c
        );
      }
    }

    const whitePocketed = nextCoins.filter((c) => c.kind === 'white' && c.pocketed).length;
    const blackPocketed = nextCoins.filter((c) => c.kind === 'black' && c.pocketed).length;
    const shotCount = state.shotCount + 1;

    let winnerSide: CarromSide | null = null;
    if (whitePocketed === 9 && (nextQueenState === 'covered-white' || nextQueenState === 'covered-black' || nextQueenState === 'on-board')) {
      winnerSide = 'white';
    } else if (blackPocketed === 9 && (nextQueenState === 'covered-white' || nextQueenState === 'covered-black' || nextQueenState === 'on-board')) {
      winnerSide = 'black';
    }

    const hitCap = shotCount >= 44;
    const done = winnerSide !== null || hitCap;
    const keepTurn = !strikerPocketed && (pocketedOwn || pocketedQueen) && !done;
    const nextTurn = keepTurn ? state.turnIndex : (state.turnIndex + 1) % state.players.length;

    const summary = strikerPocketed
      ? 'Striker pocketed! Foul (-1 coin).'
      : pocketedThisShot.length > 0
        ? `Pocketed ${pocketedThisShot.map((p) => p.kind).join(', ')}${keepTurn ? ' — extra shot!' : '.'}`
        : 'No coins pocketed.';

    return {
      ...state,
      turnIndex: nextTurn,
      shotCount,
      coins: nextCoins,
      queenState: nextQueenState,
      whitePocketed,
      blackPocketed,
      lastShotPath: path,
      lastMessage: summary,
      winnerSide: winnerSide ?? (hitCap ? (whitePocketed >= blackPocketed ? 'white' : 'black') : null),
      done,
    };
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const player = state.players[state.turnIndex]!;
    const pIdx = state.turnIndex;
    const base = strikerBaselinePos(pIdx, state.players.length, 0);
    return carromGame.apply(
      state,
      player,
      { type: 'strike', baselineOffset: 0, angleDeg: base.defaultDirDeg, power: 0.7 },
      rng
    );
  },

  view(state) {
    return state;
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    const whiteScore = state.whitePocketed + (state.queenState === 'covered-white' ? 3 : 0);
    const blackScore = state.blackPocketed + (state.queenState === 'covered-black' ? 3 : 0);
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      scores[p] = playerSide(state.players, p) === 'white' ? whiteScore : blackScore;
    }
    const winners = state.winnerSide
      ? state.players.filter((p) => playerSide(state.players, p) === state.winnerSide)
      : undefined;
    return buildScoreResult(state.players, scores, winners ? { winnerIds: winners } : undefined);
  },
};

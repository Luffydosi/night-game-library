import type { Game, GameResult, LiveInputFrame, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const PONG_WIDTH = 800;
export const PONG_HEIGHT = 480;
export const PONG_PADDLE_W = 16;
export const PONG_PADDLE_H = 88;
export const PONG_BALL_R = 10;
export const PONG_LEFT_X = 36;
export const PONG_RIGHT_X = PONG_WIDTH - 36 - PONG_PADDLE_W;
export const PONG_TARGET_SCORE = 11;

export interface PongInputState {
  readonly dy: number;
  readonly aimY?: number | null;
}

export interface PongState {
  readonly players: string[];
  readonly paddleY: Record<string, number>;
  readonly inputs: Record<string, PongInputState>;
  readonly ballX: number;
  readonly ballY: number;
  readonly ballVx: number;
  readonly ballVy: number;
  readonly scores: Record<string, number>;
  readonly hits: number;
  readonly serveTicksRemaining: number;
  readonly targetScore: number;
  readonly tickCount: number;
  readonly winnerId: string | null;
  readonly done: boolean;
  readonly lastEvent: string | null;
}

export type PongMove =
  | { type: 'input'; frame: LiveInputFrame }
  | { type: 'forfeit' };

function serveVelocity(towardIdx: number, rng: Rng): { vx: number; vy: number } {
  const dir = towardIdx === 0 ? -1 : 1;
  const angle = (rng.next() - 0.5) * 0.72;
  const speed = 380;
  return {
    vx: Math.cos(angle) * speed * dir,
    vy: Math.sin(angle) * speed,
  };
}

export const pongGame: Game<PongState, PongMove, { difficulty?: string; targetScore?: number }> = {
  setup(players, settings, rng) {
    const p0 = players[0]!;
    const p1 = players[1]!;
    const targetScore =
      typeof settings?.targetScore === 'number' && settings.targetScore >= 1
        ? Math.min(11, Math.floor(settings.targetScore))
        : settings?.difficulty === 'easy'
          ? 3
          : PONG_TARGET_SCORE;
    const vel = serveVelocity(rng.int(2), rng);
    return {
      players: [p0, p1],
      paddleY: {
        [p0]: PONG_HEIGHT / 2,
        [p1]: PONG_HEIGHT / 2,
      },
      inputs: {
        [p0]: { dy: 0, aimY: null },
        [p1]: { dy: 0, aimY: null },
      },
      ballX: PONG_WIDTH / 2,
      ballY: PONG_HEIGHT / 2,
      ballVx: vel.vx,
      ballVy: vel.vy,
      scores: { [p0]: 0, [p1]: 0 },
      hits: 0,
      serveTicksRemaining: 6,
      targetScore,
      tickCount: 0,
      winnerId: null,
      done: false,
      lastEvent: 'Serve ready — first to ' + targetScore + ' wins!',
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is already finished';
    if (!state.players.includes(player)) return 'You are not seated in this Pong match';
    if (move.type === 'forfeit') return null;
    if (move.type !== 'input' || !move.frame || typeof move.frame.input !== 'object') {
      return 'Invalid live input frame';
    }
    return null;
  },

  apply(state, player, move) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const winnerId = state.players.find((p) => p !== player) ?? state.players[0]!;
      return {
        ...state,
        winnerId,
        done: true,
        lastEvent: 'Player conceded the match.',
      };
    }
    const raw = move.frame.input;
    const dy = Number.isFinite(raw.dy) ? Math.max(-1, Math.min(1, raw.dy)) : 0;
    const aimY =
      typeof raw.aimY === 'number' && Number.isFinite(raw.aimY)
        ? Math.max(0, Math.min(1, raw.aimY))
        : null;
    return {
      ...state,
      inputs: {
        ...state.inputs,
        [player]: { dy, aimY },
      },
    };
  },

  tick(state, dtMs, rng) {
    if (state.done) return state;
    const dt = Math.min(0.1, Math.max(0.005, dtMs / 1000));
    const [p0, p1] = state.players as [string, string];
    const minY = PONG_PADDLE_H / 2 + 8;
    const maxY = PONG_HEIGHT - PONG_PADDLE_H / 2 - 8;
    const paddleSpeed = 460;

    const nextPaddleY: Record<string, number> = {};
    for (const p of [p0, p1]) {
      const curr = state.paddleY[p] ?? PONG_HEIGHT / 2;
      const inp = state.inputs[p];
      let target = curr + (inp?.dy ?? 0) * paddleSpeed * dt;
      if (inp?.aimY !== null && inp?.aimY !== undefined) {
        const desired = inp.aimY * PONG_HEIGHT;
        const delta = desired - curr;
        const step = paddleSpeed * 1.45 * dt;
        target = Math.abs(delta) <= step ? desired : curr + Math.sign(delta) * step;
      }
      nextPaddleY[p] = Math.max(minY, Math.min(maxY, target));
    }

    if (state.serveTicksRemaining > 0) {
      return {
        ...state,
        paddleY: nextPaddleY,
        serveTicksRemaining: state.serveTicksRemaining - 1,
        tickCount: state.tickCount + 1,
      };
    }

    // Substep ball movement twice for clean tunnel-free paddle deflection
    let bx = state.ballX;
    let by = state.ballY;
    let vx = state.ballVx;
    let vy = state.ballVy;
    let hits = state.hits;
    let lastEvent = state.lastEvent;

    const substeps = 2;
    const subDt = dt / substeps;
    for (let s = 0; s < substeps; s++) {
      bx += vx * subDt;
      by += vy * subDt;

      // Top & bottom wall bounce
      if (by - PONG_BALL_R <= 0) {
        by = PONG_BALL_R;
        if (vy < 0) vy = -vy;
      } else if (by + PONG_BALL_R >= PONG_HEIGHT) {
        by = PONG_HEIGHT - PONG_BALL_R;
        if (vy > 0) vy = -vy;
      }

      // Left paddle deflection (p0)
      const p0Y = nextPaddleY[p0]!;
      const leftFace = PONG_LEFT_X + PONG_PADDLE_W;
      if (
        vx < 0 &&
        bx - PONG_BALL_R <= leftFace &&
        bx + PONG_BALL_R >= PONG_LEFT_X &&
        Math.abs(by - p0Y) <= PONG_PADDLE_H / 2 + PONG_BALL_R * 0.65
      ) {
        const offset = Math.max(-1, Math.min(1, (by - p0Y) / (PONG_PADDLE_H / 2)));
        const speed = Math.min(760, Math.hypot(vx, vy) * 1.05 + 12);
        const angle = offset * 1.05;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
        bx = leftFace + PONG_BALL_R;
        hits += 1;
        lastEvent = null;
      }

      // Right paddle deflection (p1)
      const p1Y = nextPaddleY[p1]!;
      if (
        vx > 0 &&
        bx + PONG_BALL_R >= PONG_RIGHT_X &&
        bx - PONG_BALL_R <= PONG_RIGHT_X + PONG_PADDLE_W &&
        Math.abs(by - p1Y) <= PONG_PADDLE_H / 2 + PONG_BALL_R * 0.65
      ) {
        const offset = Math.max(-1, Math.min(1, (by - p1Y) / (PONG_PADDLE_H / 2)));
        const speed = Math.min(760, Math.hypot(vx, vy) * 1.05 + 12);
        const angle = offset * 1.05;
        vx = -Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
        bx = PONG_RIGHT_X - PONG_BALL_R;
        hits += 1;
        lastEvent = null;
      }
    }

    // Check baseline goals
    if (bx + PONG_BALL_R < 0) {
      const nextScore = (state.scores[p1] ?? 0) + 1;
      const scores = { ...state.scores, [p1]: nextScore };
      const done = nextScore >= state.targetScore;
      const vel = serveVelocity(0, rng);
      return {
        ...state,
        paddleY: nextPaddleY,
        ballX: PONG_WIDTH / 2,
        ballY: PONG_HEIGHT / 2,
        ballVx: vel.vx,
        ballVy: vel.vy,
        scores,
        hits,
        serveTicksRemaining: done ? 0 : 8,
        tickCount: state.tickCount + 1,
        winnerId: done ? p1 : null,
        done,
        lastEvent: 'Right side scored!',
      };
    }

    if (bx - PONG_BALL_R > PONG_WIDTH) {
      const nextScore = (state.scores[p0] ?? 0) + 1;
      const scores = { ...state.scores, [p0]: nextScore };
      const done = nextScore >= state.targetScore;
      const vel = serveVelocity(1, rng);
      return {
        ...state,
        paddleY: nextPaddleY,
        ballX: PONG_WIDTH / 2,
        ballY: PONG_HEIGHT / 2,
        ballVx: vel.vx,
        ballVy: vel.vy,
        scores,
        hits,
        serveTicksRemaining: done ? 0 : 8,
        tickCount: state.tickCount + 1,
        winnerId: done ? p0 : null,
        done,
        lastEvent: 'Left side scored!',
      };
    }

    return {
      ...state,
      paddleY: nextPaddleY,
      ballX: bx,
      ballY: by,
      ballVx: vx,
      ballVy: vy,
      hits,
      tickCount: state.tickCount + 1,
      lastEvent,
    };
  },

  view(state) {
    return state;
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    if (state.winnerId) {
      return buildScoreResult(state.players, state.scores, {
        winnerIds: [state.winnerId],
      });
    }
    return buildScoreResult(state.players, state.scores);
  },
};

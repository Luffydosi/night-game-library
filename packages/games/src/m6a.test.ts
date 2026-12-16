import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@ngl/engines';
import {
  pongGame,
  threeSidedPongGame,
  airHockeyGame,
  dartsGame,
  bowlingGame,
} from './index';
import { evaluateDartImpact, sectorTargetPoint } from './darts/rules';
import { computeTenPinTotals } from './bowling/rules';

describe('Batch M6-A physics & live games: unit & 1,000-match simulations', () => {
  it('pong: paddle deflection, scoring, forfeit, and 1,000-match live simulation', () => {
    const rng0 = createSeededRng('pong-unit');
    let s = pongGame.setup(['p1', 'p2'], { difficulty: 'easy' }, rng0);
    expect(s.targetScore).toBe(3);
    expect(pongGame.validate(s, 'stranger', { type: 'forfeit' })).not.toBeNull();
    expect(pongGame.validate(s, 'p1', { type: 'input', frame: { seq: 1, clientTimeMs: 1, input: { dx: 0, dy: -1 } } })).toBeNull();

    // Score goal directly when ball passes baseline
    s = { ...s, serveTicksRemaining: 0, ballX: -20, ballVx: -300 };
    s = pongGame.tick!(s, 50, rng0);
    expect(s.scores.p2).toBe(1);

    // 1,000 live matches
    for (let m = 0; m < 1000; m++) {
      const rng = createSeededRng(`pong-sim-${m}`);
      let st = pongGame.setup(['p1', 'p2'], { difficulty: 'easy' }, rng);
      for (let t = 0; t < 160 && !st.done; t++) {
        // One paddle steers randomly/toward ball, other occasionally misses so rallies resolve briskly
        const dy0 = st.ballY > st.paddleY.p1! ? 1 : -1;
        const dy1 = t % 3 === 0 ? -1 : 1;
        st = pongGame.apply(st, 'p1', { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: 0, dy: dy0 } } }, rng);
        st = pongGame.apply(st, 'p2', { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: 0, dy: dy1 } } }, rng);
        st = pongGame.tick!(st, 50, rng);
      }
      if (!st.done) {
        st = pongGame.apply(st, 'p2', { type: 'forfeit' }, rng);
      }
      const res = pongGame.result(st);
      expect(res).not.toBeNull();
      expect(res!.winnerIds!.length).toBe(1);
    }
  });

  it('three-sided-pong: 3p triangular edges, corner bumpers, elimination & 1,000-match simulation', () => {
    const rng0 = createSeededRng('tp-unit');
    let s = threeSidedPongGame.setup(['p1', 'p2', 'p3'], {}, rng0);
    expect(threeSidedPongGame.validate(s, 'p4', { type: 'forfeit' })).not.toBeNull();
    expect(threeSidedPongGame.validate(s, 'p1', { type: 'input', frame: { seq: 1, clientTimeMs: 1, input: { dx: 0.5, dy: 0 } } })).toBeNull();

    // Eliminating two players via forfeit concludes match for survivor
    s = threeSidedPongGame.apply(s, 'p2', { type: 'forfeit' }, rng0);
    expect(s.done).toBe(false);
    s = threeSidedPongGame.apply(s, 'p3', { type: 'forfeit' }, rng0);
    expect(s.done).toBe(true);
    expect(threeSidedPongGame.result(s)?.winnerIds).toEqual(['p1']);

    for (let m = 0; m < 1000; m++) {
      const rng = createSeededRng(`tp-sim-${m}`);
      let st = threeSidedPongGame.setup(['p1', 'p2', 'p3'], { difficulty: 'easy' }, rng);
      for (let t = 0; t < 180 && !st.done; t++) {
        for (const p of st.players) {
          if ((st.lives[p] ?? 0) > 0 && t % 4 === 0) {
            st = threeSidedPongGame.apply(
              st,
              p,
              { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: rng.next() * 2 - 1, dy: 0 } } },
              rng
            );
          }
        }
        st = threeSidedPongGame.tick!(st, 50, rng);
      }
      if (!st.done) {
        const alive = st.players.filter((p) => (st.lives[p] ?? 0) > 0);
        for (let i = 1; i < alive.length && !st.done; i++) {
          st = threeSidedPongGame.apply(st, alive[i]!, { type: 'forfeit' }, rng);
        }
      }
      expect(threeSidedPongGame.result(st)).not.toBeNull();
    }
  });

  it('air-hockey: half-rink mallet clamp, puck goals & 1,000-match physics simulation', () => {
    const rng0 = createSeededRng('ah-unit');
    let s = airHockeyGame.setup(['p1', 'p2'], { difficulty: 'easy' }, rng0);
    expect(airHockeyGame.validate(s, 'p3', { type: 'forfeit' })).not.toBeNull();
    // Moving left mallet deep right must clamp strictly at center line
    s = airHockeyGame.apply(s, 'p1', { type: 'input', frame: { seq: 1, clientTimeMs: 1, input: { dx: 1, dy: 0, aimX: 0.9, aimY: 0.5 } } }, rng0);
    for (let t = 0; t < 20; t++) s = airHockeyGame.tick!(s, 50, rng0);
    const m0 = s.world.bodies.find((b) => b.id === 'mallet-p1')!;
    expect(m0.x).toBeLessThanOrEqual(400);

    for (let m = 0; m < 1000; m++) {
      const rng = createSeededRng(`ah-sim-${m}`);
      let st = airHockeyGame.setup(['p1', 'p2'], { difficulty: 'easy' }, rng);
      for (let t = 0; t < 120 && !st.done; t++) {
        if (t % 5 === 0) {
          st = airHockeyGame.apply(
            st,
            'p1',
            { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: rng.next() * 2 - 1, dy: rng.next() * 2 - 1 } } },
            rng
          );
          st = airHockeyGame.apply(
            st,
            'p2',
            { type: 'input', frame: { seq: t + 1, clientTimeMs: t * 50, input: { dx: rng.next() * 2 - 1, dy: rng.next() * 2 - 1 } } },
            rng
          );
        }
        st = airHockeyGame.tick!(st, 50, rng);
      }
      if (!st.done) {
        st = airHockeyGame.apply(st, 'p2', { type: 'forfeit' }, rng);
      }
      const res = airHockeyGame.result(st);
      expect(res).not.toBeNull();
      expect(res!.winnerIds!.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('darts: rings, Double-Out Bust rules & 1,000-match sim at 2-5p', () => {
    expect(evaluateDartImpact(0, 0)).toMatchObject({ ring: 'inner-bull', points: 50, isDoubleOutValid: true });
    expect(evaluateDartImpact(0.1, 0)).toMatchObject({ ring: 'outer-bull', points: 25, isDoubleOutValid: false });
    const t20 = sectorTargetPoint(20, 0.565);
    expect(evaluateDartImpact(t20.x, t20.y)).toMatchObject({ sector: 20, multiplier: 3, points: 60 });
    const d16 = sectorTargetPoint(16, 0.885);
    expect(evaluateDartImpact(d16.x, d16.y)).toMatchObject({ sector: 16, multiplier: 2, points: 32, isDoubleOutValid: true });

    // Bust test: 40 remaining on Double-Out, hitting Triple 20 busts back to 40
    const rng0 = createSeededRng('darts-bust');
    let s = dartsGame.setup(['p1', 'p2'], { doubleOut: true }, rng0);
    s = { ...s, remaining: { p1: 40, p2: 501 }, visitStartScore: 40, scatterSigma: 0 };
    s = dartsGame.apply(s, 'p1', { type: 'throw', targetX: t20.x, targetY: t20.y }, rng0);
    expect(s.remaining.p1).toBe(40);
    expect(s.turnIndex).toBe(1);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`darts-${count}-${m}`);
        let st = dartsGame.setup(players, { difficulty: m % 2 === 0 ? 'easy' : 'medium' }, rng);
        let guard = 0;
        while (!st.done && guard++ < 400) {
          const active = st.players[st.turnIndex]!;
          const rem = st.remaining[active]!;
          let target = t20;
          if (rem === 50) target = { x: 0, y: 0 };
          else if (rem <= 40 && rem % 2 === 0) target = sectorTargetPoint(rem / 2, 0.885);
          else if (rem <= 20) target = sectorTargetPoint(rem, 0.35);
          st = dartsGame.apply(st, active, { type: 'throw', targetX: target.x, targetY: target.y }, rng);
        }
        const res = dartsGame.result(st);
        expect(res).not.toBeNull();
      }
    }
  });

  it('bowling: official 10-frame strike/spare/300 math & 1,000-match physics sim at 2-5p', () => {
    // Perfect 300 game (12 strikes)
    const perfect = computeTenPinTotals(Array(12).fill(10));
    expect(perfect.totalScore).toBe(300);
    expect(perfect.finished).toBe(true);
    // All spares with 5s (21 rolls of 5 = 150)
    const spares = computeTenPinTotals(Array(21).fill(5));
    expect(spares.totalScore).toBe(150);
    expect(spares.finished).toBe(true);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      for (let m = 0; m < 1000; m++) {
        const rng = createSeededRng(`bowl-${count}-${m}`);
        let st = bowlingGame.setup(players, {}, rng);
        let guard = 0;
        while (!st.done && guard++ < 150) {
          const active = st.players[st.turnIndex]!;
          const laneX = rng.int(5) * 12 - 24;
          const angleDeg = rng.int(5) * 3 - 6;
          st = bowlingGame.apply(
            st,
            active,
            { type: 'roll', laneX, angleDeg, spin: 0, power: 0.9 },
            rng
          );
        }
        const res = bowlingGame.result(st);
        expect(res).not.toBeNull();
        for (const p of players) {
          expect(res!.scores[p]).toBeGreaterThanOrEqual(0);
          expect(res!.scores[p]).toBeLessThanOrEqual(300);
        }
      }
    }
  }, 60000);
});

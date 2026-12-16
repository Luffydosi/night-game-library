import { describe, expect, it } from 'vitest';
import {
  addPlayerToWinnerStays,
  createWinnerStaysQueue,
  removePlayerFromWinnerStays,
  rotateWinnerStays,
} from './winnerStays';

describe('winnerStays queue', () => {
  it('rotates losers to the back of the waiting queue and promotes challengers', () => {
    let q = createWinnerStaysQueue(['p1', 'p2', 'p3', 'p4'], 2);
    expect(q.activePlayers).toEqual(['p1', 'p2']);
    expect(q.waitingQueue).toEqual(['p3', 'p4']);

    // p2 wins round 1
    q = rotateWinnerStays(q, ['p2']);
    expect(q.activePlayers).toEqual(['p2', 'p3']);
    expect(q.waitingQueue).toEqual(['p4', 'p1']);
    expect(q.streaks.p2).toBe(1);
    expect(q.streaks.p1).toBe(0);
    expect(q.round).toBe(2);

    // Full tie while challengers wait still lets challenger in
    q = rotateWinnerStays(q, ['p2', 'p3']);
    expect(q.activePlayers).toEqual(['p2', 'p4']);
    expect(q.waitingQueue).toEqual(['p1', 'p3']);
  });

  it('supports players joining and leaving cleanly', () => {
    let q = createWinnerStaysQueue(['p1', 'p2', 'p3'], 2);
    q = addPlayerToWinnerStays(q, 'p4');
    expect(q.waitingQueue).toEqual(['p3', 'p4']);

    q = removePlayerFromWinnerStays(q, 'p1');
    expect(q.activePlayers).toEqual(['p2', 'p3']);
    expect(q.waitingQueue).toEqual(['p4']);
  });
});

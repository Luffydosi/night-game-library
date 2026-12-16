import { describe, expect, it } from 'vitest';
import { computeNightPoints } from './nightPoints';

describe('computeNightPoints', () => {
  it('awards 0 Night Points to everyone for nonCompetitive games', () => {
    const pts = computeNightPoints(['p1', 'p2', 'p3'], {
      scores: { p1: 10, p2: 5, p3: 1 },
      nonCompetitive: true,
    });
    expect(pts).toEqual({ p1: 0, p2: 0, p3: 0 });
  });

  it('awards 2 Night Points on co-op win and 0 on co-op loss', () => {
    expect(
      computeNightPoints(['a', 'b', 'c', 'd'], {
        scores: { a: 0, b: 0, c: 0, d: 0 },
        coopWin: true,
      })
    ).toEqual({ a: 2, b: 2, c: 2, d: 2 });

    expect(
      computeNightPoints(['a', 'b'], {
        scores: { a: 0, b: 0 },
        coopWin: false,
      })
    ).toEqual({ a: 0, b: 0 });
  });

  it('computes competitive descending rankings without ties (N down to 1)', () => {
    const pts = computeNightPoints(['p1', 'p2', 'p3', 'p4'], {
      scores: { p1: 15, p2: 40, p3: 25, p4: 5 },
    });
    expect(pts).toEqual({ p2: 4, p3: 3, p1: 2, p4: 1 });
  });

  it('supports ascending rankOrder for lowest-score-wins games', () => {
    const pts = computeNightPoints(['p1', 'p2', 'p3', 'p4'], {
      scores: { p1: 5, p2: 12, p3: 12, p4: 30 },
      rankOrder: 'asc',
    });
    expect(pts).toEqual({ p1: 4, p2: 2.5, p3: 2.5, p4: 1 });
  });

  it('splits Night Points fractionally across tied positions', () => {
    // 4-way tie in 4-player game: (4+3+2+1)/4 = 2.5
    expect(
      computeNightPoints(['a', 'b', 'c', 'd'], {
        scores: { a: 10, b: 10, c: 10, d: 10 },
      })
    ).toEqual({ a: 2.5, b: 2.5, c: 2.5, d: 2.5 });

    // 3-way tie for 2nd in 5-player game: positions 2,3,4 -> (4+3+2)/3 = 3
    expect(
      computeNightPoints(['p1', 'p2', 'p3', 'p4', 'p5'], {
        scores: { p1: 50, p2: 20, p3: 20, p4: 20, p5: 5 },
      })
    ).toEqual({ p1: 5, p2: 3, p3: 3, p4: 3, p5: 1 });
  });

  it('respects explicit placements tie-groups', () => {
    const pts = computeNightPoints(['p1', 'p2', 'p3', 'p4'], {
      scores: { p1: 0, p2: 0, p3: 0, p4: 0 },
      placements: [['p3', 'p1'], ['p2'], ['p4']],
    });
    expect(pts).toEqual({ p3: 3.5, p1: 3.5, p2: 2, p4: 1 });
  });
});

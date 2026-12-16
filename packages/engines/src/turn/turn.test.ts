import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../core/rng';
import {
  addResources,
  advanceTurn,
  allNeighbors,
  createGrid,
  createResourceBank,
  createTurnOrder,
  currentTurnPlayer,
  detectLineInARow,
  diagonalNeighbors,
  getGridCell,
  hexDistance,
  hexNeighbors,
  orthogonalNeighbors,
  reverseTurnDirection,
  rollDice,
  setGridCell,
  setPlayerSkipped,
  setTurnPhase,
  spendResources,
  sumDice,
  transferResources,
} from './index';

describe('turn engine', () => {
  it('manages turn order, skipping, direction reversal, and round counting', () => {
    let order = createTurnOrder(['p1', 'p2', 'p3']);
    expect(currentTurnPlayer(order)).toBe('p1');
    expect(order.round).toBe(1);

    order = setPlayerSkipped(order, 'p2', true);
    order = advanceTurn(order);
    expect(currentTurnPlayer(order)).toBe('p3');

    order = advanceTurn(order);
    expect(currentTurnPlayer(order)).toBe('p1');
    expect(order.round).toBe(2);

    order = reverseTurnDirection(order);
    order = advanceTurn(order);
    expect(currentTurnPlayer(order)).toBe('p3');

    order = setTurnPhase(order, 'scoring');
    expect(order.phase).toBe('scoring');
  });

  it('provides grid helpers, neighbor lookups, hex math, and line-in-a-row detection', () => {
    let grid = createGrid<string | null>(4, 4, null);
    grid = setGridCell(grid, 0, 0, 'X');
    grid = setGridCell(grid, 1, 1, 'X');
    grid = setGridCell(grid, 2, 2, 'X');
    expect(getGridCell(grid, 1, 1)).toBe('X');
    expect(getGridCell(grid, 9, 9)).toBeUndefined();

    const line = detectLineInARow(grid, 3);
    expect(line?.value).toBe('X');
    expect(line?.cells).toEqual([
      { row: 0, col: 0 },
      { row: 1, col: 1 },
      { row: 2, col: 2 },
    ]);

    expect(orthogonalNeighbors(0, 0, 4, 4)).toHaveLength(2);
    expect(diagonalNeighbors(1, 1, 4, 4)).toHaveLength(4);
    expect(allNeighbors(1, 1, 4, 4)).toHaveLength(8);
    expect(hexNeighbors(0, 0)).toHaveLength(6);
    expect(hexDistance({ q: 0, r: 0 }, { q: 2, r: -1 })).toBe(2);
  });

  it('rolls dice deterministically and manages resource banks', () => {
    const rng = createSeededRng('dice');
    const dice = rollDice(5, 6, rng);
    expect(dice).toHaveLength(5);
    for (const d of dice) {
      expect(d).toBeGreaterThanOrEqual(1);
      expect(d).toBeLessThanOrEqual(6);
    }
    expect(sumDice(dice)).toBe(dice.reduce((a, b) => a + b, 0));

    let bankA = createResourceBank({ wood: 3, brick: 2 });
    let bankB = createResourceBank({ ore: 1 });
    expect(spendResources(bankA, { wood: 4 })).toBeNull();
    bankA = addResources(bankA, { wood: 1 });
    const xfer = transferResources(bankA, bankB, { wood: 2, brick: 1 });
    expect(xfer).not.toBeNull();
    expect(xfer!.from).toEqual({ wood: 2, brick: 1 });
    expect(xfer!.to).toEqual({ ore: 1, wood: 2, brick: 1 });
  });
});

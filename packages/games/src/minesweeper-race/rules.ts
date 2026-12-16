import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const MS_ROWS = 9;
export const MS_COLS = 9;
export const MS_MINES = 10;
export const MS_SAFE_TOTAL = MS_ROWS * MS_COLS - MS_MINES; // 71

export type MinesweeperCellView =
  | 'hidden'
  | 'flagged'
  | 'mine'
  | 0
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8;

export type MinesweeperMove =
  | { type: 'reveal'; row: number; col: number }
  | { type: 'toggle_flag'; row: number; col: number }
  | { type: 'chord'; row: number; col: number }
  | { type: 'forfeit' };

export interface MinesweeperPlayerProgress {
  revealed: boolean[][];
  flagged: boolean[][];
  revealedCount: number;
  flagCount: number;
  busted: boolean;
  forfeited: boolean;
  hitMine: { row: number; col: number } | null;
}

export interface MinesweeperRaceState {
  players: string[];
  rows: number;
  cols: number;
  mineCount: number;
  safeTotal: number;
  mines: boolean[][];
  counts: number[][];
  startCell: { row: number; col: number };
  progress: Record<string, MinesweeperPlayerProgress>;
  winnerId: string | null;
  done: boolean;
  lastAction: string;
}

export interface MinesweeperOpponentSummary {
  revealedCount: number;
  flagCount: number;
  busted: boolean;
  forfeited: boolean;
}

export interface MinesweeperRaceViewState {
  players: string[];
  rows: number;
  cols: number;
  mineCount: number;
  safeTotal: number;
  startCell: { row: number; col: number };
  grid: MinesweeperCellView[][];
  revealedCount: number;
  flagCount: number;
  busted: boolean;
  forfeited: boolean;
  hitMine: { row: number; col: number } | null;
  opponents: Record<string, MinesweeperOpponentSummary>;
  winnerId: string | null;
  done: boolean;
  scores: Record<string, number> | null;
  lastAction: string;
}

function makeBoolGrid(fill = false): boolean[][] {
  return Array.from({ length: MS_ROWS }, () => Array<boolean>(MS_COLS).fill(fill));
}

function cloneBoolGrid(grid: readonly (readonly boolean[])[]): boolean[][] {
  return grid.map((row) => [...row]);
}

function isValidCoord(row: unknown, col: unknown): row is number {
  return (
    typeof row === 'number' &&
    typeof col === 'number' &&
    Number.isInteger(row) &&
    Number.isInteger(col) &&
    row >= 0 &&
    row < MS_ROWS &&
    col >= 0 &&
    col < MS_COLS
  );
}

function forEachNeighbor(row: number, col: number, fn: (nr: number, nc: number) => void): void {
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < MS_ROWS && nc >= 0 && nc < MS_COLS) {
        fn(nr, nc);
      }
    }
  }
}

function computeCounts(mines: readonly (readonly boolean[])[]): number[][] {
  const counts = Array.from({ length: MS_ROWS }, () => Array<number>(MS_COLS).fill(0));
  for (let r = 0; r < MS_ROWS; r++) {
    for (let c = 0; c < MS_COLS; c++) {
      if (mines[r]![c]) continue;
      let adj = 0;
      forEachNeighbor(r, c, (nr, nc) => {
        if (mines[nr]![nc]) adj++;
      });
      counts[r]![c] = adj;
    }
  }
  return counts;
}

function floodReveal(
  startRow: number,
  startCol: number,
  mines: readonly (readonly boolean[])[],
  counts: readonly (readonly number[])[],
  revealed: boolean[][],
  flagged: readonly (readonly boolean[])[]
): number {
  if (mines[startRow]![startCol] || revealed[startRow]![startCol] || flagged[startRow]![startCol]) {
    return 0;
  }
  const queue: Array<[number, number]> = [[startRow, startCol]];
  revealed[startRow]![startCol] = true;
  let newlyRevealed = 1;

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    if (counts[r]![c] !== 0) continue;
    forEachNeighbor(r, c, (nr, nc) => {
      if (!mines[nr]![nc] && !revealed[nr]![nc] && !flagged[nr]![nc]) {
        revealed[nr]![nc] = true;
        newlyRevealed++;
        if (counts[nr]![nc] === 0) {
          queue.push([nr, nc]);
        }
      }
    });
  }
  return newlyRevealed;
}

function countFlagsAround(
  row: number,
  col: number,
  flagged: readonly (readonly boolean[])[]
): number {
  let total = 0;
  forEachNeighbor(row, col, (nr, nc) => {
    if (flagged[nr]![nc]) total++;
  });
  return total;
}

function countUnflaggedHiddenAround(
  row: number,
  col: number,
  revealed: readonly (readonly boolean[])[],
  flagged: readonly (readonly boolean[])[]
): number {
  let total = 0;
  forEachNeighbor(row, col, (nr, nc) => {
    if (!revealed[nr]![nc] && !flagged[nr]![nc]) total++;
  });
  return total;
}

function buildMinefield(rng: Rng): {
  mines: boolean[][];
  counts: number[][];
  startCell: { row: number; col: number };
  initialRevealed: boolean[][];
  initialRevealedCount: number;
} {
  let best: {
    mines: boolean[][];
    counts: number[][];
    startCell: { row: number; col: number };
    initialRevealed: boolean[][];
    initialRevealedCount: number;
  } | null = null;

  for (let attempt = 0; attempt < 32; attempt++) {
    const startRow = rng.int(MS_ROWS);
    const startCol = rng.int(MS_COLS);
    const candidates: Array<[number, number]> = [];
    for (let r = 0; r < MS_ROWS; r++) {
      for (let c = 0; c < MS_COLS; c++) {
        if (Math.abs(r - startRow) <= 1 && Math.abs(c - startCol) <= 1) continue;
        candidates.push([r, c]);
      }
    }
    const shuffled = rng.shuffle(candidates);
    const mines = makeBoolGrid(false);
    for (let i = 0; i < MS_MINES; i++) {
      const [mr, mc] = shuffled[i]!;
      mines[mr]![mc] = true;
    }
    const counts = computeCounts(mines);
    const initialRevealed = makeBoolGrid(false);
    const emptyFlags = makeBoolGrid(false);
    const initialRevealedCount = floodReveal(startRow, startCol, mines, counts, initialRevealed, emptyFlags);

    const candidate = {
      mines,
      counts,
      startCell: { row: startRow, col: startCol },
      initialRevealed,
      initialRevealedCount,
    };

    if (initialRevealedCount >= 1 && initialRevealedCount <= MS_SAFE_TOTAL - 12) {
      return candidate;
    }
    if (
      best === null ||
      (initialRevealedCount < MS_SAFE_TOTAL && initialRevealedCount < best.initialRevealedCount)
    ) {
      best = candidate;
    }
  }

  if (best && best.initialRevealedCount < MS_SAFE_TOTAL) {
    return best;
  }

  // Deterministic fallback ensuring start (0,0) is 0-neighbor and < MS_SAFE_TOTAL cells open
  const mines = makeBoolGrid(false);
  const fallbackCoords: Array<[number, number]> = [
    [0, 3], [1, 3], [2, 3], [3, 0], [3, 1],
    [3, 2], [3, 3], [5, 5], [6, 7], [7, 2],
  ];
  for (const [mr, mc] of fallbackCoords) {
    mines[mr]![mc] = true;
  }
  const counts = computeCounts(mines);
  const initialRevealed = makeBoolGrid(false);
  const emptyFlags = makeBoolGrid(false);
  const initialRevealedCount = floodReveal(0, 0, mines, counts, initialRevealed, emptyFlags);
  return {
    mines,
    counts,
    startCell: { row: 0, col: 0 },
    initialRevealed,
    initialRevealedCount,
  };
}

function computeScores(state: MinesweeperRaceState): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const p of state.players) {
    const prog = state.progress[p]!;
    scores[p] = p === state.winnerId ? 100 : prog.revealedCount;
  }
  return scores;
}

function isPlayerFinished(prog: MinesweeperPlayerProgress): boolean {
  return prog.busted || prog.forfeited;
}

function cloneProgress(prog: MinesweeperPlayerProgress): MinesweeperPlayerProgress {
  return {
    revealed: cloneBoolGrid(prog.revealed),
    flagged: cloneBoolGrid(prog.flagged),
    revealedCount: prog.revealedCount,
    flagCount: prog.flagCount,
    busted: prog.busted,
    forfeited: prog.forfeited,
    hitMine: prog.hitMine ? { ...prog.hitMine } : null,
  };
}

function finalizeIfAllStopped(state: MinesweeperRaceState): MinesweeperRaceState {
  if (state.done) return state;
  const allStopped = state.players.every((p) => isPlayerFinished(state.progress[p]!));
  if (!allStopped) return state;
  return {
    ...state,
    done: true,
    winnerId: null,
  };
}

export const minesweeperRaceGame: Game<
  MinesweeperRaceState,
  MinesweeperMove,
  Record<string, never>
> = {
  setup(players, _s, rng) {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`Minesweeper Race supports 2-5 players, got ${players.length}`);
    }
    const field = buildMinefield(rng);
    const progress: Record<string, MinesweeperPlayerProgress> = {};
    for (const p of players) {
      progress[p] = {
        revealed: cloneBoolGrid(field.initialRevealed),
        flagged: makeBoolGrid(false),
        revealedCount: field.initialRevealedCount,
        flagCount: 0,
        busted: false,
        forfeited: false,
        hitMine: null,
      };
    }
    return {
      players: [...players],
      rows: MS_ROWS,
      cols: MS_COLS,
      mineCount: MS_MINES,
      safeTotal: MS_SAFE_TOTAL,
      mines: field.mines,
      counts: field.counts,
      startCell: field.startCell,
      progress,
      winnerId: null,
      done: false,
      lastAction: `Race started with ${field.initialRevealedCount}/${MS_SAFE_TOTAL} safe tiles open`,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is already finished';
    const prog = state.progress[player];
    if (!prog) return 'Unknown player';
    if (prog.busted) return 'You already hit a mine';
    if (prog.forfeited) return 'You already forfeited';

    if (move.type === 'forfeit') return null;

    if (!isValidCoord(move.row, move.col)) return 'Coordinates out of bounds';

    const { row, col } = move;
    const isRevealed = prog.revealed[row]![col]!;
    const isFlagged = prog.flagged[row]![col]!;

    if (move.type === 'reveal') {
      if (isRevealed) return 'Cell is already revealed';
      if (isFlagged) return 'Unflag cell before revealing';
      return null;
    }

    if (move.type === 'toggle_flag') {
      if (isRevealed) return 'Cannot flag an already revealed cell';
      return null;
    }

    if (move.type === 'chord') {
      if (!isRevealed) return 'Can only chord an opened numbered cell';
      const num = state.counts[row]![col]!;
      if (num <= 0) return 'Can only chord cells with adjacent mines';
      const adjFlags = countFlagsAround(row, col, prog.flagged);
      if (adjFlags !== num) {
        return `Need ${num} adjacent flags to chord (currently ${adjFlags})`;
      }
      const unflaggedHidden = countUnflaggedHiddenAround(row, col, prog.revealed, prog.flagged);
      if (unflaggedHidden === 0) return 'No hidden unflagged neighbors to chord';
      return null;
    }

    return 'Unknown move type';
  },

  apply(state, player, move, _rng) {
    const prevProg = state.progress[player]!;
    const prog = cloneProgress(prevProg);
    const nextProgress = { ...state.progress, [player]: prog };

    if (move.type === 'forfeit') {
      prog.forfeited = true;
      return finalizeIfAllStopped({
        ...state,
        progress: nextProgress,
        lastAction: `${player} forfeited (${prog.revealedCount}/${MS_SAFE_TOTAL})`,
      });
    }

    if (move.type === 'toggle_flag') {
      const wasFlagged = prog.flagged[move.row]![move.col]!;
      prog.flagged[move.row]![move.col] = !wasFlagged;
      prog.flagCount += wasFlagged ? -1 : 1;
      return {
        ...state,
        progress: nextProgress,
        lastAction: `${player} ${wasFlagged ? 'unflagged' : 'flagged'} (${move.row + 1},${move.col + 1})`,
      };
    }

    if (move.type === 'reveal') {
      if (state.mines[move.row]![move.col]) {
        prog.busted = true;
        prog.hitMine = { row: move.row, col: move.col };
        return finalizeIfAllStopped({
          ...state,
          progress: nextProgress,
          lastAction: `${player} hit a mine at (${move.row + 1},${move.col + 1})`,
        });
      }

      const gained = floodReveal(
        move.row,
        move.col,
        state.mines,
        state.counts,
        prog.revealed,
        prog.flagged
      );
      prog.revealedCount += gained;

      if (prog.revealedCount >= state.safeTotal) {
        return {
          ...state,
          progress: nextProgress,
          winnerId: player,
          done: true,
          lastAction: `${player} cleared all ${state.safeTotal} safe tiles!`,
        };
      }

      return {
        ...state,
        progress: nextProgress,
        lastAction: `${player} revealed +${gained} (${prog.revealedCount}/${state.safeTotal})`,
      };
    }

    // move.type === 'chord'
    const targets: Array<[number, number]> = [];
    forEachNeighbor(move.row, move.col, (nr, nc) => {
      if (!prog.revealed[nr]![nc] && !prog.flagged[nr]![nc]) {
        targets.push([nr, nc]);
      }
    });

    for (const [nr, nc] of targets) {
      if (state.mines[nr]![nc]) {
        prog.busted = true;
        prog.hitMine = { row: nr, col: nc };
        return finalizeIfAllStopped({
          ...state,
          progress: nextProgress,
          lastAction: `${player} hit a mine while chording (${move.row + 1},${move.col + 1})`,
        });
      }
    }

    let gained = 0;
    for (const [nr, nc] of targets) {
      gained += floodReveal(nr, nc, state.mines, state.counts, prog.revealed, prog.flagged);
    }
    prog.revealedCount += gained;

    if (prog.revealedCount >= state.safeTotal) {
      return {
        ...state,
        progress: nextProgress,
        winnerId: player,
        done: true,
        lastAction: `${player} cleared all ${state.safeTotal} safe tiles!`,
      };
    }

    return {
      ...state,
      progress: nextProgress,
      lastAction: `${player} chorded +${gained} (${prog.revealedCount}/${state.safeTotal})`,
    };
  },

  view(state, viewer): MinesweeperRaceViewState {
    const prog = state.progress[viewer];
    // STRICT HIDDEN INFO: Never expose mines unless this viewer busted OR state.done === true.
    const canShowMines = Boolean(prog?.busted) || state.done;

    const grid: MinesweeperCellView[][] = Array.from({ length: state.rows }, (_, r) =>
      Array.from({ length: state.cols }, (_, c): MinesweeperCellView => {
        if (prog?.revealed[r]![c]) {
          return state.counts[r]![c]! as MinesweeperCellView;
        }
        if (canShowMines && state.mines[r]![c]) {
          return 'mine';
        }
        if (prog?.flagged[r]![c]) {
          return 'flagged';
        }
        return 'hidden';
      })
    );

    const opponents: Record<string, MinesweeperOpponentSummary> = {};
    for (const p of state.players) {
      const pProg = state.progress[p]!;
      opponents[p] = {
        revealedCount: pProg.revealedCount,
        flagCount: pProg.flagCount,
        busted: pProg.busted,
        forfeited: pProg.forfeited,
      };
    }

    return {
      players: state.players,
      rows: state.rows,
      cols: state.cols,
      mineCount: state.mineCount,
      safeTotal: state.safeTotal,
      startCell: state.startCell,
      grid,
      revealedCount: prog?.revealedCount ?? 0,
      flagCount: prog?.flagCount ?? 0,
      busted: prog?.busted ?? false,
      forfeited: prog?.forfeited ?? false,
      hitMine: canShowMines && prog?.hitMine ? { ...prog.hitMine } : null,
      opponents,
      winnerId: state.winnerId,
      done: state.done,
      scores: state.done ? computeScores(state) : null,
      lastAction: state.lastAction,
    };
  },

  result(state) {
    if (!state.done) return null;
    const scores = computeScores(state);
    return buildScoreResult(state.players, scores, {
      rankOrder: 'desc',
      ...(state.winnerId ? { winnerIds: [state.winnerId] } : {}),
    });
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    let next = state;
    for (const p of state.players) {
      if (next.done) break;
      const prog = next.progress[p]!;
      if (isPlayerFinished(prog)) continue;

      const safeUnflagged: Array<[number, number]> = [];
      const safeFlagged: Array<[number, number]> = [];
      for (let r = 0; r < next.rows; r++) {
        for (let c = 0; c < next.cols; c++) {
          if (!next.mines[r]![c] && !prog.revealed[r]![c]) {
            if (prog.flagged[r]![c]) safeFlagged.push([r, c]);
            else safeUnflagged.push([r, c]);
          }
        }
      }

      if (safeUnflagged.length > 0) {
        const [r, c] = rng.pick(safeUnflagged);
        next = minesweeperRaceGame.apply(next, p, { type: 'reveal', row: r, col: c }, rng);
      } else if (safeFlagged.length > 0) {
        const [r, c] = rng.pick(safeFlagged);
        next = minesweeperRaceGame.apply(next, p, { type: 'toggle_flag', row: r, col: c }, rng);
        next = minesweeperRaceGame.apply(next, p, { type: 'reveal', row: r, col: c }, rng);
      } else {
        next = minesweeperRaceGame.apply(next, p, { type: 'forfeit' }, rng);
      }
    }
    return next;
  },
};

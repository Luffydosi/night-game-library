import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const AZUL_COLORS = ['blue', 'yellow', 'red', 'black', 'teal'] as const;
export type AzulColor = (typeof AZUL_COLORS)[number];

// Official staggered 5x5 Wall color pattern per row
export const AZUL_WALL_PATTERN: readonly (readonly AzulColor[])[] = [
  ['blue', 'yellow', 'red', 'black', 'teal'],
  ['teal', 'blue', 'yellow', 'red', 'black'],
  ['black', 'teal', 'blue', 'yellow', 'red'],
  ['red', 'black', 'teal', 'blue', 'yellow'],
  ['yellow', 'red', 'black', 'teal', 'blue'],
];

const FLOOR_PENALTIES = [-1, -1, -2, -2, -2, -3, -3] as const;

export interface AzulPatternLine {
  color: AzulColor | null;
  count: number;
}

export interface AzulPlayerBoard {
  patternLines: AzulPatternLine[]; // length 5 (capacities 1..5)
  wall: boolean[][]; // 5x5
  floorCount: number;
  hasFirstMarker: boolean;
  score: number;
}

export interface AzulState {
  players: string[];
  bag: AzulColor[];
  lid: AzulColor[];
  factories: AzulColor[][];
  center: AzulColor[];
  firstMarkerAvailable: boolean;
  nextStartIndex: number;
  boards: Record<string, AzulPlayerBoard>;
  turnIndex: number;
  round: number;
  done: boolean;
  lastAction: string;
}

export type AzulMove = {
  type: 'draft';
  source: 'center' | number;
  color: AzulColor;
  targetLine: 'floor' | 0 | 1 | 2 | 3 | 4;
};

function buildBag(rng: Rng): AzulColor[] {
  const bag: AzulColor[] = [];
  for (const c of AZUL_COLORS) {
    for (let i = 0; i < 20; i++) bag.push(c);
  }
  return rng.shuffle(bag);
}

function drawFromBag(bag: AzulColor[], lid: AzulColor[], rng: Rng): AzulColor | null {
  if (bag.length === 0 && lid.length > 0) {
    const refilled = rng.shuffle(lid);
    bag.push(...refilled);
    lid.length = 0;
  }
  return bag.pop() ?? null;
}

function refillFactories(
  factoryCount: number,
  bag: AzulColor[],
  lid: AzulColor[],
  rng: Rng,
): AzulColor[][] {
  const factories: AzulColor[][] = [];
  for (let i = 0; i < factoryCount; i++) {
    const f: AzulColor[] = [];
    for (let j = 0; j < 4; j++) {
      const tile = drawFromBag(bag, lid, rng);
      if (tile) f.push(tile);
    }
    factories.push(f);
  }
  return factories;
}

function scoreWallPlacement(wall: boolean[][], r: number, c: number): number {
  let hCount = 1;
  for (let cc = c - 1; cc >= 0 && wall[r]![cc]; cc--) hCount++;
  for (let cc = c + 1; cc < 5 && wall[r]![cc]; cc++) hCount++;

  let vCount = 1;
  for (let rr = r - 1; rr >= 0 && wall[rr]![c]; rr--) vCount++;
  for (let rr = r + 1; rr < 5 && wall[rr]![c]; rr++) vCount++;

  if (hCount > 1 && vCount > 1) return hCount + vCount;
  if (hCount > 1) return hCount;
  if (vCount > 1) return vCount;
  return 1;
}

export function canPlaceAzulColorOnLine(board: AzulPlayerBoard, lineIdx: number, color: AzulColor): boolean {
  const line = board.patternLines[lineIdx]!;
  if (line.count >= lineIdx + 1) return false;
  if (line.color !== null && line.color !== color) return false;
  const colIdx = AZUL_WALL_PATTERN[lineIdx]!.indexOf(color);
  if (board.wall[lineIdx]![colIdx]) return false;
  return true;
}

export const azulGame: Game<AzulState, AzulMove, Record<string, never>> = {
  setup(players, _s, rng) {
    const bag = buildBag(rng);
    const lid: AzulColor[] = [];
    const factoryCount = players.length === 2 ? 5 : players.length === 3 ? 7 : 9;
    const factories = refillFactories(factoryCount, bag, lid, rng);
    const boards: Record<string, AzulPlayerBoard> = {};
    for (const p of players) {
      boards[p] = {
        patternLines: Array.from({ length: 5 }, () => ({ color: null, count: 0 })),
        wall: Array.from({ length: 5 }, () => Array(5).fill(false)),
        floorCount: 0,
        hasFirstMarker: false,
        score: 0,
      };
    }
    return {
      players: [...players],
      bag,
      lid,
      factories,
      center: [],
      firstMarkerAvailable: true,
      nextStartIndex: 0,
      boards,
      turnIndex: 0,
      round: 1,
      done: false,
      lastAction: 'Round 1 started',
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'draft') return 'Invalid move';
    if (!AZUL_COLORS.includes(move.color)) return 'Invalid color';

    if (move.source === 'center') {
      if (!state.center.includes(move.color)) return 'Color not in center';
    } else if (Number.isInteger(move.source) && move.source >= 0 && move.source < state.factories.length) {
      if (!state.factories[move.source]!.includes(move.color)) return 'Color not in selected factory';
    } else {
      return 'Invalid factory source';
    }

    if (move.targetLine !== 'floor') {
      if (![0, 1, 2, 3, 4].includes(move.targetLine)) return 'Invalid pattern line';
      if (!canPlaceAzulColorOnLine(state.boards[player]!, move.targetLine, move.color)) {
        return 'Cannot place that color on selected pattern line';
      }
    }
    return null;
  },

  apply(state, player, move, rng) {
    const bag = [...state.bag];
    const lid = [...state.lid];
    const factories = state.factories.map((f) => [...f]);
    const center = [...state.center];
    let firstMarkerAvailable = state.firstMarkerAvailable;
    let nextStartIndex = state.nextStartIndex;
    const boards: Record<string, AzulPlayerBoard> = {};
    for (const p of state.players) {
      const b = state.boards[p]!;
      boards[p] = {
        patternLines: b.patternLines.map((l) => ({ ...l })),
        wall: b.wall.map((row) => [...row]),
        floorCount: b.floorCount,
        hasFirstMarker: b.hasFirstMarker,
        score: b.score,
      };
    }

    const pb = boards[player]!;
    let pickedCount = 0;

    if (move.source === 'center') {
      const remaining: AzulColor[] = [];
      for (const t of center) {
        if (t === move.color) pickedCount++;
        else remaining.push(t);
      }
      center.length = 0;
      center.push(...remaining);
      if (firstMarkerAvailable) {
        firstMarkerAvailable = false;
        pb.hasFirstMarker = true;
        pb.floorCount += 1;
        nextStartIndex = state.turnIndex;
      }
    } else {
      const fac = factories[move.source]!;
      for (const t of fac) {
        if (t === move.color) pickedCount++;
        else center.push(t);
      }
      factories[move.source] = [];
    }

    if (move.targetLine === 'floor') {
      pb.floorCount += pickedCount;
      for (let i = 0; i < pickedCount; i++) lid.push(move.color);
    } else {
      const line = pb.patternLines[move.targetLine]!;
      const cap = move.targetLine + 1;
      const room = cap - line.count;
      const placed = Math.min(room, pickedCount);
      const overflow = pickedCount - placed;
      line.color = move.color;
      line.count += placed;
      pb.floorCount += overflow;
      for (let i = 0; i < overflow; i++) lid.push(move.color);
    }

    let lastAction = `${player} drafted ${pickedCount} ${move.color} -> ${
      move.targetLine === 'floor' ? 'floor' : `row ${move.targetLine + 1}`
    }`;

    const roundOver = factories.every((f) => f.length === 0) && center.length === 0;
    if (!roundOver) {
      return {
        ...state,
        bag,
        lid,
        factories,
        center,
        firstMarkerAvailable,
        nextStartIndex,
        boards,
        turnIndex: (state.turnIndex + 1) % state.players.length,
        lastAction,
      };
    }

    // Wall Tiling phase
    let anyRowCompleted = false;
    for (const p of state.players) {
      const b = boards[p]!;
      for (let r = 0; r < 5; r++) {
        const line = b.patternLines[r]!;
        if (line.count === r + 1 && line.color) {
          const c = AZUL_WALL_PATTERN[r]!.indexOf(line.color);
          b.wall[r]![c] = true;
          b.score += scoreWallPlacement(b.wall, r, c);
          for (let k = 0; k < r; k++) lid.push(line.color);
          line.color = null;
          line.count = 0;
        }
      }
      // Floor penalty
      const penaltySlots = Math.min(b.floorCount, FLOOR_PENALTIES.length);
      let penalty = 0;
      for (let i = 0; i < penaltySlots; i++) penalty += FLOOR_PENALTIES[i]!;
      b.score = Math.max(0, b.score + penalty);
      b.floorCount = 0;
      b.hasFirstMarker = false;

      if (b.wall.some((row) => row.every(Boolean))) anyRowCompleted = true;
    }

    if (anyRowCompleted) {
      // End-game bonuses: +2 per complete row, +7 per complete column, +10 per complete color
      for (const p of state.players) {
        const b = boards[p]!;
        for (let r = 0; r < 5; r++) {
          if (b.wall[r]!.every(Boolean)) b.score += 2;
        }
        for (let c = 0; c < 5; c++) {
          if (b.wall.every((row) => row[c])) b.score += 7;
        }
        for (const color of AZUL_COLORS) {
          const allFive = AZUL_WALL_PATTERN.every((rowPat, r) => b.wall[r]![rowPat.indexOf(color)]);
          if (allFive) b.score += 10;
        }
      }
      return {
        ...state,
        bag,
        lid,
        factories,
        center,
        firstMarkerAvailable: true,
        nextStartIndex,
        boards,
        done: true,
        lastAction: `${lastAction} · Match complete!`,
      };
    }

    const nextFactories = refillFactories(factories.length, bag, lid, rng);
    // If bag & lid are completely empty (extreme edge case), end game cleanly
    if (nextFactories.every((f) => f.length === 0)) {
      return {
        ...state,
        bag,
        lid,
        factories: nextFactories,
        center: [],
        firstMarkerAvailable: true,
        nextStartIndex,
        boards,
        done: true,
        lastAction: `${lastAction} · Bag exhausted`,
      };
    }

    return {
      ...state,
      bag,
      lid,
      factories: nextFactories,
      center: [],
      firstMarkerAvailable: true,
      nextStartIndex,
      boards,
      turnIndex: nextStartIndex,
      round: state.round + 1,
      lastAction: `${lastAction} · Round ${state.round + 1}`,
    };
  },

  view(state) {
    return {
      players: state.players,
      currentPlayer: state.players[state.turnIndex]!,
      factories: state.factories,
      center: state.center,
      firstMarkerAvailable: state.firstMarkerAvailable,
      boards: state.boards,
      round: state.round,
      done: state.done,
      lastAction: state.lastAction,
    };
  },

  result(state) {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    let bestComposite = -1;
    let winners: string[] = [];
    for (const p of state.players) {
      const b = state.boards[p]!;
      scores[p] = b.score;
      const completeRows = b.wall.filter((r) => r.every(Boolean)).length;
      const composite = b.score * 10 + completeRows;
      if (composite > bestComposite) {
        bestComposite = composite;
        winners = [p];
      } else if (composite === bestComposite) {
        winners.push(p);
      }
    }
    return buildScoreResult(state.players, scores, { winnerIds: winners });
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const player = state.players[state.turnIndex]!;
    const board = state.boards[player]!;
    for (let fi = 0; fi < state.factories.length; fi++) {
      const f = state.factories[fi]!;
      if (f.length > 0) {
        const color = f[0]!;
        const lineIdx = ([0, 1, 2, 3, 4] as const).find((r) => canPlaceAzulColorOnLine(board, r, color));
        return this.apply(state, player, { type: 'draft', source: fi, color, targetLine: lineIdx ?? 'floor' }, rng);
      }
    }
    if (state.center.length > 0) {
      const color = state.center[0]!;
      const lineIdx = ([0, 1, 2, 3, 4] as const).find((r) => canPlaceAzulColorOnLine(board, r, color));
      return this.apply(state, player, { type: 'draft', source: 'center', color, targetLine: lineIdx ?? 'floor' }, rng);
    }
    return state;
  },
};

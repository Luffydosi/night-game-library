import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type EdgeType = 'C' | 'R' | 'F';
export type EdgeIndex = 0 | 1 | 2 | 3; // 0=N, 1=E, 2=S, 3=W
export type Rotation = 0 | 1 | 2 | 3; // clockwise 90-degree steps
export type FeatureKind = 'road' | 'city' | 'monastery' | 'field';

export type TileTypeId =
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'E'
  | 'F'
  | 'G'
  | 'H'
  | 'I'
  | 'J'
  | 'K'
  | 'L'
  | 'M'
  | 'N'
  | 'O'
  | 'P'
  | 'Q'
  | 'R'
  | 'S'
  | 'T'
  | 'U'
  | 'V'
  | 'W'
  | 'X';

export interface CityFeature {
  edges: EdgeIndex[];
  pennant: boolean;
}

export interface RoadFeature {
  edges: EdgeIndex[];
}

/**
 * Field half-edges clockwise around the tile perimeter:
 * 0=N_W, 1=N_E, 2=E_N, 3=E_S, 4=S_E, 5=S_W, 6=W_S, 7=W_N
 */
export interface FieldFeature {
  halfEdges: number[];
  adjacentCities: number[]; // local indices into TileDefinition.cities
}

export interface TileDefinition {
  id: TileTypeId;
  edges: [EdgeType, EdgeType, EdgeType, EdgeType]; // [N, E, S, W] in rot=0
  monastery: boolean;
  cities: CityFeature[];
  roads: RoadFeature[];
  fields: FieldFeature[];
}

export const TILE_DECK_COUNTS: Record<TileTypeId, number> = {
  A: 2,
  B: 4,
  C: 1,
  D: 4, // 1 starter tile at (0,0) + 3 in draw stack = 4 total
  E: 5,
  F: 2,
  G: 1,
  H: 3,
  I: 2,
  J: 3,
  K: 3,
  L: 3,
  M: 2,
  N: 3,
  O: 2,
  P: 3,
  Q: 1,
  R: 3,
  S: 2,
  T: 1,
  U: 8,
  V: 9,
  W: 4,
  X: 1,
};

export const TILE_CATALOG: Record<TileTypeId, TileDefinition> = {
  A: {
    id: 'A',
    edges: ['F', 'F', 'R', 'F'],
    monastery: true,
    cities: [],
    roads: [{ edges: [2] }],
    fields: [{ halfEdges: [0, 1, 2, 3, 4, 5, 6, 7], adjacentCities: [] }],
  },
  B: {
    id: 'B',
    edges: ['F', 'F', 'F', 'F'],
    monastery: true,
    cities: [],
    roads: [],
    fields: [{ halfEdges: [0, 1, 2, 3, 4, 5, 6, 7], adjacentCities: [] }],
  },
  C: {
    id: 'C',
    edges: ['C', 'C', 'C', 'C'],
    monastery: false,
    cities: [{ edges: [0, 1, 2, 3], pennant: true }],
    roads: [],
    fields: [],
  },
  D: {
    id: 'D',
    edges: ['C', 'R', 'F', 'R'],
    monastery: false,
    cities: [{ edges: [0], pennant: false }],
    roads: [{ edges: [1, 3] }],
    fields: [
      { halfEdges: [2, 7], adjacentCities: [0] },
      { halfEdges: [3, 4, 5, 6], adjacentCities: [] },
    ],
  },
  E: {
    id: 'E',
    edges: ['C', 'F', 'F', 'F'],
    monastery: false,
    cities: [{ edges: [0], pennant: false }],
    roads: [],
    fields: [{ halfEdges: [2, 3, 4, 5, 6, 7], adjacentCities: [0] }],
  },
  F: {
    id: 'F',
    edges: ['F', 'C', 'F', 'C'],
    monastery: false,
    cities: [{ edges: [1, 3], pennant: true }],
    roads: [],
    fields: [
      { halfEdges: [0, 1], adjacentCities: [0] },
      { halfEdges: [4, 5], adjacentCities: [0] },
    ],
  },
  G: {
    id: 'G',
    edges: ['F', 'C', 'F', 'C'],
    monastery: false,
    cities: [{ edges: [1, 3], pennant: false }],
    roads: [],
    fields: [
      { halfEdges: [0, 1], adjacentCities: [0] },
      { halfEdges: [4, 5], adjacentCities: [0] },
    ],
  },
  H: {
    id: 'H',
    edges: ['F', 'C', 'F', 'C'],
    monastery: false,
    cities: [
      { edges: [1], pennant: false },
      { edges: [3], pennant: false },
    ],
    roads: [],
    fields: [{ halfEdges: [0, 1, 4, 5], adjacentCities: [0, 1] }],
  },
  I: {
    id: 'I',
    edges: ['C', 'C', 'F', 'F'],
    monastery: false,
    cities: [
      { edges: [0], pennant: false },
      { edges: [1], pennant: false },
    ],
    roads: [],
    fields: [{ halfEdges: [4, 5, 6, 7], adjacentCities: [0, 1] }],
  },
  J: {
    id: 'J',
    edges: ['C', 'R', 'R', 'F'],
    monastery: false,
    cities: [{ edges: [0], pennant: false }],
    roads: [{ edges: [1, 2] }],
    fields: [
      { halfEdges: [2, 5, 6, 7], adjacentCities: [0] },
      { halfEdges: [3, 4], adjacentCities: [] },
    ],
  },
  K: {
    id: 'K',
    edges: ['C', 'F', 'R', 'R'],
    monastery: false,
    cities: [{ edges: [0], pennant: false }],
    roads: [{ edges: [2, 3] }],
    fields: [
      { halfEdges: [2, 3, 4, 7], adjacentCities: [0] },
      { halfEdges: [5, 6], adjacentCities: [] },
    ],
  },
  L: {
    id: 'L',
    edges: ['C', 'R', 'R', 'R'],
    monastery: false,
    cities: [{ edges: [0], pennant: false }],
    roads: [{ edges: [1] }, { edges: [2] }, { edges: [3] }],
    fields: [
      { halfEdges: [2, 7], adjacentCities: [0] },
      { halfEdges: [3, 4], adjacentCities: [] },
      { halfEdges: [5, 6], adjacentCities: [] },
    ],
  },
  M: {
    id: 'M',
    edges: ['C', 'F', 'F', 'C'],
    monastery: false,
    cities: [{ edges: [0, 3], pennant: true }],
    roads: [],
    fields: [{ halfEdges: [2, 3, 4, 5], adjacentCities: [0] }],
  },
  N: {
    id: 'N',
    edges: ['C', 'F', 'F', 'C'],
    monastery: false,
    cities: [{ edges: [0, 3], pennant: false }],
    roads: [],
    fields: [{ halfEdges: [2, 3, 4, 5], adjacentCities: [0] }],
  },
  O: {
    id: 'O',
    edges: ['C', 'R', 'R', 'C'],
    monastery: false,
    cities: [{ edges: [0, 3], pennant: true }],
    roads: [{ edges: [1, 2] }],
    fields: [
      { halfEdges: [2, 5], adjacentCities: [0] },
      { halfEdges: [3, 4], adjacentCities: [] },
    ],
  },
  P: {
    id: 'P',
    edges: ['C', 'R', 'R', 'C'],
    monastery: false,
    cities: [{ edges: [0, 3], pennant: false }],
    roads: [{ edges: [1, 2] }],
    fields: [
      { halfEdges: [2, 5], adjacentCities: [0] },
      { halfEdges: [3, 4], adjacentCities: [] },
    ],
  },
  Q: {
    id: 'Q',
    edges: ['C', 'C', 'F', 'C'],
    monastery: false,
    cities: [{ edges: [0, 1, 3], pennant: true }],
    roads: [],
    fields: [{ halfEdges: [4, 5], adjacentCities: [0] }],
  },
  R: {
    id: 'R',
    edges: ['C', 'C', 'F', 'C'],
    monastery: false,
    cities: [{ edges: [0, 1, 3], pennant: false }],
    roads: [],
    fields: [{ halfEdges: [4, 5], adjacentCities: [0] }],
  },
  S: {
    id: 'S',
    edges: ['C', 'C', 'R', 'C'],
    monastery: false,
    cities: [{ edges: [0, 1, 3], pennant: true }],
    roads: [{ edges: [2] }],
    fields: [
      { halfEdges: [4], adjacentCities: [0] },
      { halfEdges: [5], adjacentCities: [0] },
    ],
  },
  T: {
    id: 'T',
    edges: ['C', 'C', 'R', 'C'],
    monastery: false,
    cities: [{ edges: [0, 1, 3], pennant: false }],
    roads: [{ edges: [2] }],
    fields: [
      { halfEdges: [4], adjacentCities: [0] },
      { halfEdges: [5], adjacentCities: [0] },
    ],
  },
  U: {
    id: 'U',
    edges: ['R', 'F', 'R', 'F'],
    monastery: false,
    cities: [],
    roads: [{ edges: [0, 2] }],
    fields: [
      { halfEdges: [0, 5, 6, 7], adjacentCities: [] },
      { halfEdges: [1, 2, 3, 4], adjacentCities: [] },
    ],
  },
  V: {
    id: 'V',
    edges: ['F', 'F', 'R', 'R'],
    monastery: false,
    cities: [],
    roads: [{ edges: [2, 3] }],
    fields: [
      { halfEdges: [0, 1, 2, 3, 4, 7], adjacentCities: [] },
      { halfEdges: [5, 6], adjacentCities: [] },
    ],
  },
  W: {
    id: 'W',
    edges: ['F', 'R', 'R', 'R'],
    monastery: false,
    cities: [],
    roads: [{ edges: [1] }, { edges: [2] }, { edges: [3] }],
    fields: [
      { halfEdges: [0, 1, 2, 7], adjacentCities: [] },
      { halfEdges: [3, 4], adjacentCities: [] },
      { halfEdges: [5, 6], adjacentCities: [] },
    ],
  },
  X: {
    id: 'X',
    edges: ['R', 'R', 'R', 'R'],
    monastery: false,
    cities: [],
    roads: [{ edges: [0] }, { edges: [1] }, { edges: [2] }, { edges: [3] }],
    fields: [
      { halfEdges: [0, 7], adjacentCities: [] },
      { halfEdges: [1, 2], adjacentCities: [] },
      { halfEdges: [3, 4], adjacentCities: [] },
      { halfEdges: [5, 6], adjacentCities: [] },
    ],
  },
};

export interface PlacedMeeple {
  player: string;
  kind: FeatureKind;
  featureIndex: number;
}

export interface PlacedTile {
  typeId: TileTypeId;
  x: number;
  y: number;
  rot: Rotation;
  meeple: PlacedMeeple | null;
}

export interface LegalPlacement {
  x: number;
  y: number;
  rot: Rotation;
}

export interface MeepleSpot {
  kind: FeatureKind;
  featureIndex: number;
}

export interface CarcassonneState {
  players: string[];
  turnIndex: number;
  phase: 'place_tile' | 'place_meeple';
  board: Record<string, PlacedTile>;
  stack: TileTypeId[];
  currentTile: TileTypeId | null;
  lastPlaced: { x: number; y: number } | null;
  discardedCount: number;
  scores: Record<string, number>;
  meeplesLeft: Record<string, number>;
  done: boolean;
  lastAction: string;
}

export type CarcassonneMove =
  | { type: 'place_tile'; x: number; y: number; rot: Rotation }
  | { type: 'place_meeple'; kind: FeatureKind; featureIndex: number }
  | { type: 'skip_meeple' };

export interface CarcassonneView {
  players: string[];
  currentPlayer: string;
  phase: 'place_tile' | 'place_meeple';
  currentTile: TileTypeId | null;
  tilesRemaining: number;
  discardedCount: number;
  board: Record<string, PlacedTile>;
  lastPlaced: { x: number; y: number } | null;
  scores: Record<string, number>;
  meeplesLeft: Record<string, number>;
  done: boolean;
  lastAction: string;
}

const DX = [0, 1, 0, -1] as const;
const DY = [-1, 0, 1, 0] as const;
const OPPOSITE_EDGE: readonly EdgeIndex[] = [2, 3, 0, 1];
const OPPOSITE_HALF_EDGE = [5, 4, 7, 6, 1, 0, 3, 2] as const;

export function coordKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function parseCoordKey(key: string): { x: number; y: number } {
  const [xs, ys] = key.split(',');
  return { x: Number(xs), y: Number(ys) };
}

export function rotateEdge(edge: EdgeIndex, rot: Rotation): EdgeIndex {
  return ((edge + rot) % 4) as EdgeIndex;
}

export function rotateHalfEdge(halfEdge: number, rot: Rotation): number {
  return (halfEdge + 2 * rot) % 8;
}

const ROTATED_EDGES = Object.fromEntries(
  (Object.keys(TILE_CATALOG) as TileTypeId[]).map((id) => {
    const e = TILE_CATALOG[id].edges;
    return [
      id,
      [
        [e[0], e[1], e[2], e[3]],
        [e[3], e[0], e[1], e[2]],
        [e[2], e[3], e[0], e[1]],
        [e[1], e[2], e[3], e[0]],
      ] as const,
    ];
  }),
) as unknown as Record<TileTypeId, readonly (readonly [EdgeType, EdgeType, EdgeType, EdgeType])[]>;

export function getRotatedEdges(
  def: TileDefinition,
  rot: Rotation,
): [EdgeType, EdgeType, EdgeType, EdgeType] {
  const cached = ROTATED_EDGES[def.id][rot]!;
  return [cached[0], cached[1], cached[2], cached[3]];
}

export function isLegalPlacement(
  board: Record<string, PlacedTile>,
  tileDef: TileDefinition,
  x: number,
  y: number,
  rot: Rotation,
): boolean {
  if (board[coordKey(x, y)]) return false;
  const edges = ROTATED_EDGES[tileDef.id][rot]!;
  let hasNeighbor = false;
  for (let d = 0; d < 4; d++) {
    const neighbor = board[coordKey(x + DX[d]!, y + DY[d]!)];
    if (!neighbor) continue;
    hasNeighbor = true;
    const neighborEdges = ROTATED_EDGES[neighbor.typeId][neighbor.rot]!;
    if (edges[d]! !== neighborEdges[OPPOSITE_EDGE[d]!]!) {
      return false;
    }
  }
  return hasNeighbor;
}

function getFrontierRequirements(
  board: Record<string, PlacedTile>,
): { x: number; y: number; req: [EdgeType | null, EdgeType | null, EdgeType | null, EdgeType | null] }[] {
  const seen = new Set<string>();
  const result: {
    x: number;
    y: number;
    req: [EdgeType | null, EdgeType | null, EdgeType | null, EdgeType | null];
  }[] = [];

  for (const key in board) {
    const tile = board[key]!;
    for (let d = 0; d < 4; d++) {
      const nx = tile.x + DX[d]!;
      const ny = tile.y + DY[d]!;
      const nKey = `${nx},${ny}`;
      if (board[nKey] || seen.has(nKey)) continue;
      seen.add(nKey);
      const n0 = board[`${nx},${ny - 1}`];
      const n1 = board[`${nx + 1},${ny}`];
      const n2 = board[`${nx},${ny + 1}`];
      const n3 = board[`${nx - 1},${ny}`];
      result.push({
        x: nx,
        y: ny,
        req: [
          n0 ? ROTATED_EDGES[n0.typeId][n0.rot]![2] : null,
          n1 ? ROTATED_EDGES[n1.typeId][n1.rot]![3] : null,
          n2 ? ROTATED_EDGES[n2.typeId][n2.rot]![0] : null,
          n3 ? ROTATED_EDGES[n3.typeId][n3.rot]![1] : null,
        ],
      });
    }
  }
  return result;
}

export function getLegalPlacements(
  board: Record<string, PlacedTile>,
  tileDef: TileDefinition,
): LegalPlacement[] {
  const frontier = getFrontierRequirements(board);
  const allRotEdges = ROTATED_EDGES[tileDef.id];
  const placements: LegalPlacement[] = [];

  for (let i = 0; i < frontier.length; i++) {
    const cell = frontier[i]!;
    const req = cell.req;
    for (let r = 0; r < 4; r++) {
      const e = allRotEdges[r]!;
      if (
        (req[0] === null || e[0] === req[0]) &&
        (req[1] === null || e[1] === req[1]) &&
        (req[2] === null || e[2] === req[2]) &&
        (req[3] === null || e[3] === req[3])
      ) {
        placements.push({ x: cell.x, y: cell.y, rot: r as Rotation });
      }
    }
  }
  return placements;
}

function hasAnyLegalPlacement(
  board: Record<string, PlacedTile>,
  tileDef: TileDefinition,
): boolean {
  const frontier = getFrontierRequirements(board);
  const allRotEdges = ROTATED_EDGES[tileDef.id];
  for (let i = 0; i < frontier.length; i++) {
    const req = frontier[i]!.req;
    for (let r = 0; r < 4; r++) {
      const e = allRotEdges[r]!;
      if (
        (req[0] === null || e[0] === req[0]) &&
        (req[1] === null || e[1] === req[1]) &&
        (req[2] === null || e[2] === req[2]) &&
        (req[3] === null || e[3] === req[3])
      ) {
        return true;
      }
    }
  }
  return false;
}

interface ComponentSegment {
  key: string;
  tile: PlacedTile;
  featureIndex: number;
}

interface EdgeComponent {
  segments: ComponentSegment[];
  tileKeys: Set<string>;
  complete: boolean;
  pennants: number;
  meeples: PlacedMeeple[];
}

function traceEdgeFeatureComponent(
  board: Record<string, PlacedTile>,
  startX: number,
  startY: number,
  kind: 'road' | 'city',
  startFeatureIndex: number,
): EdgeComponent {
  const startKey = coordKey(startX, startY);
  const visited = new Set<string>([`${startKey}:${startFeatureIndex}`]);
  const queue: { x: number; y: number; featureIndex: number }[] = [
    { x: startX, y: startY, featureIndex: startFeatureIndex },
  ];
  const segments: ComponentSegment[] = [];
  const tileKeys = new Set<string>();
  const meeples: PlacedMeeple[] = [];
  let complete = true;
  let pennants = 0;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const key = coordKey(cur.x, cur.y);
    const tile = board[key];
    if (!tile) continue;

    segments.push({ key, tile, featureIndex: cur.featureIndex });
    tileKeys.add(key);

    if (tile.meeple && tile.meeple.kind === kind && tile.meeple.featureIndex === cur.featureIndex) {
      meeples.push(tile.meeple);
    }

    const def = TILE_CATALOG[tile.typeId];
    let localEdges: EdgeIndex[];
    if (kind === 'city') {
      const feat = def.cities[cur.featureIndex]!;
      localEdges = feat.edges;
      if (feat.pennant) pennants += 1;
    } else {
      localEdges = def.roads[cur.featureIndex]!.edges;
    }

    for (const localEdge of localEdges) {
      const dir = rotateEdge(localEdge, tile.rot);
      const nx = cur.x + DX[dir]!;
      const ny = cur.y + DY[dir]!;
      const nKey = coordKey(nx, ny);
      const neighbor = board[nKey];
      if (!neighbor) {
        complete = false;
        continue;
      }

      const oppDir = OPPOSITE_EDGE[dir]!;
      const nDef = TILE_CATALOG[neighbor.typeId];
      const nFeats = kind === 'city' ? nDef.cities : nDef.roads;
      const nFeatureIndex = nFeats.findIndex((f) =>
        f.edges.some((e) => rotateEdge(e, neighbor.rot) === oppDir),
      );
      if (nFeatureIndex >= 0) {
        const segId = `${nKey}:${nFeatureIndex}`;
        if (!visited.has(segId)) {
          visited.add(segId);
          queue.push({ x: nx, y: ny, featureIndex: nFeatureIndex });
        }
      }
    }
  }

  return { segments, tileKeys, complete, pennants, meeples };
}

interface FieldComponent {
  segments: ComponentSegment[];
  meeples: PlacedMeeple[];
}

function traceFieldComponent(
  board: Record<string, PlacedTile>,
  startX: number,
  startY: number,
  startFieldIndex: number,
): FieldComponent {
  const startKey = coordKey(startX, startY);
  const visited = new Set<string>([`${startKey}:${startFieldIndex}`]);
  const queue: { x: number; y: number; featureIndex: number }[] = [
    { x: startX, y: startY, featureIndex: startFieldIndex },
  ];
  const segments: ComponentSegment[] = [];
  const meeples: PlacedMeeple[] = [];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const key = coordKey(cur.x, cur.y);
    const tile = board[key];
    if (!tile) continue;

    segments.push({ key, tile, featureIndex: cur.featureIndex });
    if (tile.meeple && tile.meeple.kind === 'field' && tile.meeple.featureIndex === cur.featureIndex) {
      meeples.push(tile.meeple);
    }

    const def = TILE_CATALOG[tile.typeId];
    const feat = def.fields[cur.featureIndex]!;
    for (const localHalf of feat.halfEdges) {
      const rotHalf = rotateHalfEdge(localHalf, tile.rot);
      const dir = Math.floor(rotHalf / 2) as EdgeIndex;
      const nx = cur.x + DX[dir]!;
      const ny = cur.y + DY[dir]!;
      const nKey = coordKey(nx, ny);
      const neighbor = board[nKey];
      if (!neighbor) continue;

      const oppHalf = OPPOSITE_HALF_EDGE[rotHalf]!;
      const nDef = TILE_CATALOG[neighbor.typeId];
      const nFieldIndex = nDef.fields.findIndex((f) =>
        f.halfEdges.some((h) => rotateHalfEdge(h, neighbor.rot) === oppHalf),
      );
      if (nFieldIndex >= 0) {
        const segId = `${nKey}:${nFieldIndex}`;
        if (!visited.has(segId)) {
          visited.add(segId);
          queue.push({ x: nx, y: ny, featureIndex: nFieldIndex });
        }
      }
    }
  }

  return { segments, meeples };
}

export function getLegalMeepleSpots(
  board: Record<string, PlacedTile>,
  x: number,
  y: number,
  _player?: string,
): MeepleSpot[] {
  const tile = board[coordKey(x, y)];
  if (!tile || tile.meeple) return [];
  const def = TILE_CATALOG[tile.typeId];
  const spots: MeepleSpot[] = [];

  for (let i = 0; i < def.roads.length; i++) {
    if (traceEdgeFeatureComponent(board, x, y, 'road', i).meeples.length === 0) {
      spots.push({ kind: 'road', featureIndex: i });
    }
  }
  for (let i = 0; i < def.cities.length; i++) {
    if (traceEdgeFeatureComponent(board, x, y, 'city', i).meeples.length === 0) {
      spots.push({ kind: 'city', featureIndex: i });
    }
  }
  if (def.monastery) {
    spots.push({ kind: 'monastery', featureIndex: 0 });
  }
  for (let i = 0; i < def.fields.length; i++) {
    if (traceFieldComponent(board, x, y, i).meeples.length === 0) {
      spots.push({ kind: 'field', featureIndex: i });
    }
  }

  return spots;
}

function awardMajority(
  meeples: PlacedMeeple[],
  points: number,
  scores: Record<string, number>,
): void {
  if (meeples.length === 0 || points <= 0) return;
  const counts: Record<string, number> = {};
  let maxCount = 0;
  for (const m of meeples) {
    const next = (counts[m.player] ?? 0) + 1;
    counts[m.player] = next;
    if (next > maxCount) maxCount = next;
  }
  for (const [player, count] of Object.entries(counts)) {
    if (count === maxCount) {
      scores[player] = (scores[player] ?? 0) + points;
    }
  }
}

function countSurroundingTiles(board: Record<string, PlacedTile>, x: number, y: number): number {
  let count = 0;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      if (dx === 0 && dy === 0) continue;
      if (board[coordKey(x + dx, y + dy)]) count++;
    }
  }
  return count;
}

function scoreCompletedAtPlacement(
  board: Record<string, PlacedTile>,
  x: number,
  y: number,
  scores: Record<string, number>,
  meeplesLeft: Record<string, number>,
): void {
  const key = coordKey(x, y);
  const placed = board[key]!;
  const def = TILE_CATALOG[placed.typeId];

  const visitedRoads = new Set<string>();
  for (let i = 0; i < def.roads.length; i++) {
    if (visitedRoads.has(`${key}:${i}`)) continue;
    const comp = traceEdgeFeatureComponent(board, x, y, 'road', i);
    for (const seg of comp.segments) visitedRoads.add(`${seg.key}:${seg.featureIndex}`);
    if (comp.complete) {
      awardMajority(comp.meeples, comp.tileKeys.size, scores);
      for (const seg of comp.segments) {
        if (seg.tile.meeple?.kind === 'road' && seg.tile.meeple.featureIndex === seg.featureIndex) {
          meeplesLeft[seg.tile.meeple.player] = (meeplesLeft[seg.tile.meeple.player] ?? 0) + 1;
          board[seg.key] = { ...seg.tile, meeple: null };
        }
      }
    }
  }

  const visitedCities = new Set<string>();
  for (let i = 0; i < def.cities.length; i++) {
    if (visitedCities.has(`${key}:${i}`)) continue;
    const comp = traceEdgeFeatureComponent(board, x, y, 'city', i);
    for (const seg of comp.segments) visitedCities.add(`${seg.key}:${seg.featureIndex}`);
    if (comp.complete) {
      const pts = 2 * comp.tileKeys.size + 2 * comp.pennants;
      awardMajority(comp.meeples, pts, scores);
      for (const seg of comp.segments) {
        if (seg.tile.meeple?.kind === 'city' && seg.tile.meeple.featureIndex === seg.featureIndex) {
          meeplesLeft[seg.tile.meeple.player] = (meeplesLeft[seg.tile.meeple.player] ?? 0) + 1;
          board[seg.key] = { ...seg.tile, meeple: null };
        }
      }
    }
  }

  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const mKey = coordKey(x + dx, y + dy);
      const mTile = board[mKey];
      if (!mTile || !TILE_CATALOG[mTile.typeId].monastery) continue;
      if (mTile.meeple?.kind === 'monastery' && countSurroundingTiles(board, mTile.x, mTile.y) === 8) {
        scores[mTile.meeple.player] = (scores[mTile.meeple.player] ?? 0) + 9;
        meeplesLeft[mTile.meeple.player] = (meeplesLeft[mTile.meeple.player] ?? 0) + 1;
        board[mKey] = { ...mTile, meeple: null };
      }
    }
  }
}

function scoreFinalFeatures(
  board: Record<string, PlacedTile>,
  scores: Record<string, number>,
): void {
  // 1. Incomplete Roads: 1 pt per tile
  const visitedRoads = new Set<string>();
  for (const tile of Object.values(board)) {
    const key = coordKey(tile.x, tile.y);
    const def = TILE_CATALOG[tile.typeId];
    for (let i = 0; i < def.roads.length; i++) {
      const segId = `${key}:${i}`;
      if (visitedRoads.has(segId)) continue;
      const comp = traceEdgeFeatureComponent(board, tile.x, tile.y, 'road', i);
      for (const seg of comp.segments) visitedRoads.add(`${seg.key}:${seg.featureIndex}`);
      if (!comp.complete && comp.meeples.length > 0) {
        awardMajority(comp.meeples, comp.tileKeys.size, scores);
      }
    }
  }

  // 2. Cities: build city component index for both incomplete scoring and farmer adjacency
  const visitedCities = new Set<string>();
  const cityCompBySeg = new Map<string, { compId: number; complete: boolean }>();
  let nextCityCompId = 0;

  for (const tile of Object.values(board)) {
    const key = coordKey(tile.x, tile.y);
    const def = TILE_CATALOG[tile.typeId];
    for (let i = 0; i < def.cities.length; i++) {
      const segId = `${key}:${i}`;
      if (visitedCities.has(segId)) continue;
      const comp = traceEdgeFeatureComponent(board, tile.x, tile.y, 'city', i);
      const compId = nextCityCompId++;
      for (const seg of comp.segments) {
        const id = `${seg.key}:${seg.featureIndex}`;
        visitedCities.add(id);
        cityCompBySeg.set(id, { compId, complete: comp.complete });
      }
      if (!comp.complete && comp.meeples.length > 0) {
        awardMajority(comp.meeples, comp.tileKeys.size + comp.pennants, scores);
      }
    }
  }

  // 3. Incomplete Monasteries: 1 + occupied neighbor count
  for (const tile of Object.values(board)) {
    if (!TILE_CATALOG[tile.typeId].monastery) continue;
    if (tile.meeple?.kind === 'monastery') {
      const pts = 1 + countSurroundingTiles(board, tile.x, tile.y);
      scores[tile.meeple.player] = (scores[tile.meeple.player] ?? 0) + pts;
    }
  }

  // 4. Fields (Farmers): 3 pts per distinct adjacent completed city
  const visitedFields = new Set<string>();
  for (const tile of Object.values(board)) {
    const key = coordKey(tile.x, tile.y);
    const def = TILE_CATALOG[tile.typeId];
    for (let i = 0; i < def.fields.length; i++) {
      const segId = `${key}:${i}`;
      if (visitedFields.has(segId)) continue;
      const comp = traceFieldComponent(board, tile.x, tile.y, i);
      for (const seg of comp.segments) visitedFields.add(`${seg.key}:${seg.featureIndex}`);
      if (comp.meeples.length === 0) continue;

      const adjacentCompletedCities = new Set<number>();
      for (const seg of comp.segments) {
        const fieldDef = TILE_CATALOG[seg.tile.typeId].fields[seg.featureIndex]!;
        for (const localCityIdx of fieldDef.adjacentCities) {
          const cityInfo = cityCompBySeg.get(`${seg.key}:${localCityIdx}`);
          if (cityInfo?.complete) {
            adjacentCompletedCities.add(cityInfo.compId);
          }
        }
      }
      if (adjacentCompletedCities.size > 0) {
        awardMajority(comp.meeples, 3 * adjacentCompletedCities.size, scores);
      }
    }
  }
}

function buildShuffledDeck(rng: Rng): TileTypeId[] {
  const deck: TileTypeId[] = [];
  for (const [id, count] of Object.entries(TILE_DECK_COUNTS) as [TileTypeId, number][]) {
    const stackCount = id === 'D' ? count - 1 : count; // 1 'D' tile starts on (0,0)
    for (let i = 0; i < stackCount; i++) {
      deck.push(id);
    }
  }
  return rng.shuffle(deck);
}

function drawNextPlaceableTile(
  board: Record<string, PlacedTile>,
  stack: TileTypeId[],
): { nextTile: TileTypeId | null; remainingStack: TileTypeId[]; discarded: number } {
  let idx = 0;
  while (idx < stack.length) {
    const candidate = stack[idx++]!;
    if (hasAnyLegalPlacement(board, TILE_CATALOG[candidate])) {
      return {
        nextTile: candidate,
        remainingStack: stack.slice(idx),
        discarded: idx - 1,
      };
    }
  }
  return { nextTile: null, remainingStack: [], discarded: idx };
}

function cloneBoard(board: Record<string, PlacedTile>): Record<string, PlacedTile> {
  return { ...board };
}

function finishTurn(
  state: CarcassonneState,
  board: Record<string, PlacedTile>,
  scores: Record<string, number>,
  meeplesLeft: Record<string, number>,
  actionNote: string,
): CarcassonneState {
  if (state.lastPlaced) {
    scoreCompletedAtPlacement(board, state.lastPlaced.x, state.lastPlaced.y, scores, meeplesLeft);
  }

  const draw = drawNextPlaceableTile(board, state.stack);
  const discardedCount = state.discardedCount + draw.discarded;

  if (draw.nextTile === null) {
    scoreFinalFeatures(board, scores);
    return {
      ...state,
      board,
      stack: draw.remainingStack,
      currentTile: null,
      lastPlaced: null,
      discardedCount,
      scores,
      meeplesLeft,
      done: true,
      lastAction: `${actionNote} — Final scoring complete!`,
    };
  }

  return {
    ...state,
    board,
    stack: draw.remainingStack,
    currentTile: draw.nextTile,
    lastPlaced: null,
    discardedCount,
    scores,
    meeplesLeft,
    turnIndex: (state.turnIndex + 1) % state.players.length,
    phase: 'place_tile',
    lastAction: actionNote,
  };
}

export const carcassonneGame: Game<CarcassonneState, CarcassonneMove, Record<string, never>> = {
  setup(players, _settings, rng) {
    const board: Record<string, PlacedTile> = {
      [coordKey(0, 0)]: {
        typeId: 'D',
        x: 0,
        y: 0,
        rot: 0,
        meeple: null,
      },
    };
    const shuffled = buildShuffledDeck(rng);
    const draw = drawNextPlaceableTile(board, shuffled);
    const scores: Record<string, number> = {};
    const meeplesLeft: Record<string, number> = {};
    for (const p of players) {
      scores[p] = 0;
      meeplesLeft[p] = 7;
    }
    return {
      players: [...players],
      turnIndex: 0,
      phase: 'place_tile',
      board,
      stack: draw.remainingStack,
      currentTile: draw.nextTile,
      lastPlaced: null,
      discardedCount: draw.discarded,
      scores,
      meeplesLeft,
      done: draw.nextTile === null,
      lastAction: `Starter tile placed at (0,0); ${players[0]}'s turn`,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';

    if (move.type === 'place_tile') {
      if (state.phase !== 'place_tile' || !state.currentTile) return 'Not in tile placement phase';
      if (!Number.isInteger(move.x) || !Number.isInteger(move.y)) return 'Coordinates must be integers';
      if (move.rot !== 0 && move.rot !== 1 && move.rot !== 2 && move.rot !== 3) {
        return 'Invalid rotation';
      }
      if (!isLegalPlacement(state.board, TILE_CATALOG[state.currentTile], move.x, move.y, move.rot)) {
        return 'Illegal tile placement';
      }
      return null;
    }

    if (move.type === 'place_meeple') {
      if (state.phase !== 'place_meeple' || !state.lastPlaced) return 'Not in meeple placement phase';
      if ((state.meeplesLeft[player] ?? 0) <= 0) return 'No meeples remaining';
      const spots = getLegalMeepleSpots(state.board, state.lastPlaced.x, state.lastPlaced.y, player);
      const valid = spots.some((s) => s.kind === move.kind && s.featureIndex === move.featureIndex);
      if (!valid) return 'Illegal meeple placement';
      return null;
    }

    if (move.type === 'skip_meeple') {
      if (state.phase !== 'place_meeple') return 'Not in meeple placement phase';
      return null;
    }

    return 'Unknown move';
  },

  apply(state, player, move) {
    const board = cloneBoard(state.board);
    const scores = { ...state.scores };
    const meeplesLeft = { ...state.meeplesLeft };

    if (move.type === 'place_tile') {
      const tileId = state.currentTile!;
      board[coordKey(move.x, move.y)] = {
        typeId: tileId,
        x: move.x,
        y: move.y,
        rot: move.rot,
        meeple: null,
      };
      const withPlacement: CarcassonneState = {
        ...state,
        board,
        currentTile: null,
        lastPlaced: { x: move.x, y: move.y },
      };

      const canPlaceMeeple =
        (meeplesLeft[player] ?? 0) > 0 &&
        getLegalMeepleSpots(board, move.x, move.y, player).length > 0;

      if (canPlaceMeeple) {
        return {
          ...withPlacement,
          phase: 'place_meeple',
          lastAction: `${player} placed tile ${tileId} at (${move.x},${move.y})`,
        };
      }

      return finishTurn(
        withPlacement,
        board,
        scores,
        meeplesLeft,
        `${player} placed tile ${tileId} at (${move.x},${move.y})`,
      );
    }

    if (move.type === 'place_meeple') {
      const { x, y } = state.lastPlaced!;
      const key = coordKey(x, y);
      board[key] = {
        ...board[key]!,
        meeple: { player, kind: move.kind, featureIndex: move.featureIndex },
      };
      meeplesLeft[player] = meeplesLeft[player]! - 1;
      return finishTurn(
        state,
        board,
        scores,
        meeplesLeft,
        `${player} placed ${move.kind} meeple at (${x},${y})`,
      );
    }

    // skip_meeple
    return finishTurn(state, board, scores, meeplesLeft, `${player} skipped meeple`);
  },

  view(state): CarcassonneView {
    return {
      players: state.players,
      currentPlayer: state.players[state.turnIndex]!,
      phase: state.phase,
      currentTile: state.currentTile,
      tilesRemaining: state.stack.length,
      discardedCount: state.discardedCount,
      board: state.board,
      lastPlaced: state.lastPlaced,
      scores: state.scores,
      meeplesLeft: state.meeplesLeft,
      done: state.done,
      lastAction: state.lastAction,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const player = state.players[state.turnIndex]!;

    if (state.phase === 'place_tile' && state.currentTile) {
      const placements = getLegalPlacements(state.board, TILE_CATALOG[state.currentTile]);
      if (placements.length === 0) return state;
      const chosen = rng.pick(placements);
      const afterTile = this.apply(
        state,
        player,
        { type: 'place_tile', x: chosen.x, y: chosen.y, rot: chosen.rot },
        rng,
      );
      if (!afterTile.done && afterTile.phase === 'place_meeple') {
        return this.apply(afterTile, player, { type: 'skip_meeple' }, rng);
      }
      return afterTile;
    }

    if (state.phase === 'place_meeple') {
      return this.apply(state, player, { type: 'skip_meeple' }, rng);
    }

    return state;
  },
};

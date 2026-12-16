import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const RESOURCES = ['brick', 'lumber', 'wool', 'grain', 'ore'] as const;
export type ResourceType = (typeof RESOURCES)[number];
export type TerrainType = ResourceType | 'desert';
export type HarborType = '3:1' | ResourceType;
export type DevCardType = 'knight' | 'road_building' | 'year_of_plenty' | 'monopoly' | 'victory_point';
export type CatanPhase =
  | 'setup_settlement'
  | 'setup_road'
  | 'roll'
  | 'discard'
  | 'robber'
  | 'main'
  | 'sbp';

export type ResourceMap = Record<ResourceType, number>;

export const BUILD_COSTS: Record<'road' | 'settlement' | 'city' | 'dev_card', ResourceMap> = {
  road: { brick: 1, lumber: 1, wool: 0, grain: 0, ore: 0 },
  settlement: { brick: 1, lumber: 1, wool: 1, grain: 1, ore: 0 },
  city: { brick: 0, lumber: 0, wool: 0, grain: 2, ore: 3 },
  dev_card: { brick: 0, lumber: 0, wool: 1, grain: 1, ore: 1 },
};

export interface CatanHex {
  id: string;
  q: number;
  r: number;
  cx: number;
  cy: number;
  terrain: TerrainType;
  token: number;
  vertexIds: string[];
  edgeIds: string[];
}

export interface CatanVertex {
  id: string;
  x: number;
  y: number;
  hexIds: string[];
  edgeIds: string[];
  adjacentVertexIds: string[];
  harbor: HarborType | null;
}

export interface CatanEdge {
  id: string;
  v1: string;
  v2: string;
  hexIds: string[];
}

export interface CatanHarbor {
  id: string;
  type: HarborType;
  edgeId: string;
  v1: string;
  v2: string;
  x: number;
  y: number;
}

export interface BuildingPiece {
  owner: string;
  kind: 'settlement' | 'city';
}

export interface PlayerDevCard {
  type: DevCardType;
  boughtOnTurn: number;
}

export interface PendingTrade {
  fromPlayer: string;
  toPlayer: string | null;
  offer: ResourceMap;
  request: ResourceMap;
  declinedBy: string[];
}

export interface PlayerPiecesLeft {
  roads: number;
  settlements: number;
  cities: number;
}

export interface CatanState {
  players: string[];
  neutralPlayers: string[];
  hexRadius: number;
  hexes: Record<string, CatanHex>;
  hexOrder: string[];
  vertices: Record<string, CatanVertex>;
  vertexOrder: string[];
  edges: Record<string, CatanEdge>;
  edgeOrder: string[];
  harbors: CatanHarbor[];
  buildings: Record<string, BuildingPiece>;
  roads: Record<string, string>;
  robberHexId: string;
  phase: CatanPhase;
  setupSequence: number[];
  setupIndex: number;
  lastSetupVertexId: string | null;
  currentPlayerIndex: number;
  turnNumber: number;
  lastDice: [number, number] | null;
  rollsRemaining: number;
  firstRollTotal: number | null;
  hands: Record<string, ResourceMap>;
  bank: ResourceMap;
  devDeck: DevCardType[];
  devCards: Record<string, PlayerDevCard[]>;
  knightsPlayed: Record<string, number>;
  longestRoadHolder: string | null;
  longestRoadLengths: Record<string, number>;
  largestArmyHolder: string | null;
  piecesLeft: Record<string, PlayerPiecesLeft>;
  pendingDiscards: Record<string, number>;
  robberReturnPhase: 'roll' | 'main';
  devCardPlayedThisTurn: boolean;
  freeRoadsRemaining: number;
  pendingTrade: PendingTrade | null;
  tradesProposedThisTurn: number;
  sbpQueue: string[];
  tradeTokens: Record<string, number>;
  winnerId: string | null;
  lastAction: string;
}

export type CatanMove =
  | { type: 'setup_settlement'; vertexId: string }
  | { type: 'setup_road'; edgeId: string }
  | { type: 'roll_dice' }
  | { type: 'discard'; cards: Partial<ResourceMap> }
  | { type: 'move_robber'; hexId: string; stealFrom?: string }
  | { type: 'build_road'; edgeId: string }
  | { type: 'build_settlement'; vertexId: string }
  | { type: 'build_city'; vertexId: string }
  | { type: 'buy_dev_card' }
  | { type: 'play_dev_card'; card: 'knight' }
  | { type: 'play_dev_card'; card: 'road_building' }
  | { type: 'play_dev_card'; card: 'year_of_plenty'; resA: ResourceType; resB: ResourceType }
  | { type: 'play_dev_card'; card: 'monopoly'; resource: ResourceType }
  | { type: 'bank_trade'; give: ResourceType; receive: ResourceType }
  | { type: 'propose_trade'; offer: Partial<ResourceMap>; request: Partial<ResourceMap>; toPlayer?: string }
  | { type: 'accept_trade' }
  | { type: 'decline_trade' }
  | { type: 'cancel_trade' }
  | { type: 'spend_trade_tokens'; mode: 'banish_robber' }
  | { type: 'spend_trade_tokens'; mode: 'force_trade'; give: ResourceType; receive: ResourceType }
  | { type: 'end_turn' }
  | { type: 'pass_sbp' };

export interface CatanViewData {
  players: string[];
  neutralPlayers: string[];
  hexRadius: number;
  hexes: Record<string, CatanHex>;
  hexOrder: string[];
  vertices: Record<string, CatanVertex>;
  vertexOrder: string[];
  edges: Record<string, CatanEdge>;
  edgeOrder: string[];
  harbors: CatanHarbor[];
  buildings: Record<string, BuildingPiece>;
  roads: Record<string, string>;
  robberHexId: string;
  phase: CatanPhase;
  currentPlayer: string;
  sbpActor: string | null;
  sbpQueue: string[];
  lastSetupVertexId: string | null;
  turnNumber: number;
  lastDice: [number, number] | null;
  rollsRemaining: number;
  bank: ResourceMap;
  devDeckCount: number;
  handCounts: Record<string, number>;
  devCardCounts: Record<string, number>;
  knightsPlayed: Record<string, number>;
  longestRoadHolder: string | null;
  longestRoadLengths: Record<string, number>;
  largestArmyHolder: string | null;
  publicVp: Record<string, number>;
  finalVp: Record<string, number> | null;
  piecesLeft: Record<string, PlayerPiecesLeft>;
  pendingDiscards: Record<string, number>;
  pendingTrade: PendingTrade | null;
  tradesProposedThisTurn: number;
  devCardPlayedThisTurn: boolean;
  freeRoadsRemaining: number;
  tradeTokens: Record<string, number>;
  myResources: ResourceMap;
  myDevCards: PlayerDevCard[];
  myTotalVp: number;
  myHarbors: HarborType[];
  done: boolean;
  winnerId: string | null;
  lastAction: string;
}

const SQRT3 = Math.sqrt(3);
const BOARD_CENTER_X = 210;
const BOARD_CENTER_Y = 140;

const CORNER_OFFSETS: ReadonlyArray<{ dx: number; dy: number; angleDeg: number }> = [
  { dx: 1, dy: -1, angleDeg: -30 },
  { dx: 1, dy: 1, angleDeg: 30 },
  { dx: 0, dy: 2, angleDeg: 90 },
  { dx: -1, dy: 1, angleDeg: 150 },
  { dx: -1, dy: -1, angleDeg: 210 },
  { dx: 0, dy: -2, angleDeg: 270 },
];

export function emptyResourceMap(): ResourceMap {
  return { brick: 0, lumber: 0, wool: 0, grain: 0, ore: 0 };
}

function cloneResourceMap(src: Partial<ResourceMap> | undefined): ResourceMap {
  return {
    brick: src?.brick ?? 0,
    lumber: src?.lumber ?? 0,
    wool: src?.wool ?? 0,
    grain: src?.grain ?? 0,
    ore: src?.ore ?? 0,
  };
}

export function totalResources(map: ResourceMap): number {
  return map.brick + map.lumber + map.wool + map.grain + map.ore;
}

export function hasResources(hand: ResourceMap, cost: ResourceMap): boolean {
  for (const r of RESOURCES) {
    if (hand[r] < cost[r]) return false;
  }
  return true;
}

function subtractResources(hand: ResourceMap, cost: ResourceMap): ResourceMap {
  return {
    brick: hand.brick - cost.brick,
    lumber: hand.lumber - cost.lumber,
    wool: hand.wool - cost.wool,
    grain: hand.grain - cost.grain,
    ore: hand.ore - cost.ore,
  };
}

function addResources(hand: ResourceMap, delta: ResourceMap): ResourceMap {
  return {
    brick: hand.brick + delta.brick,
    lumber: hand.lumber + delta.lumber,
    wool: hand.wool + delta.wool,
    grain: hand.grain + delta.grain,
    ore: hand.ore + delta.ore,
  };
}

function buildCoordsForCount(playerCount: number): Array<{ q: number; r: number }> {
  const coords: Array<{ q: number; r: number }> = [];
  if (playerCount <= 4) {
    for (let r = -2; r <= 2; r++) {
      const qMin = Math.max(-2, -r - 2);
      const qMax = Math.min(2, -r + 2);
      for (let q = qMin; q <= qMax; q++) {
        coords.push({ q, r });
      }
    }
  } else {
    // Official 5-6 player 3-4-5-6-5-4-3 elongated hex island (30 hexes)
    const rowRanges: Array<[number, number, number]> = [
      [-3, 1, 3],
      [-2, 0, 3],
      [-1, -1, 3],
      [0, -2, 3],
      [1, -2, 2],
      [2, -2, 1],
      [3, -2, 0],
    ];
    for (const [r, qMin, qMax] of rowRanges) {
      for (let q = qMin; q <= qMax; q++) {
        coords.push({ q, r });
      }
    }
  }
  return coords;
}

function buildTerrainsAndTokens(isFivePlayer: boolean, rng: Rng): { terrains: TerrainType[]; tokens: number[] } {
  const terrains: TerrainType[] = isFivePlayer
    ? [
        ...Array<TerrainType>(6).fill('lumber'),
        ...Array<TerrainType>(6).fill('wool'),
        ...Array<TerrainType>(6).fill('grain'),
        ...Array<TerrainType>(5).fill('brick'),
        ...Array<TerrainType>(5).fill('ore'),
        'desert',
        'desert',
      ]
    : [
        ...Array<TerrainType>(4).fill('lumber'),
        ...Array<TerrainType>(4).fill('wool'),
        ...Array<TerrainType>(4).fill('grain'),
        ...Array<TerrainType>(3).fill('brick'),
        ...Array<TerrainType>(3).fill('ore'),
        'desert',
      ];

  const tokens: number[] = isFivePlayer
    ? [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12]
    : [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];

  return {
    terrains: rng.shuffle(terrains),
    tokens: rng.shuffle(tokens),
  };
}

function buildDevDeck(isFivePlayer: boolean, rng: Rng): DevCardType[] {
  const cards: DevCardType[] = isFivePlayer
    ? [
        ...Array<DevCardType>(20).fill('knight'),
        ...Array<DevCardType>(5).fill('victory_point'),
        ...Array<DevCardType>(3).fill('road_building'),
        ...Array<DevCardType>(3).fill('year_of_plenty'),
        ...Array<DevCardType>(3).fill('monopoly'),
      ]
    : [
        ...Array<DevCardType>(14).fill('knight'),
        ...Array<DevCardType>(5).fill('victory_point'),
        ...Array<DevCardType>(2).fill('road_building'),
        ...Array<DevCardType>(2).fill('year_of_plenty'),
        ...Array<DevCardType>(2).fill('monopoly'),
      ];
  return rng.shuffle(cards);
}

function separateHotNumbers(
  hexOrder: string[],
  hexes: Record<string, CatanHex>,
  edges: Record<string, CatanEdge>,
  rng: Rng,
): void {
  const neighbors: Record<string, Set<string>> = {};
  for (const hid of hexOrder) neighbors[hid] = new Set();
  for (const edge of Object.values(edges)) {
    if (edge.hexIds.length === 2) {
      const [a, b] = edge.hexIds as [string, string];
      neighbors[a]!.add(b);
      neighbors[b]!.add(a);
    }
  }
  const isHot = (t: number) => t === 6 || t === 8;
  const hasHotNeighbor = (hid: string) => {
    for (const n of neighbors[hid]!) {
      if (isHot(hexes[n]!.token)) return true;
    }
    return false;
  };

  for (let pass = 0; pass < 40; pass++) {
    let fixedAll = true;
    for (const hid of hexOrder) {
      const h = hexes[hid]!;
      if (!isHot(h.token)) continue;
      if (!hasHotNeighbor(hid)) continue;
      fixedAll = false;
      const candidates = hexOrder.filter(
        (otherId) =>
          otherId !== hid &&
          hexes[otherId]!.token > 0 &&
          !isHot(hexes[otherId]!.token) &&
          !hasHotNeighbor(otherId) &&
          !neighbors[hid]!.has(otherId),
      );
      if (candidates.length > 0) {
        const swapId = rng.pick(candidates);
        const tmp = hexes[swapId]!.token;
        hexes[swapId]!.token = h.token;
        h.token = tmp;
      }
    }
    if (fixedAll) break;
  }
}

function generateBoard(playerCount: number, rng: Rng): {
  hexRadius: number;
  hexes: Record<string, CatanHex>;
  hexOrder: string[];
  vertices: Record<string, CatanVertex>;
  vertexOrder: string[];
  edges: Record<string, CatanEdge>;
  edgeOrder: string[];
  harbors: CatanHarbor[];
  robberHexId: string;
} {
  const isFivePlayer = playerCount === 5;
  const hexRadius = isFivePlayer ? 20 : 26;
  const xShift = isFivePlayer ? 0.5 : 0;
  const coords = buildCoordsForCount(playerCount);
  const { terrains, tokens } = buildTerrainsAndTokens(isFivePlayer, rng);

  const hexes: Record<string, CatanHex> = {};
  const hexOrder: string[] = [];
  const vertices: Record<string, CatanVertex> = {};
  const edges: Record<string, CatanEdge> = {};

  let tokenIdx = 0;
  let robberHexId = '';

  coords.forEach((coord, idx) => {
    const hid = `h${idx}`;
    hexOrder.push(hid);
    const terrain = terrains[idx]!;
    const token = terrain === 'desert' ? 0 : tokens[tokenIdx++]!;
    if (terrain === 'desert' && !robberHexId) robberHexId = hid;

    const cx = Math.round((BOARD_CENTER_X + hexRadius * SQRT3 * (coord.q + coord.r / 2 - xShift)) * 10) / 10;
    const cy = Math.round((BOARD_CENTER_Y + hexRadius * 1.5 * coord.r) * 10) / 10;

    const cornerVertexIds: string[] = [];
    for (const corner of CORNER_OFFSETS) {
      const u = 2 * coord.q + coord.r + corner.dx;
      const v = 3 * coord.r + corner.dy;
      const vid = `v_${u}_${v}`;
      if (!vertices[vid]) {
        const rad = (corner.angleDeg * Math.PI) / 180;
        const vx = Math.round((cx + hexRadius * Math.cos(rad)) * 10) / 10;
        const vy = Math.round((cy + hexRadius * Math.sin(rad)) * 10) / 10;
        vertices[vid] = {
          id: vid,
          x: vx,
          y: vy,
          hexIds: [],
          edgeIds: [],
          adjacentVertexIds: [],
          harbor: null,
        };
      }
      if (!vertices[vid]!.hexIds.includes(hid)) {
        vertices[vid]!.hexIds.push(hid);
      }
      cornerVertexIds.push(vid);
    }

    const hexEdgeIds: string[] = [];
    for (let i = 0; i < 6; i++) {
      const va = cornerVertexIds[i]!;
      const vb = cornerVertexIds[(i + 1) % 6]!;
      const [v1, v2] = va < vb ? [va, vb] : [vb, va];
      const eid = `e_${v1}__${v2}`;
      if (!edges[eid]) {
        edges[eid] = { id: eid, v1, v2, hexIds: [] };
      }
      if (!edges[eid]!.hexIds.includes(hid)) {
        edges[eid]!.hexIds.push(hid);
      }
      if (!vertices[v1]!.edgeIds.includes(eid)) vertices[v1]!.edgeIds.push(eid);
      if (!vertices[v2]!.edgeIds.includes(eid)) vertices[v2]!.edgeIds.push(eid);
      if (!vertices[v1]!.adjacentVertexIds.includes(v2)) vertices[v1]!.adjacentVertexIds.push(v2);
      if (!vertices[v2]!.adjacentVertexIds.includes(v1)) vertices[v2]!.adjacentVertexIds.push(v1);
      hexEdgeIds.push(eid);
    }

    hexes[hid] = {
      id: hid,
      q: coord.q,
      r: coord.r,
      cx,
      cy,
      terrain,
      token,
      vertexIds: cornerVertexIds,
      edgeIds: hexEdgeIds,
    };
  });

  separateHotNumbers(hexOrder, hexes, edges, rng);

  const vertexOrder = Object.keys(vertices).sort();
  const edgeOrder = Object.keys(edges).sort();

  // Compute coastal edges sorted clockwise around board centroid for balanced harbors
  const coastalEdges = edgeOrder
    .filter((eid) => edges[eid]!.hexIds.length === 1)
    .map((eid) => {
      const e = edges[eid]!;
      const p1 = vertices[e.v1]!;
      const p2 = vertices[e.v2]!;
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      const angle = Math.atan2(my - BOARD_CENTER_Y, mx - BOARD_CENTER_X);
      return { eid, mx, my, angle };
    })
    .sort((a, b) => a.angle - b.angle);

  const harborPool: HarborType[] = isFivePlayer
    ? rng.shuffle([
        '3:1',
        '3:1',
        '3:1',
        '3:1',
        '3:1',
        'brick',
        'lumber',
        'wool',
        'wool',
        'grain',
        'ore',
      ])
    : rng.shuffle(['3:1', '3:1', '3:1', '3:1', 'brick', 'lumber', 'wool', 'grain', 'ore']);

  const harbors: CatanHarbor[] = [];
  for (let i = 0; i < harborPool.length; i++) {
    const idx = Math.floor((i * coastalEdges.length) / harborPool.length);
    const ce = coastalEdges[idx]!;
    const e = edges[ce.eid]!;
    const h = hexes[e.hexIds[0]!]!;
    const dx = ce.mx - h.cx;
    const dy = ce.my - h.cy;
    const len = Math.hypot(dx, dy) || 1;
    const offset = isFivePlayer ? 12 : 14;
    const hx = Math.round((ce.mx + (dx / len) * offset) * 10) / 10;
    const hy = Math.round((ce.my + (dy / len) * offset) * 10) / 10;
    const hType = harborPool[i]!;
    vertices[e.v1]!.harbor = hType;
    vertices[e.v2]!.harbor = hType;
    harbors.push({
      id: `harbor_${i}`,
      type: hType,
      edgeId: ce.eid,
      v1: e.v1,
      v2: e.v2,
      x: hx,
      y: hy,
    });
  }

  return {
    hexRadius,
    hexes,
    hexOrder,
    vertices,
    vertexOrder,
    edges,
    edgeOrder,
    harbors,
    robberHexId,
  };
}

export function getPlayerHarbors(state: Pick<CatanState, 'buildings' | 'vertices'>, player: string): HarborType[] {
  const seen = new Set<HarborType>();
  for (const [vid, piece] of Object.entries(state.buildings)) {
    if (piece.owner === player) {
      const h = state.vertices[vid]?.harbor;
      if (h) seen.add(h);
    }
  }
  return Array.from(seen);
}

export function getTradeRate(harbors: readonly HarborType[], resource: ResourceType): number {
  if (harbors.includes(resource)) return 2;
  if (harbors.includes('3:1')) return 3;
  return 4;
}

function isVertexDistanceValid(state: Pick<CatanState, 'buildings' | 'vertices'>, vertexId: string): boolean {
  if (state.buildings[vertexId]) return false;
  const v = state.vertices[vertexId];
  if (!v) return false;
  for (const adj of v.adjacentVertexIds) {
    if (state.buildings[adj]) return false;
  }
  return true;
}

export function getLegalSetupSettlements(state: Pick<CatanState, 'vertexOrder' | 'buildings' | 'vertices'>): string[] {
  return state.vertexOrder.filter((vid) => isVertexDistanceValid(state, vid));
}

export function getLegalSetupRoads(
  state: Pick<CatanState, 'lastSetupVertexId' | 'vertices' | 'roads'>,
): string[] {
  if (!state.lastSetupVertexId) return [];
  const v = state.vertices[state.lastSetupVertexId];
  if (!v) return [];
  return v.edgeIds.filter((eid) => !state.roads[eid]);
}

export function getLegalRoadEdges(
  state: Pick<CatanState, 'edgeOrder' | 'edges' | 'roads' | 'buildings' | 'vertices'>,
  player: string,
): string[] {
  const result: string[] = [];
  for (const eid of state.edgeOrder) {
    if (state.roads[eid]) continue;
    const edge = state.edges[eid]!;
    const endpoints = [edge.v1, edge.v2];
    let connected = false;
    for (const vid of endpoints) {
      const b = state.buildings[vid];
      if (b) {
        if (b.owner === player) {
          connected = true;
          break;
        }
        // Opponent's building blocks continuing through this vertex
        continue;
      }
      // Unoccupied vertex: check if any adjacent edge has player's road
      const v = state.vertices[vid]!;
      if (v.edgeIds.some((adjEid) => adjEid !== eid && state.roads[adjEid] === player)) {
        connected = true;
        break;
      }
    }
    if (connected) result.push(eid);
  }
  return result;
}

export function getLegalSettlementVertices(
  state: Pick<CatanState, 'vertexOrder' | 'vertices' | 'buildings' | 'roads'>,
  player: string,
): string[] {
  return state.vertexOrder.filter((vid) => {
    if (!isVertexDistanceValid(state, vid)) return false;
    const v = state.vertices[vid]!;
    return v.edgeIds.some((eid) => state.roads[eid] === player);
  });
}

export function getLegalCityVertices(
  state: Pick<CatanState, 'vertexOrder' | 'buildings'>,
  player: string,
): string[] {
  return state.vertexOrder.filter((vid) => {
    const b = state.buildings[vid];
    return b?.owner === player && b.kind === 'settlement';
  });
}

export function getEligibleRobberTargets(
  state: Pick<CatanState, 'hexes' | 'buildings' | 'hands' | 'players'>,
  hexId: string,
  mover: string,
): string[] {
  const hex = state.hexes[hexId];
  if (!hex) return [];
  const targets = new Set<string>();
  for (const vid of hex.vertexIds) {
    const b = state.buildings[vid];
    if (!b || b.owner === mover) continue;
    if (!state.players.includes(b.owner)) continue;
    if (totalResources(state.hands[b.owner]!) > 0) {
      targets.add(b.owner);
    }
  }
  return Array.from(targets);
}

export function getRobberTargetsFromView(
  v: Pick<CatanViewData, 'hexes' | 'buildings' | 'handCounts' | 'players'>,
  hexId: string,
  mover: string,
): string[] {
  const hex = v.hexes[hexId];
  if (!hex) return [];
  const targets = new Set<string>();
  for (const vid of hex.vertexIds) {
    const b = v.buildings[vid];
    if (!b || b.owner === mover) continue;
    if (!v.players.includes(b.owner)) continue;
    if ((v.handCounts[b.owner] ?? 0) > 0) {
      targets.add(b.owner);
    }
  }
  return Array.from(targets);
}

function computeLongestRoadForPlayer(state: CatanState, player: string): number {
  const playerEdges = state.edgeOrder.filter((eid) => state.roads[eid] === player);
  if (playerEdges.length === 0) return 0;

  const edgesAtVertex: Record<string, string[]> = {};
  for (const eid of playerEdges) {
    const e = state.edges[eid]!;
    (edgesAtVertex[e.v1] ??= []).push(eid);
    (edgesAtVertex[e.v2] ??= []).push(eid);
  }

  let best = 0;
  const used = new Set<string>();

  const dfs = (vid: string, length: number) => {
    if (length > best) best = length;
    const b = state.buildings[vid];
    // Cannot pass through an opponent or neutral building when continuing a road
    if (length > 0 && b && b.owner !== player) return;
    const incident = edgesAtVertex[vid];
    if (!incident) return;
    for (const eid of incident) {
      if (used.has(eid)) continue;
      const e = state.edges[eid]!;
      const nextVid = e.v1 === vid ? e.v2 : e.v1;
      used.add(eid);
      dfs(nextVid, length + 1);
      used.delete(eid);
    }
  };

  for (const startVid of Object.keys(edgesAtVertex)) {
    dfs(startVid, 0);
  }
  return best;
}

function updateLongestRoad(state: CatanState): void {
  const lengths: Record<string, number> = {};
  for (const p of state.players) {
    lengths[p] = computeLongestRoadForPlayer(state, p);
  }
  state.longestRoadLengths = lengths;

  const prevHolder = state.longestRoadHolder;
  let maxLen = 0;
  for (const p of state.players) {
    if (lengths[p]! > maxLen) maxLen = lengths[p]!;
  }

  if (maxLen < 5) {
    state.longestRoadHolder = null;
    return;
  }

  const leaders = state.players.filter((p) => lengths[p] === maxLen);
  if (prevHolder === null) {
    state.longestRoadHolder = leaders.length === 1 ? leaders[0]! : null;
    return;
  }

  const prevLen = lengths[prevHolder] ?? 0;
  if (prevLen === maxLen && prevLen >= 5) {
    // Existing holder stays if still tied for longest
    state.longestRoadHolder = prevHolder;
  } else if (leaders.length === 1) {
    state.longestRoadHolder = leaders[0]!;
  } else {
    state.longestRoadHolder = null;
  }
}

function updateLargestArmy(state: CatanState): void {
  const prev = state.largestArmyHolder;
  const prevCount = prev ? state.knightsPlayed[prev] ?? 0 : 2;
  for (const p of state.players) {
    const count = state.knightsPlayed[p] ?? 0;
    if (count >= 3 && count > prevCount) {
      state.largestArmyHolder = p;
      return;
    }
  }
}

function computePublicVp(state: CatanState): Record<string, number> {
  const vp: Record<string, number> = {};
  for (const p of state.players) vp[p] = 0;
  for (const piece of Object.values(state.buildings)) {
    if (vp[piece.owner] !== undefined) {
      vp[piece.owner]! += piece.kind === 'city' ? 2 : 1;
    }
  }
  if (state.longestRoadHolder && vp[state.longestRoadHolder] !== undefined) {
    vp[state.longestRoadHolder]! += 2;
  }
  if (state.largestArmyHolder && vp[state.largestArmyHolder] !== undefined) {
    vp[state.largestArmyHolder]! += 2;
  }
  return vp;
}

function computeTotalVp(state: CatanState): Record<string, number> {
  const vp = computePublicVp(state);
  for (const p of state.players) {
    const vpCards = (state.devCards[p] ?? []).filter((c) => c.type === 'victory_point').length;
    vp[p] = (vp[p] ?? 0) + vpCards;
  }
  return vp;
}

function checkWinForPlayer(state: CatanState, player: string): void {
  if (state.winnerId) return;
  const total = computeTotalVp(state);
  if ((total[player] ?? 0) >= 10) {
    state.winnerId = player;
    state.lastAction = `${player} reached ${total[player]} VP and won the game!`;
  }
}

function isCoastalOrDesertVertex(state: CatanState, vertexId: string): boolean {
  const v = state.vertices[vertexId];
  if (!v) return false;
  if (v.hexIds.length < 3) return true;
  return v.hexIds.some((hid) => state.hexes[hid]?.terrain === 'desert');
}

function placeNeutralOpeners(state: CatanState, rng: Rng): void {
  for (const neutralId of state.neutralPlayers) {
    const legalVertices = getLegalSetupSettlements(state);
    if (legalVertices.length === 0) break;
    const vid = rng.pick(legalVertices);
    state.buildings[vid] = { owner: neutralId, kind: 'settlement' };
    const openEdges = state.vertices[vid]!.edgeIds.filter((eid) => !state.roads[eid]);
    if (openEdges.length > 0) {
      state.roads[rng.pick(openEdges)] = neutralId;
    }
  }
}

function advanceTurnToNextPlayer(state: CatanState): void {
  state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
  state.turnNumber += 1;
  state.phase = 'roll';
  state.rollsRemaining = state.players.length === 2 ? 2 : 1;
  state.firstRollTotal = null;
  state.devCardPlayedThisTurn = false;
  state.freeRoadsRemaining = 0;
  state.pendingTrade = null;
  state.tradesProposedThisTurn = 0;
  state.sbpQueue = [];
  const nextPlayer = state.players[state.currentPlayerIndex]!;
  checkWinForPlayer(state, nextPlayer);
}

function isResourceMapValidNonNeg(map: Partial<ResourceMap> | undefined): boolean {
  if (!map || typeof map !== 'object') return false;
  for (const r of RESOURCES) {
    const val = map[r];
    if (val !== undefined && (!Number.isInteger(val) || val < 0)) return false;
  }
  return true;
}

function distributeProduction(state: CatanState, rollSum: number): string {
  const demand: Record<string, ResourceMap> = {};
  for (const p of state.players) demand[p] = emptyResourceMap();

  for (const hid of state.hexOrder) {
    const hex = state.hexes[hid]!;
    if (hex.token !== rollSum || hex.id === state.robberHexId || hex.terrain === 'desert') continue;
    for (const vid of hex.vertexIds) {
      const b = state.buildings[vid];
      if (!b || !demand[b.owner]) continue;
      demand[b.owner]![hex.terrain] += b.kind === 'city' ? 2 : 1;
    }
  }

  const gainedSummary: string[] = [];
  for (const res of RESOURCES) {
    let totalNeeded = 0;
    const claimants: string[] = [];
    for (const p of state.players) {
      const amt = demand[p]![res];
      if (amt > 0) {
        totalNeeded += amt;
        claimants.push(p);
      }
    }
    if (totalNeeded === 0) continue;

    if (state.bank[res] >= totalNeeded) {
      state.bank[res] -= totalNeeded;
      for (const p of claimants) {
        state.hands[p]![res] += demand[p]![res];
      }
      gainedSummary.push(`${totalNeeded} ${res}`);
    } else if (claimants.length === 1 && state.bank[res] > 0) {
      const p = claimants[0]!;
      const given = state.bank[res];
      state.bank[res] = 0;
      state.hands[p]![res] += given;
      gainedSummary.push(`${given} ${res}`);
    }
  }

  return gainedSummary.length > 0 ? `Produced ${gainedSummary.join(', ')}` : 'No resources produced';
}

function cloneState(s: CatanState): CatanState {
  const hands: Record<string, ResourceMap> = {};
  for (const p of s.players) hands[p] = { ...s.hands[p]! };

  const devCards: Record<string, PlayerDevCard[]> = {};
  for (const p of s.players) devCards[p] = s.devCards[p]!.map((c) => ({ ...c }));

  const piecesLeft: Record<string, PlayerPiecesLeft> = {};
  for (const p of s.players) piecesLeft[p] = { ...s.piecesLeft[p]! };

  return {
    ...s,
    buildings: { ...s.buildings },
    roads: { ...s.roads },
    hands,
    bank: { ...s.bank },
    devDeck: [...s.devDeck],
    devCards,
    knightsPlayed: { ...s.knightsPlayed },
    longestRoadLengths: { ...s.longestRoadLengths },
    piecesLeft,
    pendingDiscards: { ...s.pendingDiscards },
    pendingTrade: s.pendingTrade
      ? {
          ...s.pendingTrade,
          offer: { ...s.pendingTrade.offer },
          request: { ...s.pendingTrade.request },
          declinedBy: [...s.pendingTrade.declinedBy],
        }
      : null,
    sbpQueue: [...s.sbpQueue],
    tradeTokens: { ...s.tradeTokens },
  };
}

function randomPickCards(hand: ResourceMap, count: number, rng: Rng): ResourceMap {
  const pool: ResourceType[] = [];
  for (const r of RESOURCES) {
    for (let i = 0; i < hand[r]; i++) pool.push(r);
  }
  const chosen = rng.shuffle(pool).slice(0, count);
  const out = emptyResourceMap();
  for (const r of chosen) out[r] += 1;
  return out;
}

export const catanGame: Game<CatanState, CatanMove, Record<string, never>> = {
  setup(players, _settings, rng) {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`Catan supports 2-5 players, received ${players.length}`);
    }
    const isFivePlayer = players.length === 5;
    const isTwoPlayer = players.length === 2;
    const board = generateBoard(players.length, rng);

    const setupSequence: number[] = [];
    for (let i = 0; i < players.length; i++) setupSequence.push(i);
    for (let i = players.length - 1; i >= 0; i--) setupSequence.push(i);

    const bankQty = isFivePlayer ? 24 : 19;
    const bank: ResourceMap = {
      brick: bankQty,
      lumber: bankQty,
      wool: bankQty,
      grain: bankQty,
      ore: bankQty,
    };

    const hands: Record<string, ResourceMap> = {};
    const devCards: Record<string, PlayerDevCard[]> = {};
    const knightsPlayed: Record<string, number> = {};
    const longestRoadLengths: Record<string, number> = {};
    const piecesLeft: Record<string, PlayerPiecesLeft> = {};
    const pendingDiscards: Record<string, number> = {};
    const tradeTokens: Record<string, number> = {};

    for (const p of players) {
      hands[p] = emptyResourceMap();
      devCards[p] = [];
      knightsPlayed[p] = 0;
      longestRoadLengths[p] = 0;
      piecesLeft[p] = { roads: 15, settlements: 5, cities: 4 };
      pendingDiscards[p] = 0;
      tradeTokens[p] = isTwoPlayer ? 5 : 0;
    }

    return {
      players: [...players],
      neutralPlayers: isTwoPlayer ? ['__neutral_1', '__neutral_2'] : [],
      ...board,
      buildings: {},
      roads: {},
      phase: 'setup_settlement',
      setupSequence,
      setupIndex: 0,
      lastSetupVertexId: null,
      currentPlayerIndex: setupSequence[0]!,
      turnNumber: 0,
      lastDice: null,
      rollsRemaining: isTwoPlayer ? 2 : 1,
      firstRollTotal: null,
      hands,
      bank,
      devDeck: buildDevDeck(isFivePlayer, rng),
      devCards,
      knightsPlayed,
      longestRoadHolder: null,
      longestRoadLengths,
      largestArmyHolder: null,
      piecesLeft,
      pendingDiscards,
      robberReturnPhase: 'main',
      devCardPlayedThisTurn: false,
      freeRoadsRemaining: 0,
      pendingTrade: null,
      tradesProposedThisTurn: 0,
      sbpQueue: [],
      tradeTokens,
      winnerId: null,
      lastAction: `Setup: ${players[setupSequence[0]!]!} places first settlement`,
    };
  },

  validate(state, player, move) {
    if (state.winnerId) return 'Game is already over';
    if (!state.players.includes(player)) return 'Unknown player';

    const activePlayer = state.players[state.currentPlayerIndex]!;

    // Discard phase allows any player who owes discards to act in any order
    if (state.phase === 'discard') {
      if (move.type !== 'discard') return 'Players must finish discarding first';
      const owed = state.pendingDiscards[player] ?? 0;
      if (owed <= 0) return 'You do not need to discard';
      if (!isResourceMapValidNonNeg(move.cards)) return 'Invalid discard quantities';
      const cards = cloneResourceMap(move.cards);
      if (totalResources(cards) !== owed) return `Must discard exactly ${owed} cards`;
      if (!hasResources(state.hands[player]!, cards)) return 'Cannot discard cards you do not hold';
      return null;
    }

    // Trade responses during main phase
    if (state.phase === 'main' && state.pendingTrade) {
      const pt = state.pendingTrade;
      if (move.type === 'accept_trade') {
        if (player === pt.fromPlayer) return 'Cannot accept your own trade offer';
        if (pt.toPlayer && pt.toPlayer !== player) return 'Trade offer is directed to another player';
        if (pt.declinedBy.includes(player)) return 'You already declined this trade';
        if (!hasResources(state.hands[player]!, pt.request)) return 'Insufficient resources to accept trade';
        return null;
      }
      if (move.type === 'decline_trade') {
        if (player === pt.fromPlayer) return 'Proposer should cancel instead of declining';
        if (pt.toPlayer && pt.toPlayer !== player) return 'Trade offer is not directed to you';
        if (pt.declinedBy.includes(player)) return 'Already declined';
        return null;
      }
      if (move.type === 'cancel_trade') {
        if (player !== pt.fromPlayer) return 'Only the proposer can cancel';
        return null;
      }
      if (move.type === 'end_turn' && player === activePlayer) {
        return null;
      }
      return 'Resolve or cancel the pending trade offer first';
    }

    // Special Building Phase (5 players)
    if (state.phase === 'sbp') {
      const sbpActor = state.sbpQueue[0];
      if (!sbpActor) return 'No active Special Building Phase player';
      if (player !== sbpActor) return `Waiting for ${sbpActor} in Special Building Phase`;
      switch (move.type) {
        case 'pass_sbp':
          return null;
        case 'build_road': {
          if (state.piecesLeft[player]!.roads <= 0) return 'No roads remaining';
          if (!hasResources(state.hands[player]!, BUILD_COSTS.road)) return 'Need 1 Brick and 1 Lumber';
          if (!getLegalRoadEdges(state, player).includes(move.edgeId)) return 'Illegal road placement';
          return null;
        }
        case 'build_settlement': {
          if (state.piecesLeft[player]!.settlements <= 0) return 'No settlements remaining';
          if (!hasResources(state.hands[player]!, BUILD_COSTS.settlement)) return 'Need Brick, Lumber, Wool, Grain';
          if (!getLegalSettlementVertices(state, player).includes(move.vertexId)) {
            return 'Illegal settlement placement';
          }
          return null;
        }
        case 'build_city': {
          if (state.piecesLeft[player]!.cities <= 0) return 'No cities remaining';
          if (!hasResources(state.hands[player]!, BUILD_COSTS.city)) return 'Need 2 Grain and 3 Ore';
          if (!getLegalCityVertices(state, player).includes(move.vertexId)) return 'Must upgrade your own settlement';
          return null;
        }
        case 'buy_dev_card': {
          if (state.devDeck.length === 0) return 'Development card deck is empty';
          if (!hasResources(state.hands[player]!, BUILD_COSTS.dev_card)) return 'Need Wool, Grain, Ore';
          return null;
        }
        default:
          return 'Only build, buy dev card, or pass allowed in Special Building Phase';
      }
    }

    // All remaining phases require activePlayer
    if (player !== activePlayer) return `Not your turn (waiting for ${activePlayer})`;

    switch (state.phase) {
      case 'setup_settlement': {
        if (move.type !== 'setup_settlement') return 'Must place a settlement';
        if (!state.vertices[move.vertexId]) return 'Unknown intersection';
        if (!isVertexDistanceValid(state, move.vertexId)) return 'Intersection violates distance rule or is occupied';
        return null;
      }

      case 'setup_road': {
        if (move.type !== 'setup_road') return 'Must place a road next to your settlement';
        if (!getLegalSetupRoads(state).includes(move.edgeId)) {
          return 'Road must be unoccupied and touch your just-placed settlement';
        }
        return null;
      }

      case 'roll': {
        if (move.type === 'roll_dice') return null;
        if (move.type === 'play_dev_card') {
          return validateDevCardPlay(state, player, move);
        }
        return 'Roll the dice (or play a Development Card) first';
      }

      case 'robber': {
        if (move.type !== 'move_robber') return 'Must move the Robber';
        if (!state.hexes[move.hexId]) return 'Unknown hex';
        if (move.hexId === state.robberHexId) return 'Robber must move to a different hex';
        const eligible = getEligibleRobberTargets(state, move.hexId, player);
        if (eligible.length > 0) {
          if (!move.stealFrom || !eligible.includes(move.stealFrom)) {
            return 'Must choose an adjacent opponent with cards to steal from';
          }
        } else if (move.stealFrom) {
          return 'No eligible opponent to steal from on that hex';
        }
        return null;
      }

      case 'main': {
        if (state.freeRoadsRemaining > 0 && move.type !== 'build_road' && move.type !== 'end_turn') {
          return `Finish placing ${state.freeRoadsRemaining} free Road Building road(s) first`;
        }
        switch (move.type) {
          case 'build_road': {
            if (state.piecesLeft[player]!.roads <= 0) return 'No roads remaining';
            if (state.freeRoadsRemaining === 0 && !hasResources(state.hands[player]!, BUILD_COSTS.road)) {
              return 'Need 1 Brick and 1 Lumber';
            }
            if (!getLegalRoadEdges(state, player).includes(move.edgeId)) return 'Illegal road placement';
            return null;
          }
          case 'build_settlement': {
            if (state.piecesLeft[player]!.settlements <= 0) return 'No settlements remaining';
            if (!hasResources(state.hands[player]!, BUILD_COSTS.settlement)) {
              return 'Need 1 Brick, 1 Lumber, 1 Wool, 1 Grain';
            }
            if (!getLegalSettlementVertices(state, player).includes(move.vertexId)) {
              return 'Illegal settlement placement';
            }
            return null;
          }
          case 'build_city': {
            if (state.piecesLeft[player]!.cities <= 0) return 'No cities remaining';
            if (!hasResources(state.hands[player]!, BUILD_COSTS.city)) return 'Need 2 Grain and 3 Ore';
            if (!getLegalCityVertices(state, player).includes(move.vertexId)) {
              return 'Must upgrade one of your settlements';
            }
            return null;
          }
          case 'buy_dev_card': {
            if (state.devDeck.length === 0) return 'Development card deck is empty';
            if (!hasResources(state.hands[player]!, BUILD_COSTS.dev_card)) return 'Need 1 Wool, 1 Grain, 1 Ore';
            return null;
          }
          case 'play_dev_card':
            return validateDevCardPlay(state, player, move);
          case 'bank_trade': {
            if (move.give === move.receive) return 'Cannot trade a resource for itself';
            const rate = getTradeRate(getPlayerHarbors(state, player), move.give);
            if (state.hands[player]![move.give] < rate) return `Need ${rate} ${move.give} to trade`;
            if (state.bank[move.receive] < 1) return `Bank has no ${move.receive} left`;
            return null;
          }
          case 'propose_trade': {
            if (state.tradesProposedThisTurn >= 3) return 'Trade proposal limit reached this turn';
            if (!isResourceMapValidNonNeg(move.offer) || !isResourceMapValidNonNeg(move.request)) {
              return 'Invalid trade amounts';
            }
            const offer = cloneResourceMap(move.offer);
            const request = cloneResourceMap(move.request);
            if (totalResources(offer) === 0 || totalResources(request) === 0) {
              return 'Both offer and request must be non-empty';
            }
            for (const r of RESOURCES) {
              if (offer[r] > 0 && request[r] > 0) return 'Cannot offer and request the same resource';
            }
            if (!hasResources(state.hands[player]!, offer)) return 'Insufficient resources for trade offer';
            if (move.toPlayer !== undefined) {
              if (move.toPlayer === player || !state.players.includes(move.toPlayer)) {
                return 'Invalid trade target player';
              }
            }
            return null;
          }
          case 'spend_trade_tokens': {
            if (state.players.length !== 2) return 'Trade tokens are only available in 2-player mode';
            const tokens = state.tradeTokens[player] ?? 0;
            if (move.mode === 'banish_robber') {
              if (tokens < 1) return 'Need 1 Trade Token';
              if (state.hexes[state.robberHexId]?.terrain === 'desert') return 'Robber is already on a desert';
              return null;
            }
            if (tokens < 2) return 'Need 2 Trade Tokens';
            if (move.give === move.receive) return 'Choose two different resources';
            if (state.hands[player]![move.give] < 1) return `You have no ${move.give} to swap`;
            if (state.bank[move.receive] < 1) return `Bank has no ${move.receive} available`;
            return null;
          }
          case 'end_turn':
            return null;
          default:
            return 'Move is not valid in main phase';
        }
      }
    }
  },

  apply(state, player, move, rng) {
    const err = this.validate(state, player, move);
    if (err) throw new Error(err);

    const next = cloneState(state);

    switch (move.type) {
      case 'setup_settlement': {
        next.buildings[move.vertexId] = { owner: player, kind: 'settlement' };
        next.piecesLeft[player]!.settlements -= 1;
        next.lastSetupVertexId = move.vertexId;

        // Second settlement grants 1 resource per adjacent non-desert hex
        if (next.setupIndex >= next.players.length) {
          for (const hid of next.vertices[move.vertexId]!.hexIds) {
            const terrain = next.hexes[hid]!.terrain;
            if (terrain !== 'desert' && next.bank[terrain] > 0) {
              next.bank[terrain] -= 1;
              next.hands[player]![terrain] += 1;
            }
          }
        }

        next.phase = 'setup_road';
        next.lastAction = `${player} placed a starting settlement`;
        return next;
      }

      case 'setup_road': {
        next.roads[move.edgeId] = player;
        next.piecesLeft[player]!.roads -= 1;
        next.lastSetupVertexId = null;
        next.setupIndex += 1;

        if (next.setupIndex >= next.setupSequence.length) {
          if (next.players.length === 2) {
            placeNeutralOpeners(next, rng);
          }
          next.currentPlayerIndex = 0;
          next.turnNumber = 1;
          next.phase = 'roll';
          next.rollsRemaining = next.players.length === 2 ? 2 : 1;
          next.firstRollTotal = null;
          next.lastAction = `Setup complete — ${next.players[0]!} rolls first`;
        } else {
          next.currentPlayerIndex = next.setupSequence[next.setupIndex]!;
          next.phase = 'setup_settlement';
          next.lastAction = `${player} placed road — ${next.players[next.currentPlayerIndex]!} places settlement`;
        }
        return next;
      }

      case 'roll_dice': {
        let d1 = rng.int(6) + 1;
        let d2 = rng.int(6) + 1;
        let sum = d1 + d2;
        if (next.players.length === 2 && next.rollsRemaining === 1 && next.firstRollTotal !== null) {
          while (sum === next.firstRollTotal) {
            d1 = rng.int(6) + 1;
            d2 = rng.int(6) + 1;
            sum = d1 + d2;
          }
        }
        next.lastDice = [d1, d2];
        next.rollsRemaining = Math.max(0, next.rollsRemaining - 1);
        next.firstRollTotal = next.rollsRemaining > 0 ? sum : null;

        if (sum === 7) {
          let anyDiscard = false;
          for (const p of next.players) {
            const count = totalResources(next.hands[p]!);
            if (count > 7) {
              next.pendingDiscards[p] = Math.floor(count / 2);
              anyDiscard = true;
            } else {
              next.pendingDiscards[p] = 0;
            }
          }
          next.robberReturnPhase = next.rollsRemaining > 0 ? 'roll' : 'main';
          next.phase = anyDiscard ? 'discard' : 'robber';
          next.lastAction = `${player} rolled 7! ${anyDiscard ? 'Players with >7 cards must discard half' : 'Move the Robber'}`;
        } else {
          const prodMsg = distributeProduction(next, sum);
          next.phase = next.rollsRemaining > 0 ? 'roll' : 'main';
          next.lastAction = `${player} rolled ${sum} (${d1}+${d2}) — ${prodMsg}${next.rollsRemaining > 0 ? ' (roll again)' : ''}`;
        }
        return next;
      }

      case 'discard': {
        const cards = cloneResourceMap(move.cards);
        next.hands[player] = subtractResources(next.hands[player]!, cards);
        next.bank = addResources(next.bank, cards);
        next.pendingDiscards[player] = 0;

        const remaining = next.players.some((p) => (next.pendingDiscards[p] ?? 0) > 0);
        if (!remaining) {
          next.phase = 'robber';
          next.lastAction = `${player} discarded — ${next.players[next.currentPlayerIndex]!} moves the Robber`;
        } else {
          next.lastAction = `${player} discarded ${totalResources(cards)} cards`;
        }
        return next;
      }

      case 'move_robber': {
        next.robberHexId = move.hexId;
        let stolenText = '';
        if (move.stealFrom) {
          const targetHand = next.hands[move.stealFrom]!;
          const pool: ResourceType[] = [];
          for (const r of RESOURCES) {
            for (let i = 0; i < targetHand[r]; i++) pool.push(r);
          }
          const stolen = rng.pick(pool);
          targetHand[stolen] -= 1;
          next.hands[player]![stolen] += 1;
          stolenText = ` and stole 1 card from ${move.stealFrom}`;
        }
        next.phase = next.robberReturnPhase;
        next.robberReturnPhase = 'main';
        next.lastAction = `${player} moved the Robber${stolenText}`;
        return next;
      }

      case 'build_road': {
        const isFree = next.freeRoadsRemaining > 0;
        if (isFree) {
          next.freeRoadsRemaining -= 1;
        } else {
          next.hands[player] = subtractResources(next.hands[player]!, BUILD_COSTS.road);
          next.bank = addResources(next.bank, BUILD_COSTS.road);
        }
        next.roads[move.edgeId] = player;
        next.piecesLeft[player]!.roads -= 1;

        if (next.freeRoadsRemaining > 0 && (next.piecesLeft[player]!.roads === 0 || getLegalRoadEdges(next, player).length === 0)) {
          next.freeRoadsRemaining = 0;
        }

        updateLongestRoad(next);
        next.lastAction = `${player} built a road${isFree ? ' (Road Building)' : ''}`;
        if (next.phase !== 'sbp') checkWinForPlayer(next, player);
        return next;
      }

      case 'build_settlement': {
        next.hands[player] = subtractResources(next.hands[player]!, BUILD_COSTS.settlement);
        next.bank = addResources(next.bank, BUILD_COSTS.settlement);
        next.buildings[move.vertexId] = { owner: player, kind: 'settlement' };
        next.piecesLeft[player]!.settlements -= 1;

        if (next.players.length === 2 && isCoastalOrDesertVertex(next, move.vertexId)) {
          next.tradeTokens[player] = (next.tradeTokens[player] ?? 0) + 2;
        }

        // Placing a settlement can split an opponent's road
        updateLongestRoad(next);
        next.lastAction = `${player} built a settlement`;
        if (next.phase !== 'sbp') checkWinForPlayer(next, player);
        return next;
      }

      case 'build_city': {
        next.hands[player] = subtractResources(next.hands[player]!, BUILD_COSTS.city);
        next.bank = addResources(next.bank, BUILD_COSTS.city);
        next.buildings[move.vertexId] = { owner: player, kind: 'city' };
        next.piecesLeft[player]!.cities -= 1;
        next.piecesLeft[player]!.settlements += 1;

        next.lastAction = `${player} upgraded a settlement to a city`;
        if (next.phase !== 'sbp') checkWinForPlayer(next, player);
        return next;
      }

      case 'buy_dev_card': {
        next.hands[player] = subtractResources(next.hands[player]!, BUILD_COSTS.dev_card);
        next.bank = addResources(next.bank, BUILD_COSTS.dev_card);
        const card = next.devDeck.pop()!;
        next.devCards[player]!.push({ type: card, boughtOnTurn: next.turnNumber });
        next.lastAction = `${player} bought a Development Card`;
        if (next.phase !== 'sbp') checkWinForPlayer(next, player);
        return next;
      }

      case 'play_dev_card': {
        const idx = next.devCards[player]!.findIndex(
          (c) => c.type === move.card && c.boughtOnTurn < next.turnNumber,
        );
        next.devCards[player]!.splice(idx, 1);
        next.devCardPlayedThisTurn = true;

        if (move.card === 'knight') {
          next.knightsPlayed[player] = (next.knightsPlayed[player] ?? 0) + 1;
          updateLargestArmy(next);
          next.robberReturnPhase = next.phase === 'roll' ? 'roll' : 'main';
          next.phase = 'robber';
          next.lastAction = `${player} played Knight (${next.knightsPlayed[player]} total)`;
          checkWinForPlayer(next, player);
          return next;
        }

        if (move.card === 'road_building') {
          next.freeRoadsRemaining = Math.min(2, next.piecesLeft[player]!.roads);
          next.lastAction = `${player} played Road Building (place ${next.freeRoadsRemaining} free road${next.freeRoadsRemaining === 1 ? '' : 's'})`;
          return next;
        }

        if (move.card === 'year_of_plenty') {
          next.bank[move.resA] -= 1;
          next.hands[player]![move.resA] += 1;
          next.bank[move.resB] -= 1;
          next.hands[player]![move.resB] += 1;
          next.lastAction = `${player} played Year of Plenty (${move.resA}, ${move.resB})`;
          return next;
        }

        // monopoly
        let collected = 0;
        for (const p of next.players) {
          if (p === player) continue;
          const qty = next.hands[p]![move.resource];
          if (qty > 0) {
            next.hands[p]![move.resource] = 0;
            next.hands[player]![move.resource] += qty;
            collected += qty;
          }
        }
        next.lastAction = `${player} played Monopoly on ${move.resource} (took ${collected})`;
        return next;
      }

      case 'bank_trade': {
        const rate = getTradeRate(getPlayerHarbors(next, player), move.give);
        next.hands[player]![move.give] -= rate;
        next.bank[move.give] += rate;
        next.bank[move.receive] -= 1;
        next.hands[player]![move.receive] += 1;
        next.lastAction = `${player} traded ${rate} ${move.give} for 1 ${move.receive}`;
        return next;
      }

      case 'propose_trade': {
        next.tradesProposedThisTurn += 1;
        next.pendingTrade = {
          fromPlayer: player,
          toPlayer: move.toPlayer ?? null,
          offer: cloneResourceMap(move.offer),
          request: cloneResourceMap(move.request),
          declinedBy: [],
        };
        next.lastAction = `${player} proposed a trade`;
        return next;
      }

      case 'accept_trade': {
        const pt = next.pendingTrade!;
        next.hands[pt.fromPlayer] = addResources(
          subtractResources(next.hands[pt.fromPlayer]!, pt.offer),
          pt.request,
        );
        next.hands[player] = addResources(
          subtractResources(next.hands[player]!, pt.request),
          pt.offer,
        );
        next.pendingTrade = null;
        next.lastAction = `${player} accepted ${pt.fromPlayer}'s trade`;
        return next;
      }

      case 'decline_trade': {
        const pt = next.pendingTrade!;
        pt.declinedBy.push(player);
        const eligible = pt.toPlayer
          ? [pt.toPlayer]
          : next.players.filter((p) => p !== pt.fromPlayer);
        if (eligible.every((p) => pt.declinedBy.includes(p))) {
          next.pendingTrade = null;
          next.lastAction = `Trade offer declined by all`;
        } else {
          next.lastAction = `${player} declined trade`;
        }
        return next;
      }

      case 'cancel_trade': {
        next.pendingTrade = null;
        next.lastAction = `${player} cancelled trade offer`;
        return next;
      }

      case 'spend_trade_tokens': {
        if (move.mode === 'banish_robber') {
          next.tradeTokens[player] = (next.tradeTokens[player] ?? 0) - 1;
          const desertHex = next.hexOrder.find((hid) => next.hexes[hid]!.terrain === 'desert') ?? next.robberHexId;
          next.robberHexId = desertHex;
          next.lastAction = `${player} spent 1 Trade Token to return Robber to desert`;
        } else {
          next.tradeTokens[player] = (next.tradeTokens[player] ?? 0) - 2;
          next.hands[player]![move.give] -= 1;
          next.bank[move.give] += 1;
          next.bank[move.receive] -= 1;
          next.hands[player]![move.receive] += 1;
          next.lastAction = `${player} spent 2 Trade Tokens to swap ${move.give} for ${move.receive}`;
        }
        return next;
      }

      case 'end_turn': {
        next.pendingTrade = null;
        next.freeRoadsRemaining = 0;
        if (next.players.length === 5) {
          const queue: string[] = [];
          for (let offset = 1; offset < next.players.length; offset++) {
            queue.push(next.players[(next.currentPlayerIndex + offset) % next.players.length]!);
          }
          next.sbpQueue = queue;
          next.phase = 'sbp';
          next.lastAction = `${player} ended turn — Special Building Phase (${queue[0]})`;
        } else {
          advanceTurnToNextPlayer(next);
          next.lastAction = `${player} ended turn — ${next.players[next.currentPlayerIndex]!}'s turn`;
        }
        return next;
      }

      case 'pass_sbp': {
        next.sbpQueue.shift();
        if (next.sbpQueue.length === 0) {
          advanceTurnToNextPlayer(next);
          next.lastAction = `Special Building complete — ${next.players[next.currentPlayerIndex]!}'s turn`;
        } else {
          next.lastAction = `${player} passed SBP — ${next.sbpQueue[0]!}'s build window`;
        }
        return next;
      }
    }
  },

  view(state, viewer): CatanViewData {
    const done = state.winnerId !== null;
    const publicVp = computePublicVp(state);
    const totalVp = computeTotalVp(state);
    const isViewerPlayer = state.players.includes(viewer);

    const handCounts: Record<string, number> = {};
    const devCardCounts: Record<string, number> = {};
    for (const p of state.players) {
      handCounts[p] = totalResources(state.hands[p]!);
      devCardCounts[p] = state.devCards[p]!.length;
    }

    return {
      players: [...state.players],
      neutralPlayers: [...state.neutralPlayers],
      hexRadius: state.hexRadius,
      hexes: state.hexes,
      hexOrder: state.hexOrder,
      vertices: state.vertices,
      vertexOrder: state.vertexOrder,
      edges: state.edges,
      edgeOrder: state.edgeOrder,
      harbors: state.harbors,
      buildings: state.buildings,
      roads: state.roads,
      robberHexId: state.robberHexId,
      phase: state.phase,
      currentPlayer: state.players[state.currentPlayerIndex]!,
      sbpActor: state.phase === 'sbp' ? state.sbpQueue[0] ?? null : null,
      sbpQueue: [...state.sbpQueue],
      lastSetupVertexId: state.lastSetupVertexId,
      turnNumber: state.turnNumber,
      lastDice: state.lastDice,
      rollsRemaining: state.rollsRemaining,
      bank: { ...state.bank },
      devDeckCount: state.devDeck.length,
      handCounts,
      devCardCounts,
      knightsPlayed: { ...state.knightsPlayed },
      longestRoadHolder: state.longestRoadHolder,
      longestRoadLengths: { ...state.longestRoadLengths },
      largestArmyHolder: state.largestArmyHolder,
      publicVp,
      finalVp: done ? totalVp : null,
      piecesLeft: state.piecesLeft,
      pendingDiscards: { ...state.pendingDiscards },
      pendingTrade: state.pendingTrade,
      tradesProposedThisTurn: state.tradesProposedThisTurn,
      devCardPlayedThisTurn: state.devCardPlayedThisTurn,
      freeRoadsRemaining: state.freeRoadsRemaining,
      tradeTokens: { ...state.tradeTokens },
      myResources: isViewerPlayer ? { ...state.hands[viewer]! } : emptyResourceMap(),
      myDevCards: isViewerPlayer ? state.devCards[viewer]!.map((c) => ({ ...c })) : [],
      myTotalVp: isViewerPlayer ? (totalVp[viewer] ?? 0) : 0,
      myHarbors: isViewerPlayer ? getPlayerHarbors(state, viewer) : [],
      done,
      winnerId: state.winnerId,
      lastAction: state.lastAction,
    };
  },

  result(state) {
    if (!state.winnerId) return null;
    const scores = computeTotalVp(state);
    return buildScoreResult(state.players, scores, { winnerIds: [state.winnerId] });
  },

  onTimeout(state, rng) {
    if (state.winnerId) return state;
    const activePlayer = state.players[state.currentPlayerIndex]!;

    switch (state.phase) {
      case 'setup_settlement': {
        const legal = getLegalSetupSettlements(state);
        if (legal.length === 0) return state;
        return this.apply(state, activePlayer, { type: 'setup_settlement', vertexId: rng.pick(legal) }, rng);
      }
      case 'setup_road': {
        const legal = getLegalSetupRoads(state);
        if (legal.length === 0) return state;
        return this.apply(state, activePlayer, { type: 'setup_road', edgeId: rng.pick(legal) }, rng);
      }
      case 'roll': {
        return this.apply(state, activePlayer, { type: 'roll_dice' }, rng);
      }
      case 'discard': {
        const p = state.players.find((id) => (state.pendingDiscards[id] ?? 0) > 0);
        if (!p) return state;
        const cards = randomPickCards(state.hands[p]!, state.pendingDiscards[p]!, rng);
        return this.apply(state, p, { type: 'discard', cards }, rng);
      }
      case 'robber': {
        const candidates = state.hexOrder.filter((hid) => hid !== state.robberHexId);
        const hexId = rng.pick(candidates);
        const targets = getEligibleRobberTargets(state, hexId, activePlayer);
        const stealFrom = targets.length > 0 ? rng.pick(targets) : undefined;
        return this.apply(state, activePlayer, { type: 'move_robber', hexId, stealFrom }, rng);
      }
      case 'main': {
        if (state.pendingTrade) {
          const cleared = this.apply(state, state.pendingTrade.fromPlayer, { type: 'cancel_trade' }, rng);
          return this.apply(cleared, activePlayer, { type: 'end_turn' }, rng);
        }
        return this.apply(state, activePlayer, { type: 'end_turn' }, rng);
      }
      case 'sbp': {
        const actor = state.sbpQueue[0];
        if (!actor) return state;
        return this.apply(state, actor, { type: 'pass_sbp' }, rng);
      }
    }
  },
};

function validateDevCardPlay(
  state: CatanState,
  player: string,
  move: Extract<CatanMove, { type: 'play_dev_card' }>,
): string | null {
  if (state.devCardPlayedThisTurn) return 'Already played a Development Card this turn';
  const hasPlayable = state.devCards[player]!.some(
    (c) => c.type === move.card && c.boughtOnTurn < state.turnNumber,
  );
  if (!hasPlayable) return 'No playable card of that type (cards bought this turn must wait)';

  if (move.card === 'road_building') {
    if (state.piecesLeft[player]!.roads <= 0 || getLegalRoadEdges(state, player).length === 0) {
      return 'No legal road placement available for Road Building';
    }
  } else if (move.card === 'year_of_plenty') {
    if (move.resA === move.resB) {
      if (state.bank[move.resA] < 2) return `Bank does not have 2 ${move.resA}`;
    } else if (state.bank[move.resA] < 1 || state.bank[move.resB] < 1) {
      return 'Bank lacks requested resources for Year of Plenty';
    }
  }
  return null;
}

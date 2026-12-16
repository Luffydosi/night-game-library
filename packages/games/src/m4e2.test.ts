import { describe, expect, it } from 'vitest';
import { createSeededRng, type Game, type Rng } from '@ngl/engines';
import { catanGame, monopolyGame, carcassonneGame, riskGame } from './index';
import {
  BUILD_COSTS,
  RESOURCES,
  getEligibleRobberTargets,
  getLegalCityVertices,
  getLegalRoadEdges,
  getLegalSettlementVertices,
  getLegalSetupRoads,
  getLegalSetupSettlements,
  getPlayerHarbors,
  getTradeRate,
  hasResources,
  type CatanMove,
  type CatanState,
  type ResourceMap,
  type ResourceType,
} from './catan/rules';
import {
  BOARD_SPACES,
  canBuildHouse,
  canMortgage,
  canSellHouse,
  canUnmortgage,
  type MonopolyMove,
  type MonopolyState,
} from './monopoly/rules';
import {
  TILE_CATALOG,
  TILE_DECK_COUNTS,
  getLegalMeepleSpots,
  getLegalPlacements,
  type CarcassonneMove,
  type CarcassonneState,
} from './carcassonne/rules';
import {
  CONTINENTS,
  TERRITORIES,
  findValidRiskSet,
  type RiskMove,
  type RiskState,
} from './risk/rules';

function runSim<S, M>(
  game: Game<S, M, Record<string, never>>,
  players: string[],
  seed: string,
  matches: number,
  maxTurns: number,
  pickMove: (state: S, rng: Rng, turns: number) => { player: string; move: M },
) {
  for (let m = 0; m < matches; m++) {
    const rng = createSeededRng(`${seed}-${players.length}-${m}`);
    let state = game.setup(players, {}, rng);
    let turns = 0;
    while (game.result(state) === null && turns < maxTurns) {
      const { player, move } = pickMove(state, rng, turns);
      const err = game.validate(state, player, move);
      if (err !== null) {
        throw new Error(`${seed} m=${m} t=${turns} p=${player} invalid move ${JSON.stringify(move)}: ${err}`);
      }
      state = game.apply(state, player, move, rng);
      turns++;
    }
    expect(game.result(state), `${seed}-${players.length}-${m} failed to finish within ${maxTurns} turns`).not.toBeNull();
  }
}

function pickRandomDiscard(hand: ResourceMap, need: number, rng: Rng): Partial<ResourceMap> {
  const pool: ResourceType[] = [];
  for (const r of RESOURCES) {
    for (let i = 0; i < hand[r]; i++) pool.push(r);
  }
  const picked = rng.shuffle(pool).slice(0, need);
  const out: Partial<ResourceMap> = {};
  for (const r of picked) out[r] = (out[r] ?? 0) + 1;
  return out;
}

describe('Batch M4-E2 board & strategy games', () => {
  it('catan: topology, illegal moves, robber, harbor trade, and 1,000-match sim at 2, 3, 4, 5 players', async () => {
    const rng = createSeededRng('catan-unit');
    const s3 = catanGame.setup(['p1', 'p2', 'p3'], {}, rng);
    expect(s3.hexOrder).toHaveLength(19);
    expect(s3.vertexOrder).toHaveLength(54);
    expect(s3.edgeOrder).toHaveLength(72);

    const s5 = catanGame.setup(['p1', 'p2', 'p3', 'p4', 'p5'], {}, rng);
    expect(s5.hexOrder).toHaveLength(30);
    expect(s5.vertexOrder).toHaveLength(80);
    expect(s5.edgeOrder).toHaveLength(109);

    // Wrong turn and roll before setup fails
    expect(catanGame.validate(s3, 'p2', { type: 'setup_settlement', vertexId: s3.vertexOrder[0]! })).not.toBeNull();
    expect(catanGame.validate(s3, 'p1', { type: 'roll_dice' })).not.toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(catanGame, players, 'catan', 1000, 6500, (state: CatanState, r): { player: string; move: CatanMove } => {
        const player = state.players[state.currentPlayerIndex]!;
        if (state.phase === 'setup_settlement') {
          return { player, move: { type: 'setup_settlement', vertexId: r.pick(getLegalSetupSettlements(state)) } };
        }
        if (state.phase === 'setup_road') {
          return { player, move: { type: 'setup_road', edgeId: r.pick(getLegalSetupRoads(state)) } };
        }
        if (state.phase === 'roll') {
          return { player, move: { type: 'roll_dice' } };
        }
        if (state.phase === 'discard') {
          const p = state.players.find((id) => (state.pendingDiscards[id] ?? 0) > 0)!;
          return { player: p, move: { type: 'discard', cards: pickRandomDiscard(state.hands[p]!, state.pendingDiscards[p]!, r) } };
        }
        if (state.phase === 'robber') {
          const hid = r.pick(state.hexOrder.filter((id) => id !== state.robberHexId));
          const targets = getEligibleRobberTargets(state, hid, player);
          return {
            player,
            move: { type: 'move_robber', hexId: hid, stealFrom: targets.length > 0 ? r.pick(targets) : undefined },
          };
        }
        if (state.phase === 'sbp') {
          const actor = state.sbpQueue[0]!;
          const hand = state.hands[actor]!;
          const pieces = state.piecesLeft[actor]!;
          const cities = pieces.cities > 0 ? getLegalCityVertices(state, actor) : [];
          if (cities.length > 0 && hasResources(hand, BUILD_COSTS.city)) {
            return { player: actor, move: { type: 'build_city', vertexId: r.pick(cities) } };
          }
          const settlements = pieces.settlements > 0 ? getLegalSettlementVertices(state, actor) : [];
          if (settlements.length > 0 && hasResources(hand, BUILD_COSTS.settlement)) {
            return { player: actor, move: { type: 'build_settlement', vertexId: r.pick(settlements) } };
          }
          const roads = pieces.roads > 0 ? getLegalRoadEdges(state, actor) : [];
          if (roads.length > 0 && hasResources(hand, BUILD_COSTS.road)) {
            return { player: actor, move: { type: 'build_road', edgeId: r.pick(roads) } };
          }
          if (state.devDeck.length > 0 && hasResources(hand, BUILD_COSTS.dev_card)) {
            return { player: actor, move: { type: 'buy_dev_card' } };
          }
          return { player: actor, move: { type: 'pass_sbp' } };
        }

        // Main phase: greedy progression
        const hand = state.hands[player]!;
        const pieces = state.piecesLeft[player]!;
        const cities = pieces.cities > 0 ? getLegalCityVertices(state, player) : [];
        if (cities.length > 0 && hasResources(hand, BUILD_COSTS.city)) {
          return { player, move: { type: 'build_city', vertexId: r.pick(cities) } };
        }
        const settlements = pieces.settlements > 0 ? getLegalSettlementVertices(state, player) : [];
        if (settlements.length > 0 && hasResources(hand, BUILD_COSTS.settlement)) {
          return { player, move: { type: 'build_settlement', vertexId: r.pick(settlements) } };
        }
        const roads = pieces.roads > 0 ? getLegalRoadEdges(state, player) : [];
        if (roads.length > 0 && (state.freeRoadsRemaining > 0 || hasResources(hand, BUILD_COSTS.road))) {
          return { player, move: { type: 'build_road', edgeId: r.pick(roads) } };
        }
        if (state.devDeck.length > 0 && hasResources(hand, BUILD_COSTS.dev_card)) {
          return { player, move: { type: 'buy_dev_card' } };
        }
        if (!state.devCardPlayedThisTurn) {
          const knight = state.devCards[player]!.find((c) => c.type === 'knight' && c.boughtOnTurn < state.turnNumber);
          if (knight) return { player, move: { type: 'play_dev_card', card: 'knight' } };
        }
        const harbors = getPlayerHarbors(state, player);
        for (const give of RESOURCES) {
          const rate = getTradeRate(harbors, give);
          if (hand[give] >= rate) {
            const needed = RESOURCES.filter((res) => res !== give && state.bank[res] > 0);
            if (needed.length > 0) {
              const sorted = [...needed].sort((a, b) => hand[a] - hand[b]);
              return { player, move: { type: 'bank_trade', give, receive: sorted[0]! } };
            }
          }
        }
        return { player, move: { type: 'end_turn' } };
      });
    }
  }, 120_000);

  it('monopoly: 40 spaces, even building, illegal moves, mortgage, and 1,000-match sim at 2, 3, 4, 5 players', () => {
    expect(BOARD_SPACES).toHaveLength(40);
    const rng = createSeededRng('monopoly-unit');
    const s = monopolyGame.setup(['p1', 'p2'], {}, rng);
    expect(monopolyGame.validate(s, 'p2', { type: 'roll' })).not.toBeNull();
    expect(monopolyGame.validate(s, 'p1', { type: 'end_turn' })).not.toBeNull();
    expect(monopolyGame.validate(s, 'p1', { type: 'roll' })).toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(monopolyGame, players, 'monopoly', 1000, 15000, (state: MonopolyState, r): { player: string; move: MonopolyMove } => {
        if (state.phase === 'auction' && state.auction) {
          const bidder = state.auction.bidderTurn;
          const space = BOARD_SPACES[state.auction.spaceIdx]!;
          const targetBid = Math.max(10, state.auction.highestBid + 10);
          const cap = Math.max(20, (space.price ?? 60) + 40);
          if (targetBid <= cap && state.cash[bidder]! >= targetBid) {
            return { player: bidder, move: { type: 'bid', amount: targetBid } };
          }
          return { player: bidder, move: { type: 'pass_bid' } };
        }
        if (state.phase === 'debt' && state.debt) {
          const d = state.debt.debtor;
          for (const idx of Object.keys(state.owners).map(Number)) {
            if (canSellHouse(state, d, idx) === null) return { player: d, move: { type: 'sell_house', spaceIdx: idx } };
          }
          for (const idx of Object.keys(state.owners).map(Number)) {
            if (canMortgage(state, d, idx) === null) return { player: d, move: { type: 'mortgage', spaceIdx: idx } };
          }
          return { player: d, move: { type: 'declare_bankruptcy' } };
        }
        const player = state.players[state.turnIndex]!;
        if (state.phase === 'buy_or_auction') {
          const pos = state.positions[player]!;
          const price = BOARD_SPACES[pos]?.price ?? 0;
          if (state.cash[player]! >= price && r.next() < 0.85) {
            return { player, move: { type: 'buy_property' } };
          }
          return { player, move: { type: 'auction_property' } };
        }
        if (state.phase === 'roll') {
          if (state.inJail[player] && (state.jailCards[player]?.length ?? 0) > 0) {
            return { player, move: { type: 'use_jail_card' } };
          }
          if (state.inJail[player] && state.cash[player]! >= 150) {
            return { player, move: { type: 'pay_bail' } };
          }
          return { player, move: { type: 'roll' } };
        }
        // end_turn: build houses or unmortgage if wealthy
        for (const idx of Object.keys(state.owners).map(Number)) {
          if (state.cash[player]! >= 250 && canBuildHouse(state, player, idx) === null) {
            return { player, move: { type: 'build_house', spaceIdx: idx } };
          }
        }
        for (const idx of Object.keys(state.owners).map(Number)) {
          if (state.cash[player]! >= 300 && canUnmortgage(state, player, idx) === null) {
            return { player, move: { type: 'unmortgage', spaceIdx: idx } };
          }
        }
        return { player, move: { type: 'end_turn' } };
      });
    }
  }, 120_000);

  it('carcassonne: 72-tile deck, edge validation, meeples, farmers, and 1,000-match sim at 2–5 players', () => {
    const totalTiles = Object.values(TILE_DECK_COUNTS).reduce((a, b) => a + b, 0);
    expect(totalTiles).toBe(72);

    const rng = createSeededRng('carc-unit');
    const s = carcassonneGame.setup(['p1', 'p2'], {}, rng);
    expect(s.stack.length + (s.currentTile ? 1 : 0) + Object.keys(s.board).length).toBe(72);
    expect(carcassonneGame.validate(s, 'p2', { type: 'skip_meeple' })).not.toBeNull();
    expect(carcassonneGame.validate(s, 'p1', { type: 'place_tile', x: 0, y: 0, rot: 0 })).not.toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(carcassonneGame, players, 'carc', 1000, 300, (state: CarcassonneState, r): { player: string; move: CarcassonneMove } => {
        const player = state.players[state.turnIndex]!;
        if (state.phase === 'place_tile' && state.currentTile) {
          const legal = getLegalPlacements(state.board, TILE_CATALOG[state.currentTile]);
          const pick = r.pick(legal);
          return { player, move: { type: 'place_tile', x: pick.x, y: pick.y, rot: pick.rot } };
        }
        if (state.lastPlaced && state.meeplesLeft[player]! > 0 && r.next() < 0.7) {
          const spots = getLegalMeepleSpots(state.board, state.lastPlaced.x, state.lastPlaced.y, player);
          if (spots.length > 0) {
            const spot = r.pick(spots);
            return { player, move: { type: 'place_meeple', kind: spot.kind, featureIndex: spot.featureIndex } };
          }
        }
        return { player, move: { type: 'skip_meeple' } };
      });
    }
  }, 120_000);

  it('risk: 42 territories, 6 continents, card sets, illegal moves, and 1,000-match sim at 2–5 players', () => {
    expect(TERRITORIES).toHaveLength(42);
    expect(CONTINENTS).toHaveLength(6);
    const rng = createSeededRng('risk-unit');
    const s = riskGame.setup(['p1', 'p2', 'p3'], {}, rng);
    expect(Object.keys(s.territories)).toHaveLength(42);
    expect(riskGame.validate(s, 'p2', { type: 'end_attack' })).not.toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(riskGame, players, 'risk', 1000, 8000, (state: RiskState, r): { player: string; move: RiskMove } => {
        const player = state.players[state.turnIndex]!;
        if (state.pendingCapture) {
          const toDef = TERRITORIES.find((t) => t.id === state.pendingCapture!.to)!;
          const fromDef = TERRITORIES.find((t) => t.id === state.pendingCapture!.from)!;
          const toBordersEnemy = toDef.neighbors.some((n) => state.territories[n]?.owner !== player);
          const fromBordersEnemy = fromDef.neighbors.some((n) => state.territories[n]?.owner !== player);
          const moveAmt =
            !toBordersEnemy && fromBordersEnemy
              ? state.pendingCapture.minArmies
              : state.pendingCapture.maxArmies;
          return { player, move: { type: 'advance_armies', count: moveAmt } };
        }
        if (state.hands[player]!.length >= 5 || state.phase === 'reinforce') {
          const set = findValidRiskSet(state.hands[player]!);
          if (set) return { player, move: { type: 'trade_cards', cardIds: set } };
        }
        if (state.reinforcementsLeft > 0) {
          const ownedBorders = TERRITORIES.filter(
            (t) =>
              state.territories[t.id]?.owner === player &&
              t.neighbors.some((n) => state.territories[n]?.owner !== player),
          );
          const target = ownedBorders.length > 0
            ? ownedBorders.sort((a, b) => state.territories[b.id]!.armies - state.territories[a.id]!.armies)[0]!
            : TERRITORIES.find((t) => state.territories[t.id]?.owner === player)!;
          return { player, move: { type: 'place_army', territoryId: target.id, count: state.reinforcementsLeft } };
        }
        if (state.phase === 'attack') {
          const attacks: { from: string; to: string; dice: number; score: number }[] = [];
          for (const t of TERRITORIES) {
            const ts = state.territories[t.id]!;
            if (ts.owner !== player || ts.armies < 2) continue;
            for (const nb of t.neighbors) {
              const ns = state.territories[nb]!;
              if (ns.owner === player) continue;
              const diff = ts.armies - ns.armies;
              if (diff >= 1 || (ts.armies >= 3 && ns.armies === 1) || (state.turnNumber > 60 && ts.armies >= 4)) {
                const score = diff >= 1 ? 100000 + ns.armies * 10 + ts.armies : diff;
                attacks.push({ from: t.id, to: nb, dice: Math.min(3, ts.armies - 1), score });
              }
            }
          }
          if (attacks.length > 0) {
            attacks.sort((a, b) => b.score - a.score);
            const pick = r.next() < 0.9 ? attacks[0]! : r.pick(attacks);
            return { player, move: { type: 'attack', from: pick.from, to: pick.to, dice: pick.dice } };
          }
          return { player, move: { type: 'end_attack' } };
        }
        // Fortify interior armies to border territory if possible
        const borders = TERRITORIES.filter(
          (t) =>
            state.territories[t.id]?.owner === player &&
            t.neighbors.some((n) => state.territories[n]?.owner !== player),
        ).sort((a, b) => state.territories[b.id]!.armies - state.territories[a.id]!.armies);
        if (borders.length > 0) {
          const dst = borders[0]!;
          const interior = TERRITORIES.find(
            (t) =>
              t.id !== dst.id &&
              state.territories[t.id]?.owner === player &&
              state.territories[t.id]!.armies >= 2 &&
              !t.neighbors.some((n) => state.territories[n]?.owner !== player),
          );
          if (interior && riskGame.validate(state, player, { type: 'fortify', from: interior.id, to: dst.id, count: state.territories[interior.id]!.armies - 1 }) === null) {
            return { player, move: { type: 'fortify', from: interior.id, to: dst.id, count: state.territories[interior.id]!.armies - 1 } };
          }
        }
        return { player, move: { type: 'end_turn' } };
      });
    }
  }, 120_000);
});

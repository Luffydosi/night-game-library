import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type ContinentId =
  | 'north_america'
  | 'south_america'
  | 'europe'
  | 'africa'
  | 'asia'
  | 'australia';

export type UnitSymbol = 'infantry' | 'cavalry' | 'artillery';
export type CardSymbol = UnitSymbol | 'wild';
export type RiskPhase = 'reinforce' | 'attack' | 'fortify';

export const NEUTRAL_OWNER = '__neutral__';

export interface ContinentDef {
  id: ContinentId;
  name: string;
  bonus: number;
  color: string;
  labelX: number;
  labelY: number;
}

export const CONTINENTS: readonly ContinentDef[] = [
  { id: 'north_america', name: 'North America', bonus: 5, color: '#eab308', labelX: 88, labelY: 16 },
  { id: 'south_america', name: 'South America', bonus: 2, color: '#ef4444', labelX: 128, labelY: 252 },
  { id: 'europe', name: 'Europe', bonus: 5, color: '#3b82f6', labelX: 238, labelY: 16 },
  { id: 'africa', name: 'Africa', bonus: 3, color: '#f97316', labelX: 252, labelY: 252 },
  { id: 'asia', name: 'Asia', bonus: 7, color: '#22c55e', labelX: 382, labelY: 16 },
  { id: 'australia', name: 'Australia', bonus: 2, color: '#a855f7', labelX: 424, labelY: 252 },
];

export interface TerritoryBase {
  id: string;
  name: string;
  short: string;
  continent: ContinentId;
  x: number;
  y: number;
}

const TERRITORY_BASES: readonly TerritoryBase[] = [
  // North America (9)
  { id: 'na_alaska', name: 'Alaska', short: 'ALA', continent: 'north_america', x: 24, y: 36 },
  { id: 'na_nw_territory', name: 'Northwest Territory', short: 'NWT', continent: 'north_america', x: 68, y: 32 },
  { id: 'na_greenland', name: 'Greenland', short: 'GRL', continent: 'north_america', x: 146, y: 28 },
  { id: 'na_alberta', name: 'Alberta', short: 'ALB', continent: 'north_america', x: 56, y: 64 },
  { id: 'na_ontario', name: 'Ontario', short: 'ONT', continent: 'north_america', x: 98, y: 62 },
  { id: 'na_quebec', name: 'Quebec', short: 'QUE', continent: 'north_america', x: 138, y: 58 },
  { id: 'na_western_us', name: 'Western United States', short: 'WUS', continent: 'north_america', x: 62, y: 96 },
  { id: 'na_eastern_us', name: 'Eastern United States', short: 'EUS', continent: 'north_america', x: 112, y: 92 },
  { id: 'na_central_america', name: 'Central America', short: 'CAM', continent: 'north_america', x: 86, y: 126 },

  // South America (4)
  { id: 'sa_venezuela', name: 'Venezuela', short: 'VEN', continent: 'south_america', x: 108, y: 156 },
  { id: 'sa_peru', name: 'Peru', short: 'PER', continent: 'south_america', x: 104, y: 192 },
  { id: 'sa_brazil', name: 'Brazil', short: 'BRA', continent: 'south_america', x: 146, y: 184 },
  { id: 'sa_argentina', name: 'Argentina', short: 'ARG', continent: 'south_america', x: 122, y: 228 },

  // Europe (7)
  { id: 'eu_iceland', name: 'Iceland', short: 'ICE', continent: 'europe', x: 196, y: 36 },
  { id: 'eu_scandinavia', name: 'Scandinavia', short: 'SCA', continent: 'europe', x: 242, y: 34 },
  { id: 'eu_great_britain', name: 'Great Britain', short: 'GBR', continent: 'europe', x: 198, y: 68 },
  { id: 'eu_northern_europe', name: 'Northern Europe', short: 'NEU', continent: 'europe', x: 240, y: 70 },
  { id: 'eu_western_europe', name: 'Western Europe', short: 'WEU', continent: 'europe', x: 204, y: 102 },
  { id: 'eu_southern_europe', name: 'Southern Europe', short: 'SEU', continent: 'europe', x: 246, y: 104 },
  { id: 'eu_ukraine', name: 'Ukraine', short: 'UKR', continent: 'europe', x: 282, y: 64 },

  // Africa (6)
  { id: 'af_north_africa', name: 'North Africa', short: 'NAF', continent: 'africa', x: 212, y: 146 },
  { id: 'af_egypt', name: 'Egypt', short: 'EGY', continent: 'africa', x: 258, y: 142 },
  { id: 'af_congo', name: 'Congo', short: 'CON', continent: 'africa', x: 234, y: 186 },
  { id: 'af_east_africa', name: 'East Africa', short: 'EAF', continent: 'africa', x: 274, y: 178 },
  { id: 'af_south_africa', name: 'South Africa', short: 'SAF', continent: 'africa', x: 248, y: 226 },
  { id: 'af_madagascar', name: 'Madagascar', short: 'MAD', continent: 'africa', x: 290, y: 218 },

  // Asia (12)
  { id: 'as_ural', name: 'Ural', short: 'URA', continent: 'asia', x: 324, y: 48 },
  { id: 'as_siberia', name: 'Siberia', short: 'SIB', continent: 'asia', x: 362, y: 38 },
  { id: 'as_yakutsk', name: 'Yakutsk', short: 'YAK', continent: 'asia', x: 404, y: 32 },
  { id: 'as_kamchatka', name: 'Kamchatka', short: 'KAM', continent: 'asia', x: 452, y: 36 },
  { id: 'as_irkutsk', name: 'Irkutsk', short: 'IRK', continent: 'asia', x: 398, y: 68 },
  { id: 'as_mongolia', name: 'Mongolia', short: 'MON', continent: 'asia', x: 398, y: 100 },
  { id: 'as_japan', name: 'Japan', short: 'JAP', continent: 'asia', x: 452, y: 92 },
  { id: 'as_afghanistan', name: 'Afghanistan', short: 'AFG', continent: 'asia', x: 324, y: 86 },
  { id: 'as_china', name: 'China', short: 'CHI', continent: 'asia', x: 378, y: 130 },
  { id: 'as_middle_east', name: 'Middle East', short: 'MEA', continent: 'asia', x: 298, y: 122 },
  { id: 'as_india', name: 'India', short: 'IND', continent: 'asia', x: 342, y: 144 },
  { id: 'as_siam', name: 'Siam', short: 'SIA', continent: 'asia', x: 388, y: 162 },

  // Australia (4)
  { id: 'au_indonesia', name: 'Indonesia', short: 'INO', continent: 'australia', x: 396, y: 194 },
  { id: 'au_new_guinea', name: 'New Guinea', short: 'NGU', continent: 'australia', x: 444, y: 194 },
  { id: 'au_western_australia', name: 'Western Australia', short: 'WAU', continent: 'australia', x: 402, y: 228 },
  { id: 'au_eastern_australia', name: 'Eastern Australia', short: 'EAU', continent: 'australia', x: 448, y: 228 },
];

export const TERRITORY_EDGES: readonly (readonly [string, string])[] = [
  // North America
  ['na_alaska', 'na_nw_territory'],
  ['na_alaska', 'na_alberta'],
  ['na_nw_territory', 'na_alberta'],
  ['na_nw_territory', 'na_ontario'],
  ['na_nw_territory', 'na_greenland'],
  ['na_greenland', 'na_ontario'],
  ['na_greenland', 'na_quebec'],
  ['na_alberta', 'na_ontario'],
  ['na_alberta', 'na_western_us'],
  ['na_ontario', 'na_quebec'],
  ['na_ontario', 'na_western_us'],
  ['na_ontario', 'na_eastern_us'],
  ['na_quebec', 'na_eastern_us'],
  ['na_western_us', 'na_eastern_us'],
  ['na_western_us', 'na_central_america'],
  ['na_eastern_us', 'na_central_america'],

  // South America
  ['sa_venezuela', 'sa_peru'],
  ['sa_venezuela', 'sa_brazil'],
  ['sa_peru', 'sa_brazil'],
  ['sa_peru', 'sa_argentina'],
  ['sa_brazil', 'sa_argentina'],

  // Europe
  ['eu_iceland', 'eu_great_britain'],
  ['eu_iceland', 'eu_scandinavia'],
  ['eu_great_britain', 'eu_scandinavia'],
  ['eu_great_britain', 'eu_northern_europe'],
  ['eu_great_britain', 'eu_western_europe'],
  ['eu_scandinavia', 'eu_northern_europe'],
  ['eu_scandinavia', 'eu_ukraine'],
  ['eu_northern_europe', 'eu_western_europe'],
  ['eu_northern_europe', 'eu_southern_europe'],
  ['eu_northern_europe', 'eu_ukraine'],
  ['eu_western_europe', 'eu_southern_europe'],
  ['eu_southern_europe', 'eu_ukraine'],

  // Africa
  ['af_north_africa', 'af_egypt'],
  ['af_north_africa', 'af_east_africa'],
  ['af_north_africa', 'af_congo'],
  ['af_egypt', 'af_east_africa'],
  ['af_east_africa', 'af_congo'],
  ['af_east_africa', 'af_south_africa'],
  ['af_east_africa', 'af_madagascar'],
  ['af_congo', 'af_south_africa'],
  ['af_south_africa', 'af_madagascar'],

  // Asia
  ['as_ural', 'as_siberia'],
  ['as_ural', 'as_china'],
  ['as_ural', 'as_afghanistan'],
  ['as_siberia', 'as_yakutsk'],
  ['as_siberia', 'as_irkutsk'],
  ['as_siberia', 'as_mongolia'],
  ['as_siberia', 'as_china'],
  ['as_yakutsk', 'as_kamchatka'],
  ['as_yakutsk', 'as_irkutsk'],
  ['as_kamchatka', 'as_irkutsk'],
  ['as_kamchatka', 'as_mongolia'],
  ['as_kamchatka', 'as_japan'],
  ['as_irkutsk', 'as_mongolia'],
  ['as_mongolia', 'as_japan'],
  ['as_mongolia', 'as_china'],
  ['as_afghanistan', 'as_china'],
  ['as_afghanistan', 'as_india'],
  ['as_afghanistan', 'as_middle_east'],
  ['as_china', 'as_india'],
  ['as_china', 'as_siam'],
  ['as_middle_east', 'as_india'],
  ['as_india', 'as_siam'],

  // Australia
  ['au_indonesia', 'au_new_guinea'],
  ['au_indonesia', 'au_western_australia'],
  ['au_new_guinea', 'au_western_australia'],
  ['au_new_guinea', 'au_eastern_australia'],
  ['au_western_australia', 'au_eastern_australia'],

  // Cross-continent sea & land bridges
  ['na_alaska', 'as_kamchatka'],
  ['na_greenland', 'eu_iceland'],
  ['na_central_america', 'sa_venezuela'],
  ['sa_brazil', 'af_north_africa'],
  ['eu_western_europe', 'af_north_africa'],
  ['eu_southern_europe', 'af_north_africa'],
  ['eu_southern_europe', 'af_egypt'],
  ['eu_southern_europe', 'as_middle_east'],
  ['eu_ukraine', 'as_ural'],
  ['eu_ukraine', 'as_afghanistan'],
  ['eu_ukraine', 'as_middle_east'],
  ['af_egypt', 'as_middle_east'],
  ['af_east_africa', 'as_middle_east'],
  ['as_siam', 'au_indonesia'],
];

export interface TerritoryDef extends TerritoryBase {
  neighbors: readonly string[];
}

const adjBuilder: Record<string, string[]> = {};
for (const t of TERRITORY_BASES) {
  adjBuilder[t.id] = [];
}
for (const [a, b] of TERRITORY_EDGES) {
  if (!adjBuilder[a] || !adjBuilder[b]) {
    throw new Error(`Invalid Risk edge ${a} <-> ${b}`);
  }
  if (!adjBuilder[a]!.includes(b)) adjBuilder[a]!.push(b);
  if (!adjBuilder[b]!.includes(a)) adjBuilder[b]!.push(a);
}

export const TERRITORIES: readonly TerritoryDef[] = TERRITORY_BASES.map((t) => ({
  ...t,
  neighbors: adjBuilder[t.id]!,
}));

export const TERRITORY_BY_ID: Record<string, TerritoryDef> = Object.fromEntries(
  TERRITORIES.map((t) => [t.id, t]),
);

export const ADJACENCY: Record<string, readonly string[]> = Object.fromEntries(
  TERRITORIES.map((t) => [t.id, t.neighbors]),
);

export const CONTINENT_TERRITORIES: Record<ContinentId, readonly string[]> = {
  north_america: TERRITORIES.filter((t) => t.continent === 'north_america').map((t) => t.id),
  south_america: TERRITORIES.filter((t) => t.continent === 'south_america').map((t) => t.id),
  europe: TERRITORIES.filter((t) => t.continent === 'europe').map((t) => t.id),
  africa: TERRITORIES.filter((t) => t.continent === 'africa').map((t) => t.id),
  asia: TERRITORIES.filter((t) => t.continent === 'asia').map((t) => t.id),
  australia: TERRITORIES.filter((t) => t.continent === 'australia').map((t) => t.id),
};

export interface RiskCard {
  id: string;
  territoryId: string | null;
  territoryName: string;
  symbol: CardSymbol;
}

const UNIT_SYMBOLS: readonly UnitSymbol[] = ['infantry', 'cavalry', 'artillery'];

function buildRiskDeck(rng: Rng): RiskCard[] {
  const cards: RiskCard[] = TERRITORIES.map((t, idx) => ({
    id: `card_${t.id}`,
    territoryId: t.id,
    territoryName: t.name,
    symbol: UNIT_SYMBOLS[idx % 3]!,
  }));
  cards.push(
    { id: 'card_wild_1', territoryId: null, territoryName: 'Wild', symbol: 'wild' },
    { id: 'card_wild_2', territoryId: null, territoryName: 'Wild', symbol: 'wild' },
  );
  return rng.shuffle(cards);
}

const ESCALATING_BONUSES = [4, 6, 8, 10, 12, 15] as const;

/** Armies awarded for the next Risk card set trade-in given `setsTraded` already completed. */
export function nextSetBonus(setsTraded: number): number {
  if (setsTraded < ESCALATING_BONUSES.length) {
    return ESCALATING_BONUSES[setsTraded]!;
  }
  return 15 + (setsTraded - 5) * 5;
}

/** True if exactly 3 cards form a valid Risk set (3-of-a-kind, 1 of each, or using wild(s)). */
export function isValidRiskSet(cards: readonly RiskCard[]): boolean {
  if (cards.length !== 3) return false;
  const wilds = cards.filter((c) => c.symbol === 'wild').length;
  if (wilds >= 1) return true;
  const [a, b, c] = [cards[0]!.symbol, cards[1]!.symbol, cards[2]!.symbol];
  if (a === b && b === c) return true;
  return a !== b && b !== c && a !== c;
}

/** Return card IDs of the first valid 3-card set in `cards`, or null if none exists. */
export function findValidRiskSet(cards: readonly RiskCard[]): [string, string, string] | null {
  for (let i = 0; i < cards.length - 2; i++) {
    for (let j = i + 1; j < cards.length - 1; j++) {
      for (let k = j + 1; k < cards.length; k++) {
        const triple = [cards[i]!, cards[j]!, cards[k]!] as const;
        if (isValidRiskSet(triple)) {
          return [triple[0].id, triple[1].id, triple[2].id];
        }
      }
    }
  }
  return null;
}

export interface TerritoryState {
  owner: string;
  armies: number;
}

export interface PendingCapture {
  from: string;
  to: string;
  minArmies: number;
  maxArmies: number;
}

export interface BattleReport {
  from: string;
  to: string;
  attackerDice: number[];
  defenderDice: number[];
  attackerLosses: number;
  defenderLosses: number;
  conquered: boolean;
}

export interface RiskState {
  players: string[];
  turnIndex: number;
  turnNumber: number;
  phase: RiskPhase;
  reinforcementsLeft: number;
  setsTraded: number;
  conqueredThisTurn: boolean;
  pendingCapture: PendingCapture | null;
  territories: Record<string, TerritoryState>;
  hands: Record<string, RiskCard[]>;
  deck: RiskCard[];
  discard: RiskCard[];
  eliminatedAtTurn: Record<string, number>;
  lastBattle: BattleReport | null;
  lastAction: string;
  done: boolean;
  winnerId: string | null;
}

export type RiskMove =
  | { type: 'trade_cards'; cardIds: [string, string, string] }
  | { type: 'place_army'; territoryId: string; count: number }
  | { type: 'attack'; from: string; to: string; dice: number }
  | { type: 'advance_armies'; count: number }
  | { type: 'end_attack' }
  | { type: 'fortify'; from: string; to: string; count: number }
  | { type: 'end_turn' };

export interface RiskViewState {
  players: string[];
  currentPlayer: string;
  phase: RiskPhase;
  turnNumber: number;
  reinforcementsLeft: number;
  setsTraded: number;
  nextSetBonus: number;
  conqueredThisTurn: boolean;
  pendingCapture: PendingCapture | null;
  territories: Record<string, TerritoryState>;
  myCards: RiskCard[];
  handCounts: Record<string, number>;
  deckCount: number;
  discardCount: number;
  lastBattle: BattleReport | null;
  lastAction: string;
  done: boolean;
  winnerId: string | null;
}

function countOwned(territories: Record<string, TerritoryState>, player: string): number {
  let count = 0;
  for (const t of TERRITORIES) {
    if (territories[t.id]?.owner === player) count++;
  }
  return count;
}

/** Calculate start-of-turn reinforcement armies (`max(3, floor(owned/3))` + full-continent bonuses). */
export function computeTurnReinforcements(
  territories: Record<string, TerritoryState>,
  player: string,
): number {
  const owned = countOwned(territories, player);
  if (owned === 0) return 0;
  let bonus = Math.max(3, Math.floor(owned / 3));
  for (const c of CONTINENTS) {
    const ids = CONTINENT_TERRITORIES[c.id];
    let ownsAll = true;
    for (const id of ids) {
      if (territories[id]?.owner !== player) {
        ownsAll = false;
        break;
      }
    }
    if (ownsAll) bonus += c.bonus;
  }
  return bonus;
}

/** True if `from` and `to` are connected via territories exclusively owned by `player`. */
export function areConnectedOwned(
  territories: Record<string, TerritoryState>,
  player: string,
  from: string,
  to: string,
): boolean {
  if (from === to) return false;
  if (territories[from]?.owner !== player || territories[to]?.owner !== player) return false;
  const visited = new Set<string>([from]);
  const queue: string[] = [from];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++]!;
    for (const nb of ADJACENCY[cur] ?? []) {
      if (nb === to) return true;
      if (!visited.has(nb) && territories[nb]?.owner === player) {
        visited.add(nb);
        queue.push(nb);
      }
    }
  }
  return false;
}

function initialArmiesForCount(playerCount: number): number {
  switch (playerCount) {
    case 2:
      return 40;
    case 3:
      return 35;
    case 4:
      return 30;
    default:
      return 25;
  }
}

function drawCardForConquest(
  state: RiskState,
  player: string,
  rng: Rng,
): { hands: Record<string, RiskCard[]>; deck: RiskCard[]; discard: RiskCard[]; drew: boolean } {
  if (!state.conqueredThisTurn) {
    return { hands: state.hands, deck: state.deck, discard: state.discard, drew: false };
  }
  let deck = [...state.deck];
  let discard = [...state.discard];
  if (deck.length === 0 && discard.length > 0) {
    deck = rng.shuffle(discard);
    discard = [];
  }
  if (deck.length === 0) {
    return { hands: state.hands, deck, discard, drew: false };
  }
  const drawn = deck.pop()!;
  const hands = {
    ...state.hands,
    [player]: [...(state.hands[player] ?? []), drawn],
  };
  return { hands, deck, discard, drew: true };
}

function advanceToNextPlayer(
  state: RiskState,
  territories: Record<string, TerritoryState>,
  hands: Record<string, RiskCard[]>,
  deck: RiskCard[],
  discard: RiskCard[],
  lastAction: string,
): RiskState {
  const n = state.players.length;
  let nextIdx = (state.turnIndex + 1) % n;
  for (let step = 0; step < n; step++) {
    const candidate = state.players[nextIdx]!;
    if (countOwned(territories, candidate) > 0) {
      return {
        ...state,
        turnIndex: nextIdx,
        turnNumber: state.turnNumber + 1,
        phase: 'reinforce',
        reinforcementsLeft: computeTurnReinforcements(territories, candidate),
        conqueredThisTurn: false,
        pendingCapture: null,
        territories,
        hands,
        deck,
        discard,
        lastAction,
      };
    }
    nextIdx = (nextIdx + 1) % n;
  }
  return state;
}

function applyTradeSet(
  state: RiskState,
  player: string,
  cardIds: [string, string, string],
): RiskState {
  const hand = state.hands[player] ?? [];
  const chosenSet = new Set(cardIds);
  const traded: RiskCard[] = [];
  const remaining: RiskCard[] = [];
  for (const c of hand) {
    if (chosenSet.has(c.id)) traded.push(c);
    else remaining.push(c);
  }
  const bonus = nextSetBonus(state.setsTraded);
  const territories = { ...state.territories };
  let matchMsg = '';
  for (const c of traded) {
    if (c.territoryId && territories[c.territoryId]?.owner === player) {
      const cur = territories[c.territoryId]!;
      territories[c.territoryId] = { ...cur, armies: cur.armies + 2 };
      matchMsg = ` (+2 on ${c.territoryName})`;
      break;
    }
  }
  return {
    ...state,
    reinforcementsLeft: state.reinforcementsLeft + bonus,
    setsTraded: state.setsTraded + 1,
    territories,
    hands: { ...state.hands, [player]: remaining },
    discard: [...state.discard, ...traded],
    lastAction: `${player} traded cards for +${bonus} armies${matchMsg}`,
  };
}

function isBorderTerritory(
  territories: Record<string, TerritoryState>,
  id: string,
  player: string,
): boolean {
  for (const nb of ADJACENCY[id] ?? []) {
    if (territories[nb]?.owner !== player) return true;
  }
  return false;
}

export const riskGame: Game<RiskState, RiskMove, Record<string, never>> = {
  setup(players, _s, rng) {
    if (players.length < 2 || players.length > 5) {
      throw new Error('Risk supports 2 to 5 players');
    }
    const pool = initialArmiesForCount(players.length);
    const forces = players.length === 2 ? [...players, NEUTRAL_OWNER] : [...players];
    const shuffledIds = rng.shuffle(TERRITORIES.map((t) => t.id));

    const territories: Record<string, TerritoryState> = {};
    const ownedByForce: Record<string, string[]> = {};
    for (const f of forces) ownedByForce[f] = [];

    for (let i = 0; i < shuffledIds.length; i++) {
      const tid = shuffledIds[i]!;
      const force = forces[i % forces.length]!;
      territories[tid] = { owner: force, armies: 1 };
      ownedByForce[force]!.push(tid);
    }

    for (const f of forces) {
      const list = ownedByForce[f]!;
      let remaining = pool - list.length;
      while (remaining > 0) {
        const pickId = rng.pick(list);
        const cur = territories[pickId]!;
        territories[pickId] = { owner: cur.owner, armies: cur.armies + 1 };
        remaining--;
      }
    }

    const hands: Record<string, RiskCard[]> = {};
    for (const p of players) hands[p] = [];

    const firstPlayer = players[0]!;
    return {
      players: [...players],
      turnIndex: 0,
      turnNumber: 1,
      phase: 'reinforce',
      reinforcementsLeft: computeTurnReinforcements(territories, firstPlayer),
      setsTraded: 0,
      conqueredThisTurn: false,
      pendingCapture: null,
      territories,
      hands,
      deck: buildRiskDeck(rng),
      discard: [],
      eliminatedAtTurn: {},
      lastBattle: null,
      lastAction: `${firstPlayer} starts with ${computeTurnReinforcements(territories, firstPlayer)} reinforcements`,
      done: false,
      winnerId: null,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match already complete';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';

    if (state.pendingCapture) {
      if (move.type !== 'advance_armies') {
        return 'Must advance armies into conquered territory first';
      }
      if (
        !Number.isInteger(move.count) ||
        move.count < state.pendingCapture.minArmies ||
        move.count > state.pendingCapture.maxArmies
      ) {
        return `Advance count must be between ${state.pendingCapture.minArmies} and ${state.pendingCapture.maxArmies}`;
      }
      return null;
    }

    const hand = state.hands[player] ?? [];

    if (state.phase === 'reinforce') {
      if (move.type === 'trade_cards') {
        if (move.cardIds.length !== 3 || new Set(move.cardIds).size !== 3) {
          return 'Select 3 distinct cards to trade';
        }
        const cards = move.cardIds
          .map((id) => hand.find((c) => c.id === id))
          .filter((c): c is RiskCard => Boolean(c));
        if (cards.length !== 3) return 'You do not hold all selected cards';
        if (!isValidRiskSet(cards)) return 'Selected cards do not form a valid Risk set';
        return null;
      }

      if (move.type === 'place_army') {
        if (hand.length >= 5) return 'You must trade in a card set while holding 5 or more cards';
        const ts = state.territories[move.territoryId];
        if (!ts) return 'Unknown territory';
        if (ts.owner !== player) return 'You do not control that territory';
        if (!Number.isInteger(move.count) || move.count < 1 || move.count > state.reinforcementsLeft) {
          return `Invalid army count (remaining: ${state.reinforcementsLeft})`;
        }
        return null;
      }

      return 'Invalid move during reinforce phase';
    }

    if (state.phase === 'attack') {
      if (hand.length >= 5) {
        if (move.type !== 'trade_cards') {
          return 'Must trade in a card set while holding 5 or more cards';
        }
        if (move.cardIds.length !== 3 || new Set(move.cardIds).size !== 3) {
          return 'Select 3 distinct cards to trade';
        }
        const cards = move.cardIds
          .map((id) => hand.find((c) => c.id === id))
          .filter((c): c is RiskCard => Boolean(c));
        if (cards.length !== 3) return 'You do not hold all selected cards';
        if (!isValidRiskSet(cards)) return 'Selected cards do not form a valid Risk set';
        return null;
      }

      if (state.reinforcementsLeft > 0) {
        if (move.type !== 'place_army') {
          return 'Must place bonus armies from mid-turn card trade before continuing';
        }
        const ts = state.territories[move.territoryId];
        if (!ts || ts.owner !== player) return 'You do not control that territory';
        if (!Number.isInteger(move.count) || move.count < 1 || move.count > state.reinforcementsLeft) {
          return `Invalid army count (remaining: ${state.reinforcementsLeft})`;
        }
        return null;
      }

      if (move.type === 'attack') {
        const fromT = state.territories[move.from];
        const toT = state.territories[move.to];
        if (!fromT || !toT) return 'Unknown territory';
        if (fromT.owner !== player) return 'Attacking territory is not yours';
        if (toT.owner === player) return 'Cannot attack your own territory';
        if (!(ADJACENCY[move.from] ?? []).includes(move.to)) return 'Territories are not adjacent';
        if (fromT.armies < 2) return 'Need at least 2 armies to attack';
        const maxDice = Math.min(3, fromT.armies - 1);
        if (!Number.isInteger(move.dice) || move.dice < 1 || move.dice > maxDice) {
          return `Dice count must be between 1 and ${maxDice}`;
        }
        return null;
      }

      if (move.type === 'end_attack') return null;
      return 'Invalid move during attack phase';
    }

    // Fortify phase
    if (move.type === 'fortify') {
      const fromT = state.territories[move.from];
      const toT = state.territories[move.to];
      if (!fromT || !toT) return 'Unknown territory';
      if (fromT.owner !== player || toT.owner !== player) return 'Both territories must be yours';
      if (move.from === move.to) return 'Source and destination must differ';
      if (!Number.isInteger(move.count) || move.count < 1 || move.count >= fromT.armies) {
        return `Must move between 1 and ${Math.max(0, fromT.armies - 1)} armies`;
      }
      if (!areConnectedOwned(state.territories, player, move.from, move.to)) {
        return 'Territories are not connected by your owned territories';
      }
      return null;
    }

    if (move.type === 'end_turn') return null;
    return 'Invalid move during fortify phase';
  },

  apply(state, player, move, rng) {
    if (move.type === 'trade_cards') {
      return applyTradeSet(state, player, move.cardIds);
    }

    if (move.type === 'place_army') {
      const cur = state.territories[move.territoryId]!;
      const territories = {
        ...state.territories,
        [move.territoryId]: { owner: cur.owner, armies: cur.armies + move.count },
      };
      const left = state.reinforcementsLeft - move.count;
      const tName = TERRITORY_BY_ID[move.territoryId]!.name;
      if (state.phase === 'reinforce' && left === 0) {
        return {
          ...state,
          territories,
          reinforcementsLeft: 0,
          phase: 'attack',
          lastAction: `${player} placed ${move.count} on ${tName} → Attack phase`,
        };
      }
      return {
        ...state,
        territories,
        reinforcementsLeft: left,
        lastAction: `${player} placed ${move.count} on ${tName} (${left} left)`,
      };
    }

    if (move.type === 'attack') {
      const fromT = state.territories[move.from]!;
      const toT = state.territories[move.to]!;
      const defCount = Math.min(2, toT.armies);
      const attDice = Array.from({ length: move.dice }, () => rng.int(6) + 1).sort((a, b) => b - a);
      const defDice = Array.from({ length: defCount }, () => rng.int(6) + 1).sort((a, b) => b - a);

      let attLosses = 0;
      let defLosses = 0;
      const pairs = Math.min(attDice.length, defDice.length);
      for (let i = 0; i < pairs; i++) {
        if (attDice[i]! > defDice[i]!) defLosses++;
        else attLosses++;
      }

      const newFromArmies = fromT.armies - attLosses;
      const newToArmies = toT.armies - defLosses;
      const fromName = TERRITORY_BY_ID[move.from]!.name;
      const toName = TERRITORY_BY_ID[move.to]!.name;

      if (newToArmies > 0) {
        const territories = {
          ...state.territories,
          [move.from]: { owner: player, armies: newFromArmies },
          [move.to]: { owner: toT.owner, armies: newToArmies },
        };
        return {
          ...state,
          territories,
          lastBattle: {
            from: move.from,
            to: move.to,
            attackerDice: attDice,
            defenderDice: defDice,
            attackerLosses: attLosses,
            defenderLosses: defLosses,
            conquered: false,
          },
          lastAction: `${player} attacked ${toName} from ${fromName} (${attDice.join(',')} vs ${defDice.join(',')})`,
        };
      }

      // Territory conquered
      const prevOwner = toT.owner;
      const maxArmies = newFromArmies - 1;
      const minArmies = Math.min(move.dice, maxArmies);
      const territories = {
        ...state.territories,
        [move.from]: { owner: player, armies: newFromArmies - minArmies },
        [move.to]: { owner: player, armies: minArmies },
      };

      let hands = state.hands;
      let eliminatedAtTurn = state.eliminatedAtTurn;
      let elimNote = '';
      if (prevOwner !== NEUTRAL_OWNER && countOwned(territories, prevOwner) === 0) {
        const capturedCards = state.hands[prevOwner] ?? [];
        hands = {
          ...state.hands,
          [player]: [...(state.hands[player] ?? []), ...capturedCards],
          [prevOwner]: [],
        };
        eliminatedAtTurn = { ...state.eliminatedAtTurn, [prevOwner]: state.turnNumber };
        elimNote = ` and eliminated ${prevOwner}!`;
      }

      const battle: BattleReport = {
        from: move.from,
        to: move.to,
        attackerDice: attDice,
        defenderDice: defDice,
        attackerLosses: attLosses,
        defenderLosses: defLosses,
        conquered: true,
      };

      // Check immediate world domination victory
      if (countOwned(territories, player) === TERRITORIES.length) {
        return {
          ...state,
          territories,
          hands,
          eliminatedAtTurn,
          conqueredThisTurn: true,
          pendingCapture: null,
          lastBattle: battle,
          lastAction: `${player} conquered ${toName} and controls all 42 territories!`,
          done: true,
          winnerId: player,
        };
      }

      const pendingCapture: PendingCapture | null =
        maxArmies > minArmies ? { from: move.from, to: move.to, minArmies, maxArmies } : null;

      return {
        ...state,
        territories,
        hands,
        eliminatedAtTurn,
        conqueredThisTurn: true,
        pendingCapture,
        lastBattle: battle,
        lastAction: `${player} conquered ${toName} from ${fromName}${elimNote}`,
      };
    }

    if (move.type === 'advance_armies') {
      const cap = state.pendingCapture!;
      const extra = move.count - cap.minArmies;
      if (extra === 0) {
        return {
          ...state,
          pendingCapture: null,
          lastAction: `${player} kept ${cap.minArmies} armies in ${TERRITORY_BY_ID[cap.to]!.name}`,
        };
      }
      const fromT = state.territories[cap.from]!;
      const toT = state.territories[cap.to]!;
      const territories = {
        ...state.territories,
        [cap.from]: { owner: fromT.owner, armies: fromT.armies - extra },
        [cap.to]: { owner: toT.owner, armies: toT.armies + extra },
      };
      return {
        ...state,
        territories,
        pendingCapture: null,
        lastAction: `${player} advanced ${move.count} armies into ${TERRITORY_BY_ID[cap.to]!.name}`,
      };
    }

    if (move.type === 'end_attack') {
      return {
        ...state,
        phase: 'fortify',
        lastAction: `${player} moved to Fortify phase`,
      };
    }

    if (move.type === 'fortify') {
      const fromT = state.territories[move.from]!;
      const toT = state.territories[move.to]!;
      const territories = {
        ...state.territories,
        [move.from]: { owner: player, armies: fromT.armies - move.count },
        [move.to]: { owner: player, armies: toT.armies + move.count },
      };
      const drawn = drawCardForConquest(state, player, rng);
      const fromName = TERRITORY_BY_ID[move.from]!.short;
      const toName = TERRITORY_BY_ID[move.to]!.short;
      const cardNote = drawn.drew ? ' (+1 Risk card)' : '';
      return advanceToNextPlayer(
        state,
        territories,
        drawn.hands,
        drawn.deck,
        drawn.discard,
        `${player} fortified ${move.count} from ${fromName} → ${toName}${cardNote}`,
      );
    }

    // end_turn
    const drawn = drawCardForConquest(state, player, rng);
    const cardNote = drawn.drew ? ' (+1 Risk card)' : '';
    return advanceToNextPlayer(
      state,
      state.territories,
      drawn.hands,
      drawn.deck,
      drawn.discard,
      `${player} ended turn${cardNote}`,
    );
  },

  view(state, viewer): RiskViewState {
    const handCounts: Record<string, number> = {};
    for (const p of state.players) {
      handCounts[p] = (state.hands[p] ?? []).length;
    }
    return {
      players: state.players,
      currentPlayer: state.players[state.turnIndex]!,
      phase: state.phase,
      turnNumber: state.turnNumber,
      reinforcementsLeft: state.reinforcementsLeft,
      setsTraded: state.setsTraded,
      nextSetBonus: nextSetBonus(state.setsTraded),
      conqueredThisTurn: state.conqueredThisTurn,
      pendingCapture: state.pendingCapture,
      territories: state.territories,
      myCards: state.hands[viewer] ?? [],
      handCounts,
      deckCount: state.deck.length,
      discardCount: state.discard.length,
      lastBattle: state.lastBattle,
      lastAction: state.lastAction,
      done: state.done,
      winnerId: state.winnerId,
    };
  },

  result(state) {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      scores[p] = p === state.winnerId ? 1000 : (state.eliminatedAtTurn[p] ?? state.turnNumber);
    }
    return buildScoreResult(state.players, scores, {
      winnerIds: state.winnerId ? [state.winnerId] : [],
    });
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const player = state.players[state.turnIndex]!;

    if (state.pendingCapture) {
      const cap = state.pendingCapture;
      const toHasEnemies = isBorderTerritory(state.territories, cap.to, player);
      const fromHasEnemies = isBorderTerritory(state.territories, cap.from, player);
      const count = !toHasEnemies && fromHasEnemies ? cap.minArmies : cap.maxArmies;
      return this.apply(state, player, { type: 'advance_armies', count }, rng);
    }

    const hand = state.hands[player] ?? [];
    if ((state.phase === 'reinforce' && hand.length >= 3) || (state.phase === 'attack' && hand.length >= 5)) {
      const setIds = findValidRiskSet(hand);
      if (setIds) {
        return this.apply(state, player, { type: 'trade_cards', cardIds: setIds }, rng);
      }
    }

    if (state.reinforcementsLeft > 0) {
      let bestId = '';
      let bestArmies = -1;
      for (const t of TERRITORIES) {
        const ts = state.territories[t.id]!;
        if (ts.owner !== player || !isBorderTerritory(state.territories, t.id, player)) continue;
        if (ts.armies > bestArmies) {
          bestArmies = ts.armies;
          bestId = t.id;
        }
      }
      if (!bestId) {
        bestId = TERRITORIES.find((t) => state.territories[t.id]?.owner === player)!.id;
      }
      return this.apply(
        state,
        player,
        { type: 'place_army', territoryId: bestId, count: state.reinforcementsLeft },
        rng,
      );
    }

    if (state.phase === 'attack') {
      let bestAttack: { from: string; to: string; dice: number; score: number } | null = null;
      for (const t of TERRITORIES) {
        const ts = state.territories[t.id]!;
        if (ts.owner !== player || ts.armies < 2) continue;
        for (const nb of t.neighbors) {
          const ns = state.territories[nb]!;
          if (ns.owner === player) continue;
          const diff = ts.armies - ns.armies;
          if (diff >= 1 || (ts.armies >= 3 && ns.armies === 1) || (state.turnNumber >= 80 && ts.armies >= 4)) {
            const score = diff >= 1 ? 100000 + ns.armies * 10 + ts.armies : diff;
            if (!bestAttack || score > bestAttack.score) {
              bestAttack = { from: t.id, to: nb, dice: Math.min(3, ts.armies - 1), score };
            }
          }
        }
      }
      if (bestAttack) {
        return this.apply(
          state,
          player,
          { type: 'attack', from: bestAttack.from, to: bestAttack.to, dice: bestAttack.dice },
          rng,
        );
      }
      return this.apply(state, player, { type: 'end_attack' }, rng);
    }

    // Fortify: move armies off the largest interior territory onto the strongest border territory
    let bestBorder: string | null = null;
    let bestBorderArmies = -1;
    for (const t of TERRITORIES) {
      const ts = state.territories[t.id]!;
      if (ts.owner !== player || !isBorderTerritory(state.territories, t.id, player)) continue;
      if (ts.armies > bestBorderArmies) {
        bestBorderArmies = ts.armies;
        bestBorder = t.id;
      }
    }
    if (bestBorder) {
      let bestSrc: { id: string; armies: number } | null = null;
      for (const t of TERRITORIES) {
        if (t.id === bestBorder) continue;
        const ts = state.territories[t.id]!;
        if (ts.owner !== player || ts.armies < 2) continue;
        if (isBorderTerritory(state.territories, t.id, player)) continue;
        if (areConnectedOwned(state.territories, player, t.id, bestBorder)) {
          if (!bestSrc || ts.armies > bestSrc.armies) {
            bestSrc = { id: t.id, armies: ts.armies };
          }
        }
      }
      if (bestSrc) {
        return this.apply(
          state,
          player,
          { type: 'fortify', from: bestSrc.id, to: bestBorder, count: bestSrc.armies - 1 },
          rng,
        );
      }
    }

    return this.apply(state, player, { type: 'end_turn' }, rng);
  },
};

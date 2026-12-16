import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type ColorGroup =
  | 'brown'
  | 'light_blue'
  | 'pink'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'green'
  | 'dark_blue';

export type SpaceKind =
  | 'go'
  | 'property'
  | 'railroad'
  | 'utility'
  | 'chest'
  | 'chance'
  | 'tax'
  | 'jail'
  | 'free_parking'
  | 'go_to_jail';

export interface BoardSpace {
  readonly index: number;
  readonly name: string;
  readonly shortName: string;
  readonly kind: SpaceKind;
  readonly group?: ColorGroup;
  readonly price?: number;
  readonly mortgage?: number;
  readonly houseCost?: number;
  readonly rent?: readonly [number, number, number, number, number, number];
  readonly taxAmount?: number;
}

export const BOARD_SPACES: readonly BoardSpace[] = [
  { index: 0, name: 'GO', shortName: 'GO', kind: 'go' },
  { index: 1, name: 'Mediterranean Avenue', shortName: 'Medit.', kind: 'property', group: 'brown', price: 60, mortgage: 30, houseCost: 50, rent: [2, 10, 30, 90, 160, 250] },
  { index: 2, name: 'Community Chest', shortName: 'Chest', kind: 'chest' },
  { index: 3, name: 'Baltic Avenue', shortName: 'Baltic', kind: 'property', group: 'brown', price: 60, mortgage: 30, houseCost: 50, rent: [4, 20, 60, 180, 320, 450] },
  { index: 4, name: 'Income Tax', shortName: 'Inc Tax', kind: 'tax', taxAmount: 200 },
  { index: 5, name: 'Reading Railroad', shortName: 'Reading', kind: 'railroad', price: 200, mortgage: 100 },
  { index: 6, name: 'Oriental Avenue', shortName: 'Oriental', kind: 'property', group: 'light_blue', price: 100, mortgage: 50, houseCost: 50, rent: [6, 30, 90, 270, 400, 550] },
  { index: 7, name: 'Chance', shortName: 'Chance', kind: 'chance' },
  { index: 8, name: 'Vermont Avenue', shortName: 'Vermont', kind: 'property', group: 'light_blue', price: 100, mortgage: 50, houseCost: 50, rent: [6, 30, 90, 270, 400, 550] },
  { index: 9, name: 'Connecticut Avenue', shortName: 'Conn.', kind: 'property', group: 'light_blue', price: 120, mortgage: 60, houseCost: 50, rent: [8, 40, 100, 300, 450, 600] },
  { index: 10, name: 'Jail / Just Visiting', shortName: 'JAIL', kind: 'jail' },
  { index: 11, name: 'St. Charles Place', shortName: 'St. Chas', kind: 'property', group: 'pink', price: 140, mortgage: 70, houseCost: 100, rent: [10, 50, 150, 450, 625, 750] },
  { index: 12, name: 'Electric Company', shortName: 'Electric', kind: 'utility', price: 150, mortgage: 75 },
  { index: 13, name: 'States Avenue', shortName: 'States', kind: 'property', group: 'pink', price: 140, mortgage: 70, houseCost: 100, rent: [10, 50, 150, 450, 625, 750] },
  { index: 14, name: 'Virginia Avenue', shortName: 'Virginia', kind: 'property', group: 'pink', price: 160, mortgage: 80, houseCost: 100, rent: [12, 60, 180, 500, 700, 900] },
  { index: 15, name: 'Pennsylvania Railroad', shortName: 'Penn RR', kind: 'railroad', price: 200, mortgage: 100 },
  { index: 16, name: 'St. James Place', shortName: 'St. James', kind: 'property', group: 'orange', price: 180, mortgage: 90, houseCost: 100, rent: [14, 70, 200, 550, 750, 950] },
  { index: 17, name: 'Community Chest', shortName: 'Chest', kind: 'chest' },
  { index: 18, name: 'Tennessee Avenue', shortName: 'Tenn.', kind: 'property', group: 'orange', price: 180, mortgage: 90, houseCost: 100, rent: [14, 70, 200, 550, 750, 950] },
  { index: 19, name: 'New York Avenue', shortName: 'New York', kind: 'property', group: 'orange', price: 200, mortgage: 100, houseCost: 100, rent: [16, 80, 220, 600, 800, 1000] },
  { index: 20, name: 'Free Parking', shortName: 'PARKING', kind: 'free_parking' },
  { index: 21, name: 'Kentucky Avenue', shortName: 'Kentucky', kind: 'property', group: 'red', price: 220, mortgage: 110, houseCost: 150, rent: [18, 90, 250, 700, 875, 1050] },
  { index: 22, name: 'Chance', shortName: 'Chance', kind: 'chance' },
  { index: 23, name: 'Indiana Avenue', shortName: 'Indiana', kind: 'property', group: 'red', price: 220, mortgage: 110, houseCost: 150, rent: [18, 90, 250, 700, 875, 1050] },
  { index: 24, name: 'Illinois Avenue', shortName: 'Illinois', kind: 'property', group: 'red', price: 240, mortgage: 120, houseCost: 150, rent: [20, 100, 300, 750, 925, 1100] },
  { index: 25, name: 'B. & O. Railroad', shortName: 'B. & O.', kind: 'railroad', price: 200, mortgage: 100 },
  { index: 26, name: 'Atlantic Avenue', shortName: 'Atlantic', kind: 'property', group: 'yellow', price: 260, mortgage: 130, houseCost: 150, rent: [22, 110, 330, 800, 975, 1150] },
  { index: 27, name: 'Ventnor Avenue', shortName: 'Ventnor', kind: 'property', group: 'yellow', price: 260, mortgage: 130, houseCost: 150, rent: [22, 110, 330, 800, 975, 1150] },
  { index: 28, name: 'Water Works', shortName: 'Water', kind: 'utility', price: 150, mortgage: 75 },
  { index: 29, name: 'Marvin Gardens', shortName: 'Marvin', kind: 'property', group: 'yellow', price: 280, mortgage: 140, houseCost: 150, rent: [24, 120, 360, 850, 1025, 1200] },
  { index: 30, name: 'Go To Jail', shortName: 'GO JAIL', kind: 'go_to_jail' },
  { index: 31, name: 'Pacific Avenue', shortName: 'Pacific', kind: 'property', group: 'green', price: 300, mortgage: 150, houseCost: 200, rent: [26, 130, 390, 900, 1100, 1275] },
  { index: 32, name: 'North Carolina Avenue', shortName: 'N. Caro.', kind: 'property', group: 'green', price: 300, mortgage: 150, houseCost: 200, rent: [26, 130, 390, 900, 1100, 1275] },
  { index: 33, name: 'Community Chest', shortName: 'Chest', kind: 'chest' },
  { index: 34, name: 'Pennsylvania Avenue', shortName: 'Penn Ave', kind: 'property', group: 'green', price: 320, mortgage: 160, houseCost: 200, rent: [28, 150, 450, 1000, 1200, 1400] },
  { index: 35, name: 'Short Line', shortName: 'Short Ln', kind: 'railroad', price: 200, mortgage: 100 },
  { index: 36, name: 'Chance', shortName: 'Chance', kind: 'chance' },
  { index: 37, name: 'Park Place', shortName: 'Park Pl', kind: 'property', group: 'dark_blue', price: 350, mortgage: 175, houseCost: 200, rent: [35, 175, 500, 1100, 1300, 1500] },
  { index: 38, name: 'Luxury Tax', shortName: 'Lux Tax', kind: 'tax', taxAmount: 100 },
  { index: 39, name: 'Boardwalk', shortName: 'Boardwk', kind: 'property', group: 'dark_blue', price: 400, mortgage: 200, houseCost: 200, rent: [50, 200, 600, 1400, 1700, 2000] },
];

export const COLOR_GROUPS: Record<ColorGroup, readonly number[]> = {
  brown: [1, 3],
  light_blue: [6, 8, 9],
  pink: [11, 13, 14],
  orange: [16, 18, 19],
  red: [21, 23, 24],
  yellow: [26, 27, 29],
  green: [31, 32, 34],
  dark_blue: [37, 39],
};

export const RAILROAD_SPACES = [5, 15, 25, 35] as const;
export const UTILITY_SPACES = [12, 28] as const;

export const COLOR_GROUP_HEX: Record<ColorGroup, string> = {
  brown: '#7c4a2d',
  light_blue: '#6ec6e8',
  pink: '#d9468f',
  orange: '#f97316',
  red: '#dc2626',
  yellow: '#eab308',
  green: '#16a34a',
  dark_blue: '#1d4ed8',
};

export type CardDeckType = 'chance' | 'chest';

export type ChanceCardId =
  | 'advance_go'
  | 'advance_illinois'
  | 'advance_st_charles'
  | 'advance_utility'
  | 'advance_railroad_1'
  | 'advance_railroad_2'
  | 'dividend_50'
  | 'get_out_of_jail_free'
  | 'go_back_3'
  | 'go_to_jail'
  | 'repairs_general'
  | 'speeding_fine_15'
  | 'trip_reading_rr'
  | 'advance_boardwalk'
  | 'chairman_pay_50'
  | 'building_loan_150';

export type ChestCardId =
  | 'advance_go'
  | 'bank_error_200'
  | 'doctor_fee_50'
  | 'stock_sale_50'
  | 'get_out_of_jail_free'
  | 'go_to_jail'
  | 'holiday_fund_100'
  | 'tax_refund_20'
  | 'birthday_10'
  | 'life_insurance_100'
  | 'hospital_fee_100'
  | 'school_fee_50'
  | 'consultancy_25'
  | 'street_repairs'
  | 'beauty_contest_10'
  | 'inherit_100';

const CHANCE_CARD_IDS: readonly ChanceCardId[] = [
  'advance_go',
  'advance_illinois',
  'advance_st_charles',
  'advance_utility',
  'advance_railroad_1',
  'advance_railroad_2',
  'dividend_50',
  'get_out_of_jail_free',
  'go_back_3',
  'go_to_jail',
  'repairs_general',
  'speeding_fine_15',
  'trip_reading_rr',
  'advance_boardwalk',
  'chairman_pay_50',
  'building_loan_150',
];

const CHEST_CARD_IDS: readonly ChestCardId[] = [
  'advance_go',
  'bank_error_200',
  'doctor_fee_50',
  'stock_sale_50',
  'get_out_of_jail_free',
  'go_to_jail',
  'holiday_fund_100',
  'tax_refund_20',
  'birthday_10',
  'life_insurance_100',
  'hospital_fee_100',
  'school_fee_50',
  'consultancy_25',
  'street_repairs',
  'beauty_contest_10',
  'inherit_100',
];

const CHANCE_TEXT: Record<ChanceCardId, string> = {
  advance_go: 'Advance to GO (Collect $200).',
  advance_illinois: 'Advance to Illinois Avenue. If you pass GO, collect $200.',
  advance_st_charles: 'Advance to St. Charles Place. If you pass GO, collect $200.',
  advance_utility: 'Advance to nearest Utility. If owned, roll dice and pay 10x roll.',
  advance_railroad_1: 'Advance to nearest Railroad. If owned, pay twice normal rent.',
  advance_railroad_2: 'Advance to nearest Railroad. If owned, pay twice normal rent.',
  dividend_50: 'Bank pays you dividend of $50.',
  get_out_of_jail_free: 'Get Out of Jail Free.',
  go_back_3: 'Go Back 3 Spaces.',
  go_to_jail: 'Go directly to Jail. Do not pass GO, do not collect $200.',
  repairs_general: 'Make general repairs: $25 per house, $100 per hotel.',
  speeding_fine_15: 'Speeding fine $15.',
  trip_reading_rr: 'Take a trip to Reading Railroad. If you pass GO, collect $200.',
  advance_boardwalk: 'Advance to Boardwalk.',
  chairman_pay_50: 'Elected Chairman of the Board. Pay each player $50.',
  building_loan_150: 'Your building loan matures. Collect $150.',
};

const CHEST_TEXT: Record<ChestCardId, string> = {
  advance_go: 'Advance to GO (Collect $200).',
  bank_error_200: 'Bank error in your favor. Collect $200.',
  doctor_fee_50: "Doctor's fee. Pay $50.",
  stock_sale_50: 'From sale of stock you get $50.',
  get_out_of_jail_free: 'Get Out of Jail Free.',
  go_to_jail: 'Go directly to Jail. Do not pass GO, do not collect $200.',
  holiday_fund_100: 'Holiday fund matures. Receive $100.',
  tax_refund_20: 'Income tax refund. Collect $20.',
  birthday_10: 'It is your birthday. Collect $10 from every player.',
  life_insurance_100: 'Life insurance matures. Collect $100.',
  hospital_fee_100: 'Pay hospital fees of $100.',
  school_fee_50: 'Pay school fees of $50.',
  consultancy_25: 'Receive $25 consultancy fee.',
  street_repairs: 'Street repairs: $40 per house, $115 per hotel.',
  beauty_contest_10: 'Won 2nd prize in a beauty contest. Collect $10.',
  inherit_100: 'You inherit $100.',
};

export type MonopolyPhase = 'roll' | 'buy_or_auction' | 'auction' | 'debt' | 'end_turn';

export interface AuctionState {
  spaceIdx: number;
  highestBid: number;
  highestBidder: string | null;
  activeBidders: string[];
  bidderTurn: string;
  source: 'landed' | 'bankruptcy';
}

export interface DebtState {
  debtor: string;
  creditor: 'bank' | string;
  amount: number;
}

export interface PendingPayment {
  debtor: string;
  creditor: 'bank' | string;
  amount: number;
}

export interface TradeOffer {
  from: string;
  to: string;
  offerCash: number;
  requestCash: number;
  offerProps: number[];
  requestProps: number[];
  offerJailCards: number;
  requestJailCards: number;
}

export interface MonopolyState {
  players: string[];
  turnIndex: number;
  round: number;
  phase: MonopolyPhase;
  positions: Record<string, number>;
  cash: Record<string, number>;
  inJail: Record<string, boolean>;
  jailTurns: Record<string, number>;
  bankrupt: Record<string, boolean>;
  jailCards: Record<string, CardDeckType[]>;
  owners: Record<number, string>;
  mortgaged: Record<number, boolean>;
  houses: Record<number, number>; // 0..4 houses, 5 = hotel
  bankHouses: number;
  bankHotels: number;
  chanceDeck: ChanceCardId[];
  chestDeck: ChestCardId[];
  lastDice: [number, number] | null;
  doublesCount: number;
  canRollAgain: boolean;
  auction: AuctionState | null;
  pendingAuctions: number[];
  debt: DebtState | null;
  pendingPayments: PendingPayment[];
  resumeJailMoveSteps: number | null;
  pendingTrade: TradeOffer | null;
  lastCard: { deck: CardDeckType; text: string } | null;
  lastAction: string;
  done: boolean;
  winnerIds: string[] | null;
}

export type MonopolyMove =
  | { type: 'roll' }
  | { type: 'buy_property' }
  | { type: 'auction_property' }
  | { type: 'bid'; amount: number }
  | { type: 'pass_bid' }
  | { type: 'build_house'; spaceIdx: number }
  | { type: 'sell_house'; spaceIdx: number }
  | { type: 'mortgage'; spaceIdx: number }
  | { type: 'unmortgage'; spaceIdx: number }
  | { type: 'pay_bail' }
  | { type: 'use_jail_card' }
  | { type: 'declare_bankruptcy' }
  | { type: 'end_turn' }
  | {
      type: 'propose_trade';
      to: string;
      offerCash: number;
      requestCash: number;
      offerProps: number[];
      requestProps: number[];
      offerJailCards?: number;
      requestJailCards?: number;
    }
  | { type: 'accept_trade' }
  | { type: 'decline_trade' }
  | { type: 'cancel_trade' };

export interface MonopolyViewState {
  players: string[];
  currentPlayer: string;
  turnIndex: number;
  round: number;
  phase: MonopolyPhase;
  positions: Record<string, number>;
  cash: Record<string, number>;
  inJail: Record<string, boolean>;
  jailTurns: Record<string, number>;
  bankrupt: Record<string, boolean>;
  jailCardsCount: Record<string, number>;
  myJailCards: CardDeckType[];
  owners: Record<number, string>;
  mortgaged: Record<number, boolean>;
  houses: Record<number, number>;
  bankHouses: number;
  bankHotels: number;
  lastDice: [number, number] | null;
  doublesCount: number;
  canRollAgain: boolean;
  auction: AuctionState | null;
  debt: DebtState | null;
  pendingTrade: TradeOffer | null;
  chanceDeckCount: number;
  chestDeckCount: number;
  lastCard: { deck: CardDeckType; text: string } | null;
  lastAction: string;
  done: boolean;
  winnerIds: string[] | null;
}

const MAX_ROUNDS = 350;
const STARTING_CASH = 1500;
const INITIAL_BANK_HOUSES = 32;
const INITIAL_BANK_HOTELS = 12;

export function unmortgageCost(spaceIdx: number): number {
  const sp = BOARD_SPACES[spaceIdx];
  const m = sp?.mortgage ?? 0;
  return Math.ceil(m * 1.1);
}

export function ownsFullColorGroup(state: MonopolyState, player: string, group: ColorGroup): boolean {
  return COLOR_GROUPS[group].every((idx) => state.owners[idx] === player);
}

export function groupHasAnyBuildings(state: MonopolyState, group: ColorGroup): boolean {
  return COLOR_GROUPS[group].some((idx) => (state.houses[idx] ?? 0) > 0);
}

export function canBuildHouse(state: MonopolyState, player: string, spaceIdx: number): string | null {
  const sp = BOARD_SPACES[spaceIdx];
  if (!sp || sp.kind !== 'property' || !sp.group || !sp.houseCost) {
    return 'Not a buildable street property';
  }
  if (state.owners[spaceIdx] !== player) {
    return 'You do not own this property';
  }
  if (!ownsFullColorGroup(state, player, sp.group)) {
    return 'Must own all properties in color group';
  }
  const groupIndices = COLOR_GROUPS[sp.group];
  if (groupIndices.some((idx) => state.mortgaged[idx])) {
    return 'Cannot build while any property in color group is mortgaged';
  }
  const curHouses = state.houses[spaceIdx] ?? 0;
  if (curHouses >= 5) {
    return 'Property already has a hotel';
  }
  const minHouses = Math.min(...groupIndices.map((idx) => state.houses[idx] ?? 0));
  if (curHouses > minHouses) {
    return 'Must build houses evenly across color group';
  }
  if (curHouses < 4 && state.bankHouses < 1) {
    return 'No houses remaining in Bank';
  }
  if (curHouses === 4 && state.bankHotels < 1) {
    return 'No hotels remaining in Bank';
  }
  if ((state.cash[player] ?? 0) < sp.houseCost) {
    return 'Insufficient cash to build';
  }
  return null;
}

export function canSellHouse(state: MonopolyState, player: string, spaceIdx: number): string | null {
  const sp = BOARD_SPACES[spaceIdx];
  if (!sp || sp.kind !== 'property' || !sp.group || !sp.houseCost) {
    return 'Not a street property';
  }
  if (state.owners[spaceIdx] !== player) {
    return 'You do not own this property';
  }
  const curHouses = state.houses[spaceIdx] ?? 0;
  if (curHouses <= 0) {
    return 'No buildings on this property';
  }
  const groupIndices = COLOR_GROUPS[sp.group];
  const maxHouses = Math.max(...groupIndices.map((idx) => state.houses[idx] ?? 0));
  if (curHouses < maxHouses) {
    return 'Must sell buildings evenly across color group';
  }
  return null;
}

export function canMortgage(state: MonopolyState, player: string, spaceIdx: number): string | null {
  const sp = BOARD_SPACES[spaceIdx];
  if (!sp || !sp.mortgage) {
    return 'Property cannot be mortgaged';
  }
  if (state.owners[spaceIdx] !== player) {
    return 'You do not own this property';
  }
  if (state.mortgaged[spaceIdx]) {
    return 'Property is already mortgaged';
  }
  if (sp.group && groupHasAnyBuildings(state, sp.group)) {
    return 'Must sell all buildings in color group before mortgaging';
  }
  return null;
}

export function canUnmortgage(state: MonopolyState, player: string, spaceIdx: number): string | null {
  const sp = BOARD_SPACES[spaceIdx];
  if (!sp || !sp.mortgage) {
    return 'Not a mortgageable property';
  }
  if (state.owners[spaceIdx] !== player) {
    return 'You do not own this property';
  }
  if (!state.mortgaged[spaceIdx]) {
    return 'Property is not mortgaged';
  }
  if ((state.cash[player] ?? 0) < unmortgageCost(spaceIdx)) {
    return 'Insufficient cash to unmortgage';
  }
  return null;
}

export function computeNetWorth(state: MonopolyState, player: string): number {
  if (state.bankrupt[player]) return 0;
  let total = state.cash[player] ?? 0;
  for (const sp of BOARD_SPACES) {
    if (state.owners[sp.index] === player) {
      if (state.mortgaged[sp.index]) {
        total += sp.mortgage ?? 0;
      } else {
        total += sp.price ?? 0;
      }
      const h = state.houses[sp.index] ?? 0;
      if (h > 0 && sp.houseCost) {
        total += h * sp.houseCost;
      }
    }
  }
  return total;
}

export function maxLiquidationCash(state: MonopolyState, player: string): number {
  if (state.bankrupt[player]) return 0;
  let total = 0;
  for (const sp of BOARD_SPACES) {
    if (state.owners[sp.index] === player) {
      const h = state.houses[sp.index] ?? 0;
      if (h > 0 && sp.houseCost) {
        total += h * Math.floor(sp.houseCost / 2);
      }
      if (!state.mortgaged[sp.index] && sp.mortgage) {
        total += sp.mortgage;
      }
    }
  }
  return total;
}

function cloneState(state: MonopolyState): MonopolyState {
  const jailCards: Record<string, CardDeckType[]> = {};
  for (const p of state.players) {
    jailCards[p] = [...(state.jailCards[p] ?? [])];
  }
  return {
    ...state,
    positions: { ...state.positions },
    cash: { ...state.cash },
    inJail: { ...state.inJail },
    jailTurns: { ...state.jailTurns },
    bankrupt: { ...state.bankrupt },
    jailCards,
    owners: { ...state.owners },
    mortgaged: { ...state.mortgaged },
    houses: { ...state.houses },
    chanceDeck: [...state.chanceDeck],
    chestDeck: [...state.chestDeck],
    lastDice: state.lastDice ? [state.lastDice[0], state.lastDice[1]] : null,
    auction: state.auction
      ? { ...state.auction, activeBidders: [...state.auction.activeBidders] }
      : null,
    pendingAuctions: [...state.pendingAuctions],
    debt: state.debt ? { ...state.debt } : null,
    pendingPayments: state.pendingPayments.map((p) => ({ ...p })),
    pendingTrade: state.pendingTrade
      ? {
          ...state.pendingTrade,
          offerProps: [...state.pendingTrade.offerProps],
          requestProps: [...state.pendingTrade.requestProps],
        }
      : null,
    lastCard: state.lastCard ? { ...state.lastCard } : null,
    winnerIds: state.winnerIds ? [...state.winnerIds] : null,
  };
}

function activePlayers(state: MonopolyState): string[] {
  return state.players.filter((p) => !state.bankrupt[p]);
}

function checkLastSurvivor(state: MonopolyState): boolean {
  const alive = activePlayers(state);
  if (alive.length <= 1) {
    state.done = true;
    state.winnerIds = alive.length === 1 ? [alive[0]!] : [];
    state.phase = 'end_turn';
    state.auction = null;
    state.debt = null;
    state.pendingPayments = [];
    state.pendingAuctions = [];
    state.pendingTrade = null;
    return true;
  }
  return false;
}

function resolveStalemateByNetWorth(state: MonopolyState): void {
  const alive = activePlayers(state);
  let best = -Infinity;
  let winners: string[] = [];
  for (const p of alive) {
    const nw = computeNetWorth(state, p);
    if (nw > best) {
      best = nw;
      winners = [p];
    } else if (nw === best) {
      winners.push(p);
    }
  }
  state.done = true;
  state.winnerIds = winners;
  state.phase = 'end_turn';
  state.lastAction = `Round ${MAX_ROUNDS} limit reached — resolved by net worth ($${best}).`;
}

function advanceTurn(state: MonopolyState): void {
  if (checkLastSurvivor(state)) return;
  const n = state.players.length;
  let nextIdx = (state.turnIndex + 1) % n;
  let wrapped = nextIdx <= state.turnIndex;
  for (let step = 0; step < n; step++) {
    const cand = state.players[nextIdx]!;
    if (!state.bankrupt[cand]) {
      break;
    }
    nextIdx = (nextIdx + 1) % n;
    if (nextIdx === 0) wrapped = true;
  }
  if (wrapped) {
    state.round += 1;
    if (state.round > MAX_ROUNDS) {
      resolveStalemateByNetWorth(state);
      return;
    }
  }
  state.turnIndex = nextIdx;
  state.phase = 'roll';
  state.doublesCount = 0;
  state.canRollAgain = false;
}

function sendToJail(state: MonopolyState, player: string, reason: string): void {
  state.positions[player] = 10;
  state.inJail[player] = true;
  state.jailTurns[player] = 0;
  state.doublesCount = 0;
  state.canRollAgain = false;
  state.phase = 'end_turn';
  state.lastAction = `${player} sent to Jail (${reason}).`;
}

function enqueuePayment(
  state: MonopolyState,
  debtor: string,
  creditor: 'bank' | string,
  amount: number,
): void {
  if (amount <= 0) return;
  state.pendingPayments.push({ debtor, creditor, amount });
}

function flushPayments(state: MonopolyState): void {
  while (!state.debt && state.pendingPayments.length > 0 && !state.done) {
    const next = state.pendingPayments.shift()!;
    if (state.bankrupt[next.debtor]) continue;
    const targetCreditor =
      next.creditor !== 'bank' && state.bankrupt[next.creditor] ? 'bank' : next.creditor;
    const avail = state.cash[next.debtor] ?? 0;
    if (avail >= next.amount) {
      state.cash[next.debtor] = avail - next.amount;
      if (targetCreditor !== 'bank') {
        state.cash[targetCreditor] = (state.cash[targetCreditor] ?? 0) + next.amount;
      }
    } else {
      state.cash[next.debtor] = 0;
      if (targetCreditor !== 'bank' && avail > 0) {
        state.cash[targetCreditor] = (state.cash[targetCreditor] ?? 0) + avail;
      }
      state.debt = {
        debtor: next.debtor,
        creditor: targetCreditor,
        amount: next.amount - avail,
      };
      state.phase = 'debt';
      state.lastAction = `${next.debtor} owes $${state.debt.amount} to ${targetCreditor === 'bank' ? 'Bank' : targetCreditor}.`;
      return;
    }
  }
}

function startAuctionForSpace(
  state: MonopolyState,
  spaceIdx: number,
  source: 'landed' | 'bankruptcy',
  startAfterIndex: number,
): void {
  const n = state.players.length;
  const bidders: string[] = [];
  for (let offset = 1; offset <= n; offset++) {
    const p = state.players[(startAfterIndex + offset) % n]!;
    if (!state.bankrupt[p] && (state.cash[p] ?? 0) >= 1) {
      bidders.push(p);
    }
  }
  if (bidders.length === 0) {
    // Nobody has even $1 to bid
    const sp = BOARD_SPACES[spaceIdx]!;
    state.lastAction = `Auction for ${sp.name} ended with no bids.`;
    if (source === 'bankruptcy') {
      if (state.pendingAuctions.length > 0) {
        const nextSpace = state.pendingAuctions.shift()!;
        startAuctionForSpace(state, nextSpace, 'bankruptcy', startAfterIndex);
      } else if (state.bankrupt[state.players[state.turnIndex]!]) {
        advanceTurn(state);
      } else {
        state.phase = state.canRollAgain ? 'roll' : 'end_turn';
      }
    } else {
      state.phase = state.canRollAgain ? 'roll' : 'end_turn';
    }
    return;
  }

  state.phase = 'auction';
  state.auction = {
    spaceIdx,
    highestBid: 0,
    highestBidder: null,
    activeBidders: bidders,
    bidderTurn: bidders[0]!,
    source,
  };
  state.lastAction = `Auction started for ${BOARD_SPACES[spaceIdx]!.name}.`;
}

function calculateRent(
  state: MonopolyState,
  spaceIdx: number,
  owner: string,
  diceTotal: number,
  options?: { doubleRailroad?: boolean; tenXUtility?: boolean },
): number {
  const sp = BOARD_SPACES[spaceIdx]!;
  if (state.mortgaged[spaceIdx]) return 0;

  if (sp.kind === 'property' && sp.rent && sp.group) {
    const h = state.houses[spaceIdx] ?? 0;
    if (h === 0) {
      const base = sp.rent[0];
      return ownsFullColorGroup(state, owner, sp.group) ? base * 2 : base;
    }
    return sp.rent[h] ?? sp.rent[0];
  }

  if (sp.kind === 'railroad') {
    const ownedCount = RAILROAD_SPACES.filter((idx) => state.owners[idx] === owner).length;
    const base = 25 * Math.pow(2, Math.max(0, ownedCount - 1));
    return options?.doubleRailroad ? base * 2 : base;
  }

  if (sp.kind === 'utility') {
    const ownedCount = UTILITY_SPACES.filter((idx) => state.owners[idx] === owner).length;
    const mult = options?.tenXUtility || ownedCount >= 2 ? 10 : 4;
    return mult * diceTotal;
  }

  return 0;
}

function countOwnedBuildings(state: MonopolyState, player: string): { houses: number; hotels: number } {
  let houses = 0;
  let hotels = 0;
  for (const sp of BOARD_SPACES) {
    if (state.owners[sp.index] === player) {
      const h = state.houses[sp.index] ?? 0;
      if (h === 5) hotels += 1;
      else houses += h;
    }
  }
  return { houses, hotels };
}

function movePlayerTo(
  state: MonopolyState,
  player: string,
  targetIdx: number,
  collectGoIfPassed: boolean,
): boolean {
  const oldPos = state.positions[player] ?? 0;
  const passedGo = collectGoIfPassed && (targetIdx < oldPos || targetIdx === 0);
  state.positions[player] = targetIdx;
  if (passedGo) {
    state.cash[player] = (state.cash[player] ?? 0) + 200;
    return true;
  }
  return false;
}

function resolveLanding(
  state: MonopolyState,
  player: string,
  diceTotal: number,
  rng: Rng,
  options?: { doubleRailroad?: boolean; tenXUtility?: boolean; cardDiceOverride?: boolean },
): void {
  const pos = state.positions[player] ?? 0;
  const sp = BOARD_SPACES[pos]!;

  if (sp.kind === 'go' || sp.kind === 'jail' || sp.kind === 'free_parking') {
    if (!state.debt) {
      state.phase = state.canRollAgain ? 'roll' : 'end_turn';
    }
    return;
  }

  if (sp.kind === 'go_to_jail') {
    sendToJail(state, player, 'landed on Go To Jail');
    return;
  }

  if (sp.kind === 'tax') {
    const tax = sp.taxAmount ?? 0;
    state.lastAction = `${player} landed on ${sp.name} (-$${tax}).`;
    enqueuePayment(state, player, 'bank', tax);
    flushPayments(state);
    if (!state.debt) {
      state.phase = state.canRollAgain ? 'roll' : 'end_turn';
    }
    return;
  }

  if (sp.kind === 'property' || sp.kind === 'railroad' || sp.kind === 'utility') {
    const owner = state.owners[pos];
    if (!owner) {
      state.phase = 'buy_or_auction';
      state.lastAction = `${player} landed on unowned ${sp.name} ($${sp.price}).`;
      return;
    }
    if (owner === player || state.mortgaged[pos]) {
      state.lastAction = `${player} landed on ${sp.name} (${owner === player ? 'own property' : 'mortgaged'}).`;
      if (!state.debt) {
        state.phase = state.canRollAgain ? 'roll' : 'end_turn';
      }
      return;
    }
    let rollForUtil = diceTotal;
    if (sp.kind === 'utility' && options?.cardDiceOverride) {
      const d1 = 1 + rng.int(6);
      const d2 = 1 + rng.int(6);
      rollForUtil = d1 + d2;
      state.lastDice = [d1, d2];
    }
    const rent = calculateRent(state, pos, owner, rollForUtil, options);
    state.lastAction = `${player} landed on ${sp.name} and owes $${rent} rent to ${owner}.`;
    enqueuePayment(state, player, owner, rent);
    flushPayments(state);
    if (!state.debt) {
      state.phase = state.canRollAgain ? 'roll' : 'end_turn';
    }
    return;
  }

  if (sp.kind === 'chance') {
    drawChanceCard(state, player, diceTotal, rng);
    return;
  }

  if (sp.kind === 'chest') {
    drawChestCard(state, player, diceTotal, rng);
  }
}

function drawChanceCard(state: MonopolyState, player: string, diceTotal: number, rng: Rng): void {
  const card = state.chanceDeck.shift()!;
  if (card !== 'get_out_of_jail_free') {
    state.chanceDeck.push(card);
  }
  state.lastCard = { deck: 'chance', text: CHANCE_TEXT[card] };
  const curPos = state.positions[player] ?? 0;

  switch (card) {
    case 'advance_go': {
      movePlayerTo(state, player, 0, true);
      state.lastAction = `${player} drew Chance: Advance to GO (+$200).`;
      resolveLanding(state, player, diceTotal, rng);
      return;
    }
    case 'advance_illinois': {
      const passed = movePlayerTo(state, player, 24, true);
      state.lastAction = `${player} drew Chance: Advance to Illinois Ave${passed ? ' (+$200)' : ''}.`;
      resolveLanding(state, player, diceTotal, rng);
      return;
    }
    case 'advance_st_charles': {
      const passed = movePlayerTo(state, player, 11, true);
      state.lastAction = `${player} drew Chance: Advance to St. Charles Place${passed ? ' (+$200)' : ''}.`;
      resolveLanding(state, player, diceTotal, rng);
      return;
    }
    case 'advance_boardwalk': {
      movePlayerTo(state, player, 39, false);
      state.lastAction = `${player} drew Chance: Advance to Boardwalk.`;
      resolveLanding(state, player, diceTotal, rng);
      return;
    }
    case 'trip_reading_rr': {
      const passed = movePlayerTo(state, player, 5, true);
      state.lastAction = `${player} drew Chance: Trip to Reading Railroad${passed ? ' (+$200)' : ''}.`;
      resolveLanding(state, player, diceTotal, rng);
      return;
    }
    case 'advance_utility': {
      const target = curPos >= 12 && curPos < 28 ? 28 : 12;
      const passed = movePlayerTo(state, player, target, true);
      state.lastAction = `${player} drew Chance: Nearest Utility${passed ? ' (+$200)' : ''}.`;
      resolveLanding(state, player, diceTotal, rng, { tenXUtility: true, cardDiceOverride: true });
      return;
    }
    case 'advance_railroad_1':
    case 'advance_railroad_2': {
      let target = 5;
      if (curPos >= 5 && curPos < 15) target = 15;
      else if (curPos >= 15 && curPos < 25) target = 25;
      else if (curPos >= 25 && curPos < 35) target = 35;
      else target = 5;
      const passed = movePlayerTo(state, player, target, true);
      state.lastAction = `${player} drew Chance: Nearest Railroad${passed ? ' (+$200)' : ''}.`;
      resolveLanding(state, player, diceTotal, rng, { doubleRailroad: true });
      return;
    }
    case 'go_back_3': {
      const target = (curPos - 3 + 40) % 40;
      state.positions[player] = target;
      state.lastAction = `${player} drew Chance: Go Back 3 Spaces to ${BOARD_SPACES[target]!.name}.`;
      resolveLanding(state, player, diceTotal, rng);
      return;
    }
    case 'go_to_jail': {
      sendToJail(state, player, 'Chance card');
      return;
    }
    case 'get_out_of_jail_free': {
      state.jailCards[player]!.push('chance');
      state.lastAction = `${player} drew Chance: Get Out of Jail Free!`;
      state.phase = state.canRollAgain ? 'roll' : 'end_turn';
      return;
    }
    case 'dividend_50': {
      state.cash[player] = (state.cash[player] ?? 0) + 50;
      state.lastAction = `${player} drew Chance: Dividend (+$50).`;
      state.phase = state.canRollAgain ? 'roll' : 'end_turn';
      return;
    }
    case 'building_loan_150': {
      state.cash[player] = (state.cash[player] ?? 0) + 150;
      state.lastAction = `${player} drew Chance: Building loan matures (+$150).`;
      state.phase = state.canRollAgain ? 'roll' : 'end_turn';
      return;
    }
    case 'speeding_fine_15': {
      state.lastAction = `${player} drew Chance: Speeding fine (-$15).`;
      enqueuePayment(state, player, 'bank', 15);
      flushPayments(state);
      if (!state.debt) state.phase = state.canRollAgain ? 'roll' : 'end_turn';
      return;
    }
    case 'repairs_general': {
      const { houses, hotels } = countOwnedBuildings(state, player);
      const cost = houses * 25 + hotels * 100;
      state.lastAction = `${player} drew Chance: Repairs ($${cost}).`;
      enqueuePayment(state, player, 'bank', cost);
      flushPayments(state);
      if (!state.debt) state.phase = state.canRollAgain ? 'roll' : 'end_turn';
      return;
    }
    case 'chairman_pay_50': {
      const others = activePlayers(state).filter((p) => p !== player);
      state.lastAction = `${player} drew Chance: Chairman — pay $${others.length * 50} total.`;
      for (const other of others) {
        enqueuePayment(state, player, other, 50);
      }
      flushPayments(state);
      if (!state.debt) state.phase = state.canRollAgain ? 'roll' : 'end_turn';
    }
  }
}

function drawChestCard(state: MonopolyState, player: string, diceTotal: number, rng: Rng): void {
  const card = state.chestDeck.shift()!;
  if (card !== 'get_out_of_jail_free') {
    state.chestDeck.push(card);
  }
  state.lastCard = { deck: 'chest', text: CHEST_TEXT[card] };

  const collect = (amt: number, label: string) => {
    state.cash[player] = (state.cash[player] ?? 0) + amt;
    state.lastAction = `${player} drew Community Chest: ${label} (+$${amt}).`;
    state.phase = state.canRollAgain ? 'roll' : 'end_turn';
  };

  const payBank = (amt: number, label: string) => {
    state.lastAction = `${player} drew Community Chest: ${label} (-$${amt}).`;
    enqueuePayment(state, player, 'bank', amt);
    flushPayments(state);
    if (!state.debt) state.phase = state.canRollAgain ? 'roll' : 'end_turn';
  };

  switch (card) {
    case 'advance_go': {
      movePlayerTo(state, player, 0, true);
      state.lastAction = `${player} drew Community Chest: Advance to GO (+$200).`;
      resolveLanding(state, player, diceTotal, rng);
      return;
    }
    case 'go_to_jail': {
      sendToJail(state, player, 'Community Chest');
      return;
    }
    case 'get_out_of_jail_free': {
      state.jailCards[player]!.push('chest');
      state.lastAction = `${player} drew Community Chest: Get Out of Jail Free!`;
      state.phase = state.canRollAgain ? 'roll' : 'end_turn';
      return;
    }
    case 'bank_error_200':
      collect(200, 'Bank error');
      return;
    case 'stock_sale_50':
      collect(50, 'Sale of stock');
      return;
    case 'holiday_fund_100':
      collect(100, 'Holiday fund');
      return;
    case 'tax_refund_20':
      collect(20, 'Tax refund');
      return;
    case 'life_insurance_100':
      collect(100, 'Life insurance');
      return;
    case 'consultancy_25':
      collect(25, 'Consultancy fee');
      return;
    case 'beauty_contest_10':
      collect(10, 'Beauty contest');
      return;
    case 'inherit_100':
      collect(100, 'Inherit $100');
      return;
    case 'doctor_fee_50':
      payBank(50, "Doctor's fee");
      return;
    case 'hospital_fee_100':
      payBank(100, 'Hospital fees');
      return;
    case 'school_fee_50':
      payBank(50, 'School fees');
      return;
    case 'street_repairs': {
      const { houses, hotels } = countOwnedBuildings(state, player);
      const cost = houses * 40 + hotels * 115;
      payBank(cost, 'Street repairs');
      return;
    }
    case 'birthday_10': {
      const others = activePlayers(state).filter((p) => p !== player);
      state.lastAction = `${player} drew Community Chest: Birthday (+$10 from each player).`;
      for (const other of others) {
        enqueuePayment(state, other, player, 10);
      }
      flushPayments(state);
      if (!state.debt) state.phase = state.canRollAgain ? 'roll' : 'end_turn';
    }
  }
}

function afterDebtCleared(state: MonopolyState, rng: Rng): void {
  flushPayments(state);
  if (state.debt || state.done) return;

  if (state.resumeJailMoveSteps !== null) {
    const steps = state.resumeJailMoveSteps;
    state.resumeJailMoveSteps = null;
    const current = state.players[state.turnIndex]!;
    if (!state.bankrupt[current]) {
      const newPos = ((state.positions[current] ?? 0) + steps) % 40;
      const passedGo = movePlayerTo(state, current, newPos, true);
      state.lastAction = `${current} paid $50 bail and moved to ${BOARD_SPACES[newPos]!.name}${passedGo ? ' (+$200 GO)' : ''}.`;
      resolveLanding(state, current, steps, rng);
      return;
    }
  }

  const current = state.players[state.turnIndex]!;
  if (state.bankrupt[current]) {
    advanceTurn(state);
  } else {
    state.phase = state.canRollAgain ? 'roll' : 'end_turn';
  }
}

function applyDebtReduction(state: MonopolyState, player: string, rng: Rng): void {
  if (!state.debt || state.debt.debtor !== player) return;
  const cashAvail = state.cash[player] ?? 0;
  if (cashAvail <= 0) return;

  const pay = Math.min(cashAvail, state.debt.amount);
  state.cash[player] = cashAvail - pay;
  if (state.debt.creditor !== 'bank') {
    state.cash[state.debt.creditor] = (state.cash[state.debt.creditor] ?? 0) + pay;
  }
  state.debt.amount -= pay;

  if (state.debt.amount <= 0) {
    state.debt = null;
    state.lastAction = `${player} settled their debt.`;
    afterDebtCleared(state, rng);
  }
}

function validateTradeOffer(
  state: MonopolyState,
  from: string,
  move: Extract<MonopolyMove, { type: 'propose_trade' }>,
): string | null {
  if (!state.players.includes(move.to) || move.to === from || state.bankrupt[move.to]) {
    return 'Invalid trade recipient';
  }
  if (!Number.isInteger(move.offerCash) || move.offerCash < 0 || move.offerCash > (state.cash[from] ?? 0)) {
    return 'Invalid offered cash';
  }
  if (
    !Number.isInteger(move.requestCash) ||
    move.requestCash < 0 ||
    move.requestCash > (state.cash[move.to] ?? 0)
  ) {
    return 'Recipient lacks requested cash';
  }
  const offerJC = move.offerJailCards ?? 0;
  const requestJC = move.requestJailCards ?? 0;
  if (!Number.isInteger(offerJC) || offerJC < 0 || offerJC > (state.jailCards[from]?.length ?? 0)) {
    return 'Invalid offered Jail cards';
  }
  if (!Number.isInteger(requestJC) || requestJC < 0 || requestJC > (state.jailCards[move.to]?.length ?? 0)) {
    return 'Recipient lacks requested Jail cards';
  }

  const offerSet = new Set(move.offerProps);
  const requestSet = new Set(move.requestProps);
  if (offerSet.size !== move.offerProps.length || requestSet.size !== move.requestProps.length) {
    return 'Duplicate properties in trade';
  }
  for (const idx of move.offerProps) {
    const sp = BOARD_SPACES[idx];
    if (!sp || state.owners[idx] !== from) return 'You do not own offered property';
    if (sp.group && groupHasAnyBuildings(state, sp.group)) return 'Cannot trade property in a built color group';
  }
  for (const idx of move.requestProps) {
    const sp = BOARD_SPACES[idx];
    if (!sp || state.owners[idx] !== move.to) return 'Recipient does not own requested property';
    if (sp.group && groupHasAnyBuildings(state, sp.group)) return 'Cannot trade property in a built color group';
  }

  const nothingOffered = move.offerCash === 0 && move.offerProps.length === 0 && offerJC === 0;
  const nothingRequested = move.requestCash === 0 && move.requestProps.length === 0 && requestJC === 0;
  if (nothingOffered && nothingRequested) {
    return 'Trade cannot be completely empty';
  }

  // Ensure both sides can pay 10% transfer fee on any mortgaged properties received
  const fromFee = move.requestProps.reduce(
    (sum, idx) => sum + (state.mortgaged[idx] ? Math.ceil((BOARD_SPACES[idx]?.mortgage ?? 0) * 0.1) : 0),
    0,
  );
  const toFee = move.offerProps.reduce(
    (sum, idx) => sum + (state.mortgaged[idx] ? Math.ceil((BOARD_SPACES[idx]?.mortgage ?? 0) * 0.1) : 0),
    0,
  );
  if ((state.cash[from] ?? 0) - move.offerCash + move.requestCash < fromFee) {
    return 'Insufficient cash for mortgaged property transfer fee';
  }
  if ((state.cash[move.to] ?? 0) - move.requestCash + move.offerCash < toFee) {
    return 'Recipient lacks cash for mortgaged property transfer fee';
  }
  return null;
}

export const monopolyGame: Game<MonopolyState, MonopolyMove, Record<string, never>> = {
  setup(players: string[], _settings: Record<string, never>, rng: Rng): MonopolyState {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`Monopoly supports 2–5 players (received ${players.length})`);
    }
    const positions: Record<string, number> = {};
    const cash: Record<string, number> = {};
    const inJail: Record<string, boolean> = {};
    const jailTurns: Record<string, number> = {};
    const bankrupt: Record<string, boolean> = {};
    const jailCards: Record<string, CardDeckType[]> = {};

    for (const p of players) {
      positions[p] = 0;
      cash[p] = STARTING_CASH;
      inJail[p] = false;
      jailTurns[p] = 0;
      bankrupt[p] = false;
      jailCards[p] = [];
    }

    return {
      players: [...players],
      turnIndex: 0,
      round: 1,
      phase: 'roll',
      positions,
      cash,
      inJail,
      jailTurns,
      bankrupt,
      jailCards,
      owners: {},
      mortgaged: {},
      houses: {},
      bankHouses: INITIAL_BANK_HOUSES,
      bankHotels: INITIAL_BANK_HOTELS,
      chanceDeck: rng.shuffle(CHANCE_CARD_IDS),
      chestDeck: rng.shuffle(CHEST_CARD_IDS),
      lastDice: null,
      doublesCount: 0,
      canRollAgain: false,
      auction: null,
      pendingAuctions: [],
      debt: null,
      pendingPayments: [],
      resumeJailMoveSteps: null,
      pendingTrade: null,
      lastCard: null,
      lastAction: `Game started with ${players.length} players ($${STARTING_CASH} each).`,
      done: false,
      winnerIds: null,
    };
  },

  validate(state: MonopolyState, player: string, move: MonopolyMove): string | null {
    if (state.done) return 'Game is already over';
    if (!state.players.includes(player)) return 'Unknown player';
    if (state.bankrupt[player]) return 'Player is bankrupt';

    if (state.pendingTrade !== null) {
      if (move.type === 'accept_trade' || move.type === 'decline_trade') {
        return player === state.pendingTrade.to ? null : 'Only trade recipient can respond';
      }
      if (move.type === 'cancel_trade') {
        return player === state.pendingTrade.from ? null : 'Only trade proposer can cancel';
      }
      return 'Respond to pending trade first';
    }

    if (state.phase === 'auction') {
      const auc = state.auction;
      if (!auc) return 'No active auction';
      if (player !== auc.bidderTurn) return `Waiting for ${auc.bidderTurn} to bid`;
      if (move.type === 'pass_bid') return null;
      if (move.type === 'bid') {
        if (!Number.isInteger(move.amount) || move.amount < 1 || move.amount <= auc.highestBid) {
          return `Bid must be an integer greater than $${auc.highestBid}`;
        }
        if (move.amount > (state.cash[player] ?? 0)) {
          return 'Insufficient cash for bid';
        }
        return null;
      }
      return 'Must bid or pass during auction';
    }

    if (state.phase === 'debt') {
      const d = state.debt;
      if (!d) return 'No active debt';
      if (player !== d.debtor) return `Waiting for ${d.debtor} to settle debt`;
      if (move.type === 'sell_house') return canSellHouse(state, player, move.spaceIdx);
      if (move.type === 'mortgage') return canMortgage(state, player, move.spaceIdx);
      if (move.type === 'declare_bankruptcy') return null;
      return 'Must raise funds (sell/mortgage) or declare bankruptcy';
    }

    const currentPlayer = state.players[state.turnIndex];
    if (player !== currentPlayer) return `Not your turn (waiting for ${currentPlayer})`;

    switch (move.type) {
      case 'roll':
        return state.phase === 'roll' ? null : 'Cannot roll in current phase';
      case 'pay_bail':
        if (state.phase !== 'roll') return 'Can only pay bail at start of roll phase';
        if (!state.inJail[player]) return 'You are not in Jail';
        if ((state.cash[player] ?? 0) < 50) return 'Insufficient cash for $50 bail';
        return null;
      case 'use_jail_card':
        if (state.phase !== 'roll') return 'Can only use Jail card at start of roll phase';
        if (!state.inJail[player]) return 'You are not in Jail';
        if ((state.jailCards[player]?.length ?? 0) === 0) return 'No Get Out of Jail Free card';
        return null;
      case 'buy_property': {
        if (state.phase !== 'buy_or_auction') return 'No property available to buy';
        const pos = state.positions[player] ?? 0;
        const sp = BOARD_SPACES[pos];
        if (!sp || !sp.price) return 'Current space cannot be bought';
        if (state.owners[pos]) return 'Property is already owned';
        if ((state.cash[player] ?? 0) < sp.price) return 'Insufficient cash to buy property';
        return null;
      }
      case 'auction_property':
        return state.phase === 'buy_or_auction' ? null : 'No property to auction';
      case 'build_house':
        if (state.phase !== 'roll' && state.phase !== 'end_turn') {
          return 'Cannot build in current phase';
        }
        return canBuildHouse(state, player, move.spaceIdx);
      case 'sell_house':
        if (state.phase !== 'roll' && state.phase !== 'buy_or_auction' && state.phase !== 'end_turn') {
          return 'Cannot sell buildings in current phase';
        }
        return canSellHouse(state, player, move.spaceIdx);
      case 'mortgage':
        if (state.phase !== 'roll' && state.phase !== 'buy_or_auction' && state.phase !== 'end_turn') {
          return 'Cannot mortgage in current phase';
        }
        return canMortgage(state, player, move.spaceIdx);
      case 'unmortgage':
        if (state.phase !== 'roll' && state.phase !== 'end_turn') {
          return 'Cannot unmortgage in current phase';
        }
        return canUnmortgage(state, player, move.spaceIdx);
      case 'propose_trade':
        if (state.phase !== 'roll' && state.phase !== 'end_turn') {
          return 'Can only propose trades during roll or end turn phase';
        }
        return validateTradeOffer(state, player, move);
      case 'end_turn':
        return state.phase === 'end_turn' ? null : 'Cannot end turn yet';
      default:
        return 'Action not valid in current phase';
    }
  },

  apply(state: MonopolyState, player: string, move: MonopolyMove, rng: Rng): MonopolyState {
    const next = cloneState(state);

    if (move.type === 'cancel_trade') {
      next.pendingTrade = null;
      next.lastAction = `${player} cancelled the trade offer.`;
      return next;
    }

    if (move.type === 'decline_trade') {
      const offer = next.pendingTrade!;
      next.pendingTrade = null;
      next.lastAction = `${player} declined ${offer.from}'s trade offer.`;
      return next;
    }

    if (move.type === 'accept_trade') {
      const t = next.pendingTrade!;
      next.pendingTrade = null;
      next.cash[t.from] = (next.cash[t.from] ?? 0) - t.offerCash + t.requestCash;
      next.cash[t.to] = (next.cash[t.to] ?? 0) - t.requestCash + t.offerCash;

      for (const idx of t.offerProps) {
        next.owners[idx] = t.to;
        if (next.mortgaged[idx]) {
          next.cash[t.to]! -= Math.ceil((BOARD_SPACES[idx]?.mortgage ?? 0) * 0.1);
        }
      }
      for (const idx of t.requestProps) {
        next.owners[idx] = t.from;
        if (next.mortgaged[idx]) {
          next.cash[t.from]! -= Math.ceil((BOARD_SPACES[idx]?.mortgage ?? 0) * 0.1);
        }
      }
      for (let i = 0; i < t.offerJailCards; i++) {
        const card = next.jailCards[t.from]!.pop();
        if (card) next.jailCards[t.to]!.push(card);
      }
      for (let i = 0; i < t.requestJailCards; i++) {
        const card = next.jailCards[t.to]!.pop();
        if (card) next.jailCards[t.from]!.push(card);
      }
      next.lastAction = `${t.to} accepted trade with ${t.from}.`;
      return next;
    }

    if (move.type === 'propose_trade') {
      next.pendingTrade = {
        from: player,
        to: move.to,
        offerCash: move.offerCash,
        requestCash: move.requestCash,
        offerProps: [...move.offerProps],
        requestProps: [...move.requestProps],
        offerJailCards: move.offerJailCards ?? 0,
        requestJailCards: move.requestJailCards ?? 0,
      };
      next.lastAction = `${player} proposed a trade to ${move.to}.`;
      return next;
    }

    if (move.type === 'pay_bail') {
      next.cash[player] = (next.cash[player] ?? 0) - 50;
      next.inJail[player] = false;
      next.jailTurns[player] = 0;
      next.lastAction = `${player} paid $50 bail and left Jail.`;
      return next;
    }

    if (move.type === 'use_jail_card') {
      const deck = next.jailCards[player]!.pop()!;
      if (deck === 'chance') next.chanceDeck.push('get_out_of_jail_free');
      else next.chestDeck.push('get_out_of_jail_free');
      next.inJail[player] = false;
      next.jailTurns[player] = 0;
      next.lastAction = `${player} used Get Out of Jail Free and left Jail.`;
      return next;
    }

    if (move.type === 'roll') {
      const d1 = 1 + rng.int(6);
      const d2 = 1 + rng.int(6);
      const total = d1 + d2;
      const isDoubles = d1 === d2;
      next.lastDice = [d1, d2];

      if (next.inJail[player]) {
        if (isDoubles) {
          next.inJail[player] = false;
          next.jailTurns[player] = 0;
          next.doublesCount = 0;
          next.canRollAgain = false; // Doubles out of jail does not grant bonus roll
          const newPos = ((next.positions[player] ?? 10) + total) % 40;
          const passed = movePlayerTo(next, player, newPos, true);
          next.lastAction = `${player} rolled doubles (${d1}+${d2}) to escape Jail -> ${BOARD_SPACES[newPos]!.name}${passed ? ' (+$200 GO)' : ''}.`;
          resolveLanding(next, player, total, rng);
          return next;
        }
        next.jailTurns[player] = (next.jailTurns[player] ?? 0) + 1;
        if (next.jailTurns[player]! < 3) {
          next.canRollAgain = false;
          next.phase = 'end_turn';
          next.lastAction = `${player} rolled ${d1}+${d2} in Jail (attempt ${next.jailTurns[player]}/3).`;
          return next;
        }
        // 3rd failed roll: pay $50 bail and move rolled amount
        next.inJail[player] = false;
        next.jailTurns[player] = 0;
        next.canRollAgain = false;
        if ((next.cash[player] ?? 0) >= 50) {
          next.cash[player]! -= 50;
          const newPos = ((next.positions[player] ?? 10) + total) % 40;
          const passed = movePlayerTo(next, player, newPos, true);
          next.lastAction = `${player} failed 3rd Jail roll (${d1}+${d2}), paid $50 -> ${BOARD_SPACES[newPos]!.name}${passed ? ' (+$200 GO)' : ''}.`;
          resolveLanding(next, player, total, rng);
          return next;
        }
        next.resumeJailMoveSteps = total;
        next.lastAction = `${player} failed 3rd Jail roll (${d1}+${d2}) and owes $50 bail.`;
        enqueuePayment(next, player, 'bank', 50);
        flushPayments(next);
        return next;
      }

      // Normal roll
      if (isDoubles) {
        next.doublesCount += 1;
        if (next.doublesCount >= 3) {
          sendToJail(next, player, `3 consecutive doubles (${d1}+${d2})`);
          return next;
        }
        next.canRollAgain = true;
      } else {
        next.doublesCount = 0;
        next.canRollAgain = false;
      }

      const oldPos = next.positions[player] ?? 0;
      const newPos = (oldPos + total) % 40;
      const passedGo = movePlayerTo(next, player, newPos, true);
      next.lastAction = `${player} rolled ${d1}+${d2}=${total}${isDoubles ? ' (Doubles!)' : ''} -> ${BOARD_SPACES[newPos]!.name}${passedGo ? ' (+$200 GO)' : ''}.`;
      resolveLanding(next, player, total, rng);
      return next;
    }

    if (move.type === 'buy_property') {
      const pos = next.positions[player] ?? 0;
      const sp = BOARD_SPACES[pos]!;
      const price = sp.price!;
      next.cash[player] = (next.cash[player] ?? 0) - price;
      next.owners[pos] = player;
      next.lastAction = `${player} bought ${sp.name} for $${price}.`;
      next.phase = next.canRollAgain ? 'roll' : 'end_turn';
      return next;
    }

    if (move.type === 'auction_property') {
      const pos = next.positions[player] ?? 0;
      startAuctionForSpace(next, pos, 'landed', next.turnIndex);
      return next;
    }

    if (move.type === 'bid' || move.type === 'pass_bid') {
      const auc = next.auction!;
      const sp = BOARD_SPACES[auc.spaceIdx]!;
      if (move.type === 'bid') {
        auc.highestBid = move.amount;
        auc.highestBidder = player;
        next.lastAction = `${player} bid $${move.amount} on ${sp.name}.`;
        // Advance to next active bidder
        const curIdx = auc.activeBidders.indexOf(player);
        auc.bidderTurn = auc.activeBidders[(curIdx + 1) % auc.activeBidders.length]!;
      } else {
        const curIdx = auc.activeBidders.indexOf(player);
        auc.activeBidders.splice(curIdx, 1);
        next.lastAction = `${player} passed on ${sp.name}.`;

        const auctionComplete =
          auc.activeBidders.length === 0 ||
          (auc.activeBidders.length === 1 && auc.highestBidder === auc.activeBidders[0]);

        if (auctionComplete) {
          const winner = auc.highestBidder;
          const winningBid = auc.highestBid;
          const source = auc.source;
          next.auction = null;
          if (winner && winningBid > 0) {
            next.cash[winner] = (next.cash[winner] ?? 0) - winningBid;
            next.owners[auc.spaceIdx] = winner;
            next.lastAction = `${winner} won ${sp.name} at auction for $${winningBid}!`;
          } else {
            next.lastAction = `No bids for ${sp.name}; remains unowned.`;
          }
          if (source === 'bankruptcy') {
            if (next.pendingAuctions.length > 0) {
              const nextSpace = next.pendingAuctions.shift()!;
              startAuctionForSpace(next, nextSpace, 'bankruptcy', next.turnIndex);
            } else {
              afterDebtCleared(next, rng);
            }
          } else {
            next.phase = next.canRollAgain ? 'roll' : 'end_turn';
          }
        } else {
          auc.bidderTurn = auc.activeBidders[curIdx % auc.activeBidders.length]!;
        }
      }
      return next;
    }

    if (move.type === 'build_house') {
      const sp = BOARD_SPACES[move.spaceIdx]!;
      const cur = next.houses[move.spaceIdx] ?? 0;
      next.cash[player] = (next.cash[player] ?? 0) - sp.houseCost!;
      if (cur === 4) {
        next.houses[move.spaceIdx] = 5;
        next.bankHouses += 4;
        next.bankHotels -= 1;
        next.lastAction = `${player} built a Hotel on ${sp.name}.`;
      } else {
        next.houses[move.spaceIdx] = cur + 1;
        next.bankHouses -= 1;
        next.lastAction = `${player} built house #${cur + 1} on ${sp.name}.`;
      }
      return next;
    }

    if (move.type === 'sell_house') {
      const sp = BOARD_SPACES[move.spaceIdx]!;
      const cur = next.houses[move.spaceIdx] ?? 0;
      const half = Math.floor(sp.houseCost! / 2);
      if (cur === 5) {
        if (next.bankHouses >= 4) {
          next.houses[move.spaceIdx] = 4;
          next.bankHotels += 1;
          next.bankHouses -= 4;
          next.cash[player] = (next.cash[player] ?? 0) + half;
          next.lastAction = `${player} sold Hotel on ${sp.name} (+$${half}).`;
        } else {
          // Housing shortage fallback: liquidate whole hotel directly
          next.houses[move.spaceIdx] = 0;
          next.bankHotels += 1;
          const totalRefund = half * 5;
          next.cash[player] = (next.cash[player] ?? 0) + totalRefund;
          next.lastAction = `${player} liquidated Hotel on ${sp.name} (+$${totalRefund}).`;
        }
      } else {
        next.houses[move.spaceIdx] = cur - 1;
        next.bankHouses += 1;
        next.cash[player] = (next.cash[player] ?? 0) + half;
        next.lastAction = `${player} sold 1 house on ${sp.name} (+$${half}).`;
      }
      if (next.phase === 'debt') applyDebtReduction(next, player, rng);
      return next;
    }

    if (move.type === 'mortgage') {
      const sp = BOARD_SPACES[move.spaceIdx]!;
      next.mortgaged[move.spaceIdx] = true;
      next.cash[player] = (next.cash[player] ?? 0) + sp.mortgage!;
      next.lastAction = `${player} mortgaged ${sp.name} (+$${sp.mortgage}).`;
      if (next.phase === 'debt') applyDebtReduction(next, player, rng);
      return next;
    }

    if (move.type === 'unmortgage') {
      const sp = BOARD_SPACES[move.spaceIdx]!;
      const cost = unmortgageCost(move.spaceIdx);
      next.mortgaged[move.spaceIdx] = false;
      next.cash[player] = (next.cash[player] ?? 0) - cost;
      next.lastAction = `${player} unmortgaged ${sp.name} (-$${cost}).`;
      return next;
    }

    if (move.type === 'declare_bankruptcy') {
      const creditor = next.debt!.creditor;
      next.bankrupt[player] = true;
      next.debt = null;
      next.pendingPayments = next.pendingPayments.filter((p) => p.debtor !== player);
      if (player === next.players[next.turnIndex]) {
        next.resumeJailMoveSteps = null;
        next.canRollAgain = false;
      }

      // Liquidate any remaining buildings to Bank first
      let buildingCash = 0;
      const ownedIndices: number[] = [];
      for (const sp of BOARD_SPACES) {
        if (next.owners[sp.index] === player) {
          ownedIndices.push(sp.index);
          const h = next.houses[sp.index] ?? 0;
          if (h > 0 && sp.houseCost) {
            buildingCash += h * Math.floor(sp.houseCost / 2);
            if (h === 5) next.bankHotels += 1;
            else next.bankHouses += h;
            next.houses[sp.index] = 0;
          }
        }
      }

      const remainingCash = (next.cash[player] ?? 0) + buildingCash;
      next.cash[player] = 0;

      if (creditor !== 'bank' && !next.bankrupt[creditor]) {
        // Transfer liquidated cash, properties (preserving mortgages), and GOOJF cards to creditor
        next.cash[creditor] = (next.cash[creditor] ?? 0) + remainingCash;
        let mortgageFees = 0;
        for (const idx of ownedIndices) {
          next.owners[idx] = creditor;
          if (next.mortgaged[idx]) {
            mortgageFees += Math.ceil((BOARD_SPACES[idx]?.mortgage ?? 0) * 0.1);
          }
        }
        while ((next.jailCards[player]?.length ?? 0) > 0) {
          next.jailCards[creditor]!.push(next.jailCards[player]!.pop()!);
        }
        next.lastAction = `${player} declared bankruptcy to ${creditor}!`;
        if (checkLastSurvivor(next)) return next;
        if (mortgageFees > 0) {
          enqueuePayment(next, creditor, 'bank', mortgageFees);
          flushPayments(next);
          if (next.debt) return next;
        }
        afterDebtCleared(next, rng);
        return next;
      }

      // Bankrupt to Bank: return GOOJF cards to decks and auction seized unmortgaged properties
      while ((next.jailCards[player]?.length ?? 0) > 0) {
        const deck = next.jailCards[player]!.pop()!;
        if (deck === 'chance') next.chanceDeck.push('get_out_of_jail_free');
        else next.chestDeck.push('get_out_of_jail_free');
      }
      for (const idx of ownedIndices) {
        delete next.owners[idx];
        next.mortgaged[idx] = false;
      }
      next.lastAction = `${player} went bankrupt to the Bank!`;
      if (checkLastSurvivor(next)) return next;

      if (ownedIndices.length > 0) {
        next.pendingAuctions.push(...ownedIndices);
        const first = next.pendingAuctions.shift()!;
        startAuctionForSpace(next, first, 'bankruptcy', next.turnIndex);
        return next;
      }
      afterDebtCleared(next, rng);
      return next;
    }

    if (move.type === 'end_turn') {
      if (next.pendingAuctions.length > 0) {
        const first = next.pendingAuctions.shift()!;
        startAuctionForSpace(next, first, 'bankruptcy', next.turnIndex);
        return next;
      }
      next.lastAction = `${player} ended their turn.`;
      advanceTurn(next);
      return next;
    }

    return next;
  },

  view(state: MonopolyState, viewer: string): MonopolyViewState {
    const jailCardsCount: Record<string, number> = {};
    for (const p of state.players) {
      jailCardsCount[p] = state.jailCards[p]?.length ?? 0;
    }
    return {
      players: state.players,
      currentPlayer: state.players[state.turnIndex]!,
      turnIndex: state.turnIndex,
      round: state.round,
      phase: state.phase,
      positions: state.positions,
      cash: state.cash,
      inJail: state.inJail,
      jailTurns: state.jailTurns,
      bankrupt: state.bankrupt,
      jailCardsCount,
      myJailCards: [...(state.jailCards[viewer] ?? [])],
      owners: state.owners,
      mortgaged: state.mortgaged,
      houses: state.houses,
      bankHouses: state.bankHouses,
      bankHotels: state.bankHotels,
      lastDice: state.lastDice,
      doublesCount: state.doublesCount,
      canRollAgain: state.canRollAgain,
      auction: state.auction,
      debt: state.debt,
      pendingTrade: state.pendingTrade,
      chanceDeckCount: state.chanceDeck.length,
      chestDeckCount: state.chestDeck.length,
      lastCard: state.lastCard,
      lastAction: state.lastAction,
      done: state.done,
      winnerIds: state.winnerIds,
    };
  },

  result(state: MonopolyState) {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      scores[p] = state.bankrupt[p] ? 0 : Math.max(1, computeNetWorth(state, p));
    }
    return buildScoreResult(state.players, scores, {
      winnerIds: state.winnerIds ?? undefined,
    });
  },

  onTimeout(state: MonopolyState, rng: Rng) {
    if (state.done) return state;
    if (state.phase === 'auction' && state.auction) {
      return monopolyGame.apply(state, state.auction.bidderTurn, { type: 'pass_bid' }, rng);
    }
    if (state.phase === 'debt' && state.debt) {
      const d = state.debt.debtor;
      for (const idx of Object.keys(state.owners).map(Number)) {
        if (canMortgage(state, d, idx) === null) return monopolyGame.apply(state, d, { type: 'mortgage', spaceIdx: idx }, rng);
      }
      return monopolyGame.apply(state, d, { type: 'declare_bankruptcy' }, rng);
    }
    const player = state.players[state.turnIndex]!;
    if (state.phase === 'buy_or_auction') {
      return monopolyGame.apply(state, player, { type: 'auction_property' }, rng);
    }
    if (state.phase === 'roll') {
      return monopolyGame.apply(state, player, { type: 'roll' }, rng);
    }
    return monopolyGame.apply(state, player, { type: 'end_turn' }, rng);
  },
};

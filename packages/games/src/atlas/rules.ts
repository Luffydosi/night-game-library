import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type AtlasCategory =
  | 'Country'
  | 'Capital'
  | 'City'
  | 'River'
  | 'Mountain'
  | 'Continent';

export interface AtlasPlaceEntry {
  name: string;
  category: AtlasCategory;
}

export const ATLAS_MAX_LIVES = 2;
export const ATLAS_TURNS_PER_PLAYER = 6;

const RAW_ATLAS_ENTRIES: ReadonlyArray<AtlasPlaceEntry> = [
  // A (24)
  { name: 'AFGHANISTAN', category: 'Country' },
  { name: 'ALBANIA', category: 'Country' },
  { name: 'ALGERIA', category: 'Country' },
  { name: 'ANDORRA', category: 'Country' },
  { name: 'ANGOLA', category: 'Country' },
  { name: 'ARGENTINA', category: 'Country' },
  { name: 'ARMENIA', category: 'Country' },
  { name: 'AUSTRALIA', category: 'Country' },
  { name: 'AUSTRIA', category: 'Country' },
  { name: 'AZERBAIJAN', category: 'Country' },
  { name: 'AFRICA', category: 'Continent' },
  { name: 'ANTARCTICA', category: 'Continent' },
  { name: 'ASIA', category: 'Continent' },
  { name: 'AMAZON', category: 'River' },
  { name: 'ALPS', category: 'Mountain' },
  { name: 'ANDES', category: 'Mountain' },
  { name: 'ABUJA', category: 'Capital' },
  { name: 'ACCRA', category: 'Capital' },
  { name: 'ADDIS ABABA', category: 'Capital' },
  { name: 'AMSTERDAM', category: 'Capital' },
  { name: 'ANKARA', category: 'Capital' },
  { name: 'ATHENS', category: 'Capital' },
  { name: 'AUCKLAND', category: 'City' },
  { name: 'ATLANTA', category: 'City' },

  // B (24)
  { name: 'BAHAMAS', category: 'Country' },
  { name: 'BAHRAIN', category: 'Country' },
  { name: 'BANGLADESH', category: 'Country' },
  { name: 'BARBADOS', category: 'Country' },
  { name: 'BELARUS', category: 'Country' },
  { name: 'BELGIUM', category: 'Country' },
  { name: 'BELIZE', category: 'Country' },
  { name: 'BENIN', category: 'Country' },
  { name: 'BHUTAN', category: 'Country' },
  { name: 'BOLIVIA', category: 'Country' },
  { name: 'BOTSWANA', category: 'Country' },
  { name: 'BRAZIL', category: 'Country' },
  { name: 'BRUNEI', category: 'Country' },
  { name: 'BULGARIA', category: 'Country' },
  { name: 'BANGKOK', category: 'Capital' },
  { name: 'BEIJING', category: 'Capital' },
  { name: 'BERLIN', category: 'Capital' },
  { name: 'BOGOTA', category: 'Capital' },
  { name: 'BRUSSELS', category: 'Capital' },
  { name: 'BUCHAREST', category: 'Capital' },
  { name: 'BUDAPEST', category: 'Capital' },
  { name: 'BUENOS AIRES', category: 'Capital' },
  { name: 'BARCELONA', category: 'City' },
  { name: 'BRAHMAPUTRA', category: 'River' },

  // C (20)
  { name: 'CAMBODIA', category: 'Country' },
  { name: 'CAMEROON', category: 'Country' },
  { name: 'CANADA', category: 'Country' },
  { name: 'CHAD', category: 'Country' },
  { name: 'CHILE', category: 'Country' },
  { name: 'CHINA', category: 'Country' },
  { name: 'COLOMBIA', category: 'Country' },
  { name: 'COMOROS', category: 'Country' },
  { name: 'CONGO', category: 'Country' },
  { name: 'COSTA RICA', category: 'Country' },
  { name: 'CROATIA', category: 'Country' },
  { name: 'CUBA', category: 'Country' },
  { name: 'CYPRUS', category: 'Country' },
  { name: 'CZECHIA', category: 'Country' },
  { name: 'CAIRO', category: 'Capital' },
  { name: 'CANBERRA', category: 'Capital' },
  { name: 'CARACAS', category: 'Capital' },
  { name: 'COPENHAGEN', category: 'Capital' },
  { name: 'CHICAGO', category: 'City' },
  { name: 'COLORADO RIVER', category: 'River' },

  // D (13)
  { name: 'DENMARK', category: 'Country' },
  { name: 'DJIBOUTI', category: 'Country' },
  { name: 'DOMINICA', category: 'Country' },
  { name: 'DOMINICAN REPUBLIC', category: 'Country' },
  { name: 'DAKAR', category: 'Capital' },
  { name: 'DAMASCUS', category: 'Capital' },
  { name: 'DHAKA', category: 'Capital' },
  { name: 'DOHA', category: 'Capital' },
  { name: 'DUBLIN', category: 'Capital' },
  { name: 'DALLAS', category: 'City' },
  { name: 'DELHI', category: 'City' },
  { name: 'DUBAI', category: 'City' },
  { name: 'DANUBE', category: 'River' },

  // E (10)
  { name: 'ECUADOR', category: 'Country' },
  { name: 'EGYPT', category: 'Country' },
  { name: 'EL SALVADOR', category: 'Country' },
  { name: 'ERITREA', category: 'Country' },
  { name: 'ESTONIA', category: 'Country' },
  { name: 'ETHIOPIA', category: 'Country' },
  { name: 'EUROPE', category: 'Continent' },
  { name: 'EDINBURGH', category: 'City' },
  { name: 'ELBE', category: 'River' },
  { name: 'EVEREST', category: 'Mountain' },

  // F (8)
  { name: 'FIJI', category: 'Country' },
  { name: 'FINLAND', category: 'Country' },
  { name: 'FRANCE', category: 'Country' },
  { name: 'FLORENCE', category: 'City' },
  { name: 'FRANKFURT', category: 'City' },
  { name: 'FUKUOKA', category: 'City' },
  { name: 'FRASER RIVER', category: 'River' },
  { name: 'FUJI', category: 'Mountain' },

  // G (14)
  { name: 'GABON', category: 'Country' },
  { name: 'GAMBIA', category: 'Country' },
  { name: 'GEORGIA', category: 'Country' },
  { name: 'GERMANY', category: 'Country' },
  { name: 'GHANA', category: 'Country' },
  { name: 'GREECE', category: 'Country' },
  { name: 'GRENADA', category: 'Country' },
  { name: 'GUATEMALA', category: 'Country' },
  { name: 'GUINEA', category: 'Country' },
  { name: 'GUYANA', category: 'Country' },
  { name: 'GENEVA', category: 'City' },
  { name: 'GLASGOW', category: 'City' },
  { name: 'GUADALAJARA', category: 'City' },
  { name: 'GANGES', category: 'River' },

  // H (12)
  { name: 'HAITI', category: 'Country' },
  { name: 'HONDURAS', category: 'Country' },
  { name: 'HUNGARY', category: 'Country' },
  { name: 'HANOI', category: 'Capital' },
  { name: 'HARARE', category: 'Capital' },
  { name: 'HAVANA', category: 'Capital' },
  { name: 'HELSINKI', category: 'Capital' },
  { name: 'HONG KONG', category: 'City' },
  { name: 'HONOLULU', category: 'City' },
  { name: 'HOUSTON', category: 'City' },
  { name: 'HUDSON RIVER', category: 'River' },
  { name: 'HIMALAYAS', category: 'Mountain' },

  // I (12)
  { name: 'ICELAND', category: 'Country' },
  { name: 'INDIA', category: 'Country' },
  { name: 'INDONESIA', category: 'Country' },
  { name: 'IRAN', category: 'Country' },
  { name: 'IRAQ', category: 'Country' },
  { name: 'IRELAND', category: 'Country' },
  { name: 'ISRAEL', category: 'Country' },
  { name: 'ITALY', category: 'Country' },
  { name: 'ISLAMABAD', category: 'Capital' },
  { name: 'INNSBRUCK', category: 'City' },
  { name: 'ISTANBUL', category: 'City' },
  { name: 'INDUS', category: 'River' },

  // J (9)
  { name: 'JAMAICA', category: 'Country' },
  { name: 'JAPAN', category: 'Country' },
  { name: 'JORDAN', category: 'Country' },
  { name: 'JAKARTA', category: 'Capital' },
  { name: 'JERUSALEM', category: 'Capital' },
  { name: 'JOHANNESBURG', category: 'City' },
  { name: 'JUNEAU', category: 'City' },
  { name: 'JORDAN RIVER', category: 'River' },
  { name: 'JURA MOUNTAINS', category: 'Mountain' },

  // K (14)
  { name: 'KAZAKHSTAN', category: 'Country' },
  { name: 'KENYA', category: 'Country' },
  { name: 'KIRIBATI', category: 'Country' },
  { name: 'KUWAIT', category: 'Country' },
  { name: 'KYRGYZSTAN', category: 'Country' },
  { name: 'KABUL', category: 'Capital' },
  { name: 'KAMPALA', category: 'Capital' },
  { name: 'KATHMANDU', category: 'Capital' },
  { name: 'KHARTOUM', category: 'Capital' },
  { name: 'KIGALI', category: 'Capital' },
  { name: 'KINGSTON', category: 'Capital' },
  { name: 'KUALA LUMPUR', category: 'Capital' },
  { name: 'KYOTO', category: 'City' },
  { name: 'KILIMANJARO', category: 'Mountain' },

  // L (14)
  { name: 'LAOS', category: 'Country' },
  { name: 'LATVIA', category: 'Country' },
  { name: 'LEBANON', category: 'Country' },
  { name: 'LESOTHO', category: 'Country' },
  { name: 'LIBERIA', category: 'Country' },
  { name: 'LIBYA', category: 'Country' },
  { name: 'LITHUANIA', category: 'Country' },
  { name: 'LUXEMBOURG', category: 'Country' },
  { name: 'LIMA', category: 'Capital' },
  { name: 'LISBON', category: 'Capital' },
  { name: 'LONDON', category: 'Capital' },
  { name: 'LAGOS', category: 'City' },
  { name: 'LOS ANGELES', category: 'City' },
  { name: 'LOIRE', category: 'River' },

  // M (27)
  { name: 'MADAGASCAR', category: 'Country' },
  { name: 'MALAWI', category: 'Country' },
  { name: 'MALAYSIA', category: 'Country' },
  { name: 'MALDIVES', category: 'Country' },
  { name: 'MALI', category: 'Country' },
  { name: 'MALTA', category: 'Country' },
  { name: 'MAURITIUS', category: 'Country' },
  { name: 'MEXICO', category: 'Country' },
  { name: 'MOLDOVA', category: 'Country' },
  { name: 'MONACO', category: 'Country' },
  { name: 'MONGOLIA', category: 'Country' },
  { name: 'MONTENEGRO', category: 'Country' },
  { name: 'MOROCCO', category: 'Country' },
  { name: 'MOZAMBIQUE', category: 'Country' },
  { name: 'MYANMAR', category: 'Country' },
  { name: 'MADRID', category: 'Capital' },
  { name: 'MANILA', category: 'Capital' },
  { name: 'MEXICO CITY', category: 'Capital' },
  { name: 'MOSCOW', category: 'Capital' },
  { name: 'MELBOURNE', category: 'City' },
  { name: 'MIAMI', category: 'City' },
  { name: 'MILAN', category: 'City' },
  { name: 'MONTREAL', category: 'City' },
  { name: 'MUMBAI', category: 'City' },
  { name: 'MUNICH', category: 'City' },
  { name: 'MEKONG', category: 'River' },
  { name: 'MATTERHORN', category: 'Mountain' },

  // N (15)
  { name: 'NAMIBIA', category: 'Country' },
  { name: 'NAURU', category: 'Country' },
  { name: 'NEPAL', category: 'Country' },
  { name: 'NETHERLANDS', category: 'Country' },
  { name: 'NEW ZEALAND', category: 'Country' },
  { name: 'NICARAGUA', category: 'Country' },
  { name: 'NIGER', category: 'Country' },
  { name: 'NIGERIA', category: 'Country' },
  { name: 'NORWAY', category: 'Country' },
  { name: 'NORTH AMERICA', category: 'Continent' },
  { name: 'NAIROBI', category: 'Capital' },
  { name: 'NASSAU', category: 'Capital' },
  { name: 'NEW DELHI', category: 'Capital' },
  { name: 'NEW YORK', category: 'City' },
  { name: 'NILE', category: 'River' },

  // O (10)
  { name: 'OMAN', category: 'Country' },
  { name: 'OCEANIA', category: 'Continent' },
  { name: 'OSLO', category: 'Capital' },
  { name: 'OTTAWA', category: 'Capital' },
  { name: 'ORLANDO', category: 'City' },
  { name: 'OSAKA', category: 'City' },
  { name: 'OXFORD', category: 'City' },
  { name: 'ODER', category: 'River' },
  { name: 'ORINOCO', category: 'River' },
  { name: 'OLYMPUS', category: 'Mountain' },

  // P (16)
  { name: 'PAKISTAN', category: 'Country' },
  { name: 'PALAU', category: 'Country' },
  { name: 'PANAMA', category: 'Country' },
  { name: 'PARAGUAY', category: 'Country' },
  { name: 'PERU', category: 'Country' },
  { name: 'PHILIPPINES', category: 'Country' },
  { name: 'POLAND', category: 'Country' },
  { name: 'PORTUGAL', category: 'Country' },
  { name: 'PARIS', category: 'Capital' },
  { name: 'PHNOM PENH', category: 'Capital' },
  { name: 'PORT LOUIS', category: 'Capital' },
  { name: 'PRAGUE', category: 'Capital' },
  { name: 'PRETORIA', category: 'Capital' },
  { name: 'PERTH', category: 'City' },
  { name: 'PORTO', category: 'City' },
  { name: 'PYRENEES', category: 'Mountain' },

  // Q (6)
  { name: 'QATAR', category: 'Country' },
  { name: 'QUITO', category: 'Capital' },
  { name: 'QINGDAO', category: 'City' },
  { name: 'QOM', category: 'City' },
  { name: 'QUEBEC CITY', category: 'City' },
  { name: 'QUEENSTOWN', category: 'City' },

  // R (12)
  { name: 'ROMANIA', category: 'Country' },
  { name: 'RUSSIA', category: 'Country' },
  { name: 'RWANDA', category: 'Country' },
  { name: 'RABAT', category: 'Capital' },
  { name: 'REYKJAVIK', category: 'Capital' },
  { name: 'RIGA', category: 'Capital' },
  { name: 'RIYADH', category: 'Capital' },
  { name: 'ROME', category: 'Capital' },
  { name: 'RIO DE JANEIRO', category: 'City' },
  { name: 'RHINE', category: 'River' },
  { name: 'RHONE', category: 'River' },
  { name: 'ROCKY MOUNTAINS', category: 'Mountain' },

  // S (28)
  { name: 'SAMOA', category: 'Country' },
  { name: 'SAN MARINO', category: 'Country' },
  { name: 'SAUDI ARABIA', category: 'Country' },
  { name: 'SENEGAL', category: 'Country' },
  { name: 'SERBIA', category: 'Country' },
  { name: 'SEYCHELLES', category: 'Country' },
  { name: 'SINGAPORE', category: 'Country' },
  { name: 'SLOVAKIA', category: 'Country' },
  { name: 'SLOVENIA', category: 'Country' },
  { name: 'SOMALIA', category: 'Country' },
  { name: 'SOUTH AFRICA', category: 'Country' },
  { name: 'SOUTH KOREA', category: 'Country' },
  { name: 'SPAIN', category: 'Country' },
  { name: 'SRI LANKA', category: 'Country' },
  { name: 'SUDAN', category: 'Country' },
  { name: 'SURINAME', category: 'Country' },
  { name: 'SWEDEN', category: 'Country' },
  { name: 'SWITZERLAND', category: 'Country' },
  { name: 'SYRIA', category: 'Country' },
  { name: 'SOUTH AMERICA', category: 'Continent' },
  { name: 'SANTIAGO', category: 'Capital' },
  { name: 'SEOUL', category: 'Capital' },
  { name: 'SOFIA', category: 'Capital' },
  { name: 'STOCKHOLM', category: 'Capital' },
  { name: 'SHANGHAI', category: 'City' },
  { name: 'SYDNEY', category: 'City' },
  { name: 'SEINE', category: 'River' },
  { name: 'SIERRA NEVADA', category: 'Mountain' },

  // T (17)
  { name: 'TAIWAN', category: 'Country' },
  { name: 'TAJIKISTAN', category: 'Country' },
  { name: 'TANZANIA', category: 'Country' },
  { name: 'THAILAND', category: 'Country' },
  { name: 'TOGO', category: 'Country' },
  { name: 'TONGA', category: 'Country' },
  { name: 'TUNISIA', category: 'Country' },
  { name: 'TURKEY', category: 'Country' },
  { name: 'TURKMENISTAN', category: 'Country' },
  { name: 'TUVALU', category: 'Country' },
  { name: 'TAIPEI', category: 'Capital' },
  { name: 'TALLINN', category: 'Capital' },
  { name: 'TEHRAN', category: 'Capital' },
  { name: 'TOKYO', category: 'Capital' },
  { name: 'TORONTO', category: 'City' },
  { name: 'THAMES', category: 'River' },
  { name: 'TIGRIS', category: 'River' },

  // U (9)
  { name: 'UGANDA', category: 'Country' },
  { name: 'UKRAINE', category: 'Country' },
  { name: 'UNITED ARAB EMIRATES', category: 'Country' },
  { name: 'UNITED KINGDOM', category: 'Country' },
  { name: 'UNITED STATES', category: 'Country' },
  { name: 'URUGUAY', category: 'Country' },
  { name: 'UZBEKISTAN', category: 'Country' },
  { name: 'ULAANBAATAR', category: 'Capital' },
  { name: 'URAL MOUNTAINS', category: 'Mountain' },

  // V (11)
  { name: 'VANUATU', category: 'Country' },
  { name: 'VATICAN CITY', category: 'Country' },
  { name: 'VENEZUELA', category: 'Country' },
  { name: 'VIETNAM', category: 'Country' },
  { name: 'VADUZ', category: 'Capital' },
  { name: 'VIENNA', category: 'Capital' },
  { name: 'VILNIUS', category: 'Capital' },
  { name: 'VALENCIA', category: 'City' },
  { name: 'VANCOUVER', category: 'City' },
  { name: 'VENICE', category: 'City' },
  { name: 'VOLGA', category: 'River' },

  // W (9)
  { name: 'WARSAW', category: 'Capital' },
  { name: 'WASHINGTON', category: 'Capital' },
  { name: 'WELLINGTON', category: 'Capital' },
  { name: 'WINDHOEK', category: 'Capital' },
  { name: 'WINNIPEG', category: 'City' },
  { name: 'WROCLAW', category: 'City' },
  { name: 'WUHAN', category: 'City' },
  { name: 'WAIKATO RIVER', category: 'River' },
  { name: 'WESER', category: 'River' },

  // X (5)
  { name: 'XALAPA', category: 'City' },
  { name: 'XIAMEN', category: 'City' },
  { name: 'XIAN', category: 'City' },
  { name: 'XINJIANG', category: 'City' },
  { name: 'XINGU RIVER', category: 'River' },

  // Y (10)
  { name: 'YEMEN', category: 'Country' },
  { name: 'YAMOUSSOUKRO', category: 'Capital' },
  { name: 'YAOUNDE', category: 'Capital' },
  { name: 'YEREVAN', category: 'Capital' },
  { name: 'YANGON', category: 'City' },
  { name: 'YEKATERINBURG', category: 'City' },
  { name: 'YOKOHAMA', category: 'City' },
  { name: 'YORK', category: 'City' },
  { name: 'YELLOW RIVER', category: 'River' },
  { name: 'YUKON RIVER', category: 'River' },

  // Z (8)
  { name: 'ZAMBIA', category: 'Country' },
  { name: 'ZIMBABWE', category: 'Country' },
  { name: 'ZAGREB', category: 'Capital' },
  { name: 'ZANZIBAR', category: 'City' },
  { name: 'ZARAGOZA', category: 'City' },
  { name: 'ZURICH', category: 'City' },
  { name: 'ZAMBEZI', category: 'River' },
  { name: 'ZUGSPITZE', category: 'Mountain' },
];

export const ATLAS_PLACES: readonly string[] = RAW_ATLAS_ENTRIES.map((e) => e.name);

export const ATLAS_PLACE_CATEGORIES: Readonly<Record<string, AtlasCategory>> =
  Object.fromEntries(RAW_ATLAS_ENTRIES.map((e) => [e.name, e.category]));

const ATLAS_PLACE_SET = new Set<string>(ATLAS_PLACES);

const ATLAS_SEED_PLACES: readonly string[] = [
  'INDIA',
  'FRANCE',
  'JAPAN',
  'BRAZIL',
  'EGYPT',
  'CANADA',
  'NORWAY',
  'MEXICO',
  'ITALY',
  'SPAIN',
];

export function normalizeAtlasPlace(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getAtlasEndingLetter(place: string): string {
  const lettersOnly = normalizeAtlasPlace(place).replace(/\s+/g, '');
  return lettersOnly.slice(-1);
}

export interface AtlasChainItem {
  player: string | null;
  place: string;
  category: AtlasCategory;
}

export interface AtlasState {
  players: string[];
  turnIndex: number;
  lives: Record<string, number>;
  placesNamed: Record<string, number>;
  scores: Record<string, number>;
  currentPlace: string;
  currentCategory: AtlasCategory;
  requiredLetter: string;
  usedPlaces: string[];
  chain: AtlasChainItem[];
  turnsPlayed: number;
  maxTurns: number;
  lastAction: string;
  done: boolean;
}

export type AtlasMove =
  | { type: 'submit_place'; place: string }
  | { type: 'pass_turn' };

export interface AtlasViewState {
  players: string[];
  currentPlayerId: string | null;
  activePlayerId: string | null;
  lives: Record<string, number>;
  placesNamed: Record<string, number>;
  scores: Record<string, number>;
  currentPlace: string;
  currentCategory: AtlasCategory;
  requiredLetter: string;
  usedPlaces: readonly string[];
  chain: readonly AtlasChainItem[];
  turnsPlayed: number;
  maxTurns: number;
  lastAction: string;
  done: boolean;
  winnerIds: string[] | null;
}

function computeAtlasScores(
  players: readonly string[],
  placesNamed: Record<string, number>,
  lives: Record<string, number>
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of players) {
    out[p] = (placesNamed[p] ?? 0) * 10 + (lives[p] ?? 0) * 15;
  }
  return out;
}

function nextAliveTurnIndex(
  players: readonly string[],
  lives: Record<string, number>,
  fromIndex: number
): number {
  for (let offset = 1; offset <= players.length; offset++) {
    const idx = (fromIndex + offset) % players.length;
    if ((lives[players[idx]!] ?? 0) > 0) {
      return idx;
    }
  }
  return fromIndex;
}

function applyLifeLoss(state: AtlasState, player: string, reason: 'pass' | 'timeout'): AtlasState {
  const nextLivesCount = Math.max(0, (state.lives[player] ?? 0) - 1);
  const lives = { ...state.lives, [player]: nextLivesCount };
  const scores = computeAtlasScores(state.players, state.placesNamed, lives);
  const turnsPlayed = state.turnsPlayed + 1;
  const alivePlayers = state.players.filter((p) => (lives[p] ?? 0) > 0);
  const finished = alivePlayers.length <= 1 || turnsPlayed >= state.maxTurns;
  const nextTurnIndex = finished ? state.turnIndex : nextAliveTurnIndex(state.players, lives, state.turnIndex);

  const verb = reason === 'timeout' ? 'timed out' : 'passed';
  const elimNote = nextLivesCount === 0 ? ' (eliminated!)' : '';
  const suffix = finished ? ' Match complete!' : '';

  return {
    ...state,
    turnIndex: nextTurnIndex,
    lives,
    scores,
    turnsPlayed,
    done: finished,
    lastAction: `${player} ${verb} and lost 1 life${elimNote}.${suffix}`,
  };
}

export const atlasGame: Game<AtlasState, AtlasMove, Record<string, never>> = {
  setup(players, _settings, rng: Rng) {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`Atlas requires 2 to 5 players, got ${players.length}`);
    }
    const ordered = players.slice();
    const seedPlace = rng.pick(ATLAS_SEED_PLACES);
    const seedCategory = ATLAS_PLACE_CATEGORIES[seedPlace] ?? 'Country';
    const requiredLetter = getAtlasEndingLetter(seedPlace);
    const lives = Object.fromEntries(ordered.map((p) => [p, ATLAS_MAX_LIVES]));
    const placesNamed = Object.fromEntries(ordered.map((p) => [p, 0]));
    const scores = computeAtlasScores(ordered, placesNamed, lives);

    return {
      players: ordered,
      turnIndex: 0,
      lives,
      placesNamed,
      scores,
      currentPlace: seedPlace,
      currentCategory: seedCategory,
      requiredLetter,
      usedPlaces: [seedPlace],
      chain: [{ player: null, place: seedPlace, category: seedCategory }],
      turnsPlayed: 0,
      maxTurns: ordered.length * ATLAS_TURNS_PER_PLAYER,
      lastAction: `Seed place: ${seedPlace} (${seedCategory}). ${ordered[0]} starts with "${requiredLetter}".`,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';
    const currentPlayer = state.players[state.turnIndex];
    if (player !== currentPlayer) return 'Wait for your turn';
    if ((state.lives[player] ?? 0) <= 0) return 'Eliminated players cannot act';

    if (move.type === 'pass_turn') {
      return null;
    }

    if (move.type === 'submit_place') {
      if (typeof move.place !== 'string' || move.place.trim().length === 0) {
        return 'Enter a place name';
      }
      const norm = normalizeAtlasPlace(move.place);
      if (!norm) return 'Enter a valid place name';
      if (!norm.startsWith(state.requiredLetter)) {
        return `Place must start with "${state.requiredLetter}"`;
      }
      if (!ATLAS_PLACE_SET.has(norm)) {
        return `"${norm}" is not in the Atlas dictionary`;
      }
      if (state.usedPlaces.includes(norm)) {
        return `"${norm}" has already been named`;
      }
      return null;
    }

    return 'Unknown move';
  },

  apply(state, player, move) {
    if (move.type === 'pass_turn') {
      return applyLifeLoss(state, player, 'pass');
    }

    const norm = normalizeAtlasPlace(move.place);
    const category = ATLAS_PLACE_CATEGORIES[norm] ?? 'City';
    const nextLetter = getAtlasEndingLetter(norm);
    const usedPlaces = [...state.usedPlaces, norm];
    const chain: AtlasChainItem[] = [
      ...state.chain,
      { player, place: norm, category },
    ];
    const placesNamed = {
      ...state.placesNamed,
      [player]: (state.placesNamed[player] ?? 0) + 1,
    };
    const scores = computeAtlasScores(state.players, placesNamed, state.lives);
    const turnsPlayed = state.turnsPlayed + 1;
    const alivePlayers = state.players.filter((p) => (state.lives[p] ?? 0) > 0);
    const finished = alivePlayers.length <= 1 || turnsPlayed >= state.maxTurns;
    const nextTurnIndex = finished
      ? state.turnIndex
      : nextAliveTurnIndex(state.players, state.lives, state.turnIndex);

    return {
      ...state,
      turnIndex: nextTurnIndex,
      placesNamed,
      scores,
      currentPlace: norm,
      currentCategory: category,
      requiredLetter: nextLetter,
      usedPlaces,
      chain,
      turnsPlayed,
      done: finished,
      lastAction: finished
        ? `${player} named ${norm} (${category}). Match complete!`
        : `${player} named ${norm} (${category}) → next letter "${nextLetter}".`,
    };
  },

  onTimeout(state) {
    if (state.done) return state;
    const currentPlayer = state.players[state.turnIndex];
    if (!currentPlayer) return state;
    return applyLifeLoss(state, currentPlayer, 'timeout');
  },

  view(state): AtlasViewState {
    const currentPlayerId = state.done ? null : state.players[state.turnIndex] ?? null;
    const result = state.done
      ? buildScoreResult(state.players, state.scores, { rankOrder: 'desc' })
      : null;

    return {
      players: state.players,
      currentPlayerId,
      activePlayerId: currentPlayerId,
      lives: state.lives,
      placesNamed: state.placesNamed,
      scores: state.scores,
      currentPlace: state.currentPlace,
      currentCategory: state.currentCategory,
      requiredLetter: state.requiredLetter,
      usedPlaces: state.usedPlaces,
      chain: state.chain,
      turnsPlayed: state.turnsPlayed,
      maxTurns: state.maxTurns,
      lastAction: state.lastAction,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores, { rankOrder: 'desc' });
  },
};

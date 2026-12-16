import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const GEM_COLORS = ['emerald', 'sapphire', 'ruby', 'diamond', 'onyx'] as const;
export type GemColor = (typeof GEM_COLORS)[number];
export type TokenColor = GemColor | 'gold';

export interface SplendorCard {
  id: string;
  tier: 1 | 2 | 3;
  bonus: GemColor;
  points: number;
  cost: Record<GemColor, number>;
}

export interface SplendorNoble {
  id: string;
  name: string;
  points: number;
  req: Record<GemColor, number>;
}

export interface SplendorPlayerState {
  tokens: Record<TokenColor, number>;
  bonuses: Record<GemColor, number>;
  reserved: { card: SplendorCard; blind: boolean }[];
  purchasedCount: number;
  nobles: SplendorNoble[];
  points: number;
}

export interface SplendorState {
  players: string[];
  bank: Record<TokenColor, number>;
  decks: { 1: SplendorCard[]; 2: SplendorCard[]; 3: SplendorCard[] };
  open: { 1: (SplendorCard | null)[]; 2: (SplendorCard | null)[]; 3: (SplendorCard | null)[] };
  nobles: SplendorNoble[];
  playerStates: Record<string, SplendorPlayerState>;
  turnIndex: number;
  finalRoundTriggered: boolean;
  done: boolean;
  lastAction: string;
}

export type SplendorMove =
  | { type: 'take_gems'; gems: Partial<Record<GemColor, number>>; returnGems?: Partial<Record<TokenColor, number>> }
  | { type: 'reserve_open'; tier: 1 | 2 | 3; slot: number; returnGems?: Partial<Record<TokenColor, number>> }
  | { type: 'reserve_deck'; tier: 1 | 2 | 3; returnGems?: Partial<Record<TokenColor, number>> }
  | { type: 'buy_open'; tier: 1 | 2 | 3; slot: number }
  | { type: 'buy_reserved'; cardId: string };

function emptyGems(): Record<GemColor, number> {
  return { emerald: 0, sapphire: 0, ruby: 0, diamond: 0, onyx: 0 };
}

function emptyTokens(): Record<TokenColor, number> {
  return { emerald: 0, sapphire: 0, ruby: 0, diamond: 0, onyx: 0, gold: 0 };
}

function totalTokens(t: Record<TokenColor, number>): number {
  return t.emerald + t.sapphire + t.ruby + t.diamond + t.onyx + t.gold;
}

function makeCost(e: number, s: number, r: number, d: number, o: number): Record<GemColor, number> {
  return { emerald: e, sapphire: s, ruby: r, diamond: d, onyx: o };
}

/**
 * Generates the official 90-card Splendor development deck (40 Tier 1, 30 Tier 2, 20 Tier 3)
 * with balanced costs and prestige across all 5 gem colors.
 */
function buildSplendorCards(): { 1: SplendorCard[]; 2: SplendorCard[]; 3: SplendorCard[] } {
  const t1: SplendorCard[] = [];
  const t2: SplendorCard[] = [];
  const t3: SplendorCard[] = [];

  const rotCost = (base: [number, number, number, number, number], shift: number): Record<GemColor, number> => {
    const arr = [0, 0, 0, 0, 0];
    for (let i = 0; i < 5; i++) arr[(i + shift) % 5] = base[i]!;
    return makeCost(arr[0]!, arr[1]!, arr[2]!, arr[3]!, arr[4]!);
  };

  // Tier 1: 8 patterns x 5 colors = 40 cards (35 zero-pt, 5 one-pt)
  const t1Templates: Array<{ pts: number; base: [number, number, number, number, number] }> = [
    { pts: 0, base: [0, 1, 1, 1, 1] },
    { pts: 0, base: [0, 1, 2, 1, 1] },
    { pts: 0, base: [0, 2, 2, 0, 1] },
    { pts: 0, base: [1, 0, 0, 3, 1] },
    { pts: 0, base: [0, 0, 2, 1, 0] },
    { pts: 0, base: [0, 2, 0, 2, 0] },
    { pts: 0, base: [0, 0, 3, 0, 0] },
    { pts: 1, base: [0, 4, 0, 0, 0] },
  ];
  let seq = 1;
  for (let shift = 0; shift < 5; shift++) {
    const bonus = GEM_COLORS[shift]!;
    for (const tpl of t1Templates) {
      t1.push({ id: `s1-${seq++}`, tier: 1, bonus, points: tpl.pts, cost: rotCost(tpl.base, shift) });
    }
  }

  // Tier 2: 6 patterns x 5 colors = 30 cards (1-3 pts)
  const t2Templates: Array<{ pts: number; base: [number, number, number, number, number] }> = [
    { pts: 1, base: [0, 2, 2, 3, 0] },
    { pts: 1, base: [2, 3, 0, 0, 3] },
    { pts: 2, base: [0, 1, 4, 2, 0] },
    { pts: 2, base: [0, 0, 5, 3, 0] },
    { pts: 2, base: [0, 0, 0, 5, 0] },
    { pts: 3, base: [6, 0, 0, 0, 0] },
  ];
  for (let shift = 0; shift < 5; shift++) {
    const bonus = GEM_COLORS[shift]!;
    for (const tpl of t2Templates) {
      t2.push({ id: `s2-${seq++}`, tier: 2, bonus, points: tpl.pts, cost: rotCost(tpl.base, shift) });
    }
  }

  // Tier 3: 4 patterns x 5 colors = 20 cards (3-5 pts)
  const t3Templates: Array<{ pts: number; base: [number, number, number, number, number] }> = [
    { pts: 3, base: [0, 3, 3, 5, 3] },
    { pts: 4, base: [0, 0, 0, 0, 7] },
    { pts: 4, base: [3, 0, 0, 3, 6] },
    { pts: 5, base: [3, 0, 0, 0, 7] },
  ];
  for (let shift = 0; shift < 5; shift++) {
    const bonus = GEM_COLORS[shift]!;
    for (const tpl of t3Templates) {
      t3.push({ id: `s3-${seq++}`, tier: 3, bonus, points: tpl.pts, cost: rotCost(tpl.base, shift) });
    }
  }

  return { 1: t1, 2: t2, 3: t3 };
}

const NOBLES: SplendorNoble[] = [
  { id: 'n1', name: 'Isabel of Castile', points: 3, req: makeCost(0, 0, 0, 4, 4) },
  { id: 'n2', name: 'Suleiman the Magnificent', points: 3, req: makeCost(4, 4, 0, 0, 0) },
  { id: 'n3', name: 'Catherine de Medici', points: 3, req: makeCost(3, 3, 3, 0, 0) },
  { id: 'n4', name: 'Anne of Brittany', points: 3, req: makeCost(3, 3, 0, 3, 0) },
  { id: 'n5', name: 'Mary Stuart', points: 3, req: makeCost(3, 0, 3, 0, 3) },
  { id: 'n6', name: 'Charles Quint', points: 3, req: makeCost(0, 0, 3, 3, 3) },
  { id: 'n7', name: 'Niccolo Machiavelli', points: 3, req: makeCost(0, 4, 0, 4, 0) },
  { id: 'n8', name: 'Francis I of France', points: 3, req: makeCost(3, 0, 3, 0, 3) },
  { id: 'n9', name: 'Henry VIII', points: 3, req: makeCost(0, 0, 4, 0, 4) },
  { id: 'n10', name: 'Elisabeth of Austria', points: 3, req: makeCost(0, 3, 0, 3, 3) },
];

export function canAffordSplendorCard(ps: SplendorPlayerState, card: SplendorCard): boolean {
  let neededGold = 0;
  for (const c of GEM_COLORS) {
    const due = Math.max(0, card.cost[c] - ps.bonuses[c]);
    if (ps.tokens[c] < due) neededGold += due - ps.tokens[c];
  }
  return neededGold <= ps.tokens.gold;
}

function payForCard(
  ps: SplendorPlayerState,
  bank: Record<TokenColor, number>,
  card: SplendorCard,
): void {
  let goldUsed = 0;
  for (const c of GEM_COLORS) {
    const due = Math.max(0, card.cost[c] - ps.bonuses[c]);
    const payColor = Math.min(ps.tokens[c], due);
    ps.tokens[c] -= payColor;
    bank[c] += payColor;
    goldUsed += due - payColor;
  }
  ps.tokens.gold -= goldUsed;
  bank.gold += goldUsed;
}

function validateAndApplyReturn(
  tokens: Record<TokenColor, number>,
  bank: Record<TokenColor, number>,
  ret?: Partial<Record<TokenColor, number>>,
): string | null {
  const sum = totalTokens(tokens);
  const excess = Math.max(0, sum - 10);
  if (excess === 0) {
    if (ret && Object.values(ret).some((v) => (v ?? 0) > 0)) return 'No token return needed';
    return null;
  }
  let retSum = 0;
  for (const k of [...GEM_COLORS, 'gold'] as TokenColor[]) {
    const n = ret?.[k] ?? 0;
    if (!Number.isInteger(n) || n < 0) return 'Invalid return token count';
    if (n > tokens[k]) return 'Cannot return more tokens than held';
    retSum += n;
  }
  if (retSum !== excess) return `Must return exactly ${excess} token(s) to stay at 10`;
  for (const k of [...GEM_COLORS, 'gold'] as TokenColor[]) {
    const n = ret?.[k] ?? 0;
    tokens[k] -= n;
    bank[k] += n;
  }
  return null;
}

export const splendorGame: Game<SplendorState, SplendorMove, Record<string, never>> = {
  setup(players, _s, rng) {
    const gemCount = players.length === 2 ? 4 : players.length === 3 ? 5 : 7;
    const bank: Record<TokenColor, number> = {
      emerald: gemCount,
      sapphire: gemCount,
      ruby: gemCount,
      diamond: gemCount,
      onyx: gemCount,
      gold: 5,
    };
    const raw = buildSplendorCards();
    const decks = {
      1: rng.shuffle(raw[1]),
      2: rng.shuffle(raw[2]),
      3: rng.shuffle(raw[3]),
    };
    const open = {
      1: [decks[1].pop() ?? null, decks[1].pop() ?? null, decks[1].pop() ?? null, decks[1].pop() ?? null],
      2: [decks[2].pop() ?? null, decks[2].pop() ?? null, decks[2].pop() ?? null, decks[2].pop() ?? null],
      3: [decks[3].pop() ?? null, decks[3].pop() ?? null, decks[3].pop() ?? null, decks[3].pop() ?? null],
    };
    const nobles = rng.shuffle(NOBLES).slice(0, players.length + 1);
    const playerStates: Record<string, SplendorPlayerState> = {};
    for (const p of players) {
      playerStates[p] = {
        tokens: emptyTokens(),
        bonuses: emptyGems(),
        reserved: [],
        purchasedCount: 0,
        nobles: [],
        points: 0,
      };
    }
    return {
      players: [...players],
      bank,
      decks,
      open,
      nobles,
      playerStates,
      turnIndex: 0,
      finalRoundTriggered: false,
      done: false,
      lastAction: 'Match started',
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    const ps = state.playerStates[player]!;

    if (move.type === 'take_gems') {
      const entries = GEM_COLORS.map((c) => [c, move.gems[c] ?? 0] as const).filter(([, n]) => n !== 0);
      if (entries.length === 0) return 'Must take at least 1 gem';
      for (const [c, n] of entries) {
        if (!Number.isInteger(n) || n <= 0) return 'Invalid gem quantity';
        if (state.bank[c] < n) return `Not enough ${c} in bank`;
      }
      if (entries.length === 1 && entries[0]![1] === 2) {
        const [c] = entries[0]!;
        if (state.bank[c] < 4) return `Need at least 4 ${c} in bank to take 2`;
      } else {
        if (entries.some(([, n]) => n !== 1)) return 'Can only take 1 of each when taking multiple colors';
        if (entries.length > 3) return 'Cannot take more than 3 gem colors';
        if (entries.length < 3) {
          const availableColors = GEM_COLORS.filter((c) => state.bank[c] > 0).length;
          if (availableColors > entries.length) return 'Take 3 different colors when available';
        }
      }
      const nextTokens = { ...ps.tokens };
      for (const [c, n] of entries) nextTokens[c] += n;
      return validateAndApplyReturn(nextTokens, { ...state.bank }, move.returnGems);
    }

    if (move.type === 'reserve_open') {
      if (ps.reserved.length >= 3) return 'Max 3 reserved cards';
      if (![1, 2, 3].includes(move.tier) || move.slot < 0 || move.slot > 3) return 'Invalid slot';
      if (!state.open[move.tier][move.slot]) return 'No card in that slot';
      const nextTokens = { ...ps.tokens };
      if (state.bank.gold > 0) nextTokens.gold += 1;
      return validateAndApplyReturn(nextTokens, { ...state.bank }, move.returnGems);
    }

    if (move.type === 'reserve_deck') {
      if (ps.reserved.length >= 3) return 'Max 3 reserved cards';
      if (![1, 2, 3].includes(move.tier)) return 'Invalid tier';
      if (state.decks[move.tier].length === 0) return 'Tier deck is empty';
      const nextTokens = { ...ps.tokens };
      if (state.bank.gold > 0) nextTokens.gold += 1;
      return validateAndApplyReturn(nextTokens, { ...state.bank }, move.returnGems);
    }

    if (move.type === 'buy_open') {
      if (![1, 2, 3].includes(move.tier) || move.slot < 0 || move.slot > 3) return 'Invalid slot';
      const card = state.open[move.tier][move.slot];
      if (!card) return 'No card in slot';
      if (!canAffordSplendorCard(ps, card)) return 'Cannot afford card';
      return null;
    }

    if (move.type === 'buy_reserved') {
      const entry = ps.reserved.find((r) => r.card.id === move.cardId);
      if (!entry) return 'Card not in reserved hand';
      if (!canAffordSplendorCard(ps, entry.card)) return 'Cannot afford reserved card';
      return null;
    }

    return 'Unknown move';
  },

  apply(state, player, move) {
    const bank = { ...state.bank };
    const decks = {
      1: [...state.decks[1]],
      2: [...state.decks[2]],
      3: [...state.decks[3]],
    };
    const open = {
      1: [...state.open[1]],
      2: [...state.open[2]],
      3: [...state.open[3]],
    };
    let nobles = [...state.nobles];
    const playerStates: Record<string, SplendorPlayerState> = {};
    for (const p of state.players) {
      const orig = state.playerStates[p]!;
      playerStates[p] = {
        tokens: { ...orig.tokens },
        bonuses: { ...orig.bonuses },
        reserved: orig.reserved.map((r) => ({ ...r })),
        purchasedCount: orig.purchasedCount,
        nobles: [...orig.nobles],
        points: orig.points,
      };
    }
    const ps = playerStates[player]!;
    let lastAction = '';

    if (move.type === 'take_gems') {
      const takenLabels: string[] = [];
      for (const c of GEM_COLORS) {
        const n = move.gems[c] ?? 0;
        if (n > 0) {
          bank[c] -= n;
          ps.tokens[c] += n;
          takenLabels.push(`${n} ${c}`);
        }
      }
      validateAndApplyReturn(ps.tokens, bank, move.returnGems);
      lastAction = `${player} took ${takenLabels.join(', ')}`;
    } else if (move.type === 'reserve_open') {
      const card = open[move.tier][move.slot]!;
      open[move.tier][move.slot] = decks[move.tier].pop() ?? null;
      ps.reserved.push({ card, blind: false });
      if (bank.gold > 0) {
        bank.gold -= 1;
        ps.tokens.gold += 1;
      }
      validateAndApplyReturn(ps.tokens, bank, move.returnGems);
      lastAction = `${player} reserved a Tier ${move.tier} card`;
    } else if (move.type === 'reserve_deck') {
      const card = decks[move.tier].pop()!;
      ps.reserved.push({ card, blind: true });
      if (bank.gold > 0) {
        bank.gold -= 1;
        ps.tokens.gold += 1;
      }
      validateAndApplyReturn(ps.tokens, bank, move.returnGems);
      lastAction = `${player} reserved from Tier ${move.tier} deck`;
    } else if (move.type === 'buy_open') {
      const card = open[move.tier][move.slot]!;
      payForCard(ps, bank, card);
      ps.bonuses[card.bonus] += 1;
      ps.purchasedCount += 1;
      ps.points += card.points;
      open[move.tier][move.slot] = decks[move.tier].pop() ?? null;
      lastAction = `${player} bought a Tier ${move.tier} ${card.bonus} card (+${card.points} VP)`;
    } else if (move.type === 'buy_reserved') {
      const idx = ps.reserved.findIndex((r) => r.card.id === move.cardId);
      const entry = ps.reserved.splice(idx, 1)[0]!;
      payForCard(ps, bank, entry.card);
      ps.bonuses[entry.card.bonus] += 1;
      ps.purchasedCount += 1;
      ps.points += entry.card.points;
      lastAction = `${player} bought reserved ${entry.card.bonus} card (+${entry.card.points} VP)`;
    }

    // Check Noble visit (at most 1 per turn)
    const eligibleIdx = nobles.findIndex((n) => GEM_COLORS.every((c) => ps.bonuses[c] >= n.req[c]));
    if (eligibleIdx >= 0) {
      const visited = nobles.splice(eligibleIdx, 1)[0]!;
      ps.nobles.push(visited);
      ps.points += visited.points;
      lastAction += ` · Noble ${visited.name} visited (+3 VP)!`;
    }

    const finalRoundTriggered = state.finalRoundTriggered || ps.points >= 15;
    const nextTurn = (state.turnIndex + 1) % state.players.length;
    const done = finalRoundTriggered && nextTurn === 0;

    return {
      ...state,
      bank,
      decks,
      open,
      nobles,
      playerStates,
      turnIndex: nextTurn,
      finalRoundTriggered,
      done,
      lastAction,
    };
  },

  view(state, viewer) {
    const maskedPlayers: Record<string, unknown> = {};
    for (const p of state.players) {
      const ps = state.playerStates[p]!;
      maskedPlayers[p] = {
        tokens: ps.tokens,
        bonuses: ps.bonuses,
        purchasedCount: ps.purchasedCount,
        nobles: ps.nobles,
        points: ps.points,
        reserved: ps.reserved.map((r) =>
          r.blind && p !== viewer ? { hidden: true, tier: r.card.tier } : { card: r.card, blind: r.blind },
        ),
      };
    }
    return {
      players: state.players,
      currentPlayer: state.players[state.turnIndex]!,
      bank: state.bank,
      deckCounts: { 1: state.decks[1].length, 2: state.decks[2].length, 3: state.decks[3].length },
      open: state.open,
      nobles: state.nobles,
      playerStates: maskedPlayers,
      finalRoundTriggered: state.finalRoundTriggered,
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
      const ps = state.playerStates[p]!;
      scores[p] = ps.points;
      // Tie-breaker: fewest purchased development cards
      const composite = ps.points * 1000 - ps.purchasedCount;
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
    const ps = state.playerStates[player]!;
    // Try buying affordable open card
    for (const tier of [3, 2, 1] as const) {
      for (let slot = 0; slot < 4; slot++) {
        const c = state.open[tier][slot];
        if (c && canAffordSplendorCard(ps, c)) {
          return this.apply(state, player, { type: 'buy_open', tier, slot }, rng);
        }
      }
    }
    // Else take up to 3 distinct colors and auto-trim excess
    const avail = GEM_COLORS.filter((c) => state.bank[c] > 0).slice(0, 3);
    if (avail.length > 0) {
      const gems: Partial<Record<GemColor, number>> = {};
      const nextTokens = { ...ps.tokens };
      for (const c of avail) {
        gems[c] = 1;
        nextTokens[c] += 1;
      }
      const excess = Math.max(0, totalTokens(nextTokens) - 10);
      const returnGems: Partial<Record<TokenColor, number>> = {};
      let rem = excess;
      for (const k of [...GEM_COLORS, 'gold'] as TokenColor[]) {
        if (rem <= 0) break;
        const drop = Math.min(rem, nextTokens[k]);
        if (drop > 0) {
          returnGems[k] = drop;
          rem -= drop;
        }
      }
      return this.apply(state, player, { type: 'take_gems', gems, returnGems }, rng);
    }
    return { ...state, turnIndex: (state.turnIndex + 1) % state.players.length, lastAction: `${player} timed out` };
  },
};

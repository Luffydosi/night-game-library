import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const TRAIN_COLORS = ['pink', 'white', 'blue', 'yellow', 'orange', 'black', 'red', 'green'] as const;
export type TrainCardColor = (typeof TRAIN_COLORS)[number] | 'locomotive';

export interface RailRoute {
  id: string;
  cityA: string;
  cityB: string;
  length: 1 | 2 | 3 | 4 | 5 | 6;
  color: (typeof TRAIN_COLORS)[number] | 'grey';
  doubleGroup?: string;
}

export interface DestinationTicket {
  id: string;
  cityA: string;
  cityB: string;
  points: number;
}

export const RAIL_CITIES: Record<string, { x: number; y: number }> = {
  Vancouver: { x: 45, y: 28 },
  Seattle: { x: 42, y: 58 },
  Portland: { x: 32, y: 88 },
  SanFrancisco: { x: 26, y: 152 },
  LosAngeles: { x: 54, y: 196 },
  Calgary: { x: 96, y: 26 },
  SaltLake: { x: 102, y: 128 },
  LasVegas: { x: 84, y: 174 },
  Phoenix: { x: 108, y: 204 },
  Helena: { x: 148, y: 66 },
  Denver: { x: 158, y: 138 },
  SantaFe: { x: 154, y: 186 },
  Winnipeg: { x: 196, y: 32 },
  Duluth: { x: 236, y: 68 },
  Omaha: { x: 224, y: 118 },
  KansasCity: { x: 234, y: 148 },
  Dallas: { x: 228, y: 198 },
  Houston: { x: 248, y: 220 },
  Chicago: { x: 280, y: 108 },
  StLouis: { x: 274, y: 148 },
  NewOrleans: { x: 286, y: 214 },
  Toronto: { x: 322, y: 74 },
  Atlanta: { x: 324, y: 174 },
  Miami: { x: 364, y: 226 },
  Montreal: { x: 356, y: 42 },
  NewYork: { x: 368, y: 98 },
  Washington: { x: 360, y: 132 },
};

export const RAIL_ROUTES: RailRoute[] = [
  { id: 'r1', cityA: 'Vancouver', cityB: 'Seattle', length: 1, color: 'grey' },
  { id: 'r2', cityA: 'Vancouver', cityB: 'Calgary', length: 3, color: 'grey' },
  { id: 'r3', cityA: 'Seattle', cityB: 'Portland', length: 1, color: 'grey' },
  { id: 'r4', cityA: 'Seattle', cityB: 'Helena', length: 6, color: 'yellow' },
  { id: 'r5', cityA: 'Portland', cityB: 'SanFrancisco', length: 5, color: 'green' },
  { id: 'r6', cityA: 'Portland', cityB: 'SaltLake', length: 6, color: 'blue' },
  { id: 'r7', cityA: 'SanFrancisco', cityB: 'LosAngeles', length: 3, color: 'pink' },
  { id: 'r8', cityA: 'SanFrancisco', cityB: 'SaltLake', length: 5, color: 'orange' },
  { id: 'r9', cityA: 'LosAngeles', cityB: 'LasVegas', length: 2, color: 'grey' },
  { id: 'r10', cityA: 'LosAngeles', cityB: 'Phoenix', length: 3, color: 'grey' },
  { id: 'r11', cityA: 'LasVegas', cityB: 'SaltLake', length: 3, color: 'orange' },
  { id: 'r12', cityA: 'Phoenix', cityB: 'SantaFe', length: 3, color: 'grey' },
  { id: 'r13', cityA: 'Calgary', cityB: 'Winnipeg', length: 6, color: 'white' },
  { id: 'r14', cityA: 'Calgary', cityB: 'Helena', length: 4, color: 'grey' },
  { id: 'r15', cityA: 'Helena', cityB: 'SaltLake', length: 3, color: 'pink' },
  { id: 'r16', cityA: 'Helena', cityB: 'Denver', length: 4, color: 'green' },
  { id: 'r17', cityA: 'SaltLake', cityB: 'Denver', length: 3, color: 'red' },
  { id: 'r18', cityA: 'Denver', cityB: 'SantaFe', length: 2, color: 'grey' },
  { id: 'r19', cityA: 'Denver', cityB: 'Omaha', length: 4, color: 'pink' },
  { id: 'r20', cityA: 'Denver', cityB: 'KansasCity', length: 4, color: 'black' },
  { id: 'r21', cityA: 'Winnipeg', cityB: 'Duluth', length: 4, color: 'black' },
  { id: 'r22', cityA: 'Duluth', cityB: 'Omaha', length: 2, color: 'grey' },
  { id: 'r23', cityA: 'Duluth', cityB: 'Chicago', length: 3, color: 'red' },
  { id: 'r24', cityA: 'Duluth', cityB: 'Toronto', length: 6, color: 'pink' },
  { id: 'r25', cityA: 'Omaha', cityB: 'KansasCity', length: 1, color: 'grey' },
  { id: 'r26', cityA: 'Omaha', cityB: 'Chicago', length: 4, color: 'blue' },
  { id: 'r27', cityA: 'KansasCity', cityB: 'StLouis', length: 2, color: 'blue' },
  { id: 'r28', cityA: 'KansasCity', cityB: 'Dallas', length: 3, color: 'grey' },
  { id: 'r29', cityA: 'SantaFe', cityB: 'Dallas', length: 4, color: 'grey' },
  { id: 'r30', cityA: 'Dallas', cityB: 'Houston', length: 1, color: 'grey' },
  { id: 'r31', cityA: 'Houston', cityB: 'NewOrleans', length: 2, color: 'grey' },
  { id: 'r32', cityA: 'Chicago', cityB: 'StLouis', length: 2, color: 'green' },
  { id: 'r33', cityA: 'Chicago', cityB: 'Toronto', length: 4, color: 'white' },
  { id: 'r34', cityA: 'StLouis', cityB: 'Atlanta', length: 3, color: 'grey' },
  { id: 'r35', cityA: 'NewOrleans', cityB: 'Atlanta', length: 4, color: 'yellow' },
  { id: 'r36', cityA: 'NewOrleans', cityB: 'Miami', length: 6, color: 'red' },
  { id: 'r37', cityA: 'Toronto', cityB: 'Montreal', length: 3, color: 'grey' },
  { id: 'r38', cityA: 'Montreal', cityB: 'NewYork', length: 3, color: 'blue' },
  { id: 'r39', cityA: 'NewYork', cityB: 'Washington', length: 2, color: 'orange', doubleGroup: 'ny-dc' },
  { id: 'r40', cityA: 'NewYork', cityB: 'Washington', length: 2, color: 'black', doubleGroup: 'ny-dc' },
  { id: 'r41', cityA: 'Atlanta', cityB: 'Washington', length: 4, color: 'grey' },
  { id: 'r42', cityA: 'Atlanta', cityB: 'Miami', length: 5, color: 'blue' },
];

export const DEST_TICKETS: DestinationTicket[] = [
  { id: 't1', cityA: 'Vancouver', cityB: 'SantaFe', points: 13 },
  { id: 't2', cityA: 'Seattle', cityB: 'NewYork', points: 22 },
  { id: 't3', cityA: 'LosAngeles', cityB: 'Miami', points: 20 },
  { id: 't4', cityA: 'LosAngeles', cityB: 'Chicago', points: 16 },
  { id: 't5', cityA: 'SanFrancisco', cityB: 'Atlanta', points: 17 },
  { id: 't6', cityA: 'Calgary', cityB: 'Phoenix', points: 13 },
  { id: 't7', cityA: 'Denver', cityB: 'NewYork', points: 14 },
  { id: 't8', cityA: 'Helena', cityB: 'LosAngeles', points: 8 },
  { id: 't9', cityA: 'Winnipeg', cityB: 'Houston', points: 12 },
  { id: 't10', cityA: 'Duluth', cityB: 'Houston', points: 8 },
  { id: 't11', cityA: 'Chicago', cityB: 'NewOrleans', points: 7 },
  { id: 't12', cityA: 'Chicago', cityB: 'SantaFe', points: 9 },
  { id: 't13', cityA: 'KansasCity', cityB: 'Houston', points: 5 },
  { id: 't14', cityA: 'Dallas', cityB: 'NewYork', points: 11 },
  { id: 't15', cityA: 'Toronto', cityB: 'Miami', points: 10 },
  { id: 't16', cityA: 'Montreal', cityB: 'Atlanta', points: 9 },
  { id: 't17', cityA: 'Montreal', cityB: 'NewOrleans', points: 13 },
  { id: 't18', cityA: 'NewYork', cityB: 'Atlanta', points: 6 },
  { id: 't19', cityA: 'Portland', cityB: 'Phoenix', points: 11 },
  { id: 't20', cityA: 'Vancouver', cityB: 'Montreal', points: 20 },
  { id: 't21', cityA: 'Seattle', cityB: 'LosAngeles', points: 9 },
  { id: 't22', cityA: 'Denver', cityB: 'Miami', points: 15 },
];

const ROUTE_POINTS: Record<number, number> = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15 };

export interface TicketToRideState {
  players: string[];
  trainDeck: TrainCardColor[];
  trainDiscard: TrainCardColor[];
  faceUp: (TrainCardColor | null)[];
  ticketDeck: DestinationTicket[];
  hands: Record<string, TrainCardColor[]>;
  tickets: Record<string, DestinationTicket[]>;
  pendingTickets: Record<string, DestinationTicket[]>;
  trainsLeft: Record<string, number>;
  claimedRoutes: Record<string, string>; // routeId -> playerId
  routePoints: Record<string, number>;
  drawsRemaining: number; // 0 when start of turn, 1 after taking 1 non-loco card
  consecutivePasses: number;
  turnIndex: number;
  finalTurnsLeft: number | null;
  phase: 'initial_tickets' | 'play';
  done: boolean;
  lastAction: string;
}

export type TicketToRideMove =
  | { type: 'keep_tickets'; keepIds: string[] }
  | { type: 'draw_train'; source: 'deck' | number }
  | { type: 'claim_route'; routeId: string; payColor?: (typeof TRAIN_COLORS)[number] }
  | { type: 'draw_tickets' }
  | { type: 'pass' };

function buildTrainDeck(rng: Rng): TrainCardColor[] {
  const deck: TrainCardColor[] = [];
  for (const c of TRAIN_COLORS) {
    for (let i = 0; i < 12; i++) deck.push(c);
  }
  for (let i = 0; i < 14; i++) deck.push('locomotive');
  return rng.shuffle(deck);
}

function drawTrainCard(deck: TrainCardColor[], discard: TrainCardColor[], rng: Rng): TrainCardColor | null {
  if (deck.length === 0 && discard.length > 0) {
    deck.push(...rng.shuffle(discard));
    discard.length = 0;
  }
  return deck.pop() ?? null;
}

function replenishFaceUp(
  faceUp: (TrainCardColor | null)[],
  deck: TrainCardColor[],
  discard: TrainCardColor[],
  rng: Rng,
): void {
  for (let i = 0; i < 5; i++) {
    if (faceUp[i] === null) faceUp[i] = drawTrainCard(deck, discard, rng);
  }
  // Official rule: if 3+ face-up Locomotives, wipe and re-deal (cap retries to avoid infinite loop when mostly locos)
  for (let tries = 0; tries < 3; tries++) {
    const locoCount = faceUp.filter((c) => c === 'locomotive').length;
    if (locoCount < 3) break;
    const totalAvail = deck.length + discard.length + faceUp.filter((c) => c !== null && c !== 'locomotive').length;
    if (totalAvail < 3) break;
    for (let i = 0; i < 5; i++) {
      if (faceUp[i]) discard.push(faceUp[i]!);
      faceUp[i] = null;
    }
    for (let i = 0; i < 5; i++) {
      faceUp[i] = drawTrainCard(deck, discard, rng);
    }
  }
}

export function isTicketConnected(
  player: string,
  claimedRoutes: Record<string, string>,
  cityA: string,
  cityB: string,
): boolean {
  const adj = new Map<string, string[]>();
  for (const r of RAIL_ROUTES) {
    if (claimedRoutes[r.id] !== player) continue;
    const aList = adj.get(r.cityA) ?? [];
    aList.push(r.cityB);
    adj.set(r.cityA, aList);
    const bList = adj.get(r.cityB) ?? [];
    bList.push(r.cityA);
    adj.set(r.cityB, bList);
  }
  const visited = new Set<string>([cityA]);
  const queue = [cityA];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr === cityB) return true;
    for (const next of adj.get(curr) ?? []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

function longestPathForPlayer(player: string, claimedRoutes: Record<string, string>): number {
  const owned = RAIL_ROUTES.filter((r) => claimedRoutes[r.id] === player);
  if (owned.length === 0) return 0;
  let best = 0;
  const used = new Set<string>();
  const dfs = (city: string, len: number) => {
    if (len > best) best = len;
    for (const r of owned) {
      if (used.has(r.id)) continue;
      if (r.cityA === city || r.cityB === city) {
        used.add(r.id);
        dfs(r.cityA === city ? r.cityB : r.cityA, len + r.length);
        used.delete(r.id);
      }
    }
  };
  for (const r of owned) {
    dfs(r.cityA, 0);
    dfs(r.cityB, 0);
  }
  return best;
}

function canPayRoute(
  hand: TrainCardColor[],
  route: RailRoute,
  payColor?: (typeof TRAIN_COLORS)[number],
): (typeof TRAIN_COLORS)[number] | null {
  const locos = hand.filter((c) => c === 'locomotive').length;
  if (route.color !== 'grey') {
    const matching = hand.filter((c) => c === route.color).length;
    return matching + locos >= route.length ? route.color : null;
  }
  if (payColor) {
    const matching = hand.filter((c) => c === payColor).length;
    return matching + locos >= route.length ? payColor : null;
  }
  for (const c of TRAIN_COLORS) {
    const matching = hand.filter((x) => x === c).length;
    if (matching + locos >= route.length) return c;
  }
  return null;
}

function advanceTurn(state: TicketToRideState, next: Partial<TicketToRideState>): TicketToRideState {
  const merged = { ...state, ...next };
  let finalTurnsLeft = merged.finalTurnsLeft;
  const activePlayer = merged.players[merged.turnIndex]!;
  if (finalTurnsLeft === null && merged.trainsLeft[activePlayer]! <= 2) {
    finalTurnsLeft = merged.players.length;
  } else if (finalTurnsLeft !== null) {
    finalTurnsLeft -= 1;
  }
  if (finalTurnsLeft !== null && finalTurnsLeft <= 0) {
    return { ...merged, finalTurnsLeft: 0, drawsRemaining: 0, done: true };
  }
  return {
    ...merged,
    finalTurnsLeft,
    drawsRemaining: 0,
    turnIndex: (merged.turnIndex + 1) % merged.players.length,
  };
}

export const ticketToRideGame: Game<TicketToRideState, TicketToRideMove, Record<string, never>> = {
  setup(players, _s, rng) {
    const trainDeck = buildTrainDeck(rng);
    const trainDiscard: TrainCardColor[] = [];
    const faceUp: (TrainCardColor | null)[] = [null, null, null, null, null];
    const ticketDeck = rng.shuffle(DEST_TICKETS);

    const hands: Record<string, TrainCardColor[]> = {};
    const tickets: Record<string, DestinationTicket[]> = {};
    const pendingTickets: Record<string, DestinationTicket[]> = {};
    const trainsLeft: Record<string, number> = {};
    const routePoints: Record<string, number> = {};

    for (const p of players) {
      hands[p] = [trainDeck.pop()!, trainDeck.pop()!, trainDeck.pop()!, trainDeck.pop()!];
      tickets[p] = [];
      pendingTickets[p] = [ticketDeck.pop()!, ticketDeck.pop()!, ticketDeck.pop()!];
      trainsLeft[p] = 45;
      routePoints[p] = 0;
    }

    replenishFaceUp(faceUp, trainDeck, trainDiscard, rng);

    return {
      players: [...players],
      trainDeck,
      trainDiscard,
      faceUp,
      ticketDeck,
      hands,
      tickets,
      pendingTickets,
      trainsLeft,
      claimedRoutes: {},
      routePoints,
      drawsRemaining: 0,
      consecutivePasses: 0,
      turnIndex: 0,
      finalTurnsLeft: null,
      phase: 'initial_tickets',
      done: false,
      lastAction: 'Choose at least 2 initial Destination Tickets',
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is over';

    if (state.phase === 'initial_tickets') {
      if (move.type !== 'keep_tickets') return 'Must select initial Destination Tickets first';
      const pending = state.pendingTickets[player] ?? [];
      if (pending.length === 0) return 'Already selected initial tickets';
      if (move.keepIds.length < 2) return 'Must keep at least 2 initial tickets';
      if (!move.keepIds.every((id) => pending.some((t) => t.id === id))) return 'Invalid ticket selection';
      return null;
    }

    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    const pending = state.pendingTickets[player] ?? [];
    if (pending.length > 0) {
      if (move.type !== 'keep_tickets') return 'Must choose drawn Destination Tickets';
      if (move.keepIds.length < 1) return 'Must keep at least 1 Destination Ticket';
      if (!move.keepIds.every((id) => pending.some((t) => t.id === id))) return 'Invalid ticket selection';
      return null;
    }

    if (move.type === 'draw_train') {
      if (move.source === 'deck') {
        if (state.trainDeck.length === 0 && state.trainDiscard.length === 0) return 'Train deck is empty';
        return null;
      }
      if (![0, 1, 2, 3, 4].includes(move.source)) return 'Invalid face-up slot';
      const card = state.faceUp[move.source];
      if (!card) return 'No card in slot';
      if (state.drawsRemaining === 1 && card === 'locomotive') return 'Cannot take face-up Locomotive as 2nd draw';
      return null;
    }

    if (state.drawsRemaining > 0) return 'Finish drawing your 2nd Train Card';

    if (move.type === 'claim_route') {
      const route = RAIL_ROUTES.find((r) => r.id === move.routeId);
      if (!route) return 'Unknown route';
      if (state.claimedRoutes[route.id]) return 'Route already claimed';
      if (route.doubleGroup) {
        const siblingClaimed = RAIL_ROUTES.some(
          (r) => r.id !== route.id && r.doubleGroup === route.doubleGroup && state.claimedRoutes[r.id],
        );
        if (siblingClaimed && state.players.length <= 3) {
          return 'Double route locked in 2-3 player game';
        }
        const siblingMine = RAIL_ROUTES.some(
          (r) => r.id !== route.id && r.doubleGroup === route.doubleGroup && state.claimedRoutes[r.id] === player,
        );
        if (siblingMine) return 'Cannot claim both tracks of a double route';
      }
      if (state.trainsLeft[player]! < route.length) return 'Not enough trains remaining';
      if (!canPayRoute(state.hands[player]!, route, move.payColor)) return 'Cannot pay route cost';
      return null;
    }

    if (move.type === 'draw_tickets') {
      if (state.ticketDeck.length === 0) return 'No Destination Tickets left';
      return null;
    }

    if (move.type === 'pass') {
      const canDrawTrain =
        state.trainDeck.length > 0 ||
        state.trainDiscard.length > 0 ||
        state.faceUp.some((c) => c !== null);
      if (canDrawTrain || state.ticketDeck.length > 0) return 'Pass allowed only when decks are empty';
      return null;
    }

    return 'Unknown move';
  },

  apply(state, player, move, rng) {
    const trainDeck = [...state.trainDeck];
    const trainDiscard = [...state.trainDiscard];
    const faceUp = [...state.faceUp];
    const ticketDeck = [...state.ticketDeck];
    const hands: Record<string, TrainCardColor[]> = {};
    const tickets: Record<string, DestinationTicket[]> = {};
    const pendingTickets: Record<string, DestinationTicket[]> = {};
    for (const p of state.players) {
      hands[p] = [...state.hands[p]!];
      tickets[p] = [...state.tickets[p]!];
      pendingTickets[p] = [...state.pendingTickets[p]!];
    }

    if (move.type === 'keep_tickets') {
      const pend = pendingTickets[player]!;
      const kept = pend.filter((t) => move.keepIds.includes(t.id));
      const dropped = pend.filter((t) => !move.keepIds.includes(t.id));
      tickets[player]!.push(...kept);
      pendingTickets[player] = [];
      ticketDeck.unshift(...dropped);

      if (state.phase === 'initial_tickets') {
        const allReady = state.players.every((p) => pendingTickets[p]!.length === 0);
        return {
          ...state,
          ticketDeck,
          tickets,
          pendingTickets,
          phase: allReady ? 'play' : 'initial_tickets',
          lastAction: `${player} kept ${kept.length} ticket(s)`,
        };
      }

      return advanceTurn(
        { ...state, ticketDeck, tickets, pendingTickets, consecutivePasses: 0 },
        { lastAction: `${player} kept ${kept.length} Destination Ticket(s)` },
      );
    }

    if (move.type === 'draw_train') {
      let drawn: TrainCardColor | null = null;
      let tookFaceUpLoco = false;
      if (move.source === 'deck') {
        drawn = drawTrainCard(trainDeck, trainDiscard, rng);
      } else {
        drawn = faceUp[move.source]!;
        faceUp[move.source] = null;
        if (drawn === 'locomotive') tookFaceUpLoco = true;
        replenishFaceUp(faceUp, trainDeck, trainDiscard, rng);
      }
      if (drawn) hands[player]!.push(drawn);

      if (tookFaceUpLoco || state.drawsRemaining === 1 || (trainDeck.length === 0 && trainDiscard.length === 0 && faceUp.every((c) => c === null || c === 'locomotive'))) {
        return advanceTurn(
          { ...state, trainDeck, trainDiscard, faceUp, hands, consecutivePasses: 0 },
          { lastAction: `${player} drew Train Card(s)` },
        );
      }
      return {
        ...state,
        trainDeck,
        trainDiscard,
        faceUp,
        hands,
        drawsRemaining: 1,
        consecutivePasses: 0,
        lastAction: `${player} drew 1st Train Card`,
      };
    }

    if (move.type === 'draw_tickets') {
      const drawn: DestinationTicket[] = [];
      for (let i = 0; i < 3 && ticketDeck.length > 0; i++) drawn.push(ticketDeck.pop()!);
      pendingTickets[player] = drawn;
      return {
        ...state,
        ticketDeck,
        pendingTickets,
        lastAction: `${player} drew ${drawn.length} Destination Tickets`,
      };
    }

    if (move.type === 'pass') {
      const nextPasses = state.consecutivePasses + 1;
      if (nextPasses >= state.players.length) {
        return { ...state, consecutivePasses: nextPasses, drawsRemaining: 0, done: true, lastAction: 'All players passed — match complete' };
      }
      return advanceTurn({ ...state, consecutivePasses: nextPasses }, { lastAction: `${player} passed (decks empty)` });
    }

    // claim_route
    const route = RAIL_ROUTES.find((r) => r.id === move.routeId)!;
    const payCol = canPayRoute(hands[player]!, route, move.payColor)!;
    let remainingToPay = route.length;
    const nextHand: TrainCardColor[] = [];
    for (const c of hands[player]!) {
      if (c === payCol && remainingToPay > 0) {
        remainingToPay--;
        trainDiscard.push(c);
      } else {
        nextHand.push(c);
      }
    }
    const finalHand: TrainCardColor[] = [];
    for (const c of nextHand) {
      if (c === 'locomotive' && remainingToPay > 0) {
        remainingToPay--;
        trainDiscard.push(c);
      } else {
        finalHand.push(c);
      }
    }
    hands[player] = finalHand;

    const claimedRoutes = { ...state.claimedRoutes, [route.id]: player };
    const trainsLeft = { ...state.trainsLeft, [player]: state.trainsLeft[player]! - route.length };
    const routePoints = {
      ...state.routePoints,
      [player]: state.routePoints[player]! + (ROUTE_POINTS[route.length] ?? route.length),
    };

    return advanceTurn(
      { ...state, trainDeck, trainDiscard, hands, claimedRoutes, trainsLeft, routePoints, consecutivePasses: 0 },
      { lastAction: `${player} claimed ${route.cityA}–${route.cityB} (+${ROUTE_POINTS[route.length]} pts)` },
    );
  },

  view(state, viewer) {
    const handCounts: Record<string, number> = {};
    const ticketCounts: Record<string, number> = {};
    for (const p of state.players) {
      handCounts[p] = state.hands[p]?.length ?? 0;
      ticketCounts[p] = state.tickets[p]?.length ?? 0;
    }
    return {
      players: state.players,
      currentPlayer: state.players[state.turnIndex]!,
      phase: state.phase,
      drawsRemaining: state.drawsRemaining,
      faceUp: state.faceUp,
      deckCount: state.trainDeck.length + state.trainDiscard.length,
      canDrawDeck: state.trainDeck.length > 0 || state.trainDiscard.length > 0,
      ticketDeckCount: state.ticketDeck.length,
      myHand: state.hands[viewer] ?? [],
      myTickets: state.tickets[viewer] ?? [],
      myPendingTickets: state.pendingTickets[viewer] ?? [],
      pendingTicketPlayers: state.players.filter((p) => (state.pendingTickets[p]?.length ?? 0) > 0),
      handCounts,
      ticketCounts,
      trainsLeft: state.trainsLeft,
      claimedRoutes: state.claimedRoutes,
      routePoints: state.routePoints,
      finalTurnsLeft: state.finalTurnsLeft,
      done: state.done,
      lastAction: state.lastAction,
    };
  },

  result(state) {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    let maxPath = 0;
    const paths: Record<string, number> = {};
    for (const p of state.players) {
      const lp = longestPathForPlayer(p, state.claimedRoutes);
      paths[p] = lp;
      if (lp > maxPath) maxPath = lp;
    }
    for (const p of state.players) {
      let s = state.routePoints[p]!;
      for (const t of state.tickets[p]!) {
        s += isTicketConnected(p, state.claimedRoutes, t.cityA, t.cityB) ? t.points : -t.points;
      }
      if (maxPath > 0 && paths[p] === maxPath) s += 10;
      scores[p] = s;
    }
    return buildScoreResult(state.players, scores);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'initial_tickets') {
      const waiting = state.players.find((p) => state.pendingTickets[p]!.length > 0);
      if (!waiting) return state;
      const pend = state.pendingTickets[waiting]!;
      return this.apply(state, waiting, { type: 'keep_tickets', keepIds: pend.slice(0, 2).map((t) => t.id) }, rng);
    }
    const player = state.players[state.turnIndex]!;
    if (state.pendingTickets[player]!.length > 0) {
      return this.apply(state, player, { type: 'keep_tickets', keepIds: [state.pendingTickets[player]![0]!.id] }, rng);
    }
    if (state.drawsRemaining === 0) {
      for (const r of RAIL_ROUTES) {
        if (this.validate(state, player, { type: 'claim_route', routeId: r.id }) === null) {
          return this.apply(state, player, { type: 'claim_route', routeId: r.id }, rng);
        }
      }
    }
    if (this.validate(state, player, { type: 'draw_train', source: 'deck' }) === null) {
      return this.apply(state, player, { type: 'draw_train', source: 'deck' }, rng);
    }
    const slot = state.faceUp.findIndex((c, i) => c !== null && this.validate(state, player, { type: 'draw_train', source: i }) === null);
    if (slot >= 0) {
      return this.apply(state, player, { type: 'draw_train', source: slot }, rng);
    }
    return advanceTurn(state, { lastAction: `${player} timed out` });
  },
};

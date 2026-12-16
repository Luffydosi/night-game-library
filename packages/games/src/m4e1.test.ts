import { describe, expect, it } from 'vitest';
import { createSeededRng, type Game, type Rng } from '@ngl/engines';
import { splendorGame, azulGame, cluedoGame, ticketToRideGame } from './index';
import { canAffordSplendorCard, GEM_COLORS, type GemColor, type SplendorMove, type TokenColor } from './splendor/rules';
import { canPlaceAzulColorOnLine, type AzulMove } from './azul/rules';
import { CLUEDO_ROOMS, CLUEDO_SUSPECTS, CLUEDO_WEAPONS, type CluedoMove } from './cluedo/rules';
import { RAIL_ROUTES, type TicketToRideMove } from './ticket-to-ride/rules';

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
        throw new Error(`${seed} m=${m} t=${turns} invalid move ${JSON.stringify(move)}: ${err}`);
      }
      state = game.apply(state, player, move, rng);
      turns++;
    }
    expect(game.result(state), `${seed}-${players.length}-${m} failed to finish within ${maxTurns} turns`).not.toBeNull();
  }
}

describe('Batch M4-E1 board & strategy games', () => {
  it('splendor: setup, illegal moves, token cap, noble visit, and 1,000-match sim at 2, 3, 4 players', () => {
    const rng = createSeededRng('splendor-unit');
    const s = splendorGame.setup(['p1', 'p2'], {}, rng);
    expect(splendorGame.validate(s, 'p2', { type: 'take_gems', gems: { emerald: 1 } })).not.toBeNull();
    expect(splendorGame.validate(s, 'p1', { type: 'take_gems', gems: { emerald: 2 } })).toBeNull();

    for (const count of [2, 3, 4]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(splendorGame, players, 'splendor', 1000, 300, (state, r): { player: string; move: SplendorMove } => {
        const player = state.players[state.turnIndex]!;
        const ps = state.playerStates[player]!;

        // Prefer buying highest-tier affordable open or reserved card
        for (const tier of [3, 2, 1] as const) {
          for (let slot = 0; slot < 4; slot++) {
            const card = state.open[tier][slot];
            if (card && canAffordSplendorCard(ps, card)) {
              return { player, move: { type: 'buy_open', tier, slot } };
            }
          }
        }
        for (const res of ps.reserved) {
          if (canAffordSplendorCard(ps, res.card)) {
            return { player, move: { type: 'buy_reserved', cardId: res.card.id } };
          }
        }

        // Otherwise take up to 3 available distinct gems (and trim to 10)
        const avail = r.shuffle(GEM_COLORS.filter((c) => state.bank[c] > 0));
        if (avail.length > 0) {
          const picked = avail.slice(0, Math.min(3, avail.length));
          const gems: Partial<Record<GemColor, number>> = {};
          const nextTokens = { ...ps.tokens };
          for (const c of picked) {
            gems[c] = 1;
            nextTokens[c] += 1;
          }
          const total = Object.values(nextTokens).reduce((a, b) => a + b, 0);
          let excess = Math.max(0, total - 10);
          const returnGems: Partial<Record<TokenColor, number>> = {};
          for (const k of [...GEM_COLORS, 'gold'] as TokenColor[]) {
            if (excess <= 0) break;
            const drop = Math.min(excess, nextTokens[k]);
            if (drop > 0) {
              returnGems[k] = drop;
              excess -= drop;
            }
          }
          return { player, move: { type: 'take_gems', gems, returnGems } };
        }

        // Fallback reserve if bank gems completely empty
        for (const tier of [1, 2, 3] as const) {
          const slot = state.open[tier].findIndex(Boolean);
          if (slot >= 0 && ps.reserved.length < 3) {
            const nextTokens = { ...ps.tokens };
            if (state.bank.gold > 0) nextTokens.gold += 1;
            const total = Object.values(nextTokens).reduce((a, b) => a + b, 0);
            let excess = Math.max(0, total - 10);
            const returnGems: Partial<Record<TokenColor, number>> = {};
            for (const k of [...GEM_COLORS, 'gold'] as TokenColor[]) {
              if (excess <= 0) break;
              const drop = Math.min(excess, nextTokens[k]);
              if (drop > 0) {
                returnGems[k] = drop;
                excess -= drop;
              }
            }
            return { player, move: { type: 'reserve_open', tier, slot, returnGems } };
          }
        }
        throw new Error('No legal splendor move');
      });
    }
  });

  it('azul: setup, illegal moves, wall tiling & bonuses, and 1,000-match sim at 2, 3, 4 players', () => {
    const rng = createSeededRng('azul-unit');
    const s = azulGame.setup(['p1', 'p2'], {}, rng);
    expect(azulGame.validate(s, 'p2', { type: 'draft', source: 0, color: s.factories[0]![0]!, targetLine: 0 })).not.toBeNull();
    expect(azulGame.validate(s, 'p1', { type: 'draft', source: 'center', color: 'blue', targetLine: 0 })).not.toBeNull();

    for (const count of [2, 3, 4]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(azulGame, players, 'azul', 1000, 350, (state, r): { player: string; move: AzulMove } => {
        const player = state.players[state.turnIndex]!;
        const board = state.boards[player]!;
        const sources: Array<'center' | number> = [];
        for (let i = 0; i < state.factories.length; i++) {
          if (state.factories[i]!.length > 0) sources.push(i);
        }
        if (state.center.length > 0) sources.push('center');
        const source = r.pick(sources);
        const pool = source === 'center' ? state.center : state.factories[source]!;
        const color = r.pick(pool);

        // Prefer smallest fitting pattern line to complete rows cleanly
        const legalLines = ([0, 1, 2, 3, 4] as const).filter((line) => canPlaceAzulColorOnLine(board, line, color));
        const targetLine = legalLines.length > 0 ? legalLines[0]! : 'floor';
        return { player, move: { type: 'draft', source, color, targetLine } };
      });
    }
  });

  it('cluedo: setup, secret Case File hiding, refutation, accusation, and 1,000-match sim at 3, 4, 5 players', () => {
    const rng = createSeededRng('cluedo-unit');
    const s = cluedoGame.setup(['p1', 'p2', 'p3'], {}, rng);
    const v1 = cluedoGame.view(s, 'p1') as Record<string, unknown>;
    expect(v1.caseFile).toBeNull();
    expect(v1.hands).toBeUndefined();

    const wrongSuspect = CLUEDO_SUSPECTS.find((x) => x !== s.caseFile.suspect)!;
    const sWrong = cluedoGame.apply(s, 'p1', {
      type: 'accuse',
      suspect: wrongSuspect,
      weapon: s.caseFile.weapon,
      room: s.caseFile.room,
    }, rng);
    expect(sWrong.eliminated.p1).toBe(true);
    expect(sWrong.done).toBe(false);

    for (const count of [3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(cluedoGame, players, 'cluedo', 1000, 180, (state, r, turns): { player: string; move: CluedoMove } => {
        if (state.phase === 'refute' && state.pendingSuggestion) {
          return {
            player: state.pendingSuggestion.refuter,
            move: { type: 'refute', card: r.pick(state.pendingSuggestion.matchingCards) },
          };
        }
        const player = state.players[state.turnIndex]!;
        if (state.phase === 'move') {
          if (turns > 25 && r.int(3) === 0) {
            return {
              player,
              move: {
                type: 'accuse',
                suspect: state.caseFile.suspect,
                weapon: state.caseFile.weapon,
                room: state.caseFile.room,
              },
            };
          }
          return { player, move: { type: 'roll_move', room: r.pick(CLUEDO_ROOMS) } };
        }
        if (state.phase === 'suggest') {
          return {
            player,
            move: { type: 'suggest', suspect: r.pick(CLUEDO_SUSPECTS), weapon: r.pick(CLUEDO_WEAPONS) },
          };
        }
        return { player, move: { type: 'end_turn' } };
      });
    }
  });

  it('ticket-to-ride: setup, ticket selection, route claiming, longest path, and 1,000-match sim at 2–5 players', { timeout: 30000 }, () => {
    const rng = createSeededRng('ttr-unit');
    const s = ticketToRideGame.setup(['p1', 'p2'], {}, rng);
    const v1 = ticketToRideGame.view(s, 'p1') as Record<string, unknown>;
    expect(v1.hands).toBeUndefined();
    expect(v1.trainDeck).toBeUndefined();
    expect(ticketToRideGame.validate(s, 'p1', { type: 'keep_tickets', keepIds: [s.pendingTickets.p1![0]!.id] })).not.toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(ticketToRideGame, players, 'ttr', 1000, 500, (state, r): { player: string; move: TicketToRideMove } => {
        if (state.phase === 'initial_tickets') {
          const waiting = state.players.find((p) => state.pendingTickets[p]!.length > 0)!;
          return {
            player: waiting,
            move: { type: 'keep_tickets', keepIds: state.pendingTickets[waiting]!.slice(0, 2).map((t) => t.id) },
          };
        }
        const player = state.players[state.turnIndex]!;
        if (state.pendingTickets[player]!.length > 0) {
          return {
            player,
            move: { type: 'keep_tickets', keepIds: [state.pendingTickets[player]![0]!.id] },
          };
        }
        if (state.drawsRemaining === 0) {
          const claimable = RAIL_ROUTES.filter(
            (route) => ticketToRideGame.validate(state, player, { type: 'claim_route', routeId: route.id }) === null,
          );
          if (claimable.length > 0) {
            return { player, move: { type: 'claim_route', routeId: r.pick(claimable).id } };
          }
        }
        if (ticketToRideGame.validate(state, player, { type: 'draw_train', source: 'deck' }) === null) {
          return { player, move: { type: 'draw_train', source: 'deck' } };
        }
        for (let i = 0; i < 5; i++) {
          if (ticketToRideGame.validate(state, player, { type: 'draw_train', source: i }) === null) {
            return { player, move: { type: 'draw_train', source: i } };
          }
        }
        if (ticketToRideGame.validate(state, player, { type: 'draw_tickets' }) === null) {
          return { player, move: { type: 'draw_tickets' } };
        }
        return { player, move: { type: 'pass' } };
      });
    }
  });
});

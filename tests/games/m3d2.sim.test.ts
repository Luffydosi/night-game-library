import { describe, expect, it } from 'vitest';
import type { RummyCard } from '../../packages/games/src/rummy/rules';
import {
  heartsGame,
  isLegalHeartsCard,
  rummyGame,
  findWinningRummyGroups,
  teenPattiGame,
  sattePeSattaGame,
  isLegalSatteCard,
  mendicotGame,
  isLegalMendicotCard,
} from '../../packages/games/src/index';
import { run1000RandomMatches } from '../harness/sim.harness';

function rummyKeepScore(card: RummyCard, hand: readonly RummyCard[], wildRank: string): number {
  if (card.isPrintedJoker || card.rank === wildRank) return 100;
  let score = 0;
  for (const other of hand) {
    if (other.id === card.id) continue;
    if (other.suit === card.suit) {
      const d = Math.abs(other.value - card.value);
      if (d === 1) score += 25;
      else if (d === 2) score += 10;
    }
    if (other.rank === card.rank && other.suit !== card.suit) score += 15;
  }
  return score;
}

describe('Batch M3-D2 1,000-match simulations across supported player counts', () => {
  it('simulates hearts across 3-5 players without stuck states', { timeout: 30000 }, () => {
    const res = run1000RandomMatches({
      game: heartsGame,
      minPlayers: 3,
      maxPlayers: 5,
      maxStepsPerMatch: 1500,
      verifyJsonEveryStep: false,
      getSettings: () => ({ targetScore: 100 }),
      pickMove: (s, _players, rng) => {
        if (s.done) return null;
        if (s.phase === 'pass') {
          const waiting = s.players.filter((p) => !(p in s.pendingPasses));
          const p = rng.pick(waiting);
          const hand = rng.shuffle(s.hands[p]!);
          return { player: p, move: { type: 'pass_cards', cardIds: hand.slice(0, 3).map((c) => c.id) } };
        }
        const pid = s.players[s.turnIndex]!;
        const hand = s.hands[pid]!;
        const legal = hand.filter((c) => isLegalHeartsCard(c, hand, s));
        return { player: pid, move: { type: 'play_card', cardId: rng.pick(legal).id } };
      },
    });
    expect(res.totalMatches).toBe(3000);
  });

  it('simulates rummy across 2-5 players without stuck states', { timeout: 45000 }, () => {
    const res = run1000RandomMatches({
      game: rummyGame,
      minPlayers: 2,
      maxPlayers: 5,
      maxStepsPerMatch: 800,
      verifyJsonEveryStep: false,
      getSettings: () => ({}),
      pickMove: (s, _players, rng, step) => {
        if (s.done) return null;
        const pid = s.players[s.turnIndex]!;
        const hand = s.hands[pid]!;
        if (s.phase === 'draw') {
          const top = s.discard[s.discard.length - 1];
          const takeDiscard =
            top &&
            (top.isPrintedJoker ||
              top.rank === s.wildRank ||
              rummyKeepScore(top, hand, s.wildRank) >= 20);
          const canStock = s.stock.length > 0 || s.discard.length > 1;
          return {
            player: pid,
            move: { type: takeDiscard || !canStock ? 'draw_discard' : 'draw_stock' },
          };
        }
        // Discard weakest card while keeping some randomness across bottom 3 weak cards
        const ranked = hand
          .map((c) => ({ c, score: rummyKeepScore(c, hand, s.wildRank) }))
          .sort((a, b) => a.score - b.score);
        // Check if discarding the weakest card yields a winning 13-card hand
        const weakest = ranked[0]!.c;
        if (findWinningRummyGroups(hand.filter((x) => x.id !== weakest.id), s.wildRank)) {
          return { player: pid, move: { type: 'declare', discardId: weakest.id } };
        }
        // On ultra-long tail deals > 450 turns, test wrong-show penalty resolution too
        if (step > 450) {
          return { player: pid, move: { type: 'declare', discardId: weakest.id } };
        }
        const dropPool = ranked.slice(0, Math.min(3, ranked.length));
        return { player: pid, move: { type: 'discard', cardId: rng.pick(dropPool).c.id } };
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates teen-patti across 2-5 players cleanly', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: teenPattiGame,
      minPlayers: 2,
      maxPlayers: 5,
      maxStepsPerMatch: 400,
      verifyJsonEveryStep: false,
      getSettings: () => ({ maxDeals: 6 }),
      pickMove: (s, _players, rng) => {
        if (s.done) return null;
        if (s.phase === 'showdown') {
          return { player: s.players[0]!, move: { type: 'next_deal' } };
        }
        const pid = s.players[s.turnIndex]!;
        const active = s.players.filter((p) => !s.folded[p]);
        const moves: Array<Parameters<typeof teenPattiGame.apply>[2]> = [
          { type: 'bet', raise: false },
          { type: 'bet', raise: true },
          { type: 'pack' },
        ];
        if (!s.seen[pid]) moves.push({ type: 'see_cards' });
        if (active.length === 2) moves.push({ type: 'show' });
        const picked = rng.pick(moves);
        return { player: pid, move: picked };
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates satte-pe-satta across 3-5 players without stuck states', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: sattePeSattaGame,
      minPlayers: 3,
      maxPlayers: 5,
      maxStepsPerMatch: 400,
      verifyJsonEveryStep: false,
      getSettings: () => ({}),
      pickMove: (s, _players, rng) => {
        if (s.done) return null;
        const pid = s.players[s.turnIndex]!;
        const hand = s.hands[pid]!;
        const legal = hand.filter((c) => isLegalSatteCard(c, s.layout));
        return legal.length > 0
          ? { player: pid, move: { type: 'play_card', cardId: rng.pick(legal).id } }
          : { player: pid, move: { type: 'pass_turn' } };
      },
    });
    expect(res.totalMatches).toBe(3000);
  });

  it('simulates mendicot across 1,000 4-player matches cleanly', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: mendicotGame,
      minPlayers: 4,
      maxPlayers: 4,
      maxStepsPerMatch: 200,
      verifyJsonEveryStep: false,
      getSettings: () => ({}),
      pickMove: (s, _players, rng) => {
        if (s.done) return null;
        const pid = s.players[s.turnIndex]!;
        const hand = s.hands[pid]!;
        const legal = hand.filter((c) => isLegalMendicotCard(c, hand, s.ledSuit));
        return { player: pid, move: { type: 'play_card', cardId: rng.pick(legal).id } };
      },
    });
    expect(res.totalMatches).toBe(1000);
  });
});

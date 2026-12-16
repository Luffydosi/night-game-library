import { describe, expect, it } from 'vitest';
import { RANKS, SUITS } from '../../packages/engines/src/index';
import {
  warGame,
  memoryMatchGame,
  crazyEightsGame,
  cheatGame,
  kingsCupGame,
  isPlayableCrazyEight,
} from '../../packages/games/src/index';
import { run1000RandomMatches } from '../harness/sim.harness';

describe('Batch M3-D1 1,000-match simulations across supported player counts', () => {
  it('simulates war across 1,000 2-player matches cleanly', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: warGame,
      minPlayers: 2,
      maxPlayers: 2,
      maxStepsPerMatch: 600,
      verifyJsonEveryStep: false,
      getSettings: () => ({ maxBattles: 180 }),
      pickMove: (s, players, rng) => {
        if (s.done) return null;
        const avail = players.filter((p) => !s.flippedThisStep.includes(p));
        if (avail.length === 0) return null;
        return { player: rng.pick(avail), move: { type: 'flip' } };
      },
    });
    expect(res.totalMatches).toBe(1000);
  });

  it('simulates memory-match across 2-5 players', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: memoryMatchGame,
      minPlayers: 2,
      maxPlayers: 5,
      maxStepsPerMatch: 300,
      verifyJsonEveryStep: false,
      getSettings: () => ({ difficulty: 'easy' }),
      pickMove: (s, _players, rng) => {
        if (s.done) return null;
        const pid = s.players[s.turnIndex]!;
        if (s.phase === 'mismatch') {
          return { player: pid, move: { type: 'ack_mismatch' } };
        }
        const available = s.slots.filter(
          (slot) => slot.matchedBy === null && !s.flippedIndices.includes(slot.index)
        );
        if (s.flippedIndices.length === 1) {
          const first = s.slots[s.flippedIndices[0]!]!;
          const seenMatch = available.find(
            (slot) => slot.pairKey === first.pairKey && s.seenIndices.includes(slot.index)
          );
          if (seenMatch) return { player: pid, move: { type: 'flip', index: seenMatch.index } };
        }
        const byKey = new Map<string, number[]>();
        for (const slot of available) {
          if (s.seenIndices.includes(slot.index)) {
            const arr = byKey.get(slot.pairKey) ?? [];
            arr.push(slot.index);
            byKey.set(slot.pairKey, arr);
            if (arr.length >= 2) {
              return { player: pid, move: { type: 'flip', index: arr[0]! } };
            }
          }
        }
        const unseen = available.filter((slot) => !s.seenIndices.includes(slot.index));
        const pool = unseen.length > 0 ? unseen : available;
        return { player: pid, move: { type: 'flip', index: rng.pick(pool).index } };
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates crazy-eights across 2-5 players without stuck states', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: crazyEightsGame,
      minPlayers: 2,
      maxPlayers: 5,
      maxStepsPerMatch: 2500,
      verifyJsonEveryStep: false,
      getSettings: () => ({ targetScore: 100 }),
      pickMove: (s, _players, rng) => {
        if (s.done) return null;
        const pid = s.players[s.turnIndex]!;
        const top = s.pile.discard[s.pile.discard.length - 1]!;
        const hand = s.hands[pid] ?? [];
        const playable = hand.filter((c) => isPlayableCrazyEight(c, top, s.activeSuit));
        if (playable.length > 0) {
          const card = rng.pick(playable);
          return {
            player: pid,
            move:
              card.rank === '8'
                ? { type: 'play_card', cardId: card.id, chosenSuit: rng.pick(SUITS) }
                : { type: 'play_card', cardId: card.id },
          };
        }
        if (s.pile.stock.length > 0 || s.pile.discard.length > 1) {
          return { player: pid, move: { type: 'draw_card' } };
        }
        return { player: pid, move: { type: 'pass_turn' } };
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates cheat across 2-5 players without stuck states', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: cheatGame,
      minPlayers: 2,
      maxPlayers: 5,
      maxStepsPerMatch: 2000,
      verifyJsonEveryStep: false,
      getSettings: () => ({}),
      pickMove: (s, _players, rng) => {
        if (s.done || s.phase === 'finished') return null;
        if (s.phase === 'challenge_window') {
          const claim = s.lastClaim!;
          const pending = s.players.filter(
            (p) => p !== claim.claimerId && !s.passedChallenge.includes(p)
          );
          if (pending.length === 0) return null;
          const challenger = rng.pick(pending);
          const ownOfRank = (s.hands[challenger] ?? []).filter(
            (c) => c.rank === claim.claimedRank
          ).length;
          if (ownOfRank + claim.count > 4 || rng.int(25) === 0) {
            return { player: challenger, move: { type: 'call_cheat' } };
          }
          return { player: challenger, move: { type: 'accept_claim' } };
        }
        const pid = s.players[s.turnIndex]!;
        const hand = s.hands[pid] ?? [];
        if (hand.length === 0) return null;
        const targetRank = RANKS[s.rankIndex]!;
        const matches = hand.filter((c) => c.rank === targetRank);
        if (matches.length > 0) {
          return {
            player: pid,
            move: { type: 'play_claim', cardIds: matches.slice(0, 4).map((c) => c.id) },
          };
        }
        const bluffCount = hand.length >= 2 && rng.int(4) === 0 ? 2 : 1;
        const start = rng.int(hand.length - bluffCount + 1);
        const ids = hand.slice(start, start + bluffCount).map((c) => c.id);
        return { player: pid, move: { type: 'play_claim', cardIds: ids } };
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates kings-cup across 2-5 players cleanly', { timeout: 25000 }, () => {
    const res = run1000RandomMatches({
      game: kingsCupGame,
      minPlayers: 2,
      maxPlayers: 5,
      maxStepsPerMatch: 200,
      verifyJsonEveryStep: false,
      getSettings: () => ({}),
      pickMove: (s) => {
        if (s.done) return null;
        const pid = s.players[s.turnIndex]!;
        if (s.phase === 'draw') return { player: pid, move: { type: 'draw_card' } };
        return { player: pid, move: { type: 'complete_turn', penaltyPlayerId: pid } };
      },
    });
    expect(res.totalMatches).toBe(4000);
  });
});

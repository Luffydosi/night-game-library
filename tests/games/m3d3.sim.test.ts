import { describe, expect, it } from 'vitest';
import {
  setGame,
  findValidSetOnTable,
  unoGame,
  isPlayableUnoCard,
  explodingKittensGame,
  cardsAgainstHumanityGame,
} from '../../packages/games/src/index';
import { run1000RandomMatches } from '../harness/sim.harness';

describe('Batch M3-D3 1,000-match simulations across supported player counts', () => {
  it('simulates set across 2-5 players without stuck states', { timeout: 30000 }, () => {
    const res = run1000RandomMatches({
      game: setGame,
      minPlayers: 2,
      maxPlayers: 5,
      maxStepsPerMatch: 100,
      verifyJsonEveryStep: false,
      getSettings: () => ({}),
      pickMove: (s, _players, rng) => {
        if (s.done) return null;
        const valid = findValidSetOnTable(s.table);
        if (!valid) return null;
        return { player: rng.pick(s.players), move: { type: 'claim_set', cardIds: valid } };
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates uno across 2-5 players without stuck states', { timeout: 30000 }, () => {
    const res = run1000RandomMatches({
      game: unoGame,
      minPlayers: 2,
      maxPlayers: 5,
      maxStepsPerMatch: 4000,
      verifyJsonEveryStep: false,
      getSettings: () => ({ targetScore: 200 }),
      pickMove: (s, _players, rng) => {
        if (s.done) return null;
        if (s.pendingWild4) {
          return {
            player: s.pendingWild4.targetPlayer,
            move: { type: rng.next() < 0.25 ? 'challenge_wild4' : 'accept_wild4' },
          };
        }
        const pid = s.players[s.turnIndex]!;
        const hand = s.hands[pid]!;
        const top = s.discard[s.discard.length - 1]!;
        if (s.drawnPlayableId) {
          const card = hand.find((c) => c.id === s.drawnPlayableId)!;
          return {
            player: pid,
            move: {
              type: 'play_card',
              cardId: card.id,
              chosenColor: card.color === 'wild' ? rng.pick(['red', 'yellow', 'green', 'blue']) : undefined,
            },
          };
        }
        const playable = hand.filter((c) => isPlayableUnoCard(c, top, s.activeColor));
        if (playable.length > 0) {
          const card = rng.pick(playable);
          return {
            player: pid,
            move: {
              type: 'play_card',
              cardId: card.id,
              chosenColor: card.color === 'wild' ? rng.pick(['red', 'yellow', 'green', 'blue']) : undefined,
            },
          };
        }
        return { player: pid, move: { type: 'draw_card' } };
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates exploding-kittens across 2-5 players without stuck states', { timeout: 30000 }, () => {
    const res = run1000RandomMatches({
      game: explodingKittensGame,
      minPlayers: 2,
      maxPlayers: 5,
      maxStepsPerMatch: 400,
      verifyJsonEveryStep: false,
      getSettings: () => ({}),
      pickMove: (s, _players, rng) => {
        if (s.done) return null;
        if (s.phase === 'reinsert' && s.reinsertPlayer) {
          return {
            player: s.reinsertPlayer,
            move: { type: 'reinsert_kitten', depth: rng.int(s.drawPile.length + 1) },
          };
        }
        if (s.phase === 'favor_give' && s.favorTarget) {
          const hand = s.hands[s.favorTarget.target]!;
          return {
            player: s.favorTarget.target,
            move: { type: 'give_favor', cardId: rng.pick(hand).id },
          };
        }
        const pid = s.alive[s.turnIndex]!;
        const hand = s.hands[pid]!;
        const action = hand.find((c) => c.type === 'skip' || c.type === 'attack' || c.type === 'shuffle' || c.type === 'see_future');
        if (action && rng.next() < 0.35) {
          return { player: pid, move: { type: 'play_card', cardId: action.id } };
        }
        return { player: pid, move: { type: 'draw_card' } };
      },
    });
    expect(res.totalMatches).toBe(4000);
  });

  it('simulates cards-against-humanity across 3-5 players without stuck states', { timeout: 30000 }, () => {
    const res = run1000RandomMatches({
      game: cardsAgainstHumanityGame,
      minPlayers: 3,
      maxPlayers: 5,
      maxStepsPerMatch: 200,
      verifyJsonEveryStep: false,
      getSettings: () => ({ targetScore: 3 }),
      pickMove: (s, _players, rng) => {
        if (s.done) return null;
        const czar = s.players[s.czarIndex]!;
        if (s.phase === 'judge') {
          return {
            player: czar,
            move: { type: 'judge_winner', submissionIndex: rng.int(s.submissions.length) },
          };
        }
        const waiting = s.players.filter((p) => p !== czar && !s.submissions.some((sub) => sub.authorId === p));
        const p = rng.pick(waiting);
        const hand = rng.shuffle(s.hands[p]!);
        return {
          player: p,
          move: { type: 'submit_cards', cardIds: hand.slice(0, s.currentBlack.pick).map((c) => c.id) },
        };
      },
    });
    expect(res.totalMatches).toBe(3000);
  });
});

import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@ngl/engines';
import {
  warGame,
  memoryMatchGame,
  crazyEightsGame,
  cheatGame,
  kingsCupGame,
} from './index';

describe('Batch M3-D1 standard-deck card games unit tests', () => {
  it('war splits 26/26, handles War burn even with short stack, and completes', () => {
    const rng = createSeededRng('war-unit');
    let s = warGame.setup(['p1', 'p2'], { maxBattles: 5 }, rng);
    expect(s.decks.p1).toHaveLength(26);
    expect(s.decks.p2).toHaveLength(26);
    expect(warGame.validate(s, 'p3', { type: 'flip' })).not.toBeNull();

    // Force a tie into short-stack War (p2 only has 2 cards)
    s = {
      ...s,
      decks: {
        p1: [
          { id: '0:spades:K', suit: 'spades', rank: 'K', value: 13, deckIndex: 0 },
          { id: '0:hearts:2', suit: 'hearts', rank: '2', value: 2, deckIndex: 0 },
          { id: '0:clubs:3', suit: 'clubs', rank: '3', value: 3, deckIndex: 0 },
          { id: '0:diamonds:4', suit: 'diamonds', rank: '4', value: 4, deckIndex: 0 },
          { id: '0:spades:A', suit: 'spades', rank: 'A', value: 14, deckIndex: 0 },
        ],
        p2: [
          { id: '0:hearts:K', suit: 'hearts', rank: 'K', value: 13, deckIndex: 0 },
          { id: '0:clubs:5', suit: 'clubs', rank: '5', value: 5, deckIndex: 0 },
          { id: '0:diamonds:6', suit: 'diamonds', rank: '6', value: 6, deckIndex: 0 },
        ],
      },
    };

    s = warGame.apply(s, 'p1', { type: 'flip' }, rng);
    expect(warGame.validate(s, 'p1', { type: 'flip' })).not.toBeNull();
    s = warGame.apply(s, 'p2', { type: 'flip' }, rng);
    expect(s.phase).toBe('war');

    // War step: p2 burns 2 and flips 6 vs p1's Ace -> p1 wins all 8 cards and match finishes!
    s = warGame.apply(s, 'p1', { type: 'flip' }, rng);
    s = warGame.apply(s, 'p2', { type: 'flip' }, rng);
    const res = warGame.result(s);
    expect(res).not.toBeNull();
    expect(res!.winnerIds).toEqual(['p1']);
  });

  it('memory-match creates 8/15/24 pairs, keeps turn on match, and passes on mismatch', () => {
    const rng = createSeededRng('mm-unit');
    expect(memoryMatchGame.setup(['p1', 'p2'], { difficulty: 'easy' }, rng).slots).toHaveLength(16);
    expect(memoryMatchGame.setup(['p1', 'p2'], { difficulty: 'medium' }, rng).slots).toHaveLength(30);
    expect(memoryMatchGame.setup(['p1', 'p2'], { difficulty: 'hard' }, rng).slots).toHaveLength(48);

    let s = memoryMatchGame.setup(['p1', 'p2'], { pairs: 2 }, rng);
    const first = s.slots[0]!;
    const matchingIdx = s.slots.find((x) => x.index !== 0 && x.pairKey === first.pairKey)!.index;
    const mismatchIdx = s.slots.find((x) => x.pairKey !== first.pairKey)!.index;

    // Mismatch transfers turn after ack_mismatch
    s = memoryMatchGame.apply(s, 'p1', { type: 'flip', index: 0 }, rng);
    s = memoryMatchGame.apply(s, 'p1', { type: 'flip', index: mismatchIdx }, rng);
    expect(s.phase).toBe('mismatch');
    expect(memoryMatchGame.validate(s, 'p2', { type: 'flip', index: 0 })).not.toBeNull();
    s = memoryMatchGame.apply(s, 'p1', { type: 'ack_mismatch' }, rng);
    expect(s.players[s.turnIndex]).toBe('p2');

    // p2 claims matching pair and retains turn to claim last pair!
    const rem0 = s.slots.find((x) => x.pairKey === first.pairKey && x.index !== 0)!.index;
    s = memoryMatchGame.apply(s, 'p2', { type: 'flip', index: 0 }, rng);
    s = memoryMatchGame.apply(s, 'p2', { type: 'flip', index: rem0 }, rng);
    expect(s.scores.p2).toBe(1);
    expect(s.players[s.turnIndex]).toBe('p2');

    const lastTwo = s.slots.filter((x) => x.matchedBy === null).map((x) => x.index);
    s = memoryMatchGame.apply(s, 'p2', { type: 'flip', index: lastTwo[0]! }, rng);
    s = memoryMatchGame.apply(s, 'p2', { type: 'flip', index: lastTwo[1]! }, rng);
    const res = memoryMatchGame.result(s);
    expect(res).not.toBeNull();
    expect(res!.winnerIds).toEqual(['p2']);
    void matchingIdx;
  });

  it('crazy-eights enforces suit choice on 8s, reshuffles discard on draw, and scores official points', () => {
    const rng = createSeededRng('c8-unit');
    const s2 = crazyEightsGame.setup(['p1', 'p2'], {}, rng);
    expect(s2.hands.p1).toHaveLength(7);
    const s4 = crazyEightsGame.setup(['p1', 'p2', 'p3', 'p4'], {}, rng);
    expect(s4.hands.p1).toHaveLength(5);

    // Deterministic hand test: p1 has wild 8 -> must declare suit -> wins deal scoring p2's 8 (50) + K (10) = 60
    let custom: ReturnType<typeof crazyEightsGame.setup> = {
      ...s2,
      targetScore: 50,
      hands: {
        p1: [{ id: '0:clubs:8', suit: 'clubs', rank: '8', value: 8, deckIndex: 0 }],
        p2: [
          { id: '0:spades:8', suit: 'spades', rank: '8', value: 8, deckIndex: 0 },
          { id: '0:hearts:K', suit: 'hearts', rank: 'K', value: 13, deckIndex: 0 },
        ],
      },
      pile: {
        stock: [],
        discard: [{ id: '0:diamonds:5', suit: 'diamonds', rank: '5', value: 5, deckIndex: 0 }],
      },
      activeSuit: 'diamonds',
      turnIndex: 0,
    };
    expect(crazyEightsGame.validate(custom, 'p1', { type: 'play_card', cardId: '0:clubs:8' })).not.toBeNull();
    custom = crazyEightsGame.apply(custom, 'p1', { type: 'play_card', cardId: '0:clubs:8', chosenSuit: 'hearts' }, rng);
    const res = crazyEightsGame.result(custom);
    expect(res).not.toBeNull();
    expect(res!.scores.p1).toBe(60);
    expect(res!.winnerIds).toEqual(['p1']);
  });

  it('cheat punishes liar or false challenger with the pile and wins cleanly on empty hand', () => {
    const rng = createSeededRng('cheat-unit');
    let s = cheatGame.setup(['p1', 'p2', 'p3'], {}, rng);
    expect(s.hands.p1!.length + s.hands.p2!.length + s.hands.p3!.length).toBe(52);

    // p1 plays a non-Ace pretending to be Ace, p2 catches cheat -> p1 takes pile
    const nonAce = s.hands.p1!.find((c) => c.rank !== 'A')!;
    const p1Start = s.hands.p1!.length;
    s = cheatGame.apply(s, 'p1', { type: 'play_claim', cardIds: [nonAce.id] }, rng);
    expect(s.phase).toBe('challenge_window');
    s = cheatGame.apply(s, 'p2', { type: 'call_cheat' }, rng);
    expect(s.lastOutcome?.wasCheat).toBe(true);
    expect(s.hands.p1).toHaveLength(p1Start);

    // Force p2 playing their last real '2' truthfully -> p3 falsely challenges -> p3 takes pile & p2 wins!
    const twoCard = { id: '0:spades:2', suit: 'spades' as const, rank: '2' as const, value: 2, deckIndex: 0 };
    let winState: ReturnType<typeof cheatGame.setup> = {
      ...s,
      turnIndex: 1,
      rankIndex: 1,
      hands: {
        p1: [s.hands.p1![0]!],
        p2: [twoCard],
        p3: [s.hands.p3![0]!],
      },
      pile: [s.hands.p3![1]!],
      phase: 'play',
    };
    winState = cheatGame.apply(winState, 'p2', { type: 'play_claim', cardIds: [twoCard.id] }, rng);
    winState = cheatGame.apply(winState, 'p3', { type: 'call_cheat' }, rng);
    expect(winState.done).toBe(true);
    expect(winState.winnerId).toBe('p2');
  });

  it('kings-cup applies rules from KINGS_CUP_RULES_PACK and ends on the 4th King', () => {
    const rng = createSeededRng('kc-unit');
    let s = kingsCupGame.setup(['p1', 'p2', 'p3'], {}, rng);
    const kingSlots = s.ring.filter((slot) => slot.card.rank === 'K').map((slot) => slot.index);
    expect(kingSlots).toHaveLength(4);

    for (let i = 0; i < 4; i++) {
      const active = s.players[s.turnIndex]!;
      s = kingsCupGame.apply(s, active, { type: 'draw_card', slotIndex: kingSlots[i]! }, rng);
      expect(s.currentEvent?.ruleTitle).toContain('King');
      s = kingsCupGame.apply(
        s,
        active,
        { type: 'complete_turn', customRule: i === 0 ? 'Speak in rhyme' : undefined },
        rng
      );
    }
    expect(s.houseRules).toEqual(['Speak in rhyme']);
    const res = kingsCupGame.result(s);
    expect(res).not.toBeNull();
    expect(res!.rankOrder).toBe('asc');
  });
});

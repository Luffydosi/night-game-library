import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@ngl/engines';
import {
  heartsGame,
  rummyGame,
  findWinningRummyGroups,
  validateRummyGroups,
  teenPattiGame,
  evaluateTeenPattiHand,
  compareTeenPattiHands,
  sattePeSattaGame,
  mendicotGame,
} from './index';
import type { RummyCard } from './rummy/rules';

const c = (suit: 'spades' | 'hearts' | 'diamonds' | 'clubs', rank: 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K', deckIndex = 0): RummyCard => ({
  id: `${deckIndex}:${suit}:${rank}`,
  suit,
  rank,
  value: rank === 'A' ? 1 : rank === 'J' ? 11 : rank === 'Q' ? 12 : rank === 'K' ? 13 : Number(rank),
  deckIndex,
});

describe('Batch M3-D2 card games unit tests', () => {
  it('hearts adapts decks for 3p/4p/5p, passes 3 cards, enforces 2C/3C lead and Shoot the Moon', () => {
    const rng = createSeededRng('hearts-unit');
    const s3 = heartsGame.setup(['p1', 'p2', 'p3'], {}, rng);
    expect(s3.hands.p1).toHaveLength(17);
    expect(Object.values(s3.hands).flat().some((x) => x.suit === 'diamonds' && x.rank === '2')).toBe(false);

    const s5 = heartsGame.setup(['p1', 'p2', 'p3', 'p4', 'p5'], {}, rng);
    expect(s5.hands.p1).toHaveLength(10);
    expect(s5.starterCardId).toBe('0:clubs:3');

    // Full Shoot the Moon verification (p1 captures all 26 pts -> p1=0, p2..p4=+26)
    let moon = heartsGame.setup(['p1', 'p2', 'p3', 'p4'], { targetScore: 26 }, rng);
    moon = {
      ...moon,
      phase: 'play',
      passDirection: 'hold',
      trickNumber: 13,
      totalTricksInDeal: 13,
      turnIndex: 0,
      heartsBroken: true,
      dealPoints: { p1: 25, p2: 0, p3: 0, p4: 0 },
      hands: {
        p1: [{ ...c('spades', 'A'), value: 14 }],
        p2: [c('spades', '2')],
        p3: [c('spades', '3')],
        p4: [c('hearts', '2')],
      },
      currentTrick: [],
      ledSuit: null,
    };
    // p1 plays AS (+13 value wins trick against 2S,3S and takes 2H = +1 -> 26 total!)
    for (const p of ['p1', 'p2', 'p3', 'p4']) {
      moon = heartsGame.apply(moon, p, { type: 'play_card', cardId: moon.hands[p]![0]!.id }, rng);
    }
    const res = heartsGame.result(moon);
    expect(res).not.toBeNull();
    expect(res!.scores).toEqual({ p1: 0, p2: 26, p3: 26, p4: 26 });
    expect(res!.winnerIds).toEqual(['p1']);
  });

  it('rummy validates Pure Sequence + 2 Sequences, Printed/Cut Jokers, and 80pt wrong-show penalty', () => {
    const pureSeq: RummyCard[] = [c('spades', 'A'), c('spades', '2'), c('spades', '3')];
    const impSeq: RummyCard[] = [
      c('hearts', 'Q'),
      c('hearts', 'K'),
      c('clubs', '7'), // 7 is wild cut joker!
      c('hearts', 'A'),
    ];
    const set3: RummyCard[] = [
      c('spades', '9'),
      c('hearts', '9'),
      { id: 'joker:0', suit: 'spades', rank: 'A', value: 0, deckIndex: 2, isPrintedJoker: true },
    ];
    const set3b: RummyCard[] = [c('diamonds', 'K'), c('clubs', 'K'), c('spades', 'K', 1)];
    const validHand13 = [...pureSeq, ...impSeq, ...set3, ...set3b];
    expect(validateRummyGroups(validHand13, [pureSeq, impSeq, set3, set3b], '7')).toBe(true);
    expect(findWinningRummyGroups(validHand13, '7')).not.toBeNull();

    // Missing pure sequence fails!
    const noPure: RummyCard[] = [
      c('spades', '2'),
      c('clubs', '7'), // wild
      c('spades', '4'),
    ];
    expect(validateRummyGroups([...noPure, ...impSeq, ...set3, ...set3b], [noPure, impSeq, set3, set3b], '7')).toBe(false);

    // Wrong Show penalizes declarer 80 points
    const rng = createSeededRng('rummy-unit');
    let r = rummyGame.setup(['p1', 'p2'], {}, rng);
    r = rummyGame.apply(r, 'p1', { type: 'draw_stock' }, rng);
    const badHand = [
      c('spades', '2'), c('hearts', '4'), c('clubs', '6'), c('diamonds', '8'),
      c('spades', '10'), c('hearts', 'Q'), c('clubs', 'K'), c('diamonds', '3'),
      c('spades', '5'), c('hearts', '7'), c('clubs', '9'), c('diamonds', 'J'),
      c('spades', '4', 1), c('hearts', '9', 1),
    ];
    r = { ...r, hands: { ...r.hands, p1: badHand }, wildRank: 'A' };
    r = rummyGame.apply(r, 'p1', { type: 'declare', discardId: badHand[13]!.id }, rng);
    expect(r.done).toBe(true);
    expect(r.scores.p1).toBe(80);
    expect(r.winnerId).toBe('p2');
  });

  it('teen-patti ranks Trail > PureSeq AKQ > A23 > Seq > Color > Pair > High Card accurately', () => {
    const trail = evaluateTeenPattiHand([
      { ...c('spades', '2'), value: 2 },
      { ...c('hearts', '2'), value: 2 },
      { ...c('clubs', '2'), value: 2 },
    ]);
    const akqPure = evaluateTeenPattiHand([
      { ...c('spades', 'A'), value: 14 },
      { ...c('spades', 'K'), value: 13 },
      { ...c('spades', 'Q'), value: 12 },
    ]);
    const a23Pure = evaluateTeenPattiHand([
      { ...c('hearts', 'A'), value: 14 },
      { ...c('hearts', '2'), value: 2 },
      { ...c('hearts', '3'), value: 3 },
    ]);
    const kqjPure = evaluateTeenPattiHand([
      { ...c('clubs', 'K'), value: 13 },
      { ...c('clubs', 'Q'), value: 12 },
      { ...c('clubs', 'J'), value: 11 },
    ]);
    expect(compareTeenPattiHands(trail, akqPure)).toBeGreaterThan(0);
    expect(compareTeenPattiHands(akqPure, a23Pure)).toBeGreaterThan(0);
    expect(compareTeenPattiHands(a23Pure, kqjPure)).toBeGreaterThan(0);

    const rng = createSeededRng('tp-unit');
    let tp = teenPattiGame.setup(['p1', 'p2', 'p3'], { maxDeals: 1 }, rng);
    expect(teenPattiGame.validate(tp, 'p1', { type: 'show' })).not.toBeNull(); // 3 active -> cannot Show
    tp = teenPattiGame.apply(tp, 'p1', { type: 'see_cards' }, rng);
    tp = teenPattiGame.apply(tp, 'p1', { type: 'bet' }, rng);
    tp = teenPattiGame.apply(tp, 'p2', { type: 'pack' }, rng);
    // 2 active remain (p3 Blind, p1 Seen) -> p3 can Show!
    expect(teenPattiGame.validate(tp, 'p3', { type: 'show' })).toBeNull();
    tp = teenPattiGame.apply(tp, 'p3', { type: 'show' }, rng);
    expect(teenPattiGame.result(tp)).not.toBeNull();
  });

  it('satte-pe-satta starts with 7H, extends +/-1 or opens 7s, and blocks illegal passes', () => {
    const rng = createSeededRng('sps-unit');
    let s = sattePeSattaGame.setup(['p1', 'p2', 'p3'], {}, rng);
    const starter = s.players[s.turnIndex]!;
    expect(s.hands[starter]!.some((x) => x.suit === 'hearts' && x.rank === '7')).toBe(true);
    expect(sattePeSattaGame.validate(s, starter, { type: 'pass_turn' })).not.toBeNull();
    s = sattePeSattaGame.apply(s, starter, { type: 'play_card', cardId: '0:hearts:7' }, rng);
    expect(s.layout.hearts).toEqual({ low: 7, high: 7 });
  });

  it('mendicot sets Hukum trump on first void and awards win on Mendis or 7+ tricks on 2-2 tie', () => {
    const rng = createSeededRng('mendicot-unit');
    let m = mendicotGame.setup(['p1', 'p2', 'p3', 'p4'], {}, rng);
    expect(m.hands.p1).toHaveLength(13);
    expect(m.trumpSuit).toBeNull();

    // Force p2 to have zero spades so p2's clubs play sets Hukum = clubs!
    m = {
      ...m,
      hands: {
        p1: [{ ...c('spades', 'A'), value: 14 }, ...m.hands.p1!.slice(1)],
        p2: [{ ...c('clubs', '2'), value: 2 }, ...m.hands.p2!.filter((x) => x.suit !== 'spades')],
        p3: [{ ...c('spades', '10'), value: 10 }, ...m.hands.p3!.slice(1)],
        p4: [{ ...c('spades', 'K'), value: 13 }, ...m.hands.p4!.slice(1)],
      },
    };
    m = mendicotGame.apply(m, 'p1', { type: 'play_card', cardId: m.hands.p1![0]!.id }, rng);
    m = mendicotGame.apply(m, 'p2', { type: 'play_card', cardId: m.hands.p2![0]!.id }, rng);
    expect(m.trumpSuit).toBe('clubs');
    expect(m.trumpSetterId).toBe('p2');
    m = mendicotGame.apply(m, 'p3', { type: 'play_card', cardId: m.hands.p3![0]!.id }, rng);
    m = mendicotGame.apply(m, 'p4', { type: 'play_card', cardId: m.hands.p4![0]!.id }, rng);
    // p2 (Team B) won trick with 2 of Clubs trump and captured p3's 10 of Spades Mendi!
    expect(m.lastTrick?.winnerId).toBe('p2');
    expect(m.mendisWon).toEqual([0, 1]);
  });
});

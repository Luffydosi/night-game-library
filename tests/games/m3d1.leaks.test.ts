import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import {
  warGame,
  memoryMatchGame,
  crazyEightsGame,
  cheatGame,
  kingsCupGame,
} from '../../packages/games/src/index';

describe('Batch M3-D1 zero hidden-info leaks', () => {
  it('never leaks hidden deck stacks or card order in War', () => {
    const rng = createSeededRng('leak-war');
    const s = warGame.setup(['p1', 'p2'], {}, rng);
    const p1Top = s.decks.p1![0]!.id;
    const p2Top = s.decks.p2![0]!.id;
    const p1View = JSON.stringify(warGame.view(s, 'p1'));
    const p2View = JSON.stringify(warGame.view(s, 'p2'));
    expect(p1View).not.toContain(p1Top);
    expect(p1View).not.toContain(p2Top);
    expect(p2View).not.toContain(p1Top);
    expect(p2View).not.toContain(p2Top);
  });

  it('masks all unflipped Memory Match cards strictly as null', () => {
    const rng = createSeededRng('leak-mm');
    let s = memoryMatchGame.setup(['p1', 'p2'], { difficulty: 'easy' }, rng);
    const hiddenId = s.slots[5]!.card.id;
    expect(JSON.stringify(memoryMatchGame.view(s, 'p1'))).not.toContain(hiddenId);

    s = memoryMatchGame.apply(s, 'p1', { type: 'flip', index: 5 }, rng);
    expect(JSON.stringify(memoryMatchGame.view(s, 'p2'))).toContain(hiddenId);
    expect(JSON.stringify(memoryMatchGame.view(s, 'p2'))).not.toContain(s.slots[6]!.card.id);
  });

  it('hides opponent hands and stock pile order in Crazy Eights and Cheat', () => {
    const rng = createSeededRng('leak-c8-cheat');
    const c8 = crazyEightsGame.setup(['p1', 'p2', 'p3'], {}, rng);
    const p2Card = c8.hands.p2![0]!.id;
    const stockTop = c8.pile.stock[0]!.id;
    const p1C8View = JSON.stringify(crazyEightsGame.view(c8, 'p1'));
    expect(p1C8View).not.toContain(p2Card);
    expect(p1C8View).not.toContain(stockTop);

    let ch = cheatGame.setup(['p1', 'p2', 'p3'], {}, rng);
    const playedCard = ch.hands.p1![0]!;
    ch = cheatGame.apply(ch, 'p1', { type: 'play_claim', cardIds: [playedCard.id] }, rng);
    const p2ChView = JSON.stringify(cheatGame.view(ch, 'p2'));
    // Face-down pending claim MUST NOT leak card suit/id!
    expect(p2ChView).not.toContain(playedCard.id);
    expect(p2ChView).not.toContain(ch.hands.p3![0]!.id);
  });

  it('strips undrawn card ranks and suits in Kings Cup ring', () => {
    const rng = createSeededRng('leak-kc');
    const kc = kingsCupGame.setup(['p1', 'p2'], {}, rng);
    const v = kingsCupGame.view(kc, 'p1') as { drawnMask: boolean[] };
    expect(v.drawnMask).toHaveLength(52);
    expect(v.drawnMask.every((d) => d === false)).toBe(true);
    expect(JSON.stringify(v)).not.toContain(kc.ring[0]!.card.id);
  });
});

import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import {
  heartsGame,
  rummyGame,
  teenPattiGame,
  sattePeSattaGame,
  mendicotGame,
} from '../../packages/games/src/index';

describe('Batch M3-D2 zero hidden-info leaks', () => {
  it('hides Hearts opponents hands and pending passed cards', () => {
    const rng = createSeededRng('leak-hearts');
    let h = heartsGame.setup(['p1', 'p2', 'p3', 'p4'], {}, rng);
    const p2Card = h.hands.p2![0]!.id;
    const p1PassIds = h.hands.p1!.slice(0, 3).map((c) => c.id);
    h = heartsGame.apply(h, 'p1', { type: 'pass_cards', cardIds: p1PassIds }, rng);
    const p2View = JSON.stringify(heartsGame.view(h, 'p2'));
    expect(p2View).not.toContain(p1PassIds[0]!);
    expect(JSON.stringify(heartsGame.view(h, 'p1'))).not.toContain(p2Card);
  });

  it('hides Rummy stock order and opponent hands', () => {
    const rng = createSeededRng('leak-rummy');
    const r = rummyGame.setup(['p1', 'p2', 'p3'], {}, rng);
    const v1 = JSON.stringify(rummyGame.view(r, 'p1'));
    expect(v1).not.toContain(r.hands.p2![0]!.id);
    expect(v1).not.toContain(r.stock[0]!.id);
  });

  it('hides Teen Patti Blind player own cards AND opponent hands until seen/showdown', () => {
    const rng = createSeededRng('leak-tp');
    let tp = teenPattiGame.setup(['p1', 'p2', 'p3'], {}, rng);
    // Blind p1 MUST NOT see even their own cards!
    const blindView = teenPattiGame.view(tp, 'p1') as { ownCards: unknown };
    expect(blindView.ownCards).toBeNull();
    expect(JSON.stringify(blindView)).not.toContain(tp.hands.p1![0]!.id);
    expect(JSON.stringify(blindView)).not.toContain(tp.hands.p2![0]!.id);

    // Seeing cards reveals ONLY p1's own cards, never p2's
    tp = teenPattiGame.apply(tp, 'p1', { type: 'see_cards' }, rng);
    const seenView = teenPattiGame.view(tp, 'p1') as { ownCards: unknown[] };
    expect(seenView.ownCards).toHaveLength(3);
    expect(JSON.stringify(seenView)).not.toContain(tp.hands.p2![0]!.id);
  });

  it('hides opponent hands in Satte pe Satta and Mendicot', () => {
    const rng = createSeededRng('leak-sps-mendicot');
    const sps = sattePeSattaGame.setup(['p1', 'p2', 'p3'], {}, rng);
    expect(JSON.stringify(sattePeSattaGame.view(sps, 'p1'))).not.toContain(sps.hands.p2![0]!.id);

    const mc = mendicotGame.setup(['p1', 'p2', 'p3', 'p4'], {}, rng);
    expect(JSON.stringify(mendicotGame.view(mc, 'p1'))).not.toContain(mc.hands.p3![0]!.id);
  });
});

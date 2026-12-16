import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import {
  rajaChorSipahiGame,
  splitOrStealGame,
  handCricketGame,
  mafiaGame,
} from '../../packages/games/src/index';

describe('Batch M3-C zero hidden-info leaks', () => {
  it('hides Chor and non-public chits in Raja, Chor, Sipahi until reveal', () => {
    const rng = createSeededRng('leak-rcs');
    const s3 = rajaChorSipahiGame.setup(['p1', 'p2', 'p3'], {}, rng);
    const vGuesser = rajaChorSipahiGame.view(s3, s3.guesserId) as {
      publicRajaId: string | null;
      revealedRoles: unknown;
      myRole: string;
    };
    expect(vGuesser.revealedRoles).toBeNull();
    // In 3p, Raja stays hidden so Sipahi has a true 50/50 choice between Raja and Chor
    expect(vGuesser.publicRajaId).toBeNull();

    const s5 = rajaChorSipahiGame.setup(['p1', 'p2', 'p3', 'p4', 'p5'], {}, rng);
    const chor5 = ['p1', 'p2', 'p3', 'p4', 'p5'].find((p) => s5.roles[p] === 'Chor')!;
    const vGuesser5 = rajaChorSipahiGame.view(s5, s5.guesserId) as {
      revealedRoles: unknown;
      publicRajaId: string | null;
    };
    expect(vGuesser5.revealedRoles).toBeNull();
    expect(JSON.stringify(vGuesser5)).not.toContain(`"${chor5}":"Chor"`);
  });

  it('hides Split or Steal choices from opponent and spectators until reveal', () => {
    const rng = createSeededRng('leak-sos');
    let s = splitOrStealGame.setup(['p1', 'p2'], {}, rng);
    s = splitOrStealGame.apply(s, 'p1', { type: 'choose_ball', choice: 'steal' }, rng);
    const p2View = JSON.stringify(splitOrStealGame.view(s, 'p2'));
    const specView = JSON.stringify(splitOrStealGame.view(s, 'p3'));
    expect(p2View).not.toContain('steal');
    expect(specView).not.toContain('steal');
    expect((splitOrStealGame.view(s, 'p1') as { ownChoice: string }).ownChoice).toBe('steal');
  });

  it('hides Hand Cricket pending toss and ball fingers from opponent and spectators until both lock in', () => {
    const rng = createSeededRng('leak-hc');
    let s = handCricketGame.setup(['p1', 'p2'], {}, rng);
    s = handCricketGame.apply(s, 'p1', { type: 'toss_throw', fingers: 6, call: 'even' }, rng);
    expect((handCricketGame.view(s, 'p2') as { ownTossThrow: number | null }).ownTossThrow).toBeNull();
    expect((handCricketGame.view(s, 'p3') as { ownTossThrow: number | null }).ownTossThrow).toBeNull();

    s = handCricketGame.apply(s, 'p2', { type: 'toss_throw', fingers: 2 }, rng);
    s = handCricketGame.apply(s, s.tossWinnerId!, { type: 'choose_role', role: 'bat' }, rng);
    s = handCricketGame.apply(s, 'p1', { type: 'throw_fingers', fingers: 6 }, rng);
    expect((handCricketGame.view(s, 'p2') as { ownThrow: number | null }).ownThrow).toBeNull();
    expect((handCricketGame.view(s, 'p3') as { ownThrow: number | null }).ownThrow).toBeNull();
  });

  it('strictly isolates Mafia roles, Night actions, and Detective investigations', () => {
    const rng = createSeededRng('leak-mafia');
    const players = ['p1', 'p2', 'p3', 'p4', 'p5'];
    let s = mafiaGame.setup(players, {}, rng);
    const mafia = players.find((p) => s.roles[p] === 'mafia')!;
    const doc = players.find((p) => s.roles[p] === 'doctor')!;
    const det = players.find((p) => s.roles[p] === 'detective')!;
    const villagers = players.filter((p) => s.roles[p] === 'villager');

    // No living non-self role leaks
    const vView = mafiaGame.view(s, villagers[0]!) as { myRole: string; revealedRoles: unknown };
    expect(vView.myRole).toBe('villager');
    expect(vView.revealedRoles).toBeNull();
    expect(JSON.stringify(vView)).not.toContain('mafia');
    expect(JSON.stringify(vView)).not.toContain('doctor');
    expect(JSON.stringify(vView)).not.toContain('detective');

    // Mathematical indistinguishability: Doctor's view is 100% identical regardless of which target Mafia picked!
    const sKillA = mafiaGame.apply(s, mafia, { type: 'night_action', targetId: villagers[0]! }, rng);
    const sKillB = mafiaGame.apply(s, mafia, { type: 'night_action', targetId: villagers[1]! }, rng);
    expect(JSON.stringify(mafiaGame.view(sKillA, doc))).toBe(JSON.stringify(mafiaGame.view(sKillB, doc)));
    expect(JSON.stringify(mafiaGame.view(sKillA, det))).toBe(JSON.stringify(mafiaGame.view(sKillB, det)));

    // After Night 1 resolves, Detective dossier is ONLY visible to Detective
    s = mafiaGame.apply(sKillA, doc, { type: 'night_action', targetId: villagers[0]! }, rng);
    s = mafiaGame.apply(s, det, { type: 'night_action', targetId: mafia }, rng);
    const detView = mafiaGame.view(s, det) as { investigations: Array<{ alignment: string }> };
    const docView = mafiaGame.view(s, doc) as { investigations: unknown[] };
    expect(detView.investigations).toHaveLength(1);
    expect(detView.investigations[0]?.alignment).toBe('mafia');
    expect(docView.investigations).toHaveLength(0);
  });
});

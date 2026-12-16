import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import {
  slitherIoGame,
  agarIoGame,
  marioKartGame,
  splatoonGame,
  zombieLastStandGame,
  amongUsGame,
} from '../../packages/games/src/index';

function assertPlainJson(value: unknown, label: string) {
  const raw = JSON.stringify(value);
  expect(raw, label).toBeTypeOf('string');
  expect(JSON.parse(raw)).toEqual(value);
}

describe('Batch M6-D hidden-info leak & serialization checks', () => {
  it('never leaks Among Us impostorId or other players task lists to crewmates or spectators', () => {
    const rng = createSeededRng('au-leak-1');
    const players = ['p1', 'p2', 'p3', 'p4', 'p5'];
    const st = amongUsGame.setup(players, {}, rng);
    const imp = st.impostorId;
    const crew = players.filter((p) => p !== imp);

    // Every crewmate must see role 'crewmate', revealedImpostorId === null, and NOT the impostorId anywhere in role/task fields
    for (const c of crew) {
      const view = amongUsGame.view(st, c) as {
        myRole: string;
        revealedImpostorId: string | null;
        myTasks: string[];
      };
      expect(view.myRole).toBe('crewmate');
      expect(view.revealedImpostorId).toBeNull();
      expect(view.myTasks.length).toBe(3);
      expect(JSON.stringify(view)).not.toContain('impostorId');
    }

    // Spectator view never reveals impostorId either
    const specView = amongUsGame.view(st, 'spec-outside') as {
      myRole: string;
      revealedImpostorId: string | null;
      myTasks: string[];
    };
    expect(specView.myRole).toBe('crewmate');
    expect(specView.revealedImpostorId).toBeNull();
    expect(specView.myTasks).toEqual([]);

    // Impostor sees impostor role
    const impView = amongUsGame.view(st, imp) as {
      myRole: string;
      revealedImpostorId: string | null;
    };
    expect(impView.myRole).toBe('impostor');
    expect(impView.revealedImpostorId).toBe(imp);

    // Indistinguishability across two states with swapped impostor seats
    const altImp = crew[0]!;
    const altState = { ...st, impostorId: altImp };
    const observer = crew[1]!;
    expect(amongUsGame.view(st, observer)).toEqual(amongUsGame.view(altState, observer));
  });

  it('all 6 M6-D games keep state & views strictly plain JSON-serializable', () => {
    const rng = createSeededRng('m6d-json');
    const players = ['p1', 'p2', 'p3', 'p4'];
    assertPlainJson(slitherIoGame.tick!(slitherIoGame.setup(players, {}, rng), 50, rng), 'slither-io');
    assertPlainJson(agarIoGame.tick!(agarIoGame.setup(players, {}, rng), 50, rng), 'agar-io');
    assertPlainJson(marioKartGame.tick!(marioKartGame.setup(players, {}, rng), 50, rng), 'mario-kart');
    assertPlainJson(splatoonGame.tick!(splatoonGame.setup(players, {}, rng), 50, rng), 'splatoon');
    assertPlainJson(zombieLastStandGame.tick!(zombieLastStandGame.setup(players, {}, rng), 50, rng), 'zombie-last-stand');
    assertPlainJson(amongUsGame.tick!(amongUsGame.setup(players, {}, rng), 50, rng), 'among-us');
  });
});

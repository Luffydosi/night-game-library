import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../core/rng';
import {
  assignSecretRoles,
  createSecretBuffer,
  hasAllSubmitted,
  resetSecretBuffer,
  revealSecrets,
  submitSecret,
  viewSecretBuffer,
  viewSecretRole,
} from './index';

describe('secret engine', () => {
  it('hides submissions until reveal and exposes only submittedBy booleans', () => {
    let buf = createSecretBuffer<string>(['p1', 'p2', 'p3']);
    buf = submitSecret(buf, 'p1', 'CANARY_P1_SECRET');
    buf = submitSecret(buf, 'p2', 'CANARY_P2_SECRET');

    expect(hasAllSubmitted(buf)).toBe(false);

    const viewP1 = viewSecretBuffer(buf, 'p1');
    expect(viewP1.revealed).toBe(false);
    expect(viewP1.submittedBy).toEqual({ p1: true, p2: true, p3: false });
    expect(viewP1.ownSubmission).toBe('CANARY_P1_SECRET');
    expect(viewP1.submissions).toBeNull();
    expect(JSON.stringify(viewP1)).not.toContain('CANARY_P2_SECRET');

    const spectatorView = viewSecretBuffer(buf, 'spectator');
    expect(JSON.stringify(spectatorView)).not.toContain('CANARY_');

    expect(() => submitSecret(buf, 'p1', 'overwrite')).toThrow();
    buf = submitSecret(buf, 'p3', 'CANARY_P3_SECRET');
    expect(hasAllSubmitted(buf)).toBe(true);

    buf = revealSecrets(buf);
    const revealedView = viewSecretBuffer(buf, 'p3');
    expect(revealedView.revealed).toBe(true);
    expect(revealedView.submissions).toEqual({
      p1: 'CANARY_P1_SECRET',
      p2: 'CANARY_P2_SECRET',
      p3: 'CANARY_P3_SECRET',
    });

    const reset = resetSecretBuffer(buf);
    expect(reset.revealed).toBe(false);
    expect(reset.submissions).toEqual({});
  });

  it('assigns asymmetric roles and filters per-player role view', () => {
    const rng = createSeededRng('roles');
    const assigned = assignSecretRoles(
      ['p1', 'p2', 'p3', 'p4', 'p5'],
      ['mafia', 'mafia', 'detective', 'doctor', 'villager'],
      rng
    );

    const p1Role = assigned.rolesByPlayer.p1!;
    const viewP1 = viewSecretRole(assigned, 'p1');
    expect(viewP1.ownRole).toBe(p1Role);
    expect(Object.keys(viewP1.visibleRoles)).toEqual(['p1']);

    // Peer-visible role check (e.g. mafia teammates see each other)
    const mafiaPlayer = Object.entries(assigned.rolesByPlayer).find(
      ([, r]) => r === 'mafia'
    )![0];
    const mafiaView = viewSecretRole(assigned, mafiaPlayer, {
      peerVisibleRoles: ['mafia'],
    });
    expect(Object.keys(mafiaView.visibleRoles)).toHaveLength(2);
    for (const r of Object.values(mafiaView.visibleRoles)) {
      expect(r).toBe('mafia');
    }
  });
});

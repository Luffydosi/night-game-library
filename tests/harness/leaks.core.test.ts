import { describe, expect, it } from 'vitest';
import {
  assignSecretRoles,
  createPromptMatchState,
  createSecretBuffer,
  createSeededRng,
  createStandard52Deck,
  dealCards,
  revealSecrets,
  sanitizeHandsForViewer,
  submitPromptResponse,
  submitSecret,
  castPromptVote,
  viewPromptStateForPlayer,
  viewSecretBuffer,
  viewSecretRole,
  type PromptMatchState,
  type RoleAssignmentState,
  type SecretBufferState,
} from '../../packages/engines/src/index';
import {
  assertNoHiddenInfoLeaks,
  assertSimultaneousSubmissionHidden,
  createCanaryToken,
} from './leaks.harness';

describe('leaks.harness integration with @ngl/engines', () => {
  const players = ['p1', 'p2', 'p3', 'p4'] as const;
  const spectators = ['spec-1'] as const;

  it('passes clean sanitized card hands and catches raw leaked hands', () => {
    interface CardHandState {
      hands: Record<string, string[]>;
      stock: string[];
    }

    const rng = createSeededRng('leaks-cards');
    const deck = createStandard52Deck().map((c) => c.id);
    const dealt = dealCards(deck, players, 4, rng);
    const state: CardHandState = {
      hands: dealt.hands,
      stock: dealt.stock,
    };

    const safeGame = {
      view: (s: CardHandState, viewer: string) => ({
        hands: sanitizeHandsForViewer(s.hands, viewer),
        stockCount: s.stock.length,
      }),
    };

    assertNoHiddenInfoLeaks({
      game: safeGame,
      players,
      spectators,
      states: [state],
      extractPlayerSecrets: (s, owner) => s.hands[owner] ?? [],
      extractSharedSecrets: (s) => s.stock,
      injectCanaries: (s, ps) => {
        const canariesByPlayer: Record<string, string[]> = {};
        const hands: Record<string, string[]> = {};
        for (const p of ps) {
          const token = createCanaryToken(p, 'hand');
          canariesByPlayer[p] = [token];
          hands[p] = [...(s.hands[p] ?? []), token];
        }
        const stockToken = createCanaryToken('shared', 'stock');
        return {
          stateWithCanaries: { hands, stock: [...s.stock, stockToken] },
          canariesByPlayer,
          sharedCanaries: [stockToken],
          expectOwnCanariesVisible: true,
        };
      },
    });

    // Negative test: an un-sanitized view that leaks hands MUST fail
    const leakyGame = {
      view: (s: CardHandState, _viewer: string) => ({
        hands: s.hands,
        stockCount: s.stock.length,
      }),
    };

    expect(() =>
      assertNoHiddenInfoLeaks({
        game: leakyGame,
        players,
        states: [state],
        extractPlayerSecrets: (s, owner) => s.hands[owner] ?? [],
      })
    ).toThrow(/Hidden-information leak detected/);
  });

  it('passes unrevealed secret buffer and role views, and catches intentional leaks', () => {
    let buffer: SecretBufferState<string> = createSecretBuffer<string>(players);
    const submittedByPlayer: Record<string, readonly string[]> = {};

    for (const p of players) {
      const secret = createCanaryToken(p, 'submission');
      submittedByPlayer[p] = [secret];
      buffer = submitSecret(buffer, p, secret);
    }

    const safeBufferGame = {
      view: (s: SecretBufferState<string>, viewer: string) => viewSecretBuffer(s, viewer),
    };

    assertSimultaneousSubmissionHidden({
      game: safeBufferGame,
      players,
      spectators,
      pendingState: buffer,
      submittedByPlayer,
    });

    // Negative test: exposing raw submissions before reveal MUST fail
    const leakyBufferGame = {
      view: (s: SecretBufferState<string>, viewer: string) => ({
        ...viewSecretBuffer(s, viewer),
        leaked: s.submissions,
      }),
    };

    expect(() =>
      assertSimultaneousSubmissionHidden({
        game: leakyBufferGame,
        players,
        pendingState: buffer,
        submittedByPlayer,
      })
    ).toThrow(/Hidden-information leak detected/);

    // Sanity check: after reveal, submissions are intentionally visible
    const revealed = revealSecrets(buffer);
    const p1RevealedView = safeBufferGame.view(revealed, 'p1');
    expect(p1RevealedView.submissions).not.toBeNull();
    expect(p1RevealedView.submissions?.p2).toBe(submittedByPlayer.p2![0]);

    // Asymmetric secret roles via assignSecretRoles + viewSecretRole
    const roleTokens = players.map((p) => createCanaryToken(p, 'role'));
    const roleState = assignSecretRoles(players, roleTokens, createSeededRng('roles'));
    const safeRoleGame = {
      view: (s: RoleAssignmentState<string>, viewer: string) => viewSecretRole(s, viewer),
    };

    assertNoHiddenInfoLeaks({
      game: safeRoleGame,
      players,
      spectators,
      states: [roleState],
      extractPlayerSecrets: (s, owner) => {
        const r = s.rolesByPlayer[owner];
        return r ? [r] : [];
      },
      injectCanaries: (_s, ps) => {
        const rolesByPlayer: Record<string, string> = {};
        const canariesByPlayer: Record<string, string[]> = {};
        for (const p of ps) {
          const token = createCanaryToken(p, 'injectedRole');
          rolesByPlayer[p] = token;
          canariesByPlayer[p] = [token];
        }
        return {
          stateWithCanaries: { rolesByPlayer, revealedToAll: false },
          canariesByPlayer,
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('protects hidden prompt responses and votes until reveal phase', () => {
    let state: PromptMatchState = {
      ...createPromptMatchState(players),
      phase: 'answering',
    };

    const secretResponses: Record<string, string> = {};
    const secretVotes: Record<string, string> = {};

    for (const p of players) {
      const resp = createCanaryToken(p, 'promptResp');
      const vote = createCanaryToken(p, 'promptVote');
      secretResponses[p] = resp;
      secretVotes[p] = vote;
      state = submitPromptResponse(state, p, resp);
      state = castPromptVote(state, p, vote);
    }

    const safePromptGame = {
      view: (s: PromptMatchState, viewer: string) => viewPromptStateForPlayer(s, viewer),
    };

    assertNoHiddenInfoLeaks({
      game: safePromptGame,
      players,
      spectators,
      states: [state],
      extractPlayerSecrets: (_s, owner) => [secretResponses[owner]!, secretVotes[owner]!],
    });

    // Negative test: disabling hideResponsesUntilReveal during answering phase MUST fail
    const leakyPromptGame = {
      view: (s: PromptMatchState, viewer: string) =>
        viewPromptStateForPlayer(s, viewer, { hideResponsesUntilReveal: false }),
    };

    expect(() =>
      assertNoHiddenInfoLeaks({
        game: leakyPromptGame,
        players,
        states: [state],
        extractPlayerSecrets: (_s, owner) => [secretResponses[owner]!],
      })
    ).toThrow(/Hidden-information leak detected/);
  });
});

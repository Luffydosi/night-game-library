import type { Game } from './sim.harness';

/**
 * Pure contract-based hidden-information leak verifier matching SPEC.md §2.5.
 * Ensures Game.view(state, viewer) never leaks another player's secret hands,
 * roles, targets, answers, or unrevealed submissions/deck secrets.
 */

export function createCanaryToken(owner: string, slot: string, index = 0): string {
  return `__NGL_CANARY_${owner}_${slot}_${index}__`;
}

function collectStrings(value: unknown, out: string[], seen: Set<object>): void {
  if (typeof value === 'string') {
    out.push(value);
    return;
  }
  if (value === null || typeof value !== 'object') {
    return;
  }
  if (seen.has(value)) {
    return;
  }
  seen.add(value);
  if (Array.isArray(value)) {
    for (const item of value) {
      collectStrings(item, out, seen);
    }
    return;
  }
  for (const [k, v] of Object.entries(value)) {
    out.push(k);
    collectStrings(v, out, seen);
  }
}

export function findLeakedTokens(view: unknown, tokens: readonly string[]): string[] {
  if (tokens.length === 0) return [];
  const strings: string[] = [];
  collectStrings(view, strings, new Set());
  const serialized = JSON.stringify(view) ?? '';
  const leaked = new Set<string>();

  for (const token of tokens) {
    if (!token) continue;
    if (serialized.includes(token) || strings.some((s) => s.includes(token))) {
      leaked.add(token);
    }
  }

  return Array.from(leaked);
}

export function assertNoCanaryLeaks(
  view: unknown,
  forbiddenTokens: readonly string[],
  context = 'view'
): void {
  const leaked = findLeakedTokens(view, forbiddenTokens);
  if (leaked.length > 0) {
    throw new Error(
      `Hidden-information leak detected in ${context}: leaked token(s) [${leaked.join(', ')}]`
    );
  }
}

export interface CanaryInjectionResult<State> {
  stateWithCanaries: State;
  canariesByPlayer: Record<string, readonly string[]>;
  sharedCanaries?: readonly string[];
  expectOwnCanariesVisible?: boolean;
}

export interface LeakCheckOptions<State, Move, Settings> {
  game: Pick<Game<State, Move, Settings>, 'view'>;
  players: readonly string[];
  spectators?: readonly string[];
  states: readonly State[];
  extractPlayerSecrets?: (state: State, owner: string) => readonly string[];
  extractSharedSecrets?: (state: State) => readonly string[];
  injectCanaries?: (state: State, players: readonly string[]) => CanaryInjectionResult<State>;
}

export function assertNoHiddenInfoLeaks<State, Move, Settings>(
  options: LeakCheckOptions<State, Move, Settings>
): void {
  const {
    game,
    players,
    spectators = [],
    states,
    extractPlayerSecrets,
    extractSharedSecrets,
    injectCanaries,
  } = options;

  if (!extractPlayerSecrets && !extractSharedSecrets && !injectCanaries) {
    throw new Error(
      'assertNoHiddenInfoLeaks requires extractPlayerSecrets, extractSharedSecrets, or injectCanaries'
    );
  }

  const allViewers = [...players, ...spectators];

  states.forEach((state, stateIdx) => {
    if (extractPlayerSecrets || extractSharedSecrets) {
      const sharedSecrets = extractSharedSecrets ? extractSharedSecrets(state) : [];
      const secretsByOwner = new Map<string, readonly string[]>();
      if (extractPlayerSecrets) {
        for (const owner of players) {
          secretsByOwner.set(owner, extractPlayerSecrets(state, owner));
        }
      }

      for (const viewer of allViewers) {
        const view = game.view(state, viewer);
        if (sharedSecrets.length > 0) {
          assertNoCanaryLeaks(
            view,
            sharedSecrets,
            `state[${stateIdx}] shared secrets viewed by "${viewer}"`
          );
        }
        for (const [owner, secrets] of secretsByOwner.entries()) {
          if (owner === viewer || secrets.length === 0) continue;
          assertNoCanaryLeaks(
            view,
            secrets,
            `state[${stateIdx}] "${owner}" secrets viewed by "${viewer}"`
          );
        }
      }
    }

    if (injectCanaries) {
      const injected = injectCanaries(state, players);
      const sharedCanaries = injected.sharedCanaries ?? [];

      for (const viewer of allViewers) {
        const view = game.view(injected.stateWithCanaries, viewer);

        if (sharedCanaries.length > 0) {
          assertNoCanaryLeaks(
            view,
            sharedCanaries,
            `state[${stateIdx}] shared canaries viewed by "${viewer}"`
          );
        }

        for (const [owner, canaries] of Object.entries(injected.canariesByPlayer)) {
          if (owner === viewer) {
            if (injected.expectOwnCanariesVisible && canaries.length > 0) {
              const found = findLeakedTokens(view, canaries);
              if (found.length !== canaries.length) {
                const missing = canaries.filter((c) => !found.includes(c));
                throw new Error(
                  `Expected viewer "${viewer}" to see own canaries in state[${stateIdx}], missing [${missing.join(', ')}]`
                );
              }
            }
            continue;
          }

          assertNoCanaryLeaks(
            view,
            canaries,
            `state[${stateIdx}] "${owner}" canaries viewed by "${viewer}"`
          );
        }
      }
    }
  });
}

export function assertSimultaneousSubmissionHidden<State, Move, Settings>(options: {
  game: Pick<Game<State, Move, Settings>, 'view'>;
  players: readonly string[];
  pendingState: State;
  submittedByPlayer: Record<string, readonly string[]>;
  spectators?: readonly string[];
}): void {
  const { game, players, pendingState, submittedByPlayer, spectators = [] } = options;
  assertNoHiddenInfoLeaks({
    game,
    players,
    spectators,
    states: [pendingState],
    extractPlayerSecrets: (_state, owner) => submittedByPlayer[owner] ?? [],
  });
}

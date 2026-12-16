import type { Rng } from '../core/types';

export interface SecretBufferState<T> {
  readonly players: readonly string[];
  readonly submissions: Readonly<Record<string, T>>;
  readonly revealed: boolean;
}

export function createSecretBuffer<T>(
  players: readonly string[]
): SecretBufferState<T> {
  return {
    players: players.slice(),
    submissions: {},
    revealed: false,
  };
}

export function submitSecret<T>(
  buffer: SecretBufferState<T>,
  playerId: string,
  value: T,
  options?: { allowOverwrite?: boolean }
): SecretBufferState<T> {
  if (buffer.revealed) {
    throw new Error('Cannot submit after secrets have been revealed');
  }
  if (!buffer.players.includes(playerId)) {
    throw new Error(`Player "${playerId}" is not part of this secret buffer`);
  }
  const alreadySubmitted = Object.prototype.hasOwnProperty.call(
    buffer.submissions,
    playerId
  );
  if (alreadySubmitted && !(options?.allowOverwrite ?? false)) {
    throw new Error(`Player "${playerId}" has already submitted`);
  }

  return {
    ...buffer,
    submissions: {
      ...buffer.submissions,
      [playerId]: value,
    },
  };
}

export function hasAllSubmitted<T>(buffer: SecretBufferState<T>): boolean {
  return buffer.players.every((p) =>
    Object.prototype.hasOwnProperty.call(buffer.submissions, p)
  );
}

export function revealSecrets<T>(
  buffer: SecretBufferState<T>
): SecretBufferState<T> {
  return {
    ...buffer,
    revealed: true,
  };
}

export function resetSecretBuffer<T>(
  buffer: SecretBufferState<T>
): SecretBufferState<T> {
  return {
    players: buffer.players.slice(),
    submissions: {},
    revealed: false,
  };
}

export interface SecretBufferView<T> {
  readonly players: readonly string[];
  readonly revealed: boolean;
  readonly submittedBy: Readonly<Record<string, boolean>>;
  readonly ownSubmission: T | null;
  readonly submissions: Readonly<Record<string, T>> | null;
}

/**
 * Public/player-safe view of simultaneous submissions.
 * Before reveal, exposes ONLY `submittedBy: Record<string, boolean>` and `ownSubmission`,
 * guaranteeing zero secret leaks to other players or spectators.
 */
export function viewSecretBuffer<T>(
  buffer: SecretBufferState<T>,
  viewerId: string
): SecretBufferView<T> {
  const submittedBy: Record<string, boolean> = {};
  for (const p of buffer.players) {
    submittedBy[p] = Object.prototype.hasOwnProperty.call(buffer.submissions, p);
  }

  const ownSubmission = Object.prototype.hasOwnProperty.call(
    buffer.submissions,
    viewerId
  )
    ? buffer.submissions[viewerId]!
    : null;

  return {
    players: buffer.players.slice(),
    revealed: buffer.revealed,
    submittedBy,
    ownSubmission,
    submissions: buffer.revealed ? { ...buffer.submissions } : null,
  };
}

export interface RoleAssignmentState<R extends string = string> {
  readonly rolesByPlayer: Readonly<Record<string, R>>;
  readonly revealedToAll: boolean;
}

export function assignSecretRoles<R extends string>(
  players: readonly string[],
  roles: readonly R[],
  rng: Rng
): RoleAssignmentState<R> {
  if (roles.length < players.length) {
    throw new RangeError(
      `Not enough roles (${roles.length}) for ${players.length} players`
    );
  }
  const shuffledRoles = rng.shuffle(roles).slice(0, players.length);
  const rolesByPlayer: Record<string, R> = {};
  for (let i = 0; i < players.length; i++) {
    rolesByPlayer[players[i]!] = shuffledRoles[i]!;
  }
  return {
    rolesByPlayer,
    revealedToAll: false,
  };
}

export interface SecretRoleView<R extends string = string> {
  readonly ownRole: R | null;
  readonly visibleRoles: Readonly<Record<string, R>>;
  readonly revealedToAll: boolean;
}

/**
 * Filter asymmetric role assignments for a specific viewer.
 * Never reveals other players' roles unless `revealedToAll` is true or
 * the viewer and peer share a role listed in `peerVisibleRoles`.
 */
export function viewSecretRole<R extends string>(
  state: RoleAssignmentState<R>,
  viewerId: string,
  options?: { peerVisibleRoles?: readonly R[] }
): SecretRoleView<R> {
  const ownRole = Object.prototype.hasOwnProperty.call(state.rolesByPlayer, viewerId)
    ? state.rolesByPlayer[viewerId]!
    : null;

  if (state.revealedToAll) {
    return {
      ownRole,
      visibleRoles: { ...state.rolesByPlayer },
      revealedToAll: true,
    };
  }

  const visibleRoles: Record<string, R> = {};
  if (ownRole !== null) {
    visibleRoles[viewerId] = ownRole;
    if (options?.peerVisibleRoles?.includes(ownRole)) {
      for (const [playerId, role] of Object.entries(state.rolesByPlayer)) {
        if (role === ownRole) {
          visibleRoles[playerId] = role;
        }
      }
    }
  }

  return {
    ownRole,
    visibleRoles,
    revealedToAll: false,
  };
}

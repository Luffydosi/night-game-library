import {
  castSkipVote,
  createSkipVote,
  drawQuestionCard,
  type LowCardWarning,
  type QuestionCard,
  type QuestionFilter,
  type QuestionPlayer,
  type SkipVoteState,
} from '../core/questionBank';
import type { Rng } from '../core/types';

export type PromptPhase =
  | 'drawing'
  | 'active'
  | 'skip_vote'
  | 'answering'
  | 'voting'
  | 'reveal'
  | 'finished';

export interface PromptHistoryEntry {
  readonly round: number;
  readonly playerId: string;
  readonly cardId: string;
  readonly skipped: boolean;
}

export interface PromptMatchState {
  readonly players: readonly string[];
  readonly activeIndex: number;
  readonly round: number;
  readonly maxRounds: number;
  readonly phase: PromptPhase;
  readonly currentCard: QuestionCard | null;
  readonly seenCardIds: readonly string[];
  readonly skipVote: SkipVoteState | null;
  readonly responses: Readonly<Record<string, string>>;
  readonly votes: Readonly<Record<string, string>>;
  readonly scores: Readonly<Record<string, number>>;
  readonly lowCardWarning: LowCardWarning | null;
  readonly history: readonly PromptHistoryEntry[];
}

export function createPromptMatchState(
  players: readonly string[],
  options?: { maxRounds?: number; initialPhase?: PromptPhase }
): PromptMatchState {
  if (players.length === 0) {
    throw new RangeError('createPromptMatchState requires at least 1 player');
  }
  const scores: Record<string, number> = {};
  for (const p of players) {
    scores[p] = 0;
  }
  return {
    players: players.slice(),
    activeIndex: 0,
    round: 1,
    maxRounds: options?.maxRounds ?? players.length * 3,
    phase: options?.initialPhase ?? 'drawing',
    currentCard: null,
    seenCardIds: [],
    skipVote: null,
    responses: {},
    votes: {},
    scores,
    lowCardWarning: null,
    history: [],
  };
}

export function currentPromptPlayer(state: PromptMatchState): string {
  return state.players[state.activeIndex]!;
}

export function drawNextPrompt(
  state: PromptMatchState,
  bank: readonly QuestionCard[],
  filter: QuestionFilter,
  questionPlayers: readonly QuestionPlayer[],
  seenExternal: ReadonlySet<string>,
  rng: Rng,
  nextPhase: PromptPhase = 'active'
): { state: PromptMatchState; releasedReserveCardId: string | null } {
  const combinedSeen = new Set<string>(seenExternal);
  for (const id of state.seenCardIds) {
    combinedSeen.add(id);
  }

  const drawResult = drawQuestionCard(
    bank,
    filter,
    questionPlayers,
    combinedSeen,
    rng
  );

  if (drawResult.card === null) {
    return {
      state: {
        ...state,
        currentCard: null,
        phase: 'finished',
        skipVote: null,
        lowCardWarning: drawResult.lowCardWarning,
      },
      releasedReserveCardId: null,
    };
  }

  return {
    state: {
      ...state,
      phase: nextPhase,
      currentCard: drawResult.card,
      seenCardIds: [...state.seenCardIds, drawResult.card.id],
      skipVote: null,
      responses: {},
      votes: {},
      lowCardWarning: drawResult.lowCardWarning,
    },
    releasedReserveCardId: drawResult.releasedReserveCardId,
  };
}

export function requestPromptSkip(
  state: PromptMatchState,
  requesterId: string
): PromptMatchState {
  if (state.phase !== 'active' && state.phase !== 'answering') {
    throw new Error(`Cannot request skip during phase "${state.phase}"`);
  }
  if (requesterId !== currentPromptPlayer(state)) {
    throw new Error(`Only active player "${currentPromptPlayer(state)}" can request a skip`);
  }
  const skipVote = createSkipVote(requesterId, state.players);
  return {
    ...state,
    phase: 'skip_vote',
    skipVote,
  };
}

export function votePromptSkip(
  state: PromptMatchState,
  voterId: string,
  accept: boolean
): PromptMatchState {
  if (state.phase !== 'skip_vote' || !state.skipVote) {
    return state;
  }
  const updatedVote = castSkipVote(state.skipVote, voterId, accept);
  if (updatedVote.status === 'declined') {
    return {
      ...state,
      phase: 'active',
      skipVote: null,
    };
  }
  return {
    ...state,
    skipVote: updatedVote,
  };
}

/**
 * Apply an accepted skip by recording the skipped card in history and drawing a replacement
 * card for the SAME player.
 */
export function resolveAcceptedSkipWithDraw(
  state: PromptMatchState,
  bank: readonly QuestionCard[],
  filter: QuestionFilter,
  questionPlayers: readonly QuestionPlayer[],
  seenExternal: ReadonlySet<string>,
  rng: Rng
): { state: PromptMatchState; releasedReserveCardId: string | null } {
  if (!state.skipVote || state.skipVote.status !== 'accepted') {
    throw new Error('Skip vote has not been accepted');
  }
  const history = state.currentCard
    ? [
        ...state.history,
        {
          round: state.round,
          playerId: currentPromptPlayer(state),
          cardId: state.currentCard.id,
          skipped: true,
        },
      ]
    : state.history;

  return drawNextPrompt(
    { ...state, history },
    bank,
    filter,
    questionPlayers,
    seenExternal,
    rng,
    'active'
  );
}

export function submitPromptResponse(
  state: PromptMatchState,
  playerId: string,
  response: string
): PromptMatchState {
  if (!state.players.includes(playerId)) {
    throw new Error(`Unknown player "${playerId}"`);
  }
  return {
    ...state,
    responses: {
      ...state.responses,
      [playerId]: response,
    },
  };
}

export function castPromptVote(
  state: PromptMatchState,
  voterId: string,
  target: string
): PromptMatchState {
  if (!state.players.includes(voterId)) {
    throw new Error(`Unknown voter "${voterId}"`);
  }
  return {
    ...state,
    votes: {
      ...state.votes,
      [voterId]: target,
    },
  };
}

export function revealPromptRound(
  state: PromptMatchState,
  scoreDelta: Readonly<Record<string, number>> = {}
): PromptMatchState {
  const scores: Record<string, number> = { ...state.scores };
  for (const [playerId, delta] of Object.entries(scoreDelta)) {
    scores[playerId] = (scores[playerId] ?? 0) + delta;
  }

  const history = state.currentCard
    ? [
        ...state.history,
        {
          round: state.round,
          playerId: currentPromptPlayer(state),
          cardId: state.currentCard.id,
          skipped: false,
        },
      ]
    : state.history;

  return {
    ...state,
    phase: 'reveal',
    scores,
    history,
  };
}

export function advancePromptRound(state: PromptMatchState): PromptMatchState {
  if (state.round >= state.maxRounds) {
    return {
      ...state,
      phase: 'finished',
      skipVote: null,
    };
  }
  const nextIndex = (state.activeIndex + 1) % state.players.length;
  return {
    ...state,
    activeIndex: nextIndex,
    round: state.round + 1,
    phase: 'drawing',
    currentCard: null,
    skipVote: null,
    responses: {},
    votes: {},
  };
}

export interface PromptPlayerView {
  readonly players: readonly string[];
  readonly activePlayerId: string;
  readonly round: number;
  readonly maxRounds: number;
  readonly phase: PromptPhase;
  readonly currentCard: QuestionCard | null;
  readonly skipVote: SkipVoteState | null;
  readonly respondedBy: Readonly<Record<string, boolean>>;
  readonly votedBy: Readonly<Record<string, boolean>>;
  readonly ownResponse: string | null;
  readonly ownVote: string | null;
  readonly responses: Readonly<Record<string, string>> | null;
  readonly votes: Readonly<Record<string, string>> | null;
  readonly scores: Readonly<Record<string, number>>;
  readonly lowCardWarning: LowCardWarning | null;
}

export function viewPromptStateForPlayer(
  state: PromptMatchState,
  viewerId: string,
  options?: {
    hideResponsesUntilReveal?: boolean;
    hideVotesUntilReveal?: boolean;
  }
): PromptPlayerView {
  const hideResponses =
    (options?.hideResponsesUntilReveal ?? true) &&
    state.phase !== 'reveal' &&
    state.phase !== 'finished';
  const hideVotes =
    (options?.hideVotesUntilReveal ?? true) &&
    state.phase !== 'reveal' &&
    state.phase !== 'finished';

  const respondedBy: Record<string, boolean> = {};
  const votedBy: Record<string, boolean> = {};
  for (const p of state.players) {
    respondedBy[p] = Object.prototype.hasOwnProperty.call(state.responses, p);
    votedBy[p] = Object.prototype.hasOwnProperty.call(state.votes, p);
  }

  return {
    players: state.players.slice(),
    activePlayerId: currentPromptPlayer(state),
    round: state.round,
    maxRounds: state.maxRounds,
    phase: state.phase,
    currentCard: state.currentCard,
    skipVote: state.skipVote,
    respondedBy,
    votedBy,
    ownResponse: Object.prototype.hasOwnProperty.call(state.responses, viewerId)
      ? state.responses[viewerId]!
      : null,
    ownVote: Object.prototype.hasOwnProperty.call(state.votes, viewerId)
      ? state.votes[viewerId]!
      : null,
    responses: hideResponses ? null : { ...state.responses },
    votes: hideVotes ? null : { ...state.votes },
    scores: { ...state.scores },
    lowCardWarning: state.lowCardWarning,
  };
}

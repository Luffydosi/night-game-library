import { describe, expect, it } from 'vitest';
import { type QuestionCard, type QuestionPlayer } from '../core/questionBank';
import { createSeededRng } from '../core/rng';
import {
  advancePromptRound,
  castPromptVote,
  createPromptMatchState,
  currentPromptPlayer,
  drawNextPrompt,
  requestPromptSkip,
  resolveAcceptedSkipWithDraw,
  revealPromptRound,
  submitPromptResponse,
  viewPromptStateForPlayer,
  votePromptSkip,
} from './index';

describe('prompts engine state machine', () => {
  const bank: QuestionCard[] = Array.from({ length: 10 }, (_, i) => ({
    id: `c-${i}`,
    game: 'most-likely-to',
    level: 'easy',
    mode: 'veg',
    kind: 'prompt',
    text: `Prompt ${i}`,
    isReserve: false,
  }));
  const players: QuestionPlayer[] = [
    { id: 'p1', nonvegOk: false },
    { id: 'p2', nonvegOk: false },
    { id: 'p3', nonvegOk: false },
  ];
  const filter = {
    game: 'most-likely-to',
    level: 'easy' as const,
    mode: 'veg' as const,
    kind: 'prompt' as const,
  };

  it('runs draw -> skip vote -> replacement draw -> answer/vote -> reveal -> advance without leaks', () => {
    const rng = createSeededRng('prompts-fsm');
    let state = createPromptMatchState(['p1', 'p2', 'p3'], { maxRounds: 3 });

    state = drawNextPrompt(state, bank, filter, players, new Set(), rng).state;
    expect(state.phase).toBe('active');
    expect(currentPromptPlayer(state)).toBe('p1');
    const firstCardId = state.currentCard!.id;

    // Request skip and accept
    state = requestPromptSkip(state, 'p1');
    expect(state.phase).toBe('skip_vote');
    state = votePromptSkip(state, 'p2', true);
    state = votePromptSkip(state, 'p3', true);
    expect(state.skipVote?.status).toBe('accepted');

    state = resolveAcceptedSkipWithDraw(
      state,
      bank,
      filter,
      players,
      new Set(),
      rng
    ).state;
    expect(state.phase).toBe('active');
    expect(currentPromptPlayer(state)).toBe('p1');
    expect(state.currentCard!.id).not.toBe(firstCardId);
    expect(state.lowCardWarning).not.toBeNull();

    // Responses & votes hidden before reveal
    state = submitPromptResponse(state, 'p1', 'secret-answer-p1');
    state = submitPromptResponse(state, 'p2', 'secret-answer-p2');
    state = castPromptVote(state, 'p1', 'p2');

    const viewP2 = viewPromptStateForPlayer(state, 'p2');
    expect(viewP2.ownResponse).toBe('secret-answer-p2');
    expect(viewP2.responses).toBeNull();
    expect(viewP2.votes).toBeNull();
    expect(JSON.stringify(viewP2)).not.toContain('secret-answer-p1');

    state = revealPromptRound(state, { p2: 1 });
    const revealedView = viewPromptStateForPlayer(state, 'p1');
    expect(revealedView.responses).toEqual({
      p1: 'secret-answer-p1',
      p2: 'secret-answer-p2',
    });

    state = advancePromptRound(state);
    expect(state.round).toBe(2);
    expect(currentPromptPlayer(state)).toBe('p2');
    expect(state.phase).toBe('drawing');
  });
});

import { describe, expect, it } from 'vitest';
import { ALL_QUESTION_CARDS } from '../../../content/src/index';
import {
  castSkipVote,
  collectSeenCardIds,
  createSkipVote,
  drawQuestionCard,
  isSingleTargetQuestionGame,
  releaseReserveCard,
  resolveEffectiveModeAndLevel,
  type QuestionCard,
  type QuestionPlayer,
} from './questionBank';
import { createSeededRng } from './rng';

function makeBank(
  game: string,
  level: QuestionCard['level'],
  kind: QuestionCard['kind'],
  vegCount: number,
  nonvegCount: number,
  reserveCount = 0
): QuestionCard[] {
  const cards: QuestionCard[] = [];
  for (let i = 0; i < vegCount; i++) {
    cards.push({
      id: `${game}-${level}-veg-${kind}-${i}`,
      game,
      level,
      mode: 'veg',
      kind,
      text: `Veg ${kind} ${i}`,
      isReserve: false,
    });
  }
  for (let i = 0; i < nonvegCount; i++) {
    cards.push({
      id: `${game}-${level}-nonveg-${kind}-${i}`,
      game,
      level,
      mode: 'nonveg',
      kind,
      text: `Nonveg ${kind} ${i}`,
      isReserve: false,
    });
  }
  for (let i = 0; i < reserveCount; i++) {
    cards.push({
      id: `${game}-${level}-nonveg-${kind}-res-${i}`,
      game,
      level,
      mode: 'nonveg',
      kind,
      text: `Reserve Nonveg ${kind} ${i}`,
      isReserve: true,
    });
  }
  return cards;
}

describe('questionBank Sec 16 + Sec 19 engine', () => {
  it('enforces room-wide private nonveg opt-in gate and downgrades wild -> hard when !adult', () => {
    const mixedPlayers: QuestionPlayer[] = [
      { id: 'u1', nonvegOk: true },
      { id: 'u2', nonvegOk: false },
    ];
    expect(resolveEffectiveModeAndLevel('wild', 'nonveg', mixedPlayers)).toEqual({
      adult: false,
      effectiveMode: 'veg',
      effectiveLevel: 'hard',
    });

    const allOptedIn: QuestionPlayer[] = [
      { id: 'u1', nonvegOk: true },
      { id: 'u2', nonvegOk: true },
    ];
    expect(resolveEffectiveModeAndLevel('wild', 'nonveg', allOptedIn)).toEqual({
      adult: true,
      effectiveMode: 'nonveg',
      effectiveLevel: 'wild',
    });

    const bank: QuestionCard[] = [
      ...makeBank('truth-or-dare', 'hard', 'truth', 5, 5),
      ...makeBank('truth-or-dare', 'wild', 'truth', 0, 5),
    ];
    const rng = createSeededRng('downgrade-check');
    const draw = drawQuestionCard(
      bank,
      { game: 'truth-or-dare', level: 'wild', mode: 'nonveg', kind: 'truth' },
      mixedPlayers,
      new Set(),
      rng
    );

    expect(draw.adult).toBe(false);
    expect(draw.effectiveLevel).toBe('hard');
    expect(draw.effectiveMode).toBe('veg');
    expect(draw.card?.level).toBe('hard');
    expect(draw.card?.mode).toBe('veg');
  });

  it('draws approximately 70% nonveg and 30% veg in adult mode and falls back when one pool empties', () => {
    const bank = makeBank('truth-or-dare', 'medium', 'truth', 40, 40);
    const players: QuestionPlayer[] = [
      { id: 'u1', nonvegOk: true },
      { id: 'u2', nonvegOk: true },
    ];
    const rng = createSeededRng('70-30-distribution');

    let nonvegDraws = 0;
    const trials = 1000;
    for (let i = 0; i < trials; i++) {
      const res = drawQuestionCard(
        bank,
        { game: 'truth-or-dare', level: 'medium', mode: 'nonveg', kind: 'truth' },
        players,
        new Set(),
        rng
      );
      expect(res.card).not.toBeNull();
      if (res.card!.mode === 'nonveg') nonvegDraws++;
    }

    const ratio = nonvegDraws / trials;
    expect(ratio).toBeGreaterThan(0.64);
    expect(ratio).toBeLessThan(0.76);

    // Fallback to veg when all nonveg cards are seen
    const seenAllNonveg = new Set(
      bank.filter((c) => c.mode === 'nonveg').map((c) => c.id)
    );
    const fallback = drawQuestionCard(
      bank,
      { game: 'truth-or-dare', level: 'medium', mode: 'nonveg', kind: 'truth' },
      players,
      seenAllNonveg,
      rng
    );
    expect(fallback.card?.mode).toBe('veg');
  });

  it('tracks single-target vs group-wide card_seen scope accurately', () => {
    expect(isSingleTargetQuestionGame('truth-or-dare')).toBe(true);
    expect(isSingleTargetQuestionGame('spin-the-bottle')).toBe(true);
    expect(isSingleTargetQuestionGame('hot-seat')).toBe(true);
    expect(isSingleTargetQuestionGame('never-have-i-ever')).toBe(false);
    expect(isSingleTargetQuestionGame('would-you-rather')).toBe(false);

    const seenByUser = {
      u1: ['c1', 'c2'],
      u2: ['c3'],
      u3: ['c4'],
    };

    const singleSeen = collectSeenCardIds(
      'truth-or-dare',
      'u2',
      ['u1', 'u2', 'u3'],
      seenByUser
    );
    expect(Array.from(singleSeen)).toEqual(['c3']);

    const groupSeen = collectSeenCardIds(
      'never-have-i-ever',
      'u2',
      ['u1', 'u2', 'u3'],
      seenByUser
    );
    expect(Array.from(groupSeen).sort()).toEqual(['c1', 'c2', 'c3', 'c4']);
  });

  it('releases 1 matching reserve card per draw and emits lowCardWarning when unseen < 30', () => {
    const initialBank = makeBank('truth-or-dare', 'easy', 'dare', 10, 20, 11);
    // Total nonveg active+reserve = 31; after drawing 1 nonveg -> 30 (no warning); after drawing 2nd -> 29 (<30 warning!)
    const players: QuestionPlayer[] = [
      { id: 'u1', nonvegOk: true },
      { id: 'u2', nonvegOk: true },
    ];
    const seen = new Set<string>();
    const rng = createSeededRng('reserve-release');

    let bank = initialBank;
    // Force only nonveg unseen left by marking veg as seen so deterministic nonveg count drops
    for (const c of bank) {
      if (c.mode === 'veg') seen.add(c.id);
    }

    const first = drawQuestionCard(
      bank,
      { game: 'truth-or-dare', level: 'easy', mode: 'nonveg', kind: 'dare' },
      players,
      seen,
      rng
    );
    expect(first.card).not.toBeNull();
    expect(first.releasedReserveCardId).toBe('truth-or-dare-easy-nonveg-dare-res-0');
    expect(first.remaining).toBe(30);
    expect(first.lowCardWarning).toBeNull();

    seen.add(first.card!.id);
    bank = releaseReserveCard(bank, first.releasedReserveCardId!);

    const second = drawQuestionCard(
      bank,
      { game: 'truth-or-dare', level: 'easy', mode: 'nonveg', kind: 'dare' },
      players,
      seen,
      rng
    );
    expect(second.card).not.toBeNull();
    expect(second.releasedReserveCardId).toBe('truth-or-dare-easy-nonveg-dare-res-1');
    expect(second.remaining).toBe(29);
    expect(second.lowCardWarning).toEqual({
      game: 'truth-or-dare',
      level: 'easy',
      mode: 'nonveg',
      remaining: 29,
    });
  });

  it('draws all 100 imported+reserve cards from @ngl/content without repeating and returns null when exhausted', () => {
    const players: QuestionPlayer[] = [
      { id: 'p1', nonvegOk: true },
      { id: 'p2', nonvegOk: true },
    ];
    const seen = new Set<string>();
    const rng = createSeededRng('full-drain');

    const todCards = ALL_QUESTION_CARDS.filter(
      (c) => c.game === 'truth-or-dare' && c.level === 'easy' && c.kind === 'truth'
    );
    expect(todCards).toHaveLength(100);

    let bank = ALL_QUESTION_CARDS.slice();
    for (let i = 0; i < todCards.length; i++) {
      const res = drawQuestionCard(
        bank,
        { game: 'truth-or-dare', level: 'easy', mode: 'nonveg', kind: 'truth' },
        players,
        seen,
        rng
      );
      expect(res.card).not.toBeNull();
      expect(seen.has(res.card!.id)).toBe(false);
      seen.add(res.card!.id);
      if (res.releasedReserveCardId) {
        bank = releaseReserveCard(bank, res.releasedReserveCardId);
      }
    }

    const exhausted = drawQuestionCard(
      bank,
      { game: 'truth-or-dare', level: 'easy', mode: 'nonveg', kind: 'truth' },
      players,
      seen,
      rng
    );
    expect(exhausted.card).toBeNull();
  });

  it('handles skip-request voting for 2p partner accept and 3-5p majority', () => {
    // 2p: partner accept => accepted; partner decline => declined
    let vote2p = createSkipVote('u1', ['u1', 'u2']);
    expect(vote2p.status).toBe('pending');
    expect(castSkipVote(vote2p, 'u2', true).status).toBe('accepted');
    expect(castSkipVote(vote2p, 'u2', false).status).toBe('declined');

    // 4p (3 other voters): needs 2 accepts
    let vote4p = createSkipVote('u1', ['u1', 'u2', 'u3', 'u4']);
    vote4p = castSkipVote(vote4p, 'u2', false);
    expect(vote4p.status).toBe('pending');
    vote4p = castSkipVote(vote4p, 'u3', true);
    expect(vote4p.status).toBe('pending');
    vote4p = castSkipVote(vote4p, 'u4', true);
    expect(vote4p.status).toBe('accepted');
  });
});

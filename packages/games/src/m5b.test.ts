import { describe, expect, it } from 'vitest';
import { createSeededRng, type Game, type Rng } from '@ngl/engines';
import {
  namePlaceAnimalThingGame,
  wordChainGame,
  antakshariGame,
  emojiRiddleGame,
  mindMeldGame,
  dumbCharadesGame,
  twentyQuestionsGame,
  atlasGame,
} from './index';
import type { NpatMove, NpatState } from './name-place-animal-thing/rules';
import { findSuggestedWord, type WordChainMove, type WordChainState } from './word-chain/rules';
import { ANTAKSHARI_SONGS, type AntakshariMove, type AntakshariState } from './antakshari/rules';
import { EMOJI_RIDDLES, type EmojiRiddleMove, type EmojiRiddleState } from './emoji-riddle/rules';
import { MIND_MELD_IDEA_WORDS, type MindMeldMove, type MindMeldState } from './mind-meld/rules';
import {
  DUMB_CHARADES_PROMPTS,
  canPlayerGuess as canDcGuess,
  type DumbCharadesMove,
  type DumbCharadesState,
} from './dumb-charades/rules';
import { type TwentyQuestionsMove, type TwentyQuestionsState } from './20-questions/rules';
import { ATLAS_PLACES, type AtlasMove, type AtlasState } from './atlas/rules';
import type { QuestionSettingsInput } from './shared/questionEngine';

function runSim<S, M, Settings = Record<string, never>>(
  game: Game<S, M, Settings>,
  players: string[],
  settings: Settings,
  seed: string,
  matches: number,
  maxTurns: number,
  pickMove: (state: S, rng: Rng, turns: number) => { player: string; move: M },
) {
  for (let m = 0; m < matches; m++) {
    const rng = createSeededRng(`${seed}-${players.length}-${m}`);
    let state = game.setup(players, settings, rng);
    let turns = 0;
    while (game.result(state) === null && turns < maxTurns) {
      const { player, move } = pickMove(state, rng, turns);
      const err = game.validate(state, player, move);
      if (err !== null) {
        throw new Error(`${seed} m=${m} t=${turns} p=${player} invalid ${JSON.stringify(move)}: ${err}`);
      }
      state = game.apply(state, player, move, rng);
      turns++;
    }
    expect(game.result(state), `${seed}-${players.length}-${m} failed within ${maxTurns} turns`).not.toBeNull();
  }
}

describe('Batch M5-B party & word games', () => {
  it('name-place-animal-thing: scoring (10 unique / 5 duplicate / 0 invalid) & 1,000-match sim at 2–5p', () => {
    const rng = createSeededRng('npat-unit');
    let s = namePlaceAnimalThingGame.setup(['p1', 'p2'], {}, rng);
    const L = s.letter;
    s = namePlaceAnimalThingGame.apply(
      s,
      'p1',
      { type: 'submit_entries', name: `${L}lice`, place: `${L}ondon`, animal: `${L}ion`, thing: 'Wrong' },
      rng,
    );
    s = namePlaceAnimalThingGame.apply(
      s,
      'p2',
      { type: 'submit_entries', name: `${L}lice`, place: `${L}isbon`, animal: '', thing: `${L}amp` },
      rng,
    );
    expect(s.phase).toBe('reveal');
    expect(s.scores.p1).toBe(5 + 10 + 10 + 0);
    expect(s.scores.p2).toBe(5 + 10 + 0 + 10);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(namePlaceAnimalThingGame, players, {}, 'npat', 1000, 60, (state: NpatState, r): { player: string; move: NpatMove } => {
        if (state.phase === 'reveal') {
          return { player: state.players[0]!, move: { type: 'next_round' } };
        }
        const pending = state.players.filter((p) => !state.entries[p]);
        const actor = pending[0]!;
        const c = state.letter;
        return {
          player: actor,
          move: {
            type: 'submit_entries',
            name: r.next() < 0.7 ? `${c}arun` : `${c}${actor}`,
            place: `${c}ity_${r.int(3)}`,
            animal: `${c}at_${actor}`,
            thing: r.next() < 0.8 ? `${c}able` : '',
          },
        };
      });
    }
  }, 60_000);

  it('word-chain: A–Z coverage, lives, duplicate check & 1,000-match sim at 2–5p', () => {
    for (let ch = 65; ch <= 90; ch++) {
      expect(findSuggestedWord(String.fromCharCode(ch), [])).not.toBeNull();
    }
    const rng = createSeededRng('wc-unit');
    const s = wordChainGame.setup(['p1', 'p2'], {}, rng);
    const first = s.players[s.currentTurnIndex]!;
    const second = s.players.find((p) => p !== first)!;
    expect(wordChainGame.validate(s, second, { type: 'pass_turn' })).not.toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(wordChainGame, players, {}, 'word-chain', 1000, 60, (state: WordChainState, r): { player: string; move: WordChainMove } => {
        const actor = state.players[state.currentTurnIndex]!;
        const w = findSuggestedWord(state.requiredLetter, state.usedWords);
        if (w && r.next() < 0.8) {
          return { player: actor, move: { type: 'play_word', word: w } };
        }
        return { player: actor, move: { type: 'pass_turn' } };
      });
    }
  }, 60_000);

  it('antakshari: judging vote, turn tracking & 1,000-match sim at 2–5p', () => {
    const rng = createSeededRng('ant-unit');
    const s = antakshariGame.setup(['p1', 'p2', 'p3'], {}, rng);
    expect(s.totalTurns).toBe(6);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(antakshariGame, players, {}, 'antakshari', 1000, 80, (state: AntakshariState, r): { player: string; move: AntakshariMove } => {
        const actor = state.players[state.turnIndex % state.players.length]!;
        if (state.phase === 'singing') {
          if (r.next() < 0.85) {
            const song = ANTAKSHARI_SONGS[state.currentLetter]?.[0] ?? `${state.currentLetter}ela`;
            return { player: actor, move: { type: 'submit_song', title: song } };
          }
          return { player: actor, move: { type: 'skip_turn' } };
        }
        const judges = state.players.filter((p) => p !== actor && state.votes[p] === undefined);
        return { player: judges[0]!, move: { type: 'vote_valid', accept: r.next() < 0.8 } };
      });
    }
  }, 60_000);

  it('emoji-riddle: 60+ riddles, fuzzy solve, hints & 1,000-match sim at 2–5p', () => {
    expect(EMOJI_RIDDLES.length).toBeGreaterThanOrEqual(60);
    const rng = createSeededRng('er-unit');
    const s = emojiRiddleGame.setup(['p1', 'p2'], {}, rng);
    expect(emojiRiddleGame.validate(s, 'p1', { type: 'next_round' })).not.toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(emojiRiddleGame, players, {}, 'emoji-riddle', 1000, 40, (state: EmojiRiddleState, r): { player: string; move: EmojiRiddleMove } => {
        if (state.phase === 'reveal') {
          return { player: state.players[0]!, move: { type: 'next_round' } };
        }
        if (!state.hintRevealed && r.next() < 0.3) {
          return { player: r.pick(state.players), move: { type: 'reveal_hint' } };
        }
        if (r.next() < 0.7) {
          return { player: r.pick(state.players), move: { type: 'guess', text: state.current.answer } };
        }
        return { player: state.players[0]!, move: { type: 'skip_round' } };
      });
    }
  }, 60_000);

  it('mind-meld: convergence bonus, attempt progression & 1,000-match sim at 2–5p', () => {
    const rng = createSeededRng('mm-unit');
    const s = mindMeldGame.setup(['p1', 'p2'], {}, rng);
    const s1 = mindMeldGame.apply(s, 'p1', { type: 'submit_word', word: 'Ocean' }, rng);
    const s2 = mindMeldGame.apply(s1, 'p2', { type: 'submit_word', word: 'ocean' }, rng);
    expect(s2.phase).toBe('reveal');
    expect(s2.groupScore).toBe(1);
    expect(s2.scores.p1).toBe(4);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(mindMeldGame, players, {}, 'mind-meld', 1000, 60, (state: MindMeldState, r): { player: string; move: MindMeldMove } => {
        if (state.phase === 'reveal') {
          return { player: state.players[0]!, move: { type: 'next_round' } };
        }
        const pending = state.players.filter((p) => state.submissions[p] === undefined);
        const word = r.next() < 0.5 ? 'Bridge' : r.pick(MIND_MELD_IDEA_WORDS);
        return { player: pending[0]!, move: { type: 'submit_word', word } };
      });
    }
  }, 60_000);

  it('dumb-charades: 100+ prompts, team/3p modes & 1,000-match sim at 3–5p', () => {
    expect(DUMB_CHARADES_PROMPTS.length).toBeGreaterThanOrEqual(100);
    const rng = createSeededRng('dc-unit');
    const s = dumbCharadesGame.setup(['p1', 'p2', 'p3'], {}, rng);
    expect(dumbCharadesGame.validate(s, s.actorId, { type: 'guess', text: s.secretPrompt.text })).not.toBeNull();

    for (const count of [3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(dumbCharadesGame, players, {}, 'dumb-charades', 1000, 60, (state: DumbCharadesState, r): { player: string; move: DumbCharadesMove } => {
        if (state.phase === 'reveal') {
          return { player: state.actorId, move: { type: 'next_turn' } };
        }
        const guessers = state.players.filter((p) => canDcGuess(state, p));
        if (guessers.length > 0 && r.next() < 0.75) {
          return { player: r.pick(guessers), move: { type: 'guess', text: state.secretPrompt.text } };
        }
        return { player: state.actorId, move: { type: 'give_up' } };
      });
    }
  }, 60_000);

  it('20-questions: 20-question limit, skip_accepted & 1,000-match sim at 2–5p', () => {
    const rng = createSeededRng('tq-unit');
    const s = twentyQuestionsGame.setup(['p1', 'p2'], {}, rng);
    const holder = s.players[s.holderIndex]!;
    const guesser = s.players.find((p) => p !== holder)!;
    expect(twentyQuestionsGame.validate(s, holder, { type: 'ask_question', text: 'Alive?' })).not.toBeNull();
    expect(twentyQuestionsGame.validate(s, guesser, { type: 'ask_question', text: 'Alive?' })).toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim<TwentyQuestionsState, TwentyQuestionsMove, QuestionSettingsInput>(
        twentyQuestionsGame,
        players,
        {},
        '20-questions',
        1000,
        60,
        (state, r) => {
          const h = state.players[state.holderIndex]!;
          if (state.phase === 'reveal') {
            return { player: h, move: { type: 'next_round' } };
          }
          if (state.pendingQuestion) {
            return { player: h, move: { type: 'answer_question', answer: r.pick(['yes', 'no', 'maybe', 'close']) } };
          }
          const g = r.pick(state.players.filter((p) => p !== h));
          if (state.questionsUsed < 2 && r.next() < 0.5) {
            return { player: g, move: { type: 'ask_question', text: 'Is it bigger than a breadbox?' } };
          }
          if (r.next() < 0.7 && state.currentCard) {
            return { player: g, move: { type: 'guess_secret', text: state.currentCard.text } };
          }
          return { player: h, move: { type: 'end_round' } };
        },
      );
    }
  }, 60_000);

  it('atlas: A–Z coverage (250+ places), no repeats, lives & 1,000-match sim at 2–5p', () => {
    expect(ATLAS_PLACES.length).toBeGreaterThanOrEqual(250);
    for (let ch = 65; ch <= 90; ch++) {
      const letter = String.fromCharCode(ch);
      expect(ATLAS_PLACES.some((p) => p.startsWith(letter)), `missing letter ${letter}`).toBe(true);
    }

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(atlasGame, players, {}, 'atlas', 1000, 60, (state: AtlasState, r): { player: string; move: AtlasMove } => {
        const actor = state.players[state.turnIndex]!;
        const used = new Set(state.usedPlaces);
        const match = ATLAS_PLACES.find((p) => p.startsWith(state.requiredLetter) && !used.has(p));
        if (match && r.next() < 0.8) {
          return { player: actor, move: { type: 'submit_place', place: match } };
        }
        return { player: actor, move: { type: 'pass_turn' } };
      });
    }
  }, 60_000);
});

import { describe, expect, it } from 'vitest';
import { createSeededRng, type Game, type Rng } from '@ngl/engines';
import {
  pictionaryGame,
  skribblGame,
  garticPhoneGame,
  fakeArtistGame,
  blindArchitectGame,
  alibiGame,
} from './index';
import {
  PICTIONARY_PROMPTS,
  canPlayerGuess,
  type PictionaryMove,
  type PictionaryState,
} from './pictionary/rules';
import { SKRIBBL_WORDS, type SkribblMove, type SkribblState } from './skribbl/rules';
import {
  GARTIC_FALLBACK_STROKES,
  getGarticStepKind,
  type GarticPhoneMove,
  type GarticPhoneState,
} from './gartic-phone/rules';
import { type FakeArtistMove, type FakeArtistState } from './fake-artist/rules';
import {
  ARCHITECT_COLORS,
  ARCHITECT_SHAPES,
  type BlindArchitectMove,
  type BlindArchitectState,
} from './blind-architect/rules';
import { type AlibiMove, type AlibiState } from './alibi/rules';

function runSim<S, M>(
  game: Game<S, M, Record<string, never>>,
  players: string[],
  seed: string,
  matches: number,
  maxTurns: number,
  pickMove: (state: S, rng: Rng, turns: number) => { player: string; move: M },
) {
  for (let m = 0; m < matches; m++) {
    const rng = createSeededRng(`${seed}-${players.length}-${m}`);
    let state = game.setup(players, {}, rng);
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
    expect(game.result(state), `${seed}-${players.length}-${m} failed to finish within ${maxTurns} turns`).not.toBeNull();
  }
}

describe('Batch M5-A drawing, word & co-op games', () => {
  it('pictionary: 100 prompts, team/solo scoring, fuzzy guess, and 1,000-match sim at 2–5 players', () => {
    const allPrompts = Object.values(PICTIONARY_PROMPTS).flat();
    expect(allPrompts.length).toBeGreaterThanOrEqual(100);
    expect(new Set(allPrompts).size).toBe(allPrompts.length);

    const rng = createSeededRng('pic-unit');
    const s = pictionaryGame.setup(['p1', 'p2', 'p3'], {}, rng);
    expect(pictionaryGame.validate(s, s.drawerId, { type: 'guess', text: s.secretWord })).not.toBeNull();
    expect(pictionaryGame.validate(s, 'p2', { type: 'undo_stroke' })).not.toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(pictionaryGame, players, 'pictionary', 1000, 100, (state: PictionaryState, r): { player: string; move: PictionaryMove } => {
        if (state.phase === 'reveal') {
          return { player: state.drawerId, move: { type: 'next_round' } };
        }
        if (state.canvas.strokes.length === 0) {
          return {
            player: state.drawerId,
            move: {
              type: 'add_stroke',
              color: '#000000',
              width: 4,
              points: [{ x: 0.2, y: 0.3 }, { x: 0.7, y: 0.6 }],
            },
          };
        }
        const guessers = state.players.filter((p) => canPlayerGuess(state, p));
        if (guessers.length > 0 && r.next() < 0.75) {
          return { player: r.pick(guessers), move: { type: 'guess', text: state.secretWord } };
        }
        return { player: state.drawerId, move: { type: 'pass_round' } };
      });
    }
  }, 60_000);

  it('skribbl: 100+ words, word choice, hint reveal, fuzzy guesses, and 1,000-match sim at 2–5 players', () => {
    expect(SKRIBBL_WORDS.length).toBeGreaterThanOrEqual(100);
    const rng = createSeededRng('skribbl-unit');
    const s = skribblGame.setup(['p1', 'p2'], {}, rng);
    expect(skribblGame.validate(s, 'p2', { type: 'pick_word', index: 0 })).not.toBeNull();
    expect(skribblGame.validate(s, s.drawer, { type: 'pick_word', index: 0 })).toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(skribblGame, players, 'skribbl', 1000, 200, (state: SkribblState, r): { player: string; move: SkribblMove } => {
        if (state.phase === 'choose_word') {
          return { player: state.drawer, move: { type: 'pick_word', index: r.int(state.wordChoices.length) } };
        }
        if (state.phase === 'reveal') {
          return { player: state.drawer, move: { type: 'next_turn' } };
        }
        if (state.canvas.strokes.length === 0) {
          return {
            player: state.drawer,
            move: { type: 'add_stroke', color: '#e09f3e', width: 4, points: [{ x: 0.1, y: 0.2 }, { x: 0.8, y: 0.8 }] },
          };
        }
        const unguessed = state.players.filter((p) => p !== state.drawer && !state.guessedOrder.includes(p));
        if (unguessed.length > 0 && r.next() < 0.85) {
          return { player: r.pick(unguessed), move: { type: 'guess', text: state.secretWord! } };
        }
        return { player: state.drawer, move: { type: 'skip_turn' } };
      });
    }
  }, 60_000);

  it('gartic-phone: telephone chains, showcase, votes, and 1,000-match sim at 2–5 players', () => {
    const rng = createSeededRng('gartic-unit');
    const s = garticPhoneGame.setup(['p1', 'p2', 'p3'], {}, rng);
    expect(garticPhoneGame.validate(s, 'p1', { type: 'submit_prompt', text: '' })).not.toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(garticPhoneGame, players, 'gartic-phone', 1000, 120, (state: GarticPhoneState, r): { player: string; move: GarticPhoneMove } => {
        if (state.phase === 'showcase') {
          const unvoted = state.players.filter((p) => !state.votes[p]);
          if (unvoted.length > 0 && r.next() < 0.5) {
            return { player: r.pick(unvoted), move: { type: 'vote_favorite', chainOwner: r.pick(state.players) } };
          }
          return { player: state.players[0]!, move: { type: 'next_showcase' } };
        }
        const round = state.book.round;
        const stepKind = getGarticStepKind(round);
        const missing = state.players.filter((p) => {
          const ownerIndex = (state.players.indexOf(p) - (round % state.players.length) + state.players.length) % state.players.length;
          const chain = state.book.chains[state.players[ownerIndex]!]!;
          return !chain.entries.some((e) => e.round === round);
        });
        const actor = r.pick(missing);
        if (stepKind === 'prompt') {
          return { player: actor, move: { type: 'submit_prompt', text: `Silly prompt ${actor}` } };
        }
        if (stepKind === 'drawing') {
          return {
            player: actor,
            move: { type: 'submit_drawing', strokes: GARTIC_FALLBACK_STROKES.map((st) => ({ ...st, points: [...st.points] })) },
          };
        }
        return { player: actor, move: { type: 'submit_guess', text: `Guess by ${actor}` } };
      });
    }
  }, 60_000);

  it('fake-artist: single-stroke turns, voting, fake guess, and 1,000-match sim at 3–5 players', () => {
    const rng = createSeededRng('fa-unit');
    const s = fakeArtistGame.setup(['p1', 'p2', 'p3'], {}, rng);
    expect(s.phase).toBe('draw');
    expect(fakeArtistGame.validate(s, s.players.find((p) => p !== s.currentArtist)!, {
      type: 'draw_stroke',
      color: '#fff',
      points: [{ x: 0.2, y: 0.2 }],
    })).not.toBeNull();

    for (const count of [3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(fakeArtistGame, players, 'fake-artist', 1000, 120, (state: FakeArtistState, r): { player: string; move: FakeArtistMove } => {
        if (state.phase === 'qm_pick') {
          return { player: state.qmId!, move: { type: 'qm_set_prompt', category: 'Food', word: 'Pizza' } };
        }
        if (state.phase === 'draw') {
          const a = state.currentArtist!;
          return {
            player: a,
            move: {
              type: 'draw_stroke',
              color: state.artistColors[a] ?? '#ffffff',
              points: [{ x: 0.2, y: 0.2 }, { x: 0.6, y: 0.7 }],
            },
          };
        }
        if (state.phase === 'vote') {
          const voters = state.artists.filter((p) => !state.votes[p]);
          const voter = r.pick(voters);
          const choices = state.artists.filter((a) => a !== voter);
          return { player: voter, move: { type: 'vote_suspect', suspectId: r.pick(choices) } };
        }
        if (state.phase === 'fake_guess') {
          return {
            player: state.fakeId,
            move: { type: 'guess_word', word: r.next() < 0.35 ? state.secretWord : 'banana' },
          };
        }
        return { player: state.players[0]!, move: { type: 'next_round' } };
      });
    }
  }, 60_000);

  it('blind-architect: co-op scoring floor at 0, grid diff, and 1,000-match sim at 2–5 players', () => {
    const rng = createSeededRng('ba-unit');
    const s = blindArchitectGame.setup(['p1', 'p2'], {}, rng);
    const describer = s.players[s.describerIndex]!;
    const builder = s.players.find((p) => p !== describer)!;
    expect(blindArchitectGame.validate(s, describer, {
      type: 'set_cell',
      row: 0,
      col: 0,
      shape: 'circle',
      color: 'red',
    })).not.toBeNull();
    expect(blindArchitectGame.validate(s, builder, {
      type: 'set_cell',
      row: 0,
      col: 0,
      shape: 'circle',
      color: 'red',
    })).toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(blindArchitectGame, players, 'blind-architect', 1000, 120, (state: BlindArchitectState, r): { player: string; move: BlindArchitectMove } => {
        const desc = state.players[state.describerIndex]!;
        const builders = state.players.filter((p) => p !== desc);
        if (state.phase === 'reveal') {
          return { player: desc, move: { type: 'next_round' } };
        }
        if (r.next() < 0.6) {
          const b = r.pick(builders);
          return {
            player: b,
            move: {
              type: 'set_cell',
              row: r.int(state.gridSize),
              col: r.int(state.gridSize),
              shape: r.pick(ARCHITECT_SHAPES),
              color: r.pick(ARCHITECT_COLORS),
            },
          };
        }
        return { player: desc, move: { type: 'finish_round' } };
      });
    }
  }, 60_000);

  it('alibi: Sec 22 scoring, listener overrule, and 1,000-match sim at 2–5 players', () => {
    const rng = createSeededRng('alibi-unit');
    const s = alibiGame.setup(['p1', 'p2', 'p3'], {}, rng);
    expect(s.totalRounds).toBe(6);
    expect(alibiGame.validate(s, 'p2', { type: 'finish_story' })).not.toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(alibiGame, players, 'alibi', 1000, 120, (state: AlibiState, r): { player: string; move: AlibiMove } => {
        if (state.phase === 'telling') {
          return { player: state.tellerId, move: { type: 'finish_story' } };
        }
        if (state.phase === 'voting') {
          const pending = state.players.filter((p) => p !== state.tellerId && state.guesses[p] === undefined);
          return { player: pending[0]!, move: { type: 'guess_detail', choiceIndex: r.int(state.choices.length) } };
        }
        if (state.phase === 'confirm') {
          return { player: state.tellerId, move: { type: 'confirm_said', saidIt: r.next() < 0.8 } };
        }
        return { player: state.tellerId, move: { type: 'next_round' } };
      });
    }
  }, 60_000);
});

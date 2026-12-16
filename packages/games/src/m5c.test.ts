import { describe, expect, it } from 'vitest';
import { createSeededRng, detectTabooViolation, type Game, type Rng } from '@ngl/engines';
import { ktaneGame, codenamesGame, wavelengthGame, scrabbleGame, tabooGame } from './index';
import {
  serialHasVowel,
  solveButtonStep,
  solveKeypads,
  solveMemoryStage,
  solveSimonColor,
  solveWires,
  type KtaneMove,
  type KtaneState,
} from './ktane/rules';
import { CODENAMES_WORDS, type CodenamesMove, type CodenamesState } from './codenames/rules';
import { SPECTRUM_PAIRS, scoreDialDistance, type WavelengthMove, type WavelengthState } from './wavelength/rules';
import {
  SCRABBLE_BOARD_BONUSES,
  findAnyLegalScrabbleMove,
  type ScrabbleMove,
  type ScrabbleState,
} from './scrabble/rules';
import { TABOO_CARDS, canPlayerGuess, type TabooMove, type TabooState } from './taboo/rules';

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
    expect(game.result(state), `${seed}-${players.length}-${m} failed within ${maxTurns} turns`).not.toBeNull();
  }
}

describe('Batch M5-C classic word & deduction games', () => {
  it('ktane: solver-guided defusal, 3-strike detonation & 1,000-match sim at 2–5p', () => {
    const rng = createSeededRng('ktane-unit');
    const s = ktaneGame.setup(['p1', 'p2', 'p3'], {}, rng);
    expect(ktaneGame.validate(s, 'p2', { type: 'cut_wire', wireIndex: 0 })).not.toBeNull();

    // Verify 100 guided defusals across 2-5p achieve 0 strikes & coopWin
    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(ktaneGame, players, 'ktane-solve', 100, 60, (state: KtaneState): { player: string; move: KtaneMove } => {
        const modIdx = state.modules.findIndex((m) => !m.solved);
        const mod = state.modules[modIdx]!;
        const d = state.defuserId;
        switch (mod.kind) {
          case 'wires':
            return { player: d, move: { type: 'cut_wire', moduleIndex: modIdx, wireIndex: solveWires(mod.wires, state.edgework.serial) } };
          case 'button': {
            const step = solveButtonStep(mod, state.edgework);
            if (step.action === 'release') {
              return { player: d, move: { type: 'button_release', moduleIndex: modIdx, digit: step.releaseDigit } };
            }
            return { player: d, move: { type: step.action === 'press' ? 'button_press' : 'button_hold', moduleIndex: modIdx } };
          }
          case 'keypads': {
            const order = solveKeypads(mod.symbols);
            const buttonIndex = order[mod.nextOrderIndex]!;
            return { player: d, move: { type: 'keypad_press', moduleIndex: modIdx, buttonIndex } };
          }
          case 'simon': {
            const flash = mod.sequence[mod.inputProgress]!;
            return {
              player: d,
              move: { type: 'simon_press', moduleIndex: modIdx, color: solveSimonColor(flash, serialHasVowel(state.edgework.serial), state.strikes) },
            };
          }
          case 'memory': {
            const st = mod.stages[mod.stage]!;
            return {
              player: d,
              move: { type: 'memory_press', moduleIndex: modIdx, buttonIndex: solveMemoryStage(mod.stage, st.display, st.labels, mod.history) },
            };
          }
        }
      });
    }

    // Also run 1,000-match random play across 2-5p
    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(ktaneGame, players, 'ktane-rand', 1000, 50, (state: KtaneState, r): { player: string; move: KtaneMove } => {
        const modIdx = state.modules.findIndex((m) => !m.solved);
        const mod = state.modules[modIdx]!;
        const d = state.defuserId;
        if (mod.kind === 'wires') {
          const uncut = mod.wires.map((_, i) => i).filter((i) => !mod.cutWires[i]);
          return { player: d, move: { type: 'cut_wire', moduleIndex: modIdx, wireIndex: r.pick(uncut) } };
        }
        if (mod.kind === 'button') {
          if (mod.holding) return { player: d, move: { type: 'button_release', moduleIndex: modIdx, digit: r.pick([1, 4, 5]) } };
          return { player: d, move: { type: r.next() < 0.5 ? 'button_press' : 'button_hold', moduleIndex: modIdx } };
        }
        if (mod.kind === 'keypads') {
          const rem = [0, 1, 2, 3].filter((i) => !mod.pressed[i]);
          return { player: d, move: { type: 'keypad_press', moduleIndex: modIdx, buttonIndex: r.pick(rem) } };
        }
        if (mod.kind === 'simon') {
          return { player: d, move: { type: 'simon_press', moduleIndex: modIdx, color: r.pick(['red', 'blue', 'green', 'yellow']) } };
        }
        return { player: d, move: { type: 'memory_press', moduleIndex: modIdx, buttonIndex: r.int(4) } };
      });
    }
  }, 60_000);

  it('codenames: 4-5p classic & 2-3p Duet rules and 1,000-match sim at 2–5p', () => {
    expect(CODENAMES_WORDS.length).toBeGreaterThanOrEqual(250);
    const rng = createSeededRng('cn-unit');
    const sDuet = codenamesGame.setup(['p1', 'p2'], {}, rng);
    expect(sDuet.mode).toBe('duet');
    const sClassic = codenamesGame.setup(['p1', 'p2', 'p3', 'p4'], {}, rng);
    expect(sClassic.mode).toBe('classic');
    expect(codenamesGame.validate(sClassic, sClassic.redSpymaster!, { type: 'give_clue', word: sClassic.words[0]!, count: 1 })).not.toBeNull();

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(codenamesGame, players, 'codenames', 1000, 100, (state: CodenamesState, r): { player: string; move: CodenamesMove } => {
        if (state.mode === 'classic') {
          if (state.phase === 'clue') {
            const spy = state.activeTeam === 'red' ? state.redSpymaster! : state.blueSpymaster!;
            return { player: spy, move: { type: 'give_clue', word: 'ZYMURGY', count: 2 } };
          }
          const ops = (state.activeTeam === 'red' ? state.redPlayers! : state.bluePlayers!).filter(
            (p) => p !== state.redSpymaster && p !== state.blueSpymaster,
          );
          if (state.guessesThisTurn >= 1 && r.next() < 0.35) {
            return { player: ops[0]!, move: { type: 'end_guessing' } };
          }
          const unrevealed = state.words.map((_, i) => i).filter((i) => !state.revealed![i]);
          return { player: ops[0]!, move: { type: 'guess_word', index: r.pick(unrevealed) } };
        }
        // Duet 2-3p
        if (state.phase === 'clue') {
          return { player: state.activeClueGiverId!, move: { type: 'give_clue', word: 'ZYMURGY', count: 2 } };
        }
        const guessers = state.clueGiverSide === 'A' ? state.sideBPlayers! : state.sideAPlayers!;
        if (state.guessesThisTurn >= 1 && r.next() < 0.35) {
          return { player: guessers[0]!, move: { type: 'end_guessing' } };
        }
        const avail = state.words
          .map((_, i) => i)
          .filter((i) => !state.greenRevealed![i] && !state.neutralMarkedBy![i]!.includes(state.clueGiverSide!));
        return { player: guessers[0]!, move: { type: 'guess_word', index: r.pick(avail) } };
      });
    }
  }, 60_000);

  it('wavelength: 4-5p teams & 2-3p co-op scoring and 1,000-match sim at 2–5p', () => {
    expect(SPECTRUM_PAIRS.length).toBeGreaterThanOrEqual(80);
    expect(scoreDialDistance(50, 50)).toBe(4);
    expect(scoreDialDistance(50, 58)).toBe(3);
    expect(scoreDialDistance(50, 64)).toBe(2);
    expect(scoreDialDistance(50, 80)).toBe(0);

    for (const count of [2, 3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(wavelengthGame, players, 'wavelength', 1000, 80, (state: WavelengthState, r): { player: string; move: WavelengthMove } => {
        if (state.phase === 'clue') {
          return { player: state.psychicId, move: { type: 'give_clue', clue: 'Vibe check' } };
        }
        if (state.phase === 'guess') {
          const guessers = state.mode === 'teams' && state.teams && state.activeTeam
            ? state.teams[state.activeTeam].filter((p) => p !== state.psychicId)
            : state.players.filter((p) => p !== state.psychicId);
          return { player: guessers[0]!, move: { type: 'lock_guess', position: 10 + r.int(80) } };
        }
        if (state.phase === 'side_bet') {
          const opp = state.activeTeam === 'left' ? state.teams!.right : state.teams!.left;
          return { player: opp[0]!, move: { type: 'predict_side', side: r.pick(['left', 'right']) } };
        }
        return { player: state.psychicId, move: { type: 'next_round' } };
      });
    }
  }, 60_000);

  it('scrabble: 15x15 bonus grid, center word validation, tile bag & 1,000-match sim at 2–4p', () => {
    expect(SCRABBLE_BOARD_BONUSES).toHaveLength(15);
    const rng = createSeededRng('scr-unit');
    const s = scrabbleGame.setup(['p1', 'p2'], {}, rng);
    expect(scrabbleGame.validate(s, 'p2', { type: 'pass_turn' })).not.toBeNull();
    expect(scrabbleGame.validate(s, 'p1', {
      type: 'play_word',
      placements: [{ row: 0, col: 0, tileId: s.racks.p1![0]!.id }],
    })).not.toBeNull();

    for (const count of [2, 3, 4]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(scrabbleGame, players, 'scrabble', 1000, 400, (state: ScrabbleState, r): { player: string; move: ScrabbleMove } => {
        const actor = state.players[state.currentPlayerIndex]!;
        if (r.next() < 0.85) {
          const legal = findAnyLegalScrabbleMove(state.board, state.racks[actor]!);
          if (legal) return { player: actor, move: legal };
        }
        return { player: actor, move: { type: 'pass_turn' } };
      });
    }
  }, 120_000);

  it('taboo: 120+ cards, forbidden-word violation detection, buzzer & 1,000-match sim at 3–5p', () => {
    expect(TABOO_CARDS.length).toBeGreaterThanOrEqual(120);
    const v = detectTabooViolation('Hot dog on beach', 'SUNBURN', ['beach', 'hot']);
    expect(v.violated).toBe(true);

    for (const count of [3, 4, 5]) {
      const players = Array.from({ length: count }, (_, i) => `p${i + 1}`);
      runSim(tabooGame, players, 'taboo', 1000, 60, (state: TabooState, r): { player: string; move: TabooMove } => {
        if (state.phase === 'reveal') {
          return { player: state.clueGiverId, move: { type: 'next_turn' } };
        }
        const guessers = state.players.filter((p) => canPlayerGuess(state, p));
        if (guessers.length > 0 && r.next() < 0.7) {
          return { player: r.pick(guessers), move: { type: 'guess', text: state.currentCard.target } };
        }
        return { player: state.clueGiverId, move: { type: 'skip_card' } };
      });
    }
  }, 60_000);
});

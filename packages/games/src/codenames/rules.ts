import {
  generateCodenamesDuetKey,
  generateCodenamesKey,
  normalizeWord,
  type CodenamesCardColor,
  type CodenamesDuetColor,
  type CodenamesDuetKey,
  type CodenamesKey,
  type Game,
  type Rng,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const CODENAMES_WORDS: readonly string[] = [
  'AFRICA', 'AGENT', 'AIR', 'ALIEN', 'ALPS', 'AMAZON', 'AMBULANCE', 'AMERICA',
  'ANCHOR', 'ANGEL', 'ANTARCTICA', 'APPLE', 'ARM', 'ATLANTIS', 'AUSTRALIA', 'AZTEC',
  'BACK', 'BALL', 'BAND', 'BANK', 'BAR', 'BARK', 'BAT', 'BATTERY',
  'BEACH', 'BEAR', 'BEAT', 'BED', 'BEIJING', 'BELL', 'BELT', 'BERLIN',
  'BERMUDA', 'BERRY', 'BILL', 'BLOCK', 'BOARD', 'BOLT', 'BOMB', 'BOND',
  'BOOM', 'BOOT', 'BOTTLE', 'BOW', 'BOX', 'BRIDGE', 'BRUSH', 'BUCK',
  'BUFFALO', 'BUG', 'BUGLE', 'BUTTON', 'CALF', 'CANADA', 'CAP', 'CAPITAL',
  'CAR', 'CARD', 'CARROT', 'CASINO', 'CAST', 'CAT', 'CELL', 'CENTAUR',
  'CENTER', 'CHAIR', 'CHANGE', 'CHARGE', 'CHECK', 'CHEST', 'CHICK', 'CHINA',
  'CHOCOLATE', 'CHURCH', 'CIRCLE', 'CLIFF', 'CLOAK', 'CLOCK', 'CLOUD', 'CLUB',
  'CODE', 'COLD', 'COMIC', 'COMPOUND', 'CONCERT', 'CONDUCTOR', 'CONTRACT', 'COOK',
  'COPPER', 'COTTON', 'COURT', 'COVER', 'CRANE', 'CRASH', 'CRICKET', 'CROSS',
  'CROWN', 'CYCLE', 'CZECH', 'DANCE', 'DATE', 'DAY', 'DEATH', 'DECK',
  'DEGREE', 'DIAMOND', 'DICE', 'DINOSAUR', 'DISEASE', 'DOCTOR', 'DOG', 'DRAFT',
  'DRAGON', 'DRESS', 'DRILL', 'DROP', 'DUCK', 'DWARF', 'EAGLE', 'EGYPT',
  'EMBASSY', 'ENGINE', 'ENGLAND', 'EUROPE', 'EYE', 'FACE', 'FAIR', 'FALL',
  'FAN', 'FENCE', 'FIELD', 'FIGHTER', 'FIGURE', 'FILE', 'FILM', 'FIRE',
  'FISH', 'FLUTE', 'FLY', 'FOOT', 'FORCE', 'FOREST', 'FORK', 'FRANCE',
  'GAME', 'GAS', 'GENIUS', 'GERMANY', 'GHOST', 'GIANT', 'GLASS', 'GLOVE',
  'GOLD', 'GRACE', 'GRASS', 'GREECE', 'GREEN', 'GROUND', 'HAM', 'HAND',
  'HAWK', 'HEAD', 'HEART', 'HELICOPTER', 'HIMALAYAS', 'HOLE', 'HOLLYWOOD', 'HONEY',
  'HOOD', 'HOOK', 'HORN', 'HORSE', 'HORSESHOE', 'HOSPITAL', 'HOTEL', 'ICE',
  'INDIA', 'IRON', 'IVORY', 'JACK', 'JAM', 'JET', 'JUPITER', 'KANGAROO',
  'KETCHUP', 'KEY', 'KID', 'KING', 'KIWI', 'KNIFE', 'KNIGHT', 'LAB',
  'LAP', 'LASER', 'LAWYER', 'LEAD', 'LEMON', 'LEPRECHAUN', 'LIFE', 'LIGHT',
  'LIMOUSINE', 'LINE', 'LINK', 'LION', 'LITTER', 'LOCK', 'LOG', 'LONDON',
  'LUCK', 'MAIL', 'MAMMOTH', 'MAPLE', 'MARBLE', 'MARCH', 'MASS', 'MATCH',
  'MERCURY', 'MEXICO', 'MICROSCOPE', 'MILLIONAIRE', 'MINE', 'MINT', 'MISSILE', 'MODEL',
  'MOLE', 'MOON', 'MOSCOW', 'MOUNT', 'MOUSE', 'MOUTH', 'MUG', 'NAIL',
  'NEEDLE', 'NET', 'NEWTON', 'NIGHT', 'NINJA', 'NOTE', 'NOVEL', 'NURSE',
  'NUT', 'OCTOPUS', 'OIL', 'OLIVE', 'OLYMPUS', 'OPERA', 'ORANGE', 'ORGAN',
  'PALM', 'PAN', 'PANTS', 'PAPER', 'PARACHUTE', 'PARK', 'PART', 'PASS',
  'PASTE', 'PENGUIN', 'PHOENIX', 'PIANO', 'PIE', 'PILOT', 'PIN', 'PIPE',
  'PIRATE', 'PISTOL', 'PIT', 'PITCH', 'PLANE', 'PLASTIC', 'PLATE', 'PLATYPUS',
  'PLAY', 'PLOT', 'POINT', 'POISON', 'POLE', 'POLICE', 'POOL', 'PORT',
  'POST', 'POUND', 'PRESS', 'PRINCESS', 'PUMPKIN', 'PUPIL', 'PYRAMID', 'QUEEN',
  'RABBIT', 'RACKET', 'RAY', 'REVOLUTION', 'RING', 'ROBIN', 'ROBOT', 'ROCK',
  'ROME', 'ROOT', 'ROSE', 'ROULETTE', 'ROUND', 'ROW', 'RULER', 'SATELLITE',
  'SATURN', 'SCALE', 'SCHOOL', 'SCIENTIST', 'SCORPION', 'SCREEN', 'SEAL', 'SERVER',
  'SHADOW', 'SHAKESPEARE', 'SHARK', 'SHIP', 'SHOE', 'SHOP', 'SHOT', 'SINK',
  'SKYSCRAPER', 'SLIP', 'SLUG', 'SMUGGLER', 'SNOW', 'SNOWMAN', 'SOCK', 'SOLDIER',
  'SOUL', 'SOUND', 'SPACE', 'SPELL', 'SPIDER', 'SPIKE', 'SPINE', 'SPOT',
  'SPRING', 'SPY', 'SQUARE', 'STADIUM', 'STAFF', 'STAR', 'STATE', 'STICK',
  'STOCK', 'STRAW', 'STREAM', 'STRIKE', 'STRING', 'SUB', 'SUIT', 'SUPERHERO',
  'SWING', 'SWITCH', 'TABLE', 'TABLET', 'TAG', 'TAIL', 'TAP', 'TEACHER',
  'TELESCOPE', 'TEMPLE', 'THEATER', 'THIEF', 'THUMB', 'TICK', 'TIE', 'TIME',
  'TOKYO', 'TOOTH', 'TORCH', 'TOWER', 'TRACK', 'TRAIN', 'TRIANGLE', 'TRIP',
  'TRUNK', 'TUBE', 'TURKEY', 'UNDERTAKER', 'UNICORN', 'VACUUM', 'VAN', 'VET',
  'WAKE', 'WALL', 'WAR', 'WASHER', 'WASHINGTON', 'WATCH', 'WATER', 'WAVE',
  'WEB', 'WELL', 'WHALE', 'WHIP', 'WIND', 'WITCH', 'WORM', 'YARD',
];

const FALLBACK_CLUE_CANDIDATES: readonly string[] = [
  'QUARTZ', 'ZEPHYR', 'NEXUS', 'CIPHER', 'HORIZON', 'LANTERN', 'PRISM', 'SUMMIT',
  'VORTEX', 'BEACON', 'AURORA', 'ZENITH', 'COMPASS', 'MOSAIC', 'ORBIT', 'ECLIPSE',
  'COBALT', 'SPHINX', 'OBELISK', 'MIRAGE', 'TEMPEST', 'VECTOR', 'CITADEL', 'EMBER',
  'GLACIER', 'FJORD', 'TUNDRA', 'LABYRINTH', 'PENDULUM', 'QUANTUM', 'XYZCLUE',
];

export type CodenamesMode = 'classic' | 'duet';
export type CodenamesTeam = 'red' | 'blue';
export type CodenamesDuetSide = 'A' | 'B';
export type CodenamesPhase = 'clue' | 'guess' | 'finished';

export type CodenamesMove =
  | { type: 'give_clue'; word: string; count: number }
  | { type: 'guess_word'; index: number }
  | { type: 'end_guessing' };

export interface CodenamesClueEntry {
  readonly turn: number;
  readonly giver: string;
  readonly teamOrSide: CodenamesTeam | CodenamesDuetSide;
  readonly word: string;
  readonly count: number; // 0..9 or -1 (unlimited)
}

export interface CodenamesState {
  readonly mode: CodenamesMode;
  readonly players: readonly string[];
  readonly words: readonly string[]; // 25 entries
  readonly phase: CodenamesPhase;
  readonly done: boolean;
  readonly activeClue: CodenamesClueEntry | null;
  readonly guessesThisTurn: number;
  readonly clueHistory: readonly CodenamesClueEntry[];
  readonly turnNumber: number;
  readonly lastAction: string;

  // Classic (4-5 players)
  readonly redPlayers: readonly string[] | null;
  readonly bluePlayers: readonly string[] | null;
  readonly redSpymaster: string | null;
  readonly blueSpymaster: string | null;
  readonly activeTeam: CodenamesTeam | null;
  readonly classicKey: CodenamesKey | null;
  readonly revealed: readonly boolean[] | null;
  readonly winnerTeam: CodenamesTeam | null;
  readonly endReason: string | null;

  // Duet (2-3 players)
  readonly sideAPlayers: readonly string[] | null;
  readonly sideBPlayers: readonly string[] | null;
  readonly clueGiverSide: CodenamesDuetSide | null;
  readonly activeClueGiverId: string | null;
  readonly duetSideBClueIndex: number;
  readonly duetKey: CodenamesDuetKey | null;
  readonly greenRevealed: readonly boolean[] | null;
  readonly neutralMarkedBy: readonly (readonly CodenamesDuetSide[])[] | null;
  readonly turnsUsed: number;
  readonly maxTurns: number;
  readonly coopWin: boolean | null;
  readonly assassinIndex: number | null;
}

export interface CodenamesCardView {
  readonly index: number;
  readonly word: string;
  // Classic
  readonly revealed: boolean;
  readonly color: CodenamesCardColor | null;
  // Duet
  readonly greenRevealed: boolean;
  readonly neutralMarkedBy: readonly CodenamesDuetSide[];
  readonly myColor: CodenamesDuetColor | null;
  readonly otherColor: CodenamesDuetColor | null;
}

export interface CodenamesViewState {
  readonly mode: CodenamesMode;
  readonly players: readonly string[];
  readonly phase: CodenamesPhase;
  readonly done: boolean;
  readonly cards: readonly CodenamesCardView[];
  readonly activeClue: CodenamesClueEntry | null;
  readonly guessesThisTurn: number;
  readonly maxGuessesThisTurn: number;
  readonly clueHistory: readonly CodenamesClueEntry[];
  readonly turnNumber: number;
  readonly lastAction: string;
  readonly canGiveClue: boolean;
  readonly canGuess: boolean;
  readonly canEndGuessing: boolean;

  // Classic fields
  readonly redPlayers: readonly string[] | null;
  readonly bluePlayers: readonly string[] | null;
  readonly redSpymaster: string | null;
  readonly blueSpymaster: string | null;
  readonly activeTeam: CodenamesTeam | null;
  readonly redRemaining: number | null;
  readonly blueRemaining: number | null;
  readonly classicKey: CodenamesKey | null;
  readonly winnerTeam: CodenamesTeam | null;
  readonly endReason: string | null;

  // Duet fields
  readonly sideAPlayers: readonly string[] | null;
  readonly sideBPlayers: readonly string[] | null;
  readonly viewerSide: CodenamesDuetSide | null;
  readonly clueGiverSide: CodenamesDuetSide | null;
  readonly activeClueGiverId: string | null;
  readonly turnsUsed: number | null;
  readonly maxTurns: number | null;
  readonly foundGreen: number | null;
  readonly totalGreen: number | null;
  readonly myKey: readonly CodenamesDuetColor[] | null;
  readonly otherKey: readonly CodenamesDuetColor[] | null;
  readonly coopWin: boolean | null;
  readonly assassinIndex: number | null;
}

function getUnrevealedBoardWords(state: CodenamesState): string[] {
  const out: string[] = [];
  for (let i = 0; i < 25; i++) {
    const isRevealed =
      state.mode === 'classic'
        ? Boolean(state.revealed?.[i])
        : Boolean(state.greenRevealed?.[i]);
    if (!isRevealed) {
      out.push(state.words[i]!);
    }
  }
  return out;
}

function validateClueWord(word: unknown, unrevealedWords: readonly string[]): string | null {
  if (typeof word !== 'string') return 'Clue word must be a string';
  const trimmed = word.trim();
  if (!trimmed) return 'Clue word cannot be empty';
  if (/\s/.test(trimmed)) return 'Clue must be a single word with no spaces';
  const normalized = normalizeWord(trimmed);
  if (!normalized) return 'Clue must contain letters';

  for (const boardWord of unrevealedWords) {
    const boardNorm = normalizeWord(boardWord);
    if (!boardNorm) continue;
    if (
      normalized === boardNorm ||
      normalized.includes(boardNorm) ||
      boardNorm.includes(normalized)
    ) {
      return 'Clue cannot match or contain any unrevealed board word';
    }
  }
  return null;
}

function getClassicMaxGuesses(clue: CodenamesClueEntry | null): number {
  if (!clue) return 0;
  if (clue.count === 0 || clue.count === -1) return 25;
  return clue.count + 1;
}

function countRemainingClassic(state: CodenamesState, team: CodenamesTeam): number {
  if (!state.classicKey || !state.revealed) return 0;
  let remaining = 0;
  for (let i = 0; i < 25; i++) {
    if (!state.revealed[i] && state.classicKey.board[i] === team) {
      remaining++;
    }
  }
  return remaining;
}

function countFoundDuetGreen(state: CodenamesState): number {
  if (!state.greenRevealed) return 0;
  let count = 0;
  for (let i = 0; i < 25; i++) {
    if (state.greenRevealed[i]) count++;
  }
  return count;
}

function hasRemainingGreenOnSide(state: CodenamesState, side: CodenamesDuetSide): boolean {
  if (!state.duetKey || !state.greenRevealed) return false;
  const key = side === 'A' ? state.duetKey.sideA : state.duetKey.sideB;
  for (let i = 0; i < 25; i++) {
    if (!state.greenRevealed[i] && key[i] === 'green') {
      return true;
    }
  }
  return false;
}

function getActiveClassicSpymaster(state: CodenamesState): string | null {
  if (state.mode !== 'classic' || !state.activeTeam) return null;
  return state.activeTeam === 'red' ? state.redSpymaster : state.blueSpymaster;
}

function canPlayerGiveClue(state: CodenamesState, player: string): boolean {
  if (state.done || state.phase !== 'clue') return false;
  if (state.mode === 'classic') {
    return player === getActiveClassicSpymaster(state);
  }
  return player === state.activeClueGiverId;
}

function canPlayerGuess(state: CodenamesState, player: string): boolean {
  if (state.done || state.phase !== 'guess') return false;
  if (state.mode === 'classic') {
    const teamPlayers = state.activeTeam === 'red' ? state.redPlayers : state.bluePlayers;
    const spymaster = getActiveClassicSpymaster(state);
    return Boolean(teamPlayers?.includes(player)) && player !== spymaster;
  }
  const guessers = state.clueGiverSide === 'A' ? state.sideBPlayers : state.sideAPlayers;
  return Boolean(guessers?.includes(player));
}

function findSafeFallbackClue(state: CodenamesState, rng: Rng): string {
  const unrevealed = getUnrevealedBoardWords(state);
  for (const candidate of FALLBACK_CLUE_CANDIDATES) {
    if (validateClueWord(candidate, unrevealed) === null) {
      return candidate;
    }
  }
  const shuffled = rng.shuffle(CODENAMES_WORDS);
  for (const candidate of shuffled) {
    if (validateClueWord(candidate, unrevealed) === null) {
      return candidate;
    }
  }
  return 'QXZCLUE';
}

function applyGiveClue(
  state: CodenamesState,
  player: string,
  word: string,
  count: number
): CodenamesState {
  const cleanWord = normalizeWord(word);
  const teamOrSide =
    state.mode === 'classic' ? state.activeTeam! : state.clueGiverSide!;
  const entry: CodenamesClueEntry = {
    turn: state.turnNumber,
    giver: player,
    teamOrSide,
    word: cleanWord,
    count,
  };
  const countLabel = count === -1 ? 'Unlimited' : String(count);
  const label =
    state.mode === 'classic'
      ? `${teamOrSide === 'red' ? 'Red' : 'Blue'} Spymaster clued ${cleanWord} (${countLabel})`
      : `Side ${teamOrSide} (${player}) clued ${cleanWord} (${countLabel})`;

  return {
    ...state,
    phase: 'guess',
    activeClue: entry,
    guessesThisTurn: 0,
    clueHistory: [...state.clueHistory, entry],
    lastAction: label,
  };
}

function advanceClassicTurn(state: CodenamesState, reason: string): CodenamesState {
  const nextTeam: CodenamesTeam = state.activeTeam === 'red' ? 'blue' : 'red';
  return {
    ...state,
    activeTeam: nextTeam,
    phase: 'clue',
    activeClue: null,
    guessesThisTurn: 0,
    turnNumber: state.turnNumber + 1,
    lastAction: `${reason} — ${nextTeam === 'red' ? 'Red' : 'Blue'} Spymaster's turn`,
  };
}

function advanceDuetTurn(state: CodenamesState, reason: string): CodenamesState {
  const nextTurnsUsed = state.turnsUsed + 1;
  if (nextTurnsUsed >= state.maxTurns) {
    const found = countFoundDuetGreen(state);
    return {
      ...state,
      turnsUsed: nextTurnsUsed,
      phase: 'finished',
      done: true,
      activeClue: null,
      guessesThisTurn: 0,
      coopWin: false,
      endReason: 'out_of_turns',
      lastAction: `${reason} — Out of timer tokens (${found}/15 agents found)`,
    };
  }

  const alternateSide: CodenamesDuetSide = state.clueGiverSide === 'A' ? 'B' : 'A';
  const nextSide: CodenamesDuetSide = hasRemainingGreenOnSide(state, alternateSide)
    ? alternateSide
    : state.clueGiverSide!;

  let nextSideBClueIndex = state.duetSideBClueIndex;
  let nextClueGiverId: string;
  if (nextSide === 'A') {
    nextClueGiverId = state.sideAPlayers![0]!;
  } else {
    const bList = state.sideBPlayers!;
    nextClueGiverId = bList[nextSideBClueIndex % bList.length]!;
    nextSideBClueIndex += 1;
  }

  return {
    ...state,
    turnsUsed: nextTurnsUsed,
    clueGiverSide: nextSide,
    activeClueGiverId: nextClueGiverId,
    duetSideBClueIndex: nextSideBClueIndex,
    phase: 'clue',
    activeClue: null,
    guessesThisTurn: 0,
    turnNumber: state.turnNumber + 1,
    lastAction: `${reason} — Side ${nextSide} (${nextClueGiverId}) to give clue (${state.maxTurns - nextTurnsUsed} turns left)`,
  };
}

export const codenamesGame: Game<CodenamesState, CodenamesMove, Record<string, never>> = {
  setup(players, _settings, rng) {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`Codenames requires 2 to 5 players, got ${players.length}`);
    }

    const words = rng.shuffle(CODENAMES_WORDS).slice(0, 25);

    if (players.length >= 4) {
      const startingTeam: CodenamesTeam = rng.pick(['red', 'blue'] as const);
      const classicKey = generateCodenamesKey(startingTeam, rng);
      const groupA = players.filter((_, idx) => idx % 2 === 0);
      const groupB = players.filter((_, idx) => idx % 2 === 1);
      const redPlayers = startingTeam === 'red' ? groupA : groupB;
      const bluePlayers = startingTeam === 'blue' ? groupA : groupB;
      const redSpymaster = redPlayers[0]!;
      const blueSpymaster = bluePlayers[0]!;

      return {
        mode: 'classic',
        players: players.slice(),
        words,
        phase: 'clue',
        done: false,
        activeClue: null,
        guessesThisTurn: 0,
        clueHistory: [],
        turnNumber: 1,
        lastAction: `${startingTeam === 'red' ? 'Red' : 'Blue'} Spymaster begins`,
        redPlayers,
        bluePlayers,
        redSpymaster,
        blueSpymaster,
        activeTeam: startingTeam,
        classicKey,
        revealed: new Array<boolean>(25).fill(false),
        winnerTeam: null,
        endReason: null,
        sideAPlayers: null,
        sideBPlayers: null,
        clueGiverSide: null,
        activeClueGiverId: null,
        duetSideBClueIndex: 0,
        duetKey: null,
        greenRevealed: null,
        neutralMarkedBy: null,
        turnsUsed: 0,
        maxTurns: 9,
        coopWin: null,
        assassinIndex: null,
      };
    }

    const duetKey = generateCodenamesDuetKey(rng);
    const sideAPlayers = [players[0]!];
    const sideBPlayers = players.slice(1);

    return {
      mode: 'duet',
      players: players.slice(),
      words,
      phase: 'clue',
      done: false,
      activeClue: null,
      guessesThisTurn: 0,
      clueHistory: [],
      turnNumber: 1,
      lastAction: `Duet Co-op begins — Side A (${sideAPlayers[0]!}) to give clue`,
      redPlayers: null,
      bluePlayers: null,
      redSpymaster: null,
      blueSpymaster: null,
      activeTeam: null,
      classicKey: null,
      revealed: null,
      winnerTeam: null,
      endReason: null,
      sideAPlayers,
      sideBPlayers,
      clueGiverSide: 'A',
      activeClueGiverId: sideAPlayers[0]!,
      duetSideBClueIndex: 0,
      duetKey,
      greenRevealed: new Array<boolean>(25).fill(false),
      neutralMarkedBy: Array.from({ length: 25 }, () => [] as CodenamesDuetSide[]),
      turnsUsed: 0,
      maxTurns: 9,
      coopWin: null,
      assassinIndex: null,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';

    switch (move.type) {
      case 'give_clue': {
        if (state.phase !== 'clue') return 'Clues can only be given during clue phase';
        if (!canPlayerGiveClue(state, player)) return 'Not your turn to give a clue';
        const wordErr = validateClueWord(move.word, getUnrevealedBoardWords(state));
        if (wordErr) return wordErr;
        if (!Number.isInteger(move.count) || move.count < -1 || move.count > 9) {
          return 'Clue count must be 0–9 or -1 (unlimited)';
        }
        return null;
      }

      case 'guess_word': {
        if (state.phase !== 'guess') return 'Words can only be guessed during guess phase';
        if (!canPlayerGuess(state, player)) return 'Not allowed to guess this turn';
        if (!Number.isInteger(move.index) || move.index < 0 || move.index >= 25) {
          return 'Card index must be between 0 and 24';
        }
        if (state.mode === 'classic') {
          if (state.revealed![move.index]) return 'Card is already revealed';
        } else {
          if (state.greenRevealed![move.index]) return 'Agent is already revealed';
          if (state.neutralMarkedBy![move.index]!.includes(state.clueGiverSide!)) {
            return 'Word already marked neutral for this key';
          }
        }
        return null;
      }

      case 'end_guessing': {
        if (state.phase !== 'guess') return 'Not in guessing phase';
        if (!canPlayerGuess(state, player)) return 'Not allowed to end guessing this turn';
        if (state.guessesThisTurn < 1) {
          return 'Must make at least 1 guess before ending turn';
        }
        return null;
      }

      default:
        return 'Unknown move';
    }
  },

  apply(state, player, move, _rng) {
    if (move.type === 'give_clue') {
      return applyGiveClue(state, player, move.word, move.count);
    }

    if (move.type === 'end_guessing') {
      if (state.mode === 'classic') {
        return advanceClassicTurn(state, `${player} ended guessing`);
      }
      return advanceDuetTurn(state, `${player} ended guessing`);
    }

    // move.type === 'guess_word'
    const idx = move.index;
    const word = state.words[idx]!;

    if (state.mode === 'classic') {
      const nextRevealed = state.revealed!.slice();
      nextRevealed[idx] = true;
      const color = state.classicKey!.board[idx]!;
      const activeTeam = state.activeTeam!;
      const rivalTeam: CodenamesTeam = activeTeam === 'red' ? 'blue' : 'red';
      const nextStateBase: CodenamesState = {
        ...state,
        revealed: nextRevealed,
        guessesThisTurn: state.guessesThisTurn + 1,
      };

      if (color === 'assassin') {
        return {
          ...nextStateBase,
          phase: 'finished',
          done: true,
          winnerTeam: rivalTeam,
          endReason: 'assassin',
          assassinIndex: idx,
          lastAction: `${player} tapped ${word} (ASSASSIN!) — ${rivalTeam === 'red' ? 'Red' : 'Blue'} wins!`,
        };
      }

      if (color === activeTeam) {
        const remaining = countRemainingClassic(nextStateBase, activeTeam);
        if (remaining === 0) {
          return {
            ...nextStateBase,
            phase: 'finished',
            done: true,
            winnerTeam: activeTeam,
            endReason: 'all_agents',
            lastAction: `${player} found ${word} — ${activeTeam === 'red' ? 'Red' : 'Blue'} wins!`,
          };
        }
        const maxGuesses = getClassicMaxGuesses(state.activeClue);
        if (nextStateBase.guessesThisTurn >= maxGuesses) {
          return advanceClassicTurn(nextStateBase, `${player} found ${word} (max guesses reached)`);
        }
        return {
          ...nextStateBase,
          lastAction: `${player} found ${word} (${activeTeam} agent)`,
        };
      }

      if (color === rivalTeam) {
        const rivalRemaining = countRemainingClassic(nextStateBase, rivalTeam);
        if (rivalRemaining === 0) {
          return {
            ...nextStateBase,
            phase: 'finished',
            done: true,
            winnerTeam: rivalTeam,
            endReason: 'all_agents',
            lastAction: `${player} uncovered rival agent ${word} — ${rivalTeam === 'red' ? 'Red' : 'Blue'} wins!`,
          };
        }
        return advanceClassicTurn(nextStateBase, `${player} tapped rival agent ${word}`);
      }

      // Bystander ('neutral')
      return advanceClassicTurn(nextStateBase, `${player} tapped bystander ${word}`);
    }

    // Duet mode
    const partnerSide = state.clueGiverSide!;
    const partnerColor: CodenamesDuetColor =
      partnerSide === 'A' ? state.duetKey!.sideA[idx]! : state.duetKey!.sideB[idx]!;

    if (partnerColor === 'assassin') {
      return {
        ...state,
        phase: 'finished',
        done: true,
        coopWin: false,
        endReason: 'assassin',
        assassinIndex: idx,
        guessesThisTurn: state.guessesThisTurn + 1,
        lastAction: `${player} hit ${word} (ASSASSIN on Side ${partnerSide}'s key!) — Cooperative Loss`,
      };
    }

    if (partnerColor === 'green') {
      const nextGreen = state.greenRevealed!.slice();
      nextGreen[idx] = true;
      const nextState: CodenamesState = {
        ...state,
        greenRevealed: nextGreen,
        guessesThisTurn: state.guessesThisTurn + 1,
      };
      const found = countFoundDuetGreen(nextState);
      if (found >= 15) {
        return {
          ...nextState,
          phase: 'finished',
          done: true,
          coopWin: true,
          endReason: 'all_agents',
          lastAction: `${player} found ${word} — All 15 Green Agents uncovered! Cooperative Victory!`,
        };
      }
      return {
        ...nextState,
        lastAction: `${player} found Green Agent ${word} (${found}/15)`,
      };
    }

    // Bystander ('neutral') on partnerSide's key
    const nextNeutral = state.neutralMarkedBy!.map((marks, i) =>
      i === idx && !marks.includes(partnerSide) ? [...marks, partnerSide] : marks
    );
    const updatedState: CodenamesState = {
      ...state,
      neutralMarkedBy: nextNeutral,
      guessesThisTurn: state.guessesThisTurn + 1,
    };
    return advanceDuetTurn(updatedState, `${player} tapped ${word} (Bystander on Side ${partnerSide})`);
  },

  view(state, viewer): CodenamesViewState {
    if (state.mode === 'classic') {
      const isSpymaster = viewer === state.redSpymaster || viewer === state.blueSpymaster;
      const showKey = state.done || isSpymaster;
      const cards: CodenamesCardView[] = state.words.map((word, idx) => {
        const revealed = Boolean(state.revealed?.[idx]);
        const color = revealed || showKey ? state.classicKey!.board[idx]! : null;
        return {
          index: idx,
          word,
          revealed,
          color,
          greenRevealed: false,
          neutralMarkedBy: [],
          myColor: null,
          otherColor: null,
        };
      });

      const canGuess = canPlayerGuess(state, viewer);
      return {
        mode: 'classic',
        players: state.players,
        phase: state.phase,
        done: state.done,
        cards,
        activeClue: state.activeClue,
        guessesThisTurn: state.guessesThisTurn,
        maxGuessesThisTurn: getClassicMaxGuesses(state.activeClue),
        clueHistory: state.clueHistory,
        turnNumber: state.turnNumber,
        lastAction: state.lastAction,
        canGiveClue: canPlayerGiveClue(state, viewer),
        canGuess,
        canEndGuessing: canGuess && state.guessesThisTurn >= 1,
        redPlayers: state.redPlayers,
        bluePlayers: state.bluePlayers,
        redSpymaster: state.redSpymaster,
        blueSpymaster: state.blueSpymaster,
        activeTeam: state.activeTeam,
        redRemaining: countRemainingClassic(state, 'red'),
        blueRemaining: countRemainingClassic(state, 'blue'),
        classicKey: showKey ? state.classicKey : null,
        winnerTeam: state.winnerTeam,
        endReason: state.endReason,
        sideAPlayers: null,
        sideBPlayers: null,
        viewerSide: null,
        clueGiverSide: null,
        activeClueGiverId: null,
        turnsUsed: null,
        maxTurns: null,
        foundGreen: null,
        totalGreen: null,
        myKey: null,
        otherKey: null,
        coopWin: null,
        assassinIndex: state.assassinIndex,
      };
    }

    // Duet mode — strict side isolation
    const viewerSide: CodenamesDuetSide | null = state.sideAPlayers?.includes(viewer)
      ? 'A'
      : state.sideBPlayers?.includes(viewer)
        ? 'B'
        : null;

    const myKey: readonly CodenamesDuetColor[] | null =
      viewerSide === 'A'
        ? state.duetKey!.sideA
        : viewerSide === 'B'
          ? state.duetKey!.sideB
          : state.done
            ? state.duetKey!.sideA
            : null;

    const otherKey: readonly CodenamesDuetColor[] | null = state.done
      ? viewerSide === 'B'
        ? state.duetKey!.sideA
        : state.duetKey!.sideB
      : null;

    const cards: CodenamesCardView[] = state.words.map((word, idx) => {
      const greenRevealed = Boolean(state.greenRevealed?.[idx]);
      const neutralMarkedBy = state.neutralMarkedBy?.[idx] ?? [];
      const myColor = myKey ? myKey[idx]! : null;
      const otherColor = otherKey ? otherKey[idx]! : null;
      return {
        index: idx,
        word,
        revealed: greenRevealed,
        color: null,
        greenRevealed,
        neutralMarkedBy,
        myColor,
        otherColor,
      };
    });

    const canGuess = canPlayerGuess(state, viewer);
    return {
      mode: 'duet',
      players: state.players,
      phase: state.phase,
      done: state.done,
      cards,
      activeClue: state.activeClue,
      guessesThisTurn: state.guessesThisTurn,
      maxGuessesThisTurn: 25,
      clueHistory: state.clueHistory,
      turnNumber: state.turnNumber,
      lastAction: state.lastAction,
      canGiveClue: canPlayerGiveClue(state, viewer),
      canGuess,
      canEndGuessing: canGuess && state.guessesThisTurn >= 1,
      redPlayers: null,
      bluePlayers: null,
      redSpymaster: null,
      blueSpymaster: null,
      activeTeam: null,
      redRemaining: null,
      blueRemaining: null,
      classicKey: null,
      winnerTeam: null,
      endReason: state.endReason,
      sideAPlayers: state.sideAPlayers,
      sideBPlayers: state.sideBPlayers,
      viewerSide,
      clueGiverSide: state.clueGiverSide,
      activeClueGiverId: state.activeClueGiverId,
      turnsUsed: state.turnsUsed,
      maxTurns: state.maxTurns,
      foundGreen: countFoundDuetGreen(state),
      totalGreen: 15,
      myKey,
      otherKey,
      coopWin: state.done ? Boolean(state.coopWin) : null,
      assassinIndex: state.assassinIndex,
    };
  },

  result(state) {
    if (!state.done) return null;

    if (state.mode === 'classic') {
      const winnerIds =
        state.winnerTeam === 'red'
          ? state.redPlayers!.slice()
          : state.winnerTeam === 'blue'
            ? state.bluePlayers!.slice()
            : [];
      const scores = Object.fromEntries(
        state.players.map((p) => [p, winnerIds.includes(p) ? 1 : 0])
      );
      return buildScoreResult(state.players.slice(), scores, {
        rankOrder: 'desc',
        winnerIds,
      });
    }

    const found = countFoundDuetGreen(state);
    const scores = Object.fromEntries(state.players.map((p) => [p, found]));
    const coopWin = Boolean(state.coopWin);
    return {
      ...buildScoreResult(state.players.slice(), scores, {
        winnerIds: coopWin ? state.players.slice() : [],
      }),
      coopWin,
    };
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;
    if (state.phase === 'clue') {
      const clueGiver =
        state.mode === 'classic'
          ? getActiveClassicSpymaster(state)!
          : state.activeClueGiverId!;
      const fallbackWord = findSafeFallbackClue(state, rng);
      return applyGiveClue(state, clueGiver, fallbackWord, 1);
    }
    if (state.mode === 'classic') {
      return advanceClassicTurn(state, 'Guess timer expired');
    }
    return advanceDuetTurn(state, 'Guess timer expired');
  },
};

import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const WIRE_COLORS = ['red', 'blue', 'yellow', 'black', 'white'] as const;
export type WireColor = (typeof WIRE_COLORS)[number];

export const BUTTON_COLORS = ['blue', 'white', 'yellow', 'red'] as const;
export type ButtonColor = (typeof BUTTON_COLORS)[number];

export const BUTTON_LABELS = ['Abort', 'Detonate', 'Hold', 'Press'] as const;
export type ButtonLabel = (typeof BUTTON_LABELS)[number];

export const STRIP_COLORS = ['blue', 'yellow', 'white', 'red'] as const;
export type StripColor = (typeof STRIP_COLORS)[number];

export const SIMON_COLORS = ['red', 'blue', 'green', 'yellow'] as const;
export type SimonColor = (typeof SIMON_COLORS)[number];

export type ModuleKind = 'wires' | 'button' | 'keypads' | 'simon' | 'memory';

export const KEYPAD_SYMBOL_NAMES: Record<string, string> = {
  'Φ': 'Phi',
  'Δ': 'Delta',
  'λ': 'Lambda',
  'Σ': 'Sigma',
  'Ж': 'Squid',
  'β': 'Beta',
  '¢': 'Curved C',
  'Э': 'Rev E',
  '§': 'Swirl',
  '☆': 'Hollow Star',
  '¿': 'Question',
  '©': 'Copyright',
  'Θ': 'Theta',
  'Җ': 'Double K',
  '‡': 'Double Cross',
  'б': 'Flat 6',
  '¶': 'Paragraph',
  'µ': 'Mu',
  '☺': 'Smiley',
  'Ψ': 'Trident',
  '¤': 'Sun',
  'π': 'Pi',
  '★': 'Filled Star',
  '≠': 'Tracks',
  'æ': 'AE',
  'И': 'Rev N',
  'Ω': 'Omega',
};

export const KEYPAD_COLUMNS: readonly (readonly string[])[] = [
  ['Φ', 'Δ', 'λ', 'Σ', 'Ж', 'β', '¢'],
  ['Э', 'Φ', '¢', '§', '☆', 'β', '¿'],
  ['©', 'Θ', '§', 'Җ', '‡', 'λ', '☆'],
  ['б', '¶', 'µ', 'Ж', 'Җ', '¿', '☺'],
  ['Ψ', '☺', 'µ', '¤', '¶', 'π', '★'],
  ['б', 'Э', '≠', 'æ', 'Ψ', 'И', 'Ω'],
];

export interface KtaneEdgework {
  serial: string;
  batteries: number;
  litCar: boolean;
  litFrk: boolean;
  parallelPort: boolean;
}

export interface WiresModuleState {
  kind: 'wires';
  wires: WireColor[];
  cutWires: boolean[];
  solved: boolean;
}

export interface ButtonModuleState {
  kind: 'button';
  color: ButtonColor;
  label: ButtonLabel;
  holding: boolean;
  stripColor: StripColor;
  solved: boolean;
}

export interface KeypadsModuleState {
  kind: 'keypads';
  symbols: string[];
  pressed: boolean[];
  nextOrderIndex: number;
  solved: boolean;
}

export interface SimonModuleState {
  kind: 'simon';
  sequence: SimonColor[];
  inputProgress: number;
  solved: boolean;
}

export interface MemoryStageData {
  display: 1 | 2 | 3 | 4;
  labels: [number, number, number, number];
}

export interface MemoryHistoryEntry {
  position: number;
  label: number;
}

export interface MemoryModuleState {
  kind: 'memory';
  stages: MemoryStageData[];
  stage: number;
  history: MemoryHistoryEntry[];
  solved: boolean;
}

export type KtaneModuleState =
  | WiresModuleState
  | ButtonModuleState
  | KeypadsModuleState
  | SimonModuleState
  | MemoryModuleState;

export interface KtaneState {
  players: string[];
  defuserId: string;
  edgework: KtaneEdgework;
  modules: KtaneModuleState[];
  strikes: number;
  maxStrikes: number;
  defused: boolean;
  exploded: boolean;
  done: boolean;
  scores: Record<string, number>;
  lastAction: string;
}

export type KtaneMove =
  | { type: 'cut_wire'; wireIndex: number; moduleIndex?: number }
  | { type: 'button_press'; moduleIndex?: number }
  | { type: 'button_hold'; moduleIndex?: number }
  | { type: 'button_release'; digit: number; moduleIndex?: number }
  | { type: 'keypad_press'; buttonIndex: number; moduleIndex?: number }
  | { type: 'simon_press'; color: SimonColor; moduleIndex?: number }
  | { type: 'memory_press'; buttonIndex: number; moduleIndex?: number };

export interface ButtonModuleView {
  kind: 'button';
  color: ButtonColor;
  label: ButtonLabel;
  holding: boolean;
  stripColor: StripColor | null;
  solved: boolean;
}

export interface MemoryModuleView {
  kind: 'memory';
  stage: number;
  totalStages: number;
  currentStage: MemoryStageData | null;
  history: MemoryHistoryEntry[];
  solved: boolean;
}

export type KtaneModuleView =
  | WiresModuleState
  | ButtonModuleView
  | KeypadsModuleState
  | SimonModuleState
  | MemoryModuleView;

export interface KtaneBombView {
  edgework: KtaneEdgework;
  modules: KtaneModuleView[];
  strikes: number;
  maxStrikes: number;
}

export interface KtaneManualBlock {
  heading: string;
  items?: readonly string[];
  table?: {
    headers: readonly string[];
    rows: readonly (readonly string[])[];
  };
}

export interface KtaneManualSection {
  id: 'edgework' | ModuleKind;
  title: string;
  subtitle: string;
  summary: string;
  blocks: readonly KtaneManualBlock[];
}

export const KTANE_MANUAL_SECTIONS: readonly KtaneManualSection[] = [
  {
    id: 'edgework',
    title: 'Bomb Edgework & Strikes',
    subtitle: 'Casing Details',
    summary: 'Ask the Defuser for these casing details before tackling modules.',
    blocks: [
      {
        heading: 'Casing Indicators',
        items: [
          'Serial Number (6 chars ending in a digit): check if the last digit is ODD (1, 3, 5, 7, 9) and whether it contains a VOWEL (A, E, I, O, U).',
          'Batteries: 0 to 3 batteries mounted on the bomb.',
          'Lit Indicators: check whether CAR and FRK lights are LIT or OFF.',
          'Parallel Port: present or absent on the casing.',
          'Strikes: 3 strikes detonate the bomb immediately.',
        ],
      },
    ],
  },
  {
    id: 'wires',
    title: 'Wires',
    subtitle: '3–6 Colored Wires',
    summary: 'Cut exactly one wire matching the first rule that applies for the total wire count.',
    blocks: [
      {
        heading: '3 Wires',
        items: [
          '1. If there are no red wires, cut the 2nd wire.',
          '2. Otherwise, if the last wire is white, cut the last wire.',
          '3. Otherwise, if there is more than one blue wire, cut the last blue wire.',
          '4. Otherwise, cut the last wire.',
        ],
      },
      {
        heading: '4 Wires',
        items: [
          '1. If there is more than one red wire and the last digit of the serial is odd, cut the last red wire.',
          '2. Otherwise, if the last wire is yellow and there are no red wires, cut the 1st wire.',
          '3. Otherwise, if there is exactly one blue wire, cut the 1st wire.',
          '4. Otherwise, if there is more than one yellow wire, cut the last wire.',
          '5. Otherwise, cut the 2nd wire.',
        ],
      },
      {
        heading: '5 Wires',
        items: [
          '1. If the last wire is black and the last digit of the serial is odd, cut the 4th wire.',
          '2. Otherwise, if there is exactly one red wire and more than one yellow wire, cut the 1st wire.',
          '3. Otherwise, if there are no black wires, cut the 2nd wire.',
          '4. Otherwise, cut the 1st wire.',
        ],
      },
      {
        heading: '6 Wires',
        items: [
          '1. If there are no yellow wires and the last digit of the serial is odd, cut the 3rd wire.',
          '2. Otherwise, if there is exactly one yellow wire and more than one white wire, cut the 4th wire.',
          '3. Otherwise, if there are no red wires, cut the last wire.',
          '4. Otherwise, cut the 4th wire.',
        ],
      },
    ],
  },
  {
    id: 'button',
    title: 'The Button',
    subtitle: 'Press or Hold & Release',
    summary: 'Follow the first matching rule. If instructed to Hold, check the revealed color strip.',
    blocks: [
      {
        heading: 'Button Rules (First Match Wins)',
        items: [
          '1. If the button is blue and says "Abort", HOLD the button.',
          '2. If there is more than 1 battery and the button says "Detonate", PRESS and immediately release.',
          '3. If the button is white and there is a lit CAR indicator, HOLD the button.',
          '4. If there are more than 2 batteries and there is a lit FRK indicator, PRESS and immediately release.',
          '5. If the button is yellow, HOLD the button.',
          '6. If the button is red and says "Hold", PRESS and immediately release.',
          '7. If none of the above apply, HOLD the button.',
        ],
      },
      {
        heading: 'Releasing a Held Button',
        table: {
          headers: ['Strip Color', 'Release on Timer Digit'],
          rows: [
            ['Blue strip', '4'],
            ['Yellow strip', '5'],
            ['White strip', '1'],
            ['Any other color (Red)', '1'],
          ],
        },
      },
    ],
  },
  {
    id: 'keypads',
    title: 'Keypads',
    subtitle: '4 Symbols in Column Order',
    summary: 'Find the single column containing all 4 symbols on the keypad and press them top to bottom.',
    blocks: [
      {
        heading: 'Official 6 Symbol Columns (Top → Bottom)',
        table: {
          headers: ['Col 1', 'Col 2', 'Col 3', 'Col 4', 'Col 5', 'Col 6'],
          rows: [0, 1, 2, 3, 4, 5, 6].map((r) =>
            KEYPAD_COLUMNS.map((col) => {
              const sym = col[r]!;
              return `${sym} (${KEYPAD_SYMBOL_NAMES[sym] ?? sym})`;
            })
          ),
        },
      },
    ],
  },
  {
    id: 'simon',
    title: 'Simon Says',
    subtitle: 'Vowel & Strike Translation',
    summary: 'Translate each of the 3 flashed colors using the table for serial vowel presence and current strikes.',
    blocks: [
      {
        heading: 'Serial CONTAINS a Vowel (A, E, I, O, U)',
        table: {
          headers: ['Strikes', 'Red Flash', 'Blue Flash', 'Green Flash', 'Yellow Flash'],
          rows: [
            ['0 Strikes', 'Blue', 'Red', 'Yellow', 'Green'],
            ['1 Strike', 'Yellow', 'Green', 'Blue', 'Red'],
            ['2 Strikes', 'Green', 'Red', 'Yellow', 'Blue'],
          ],
        },
      },
      {
        heading: 'Serial DOES NOT Contain a Vowel',
        table: {
          headers: ['Strikes', 'Red Flash', 'Blue Flash', 'Green Flash', 'Yellow Flash'],
          rows: [
            ['0 Strikes', 'Blue', 'Yellow', 'Green', 'Red'],
            ['1 Strike', 'Red', 'Blue', 'Yellow', 'Green'],
            ['2 Strikes', 'Yellow', 'Green', 'Blue', 'Red'],
          ],
        },
      },
    ],
  },
  {
    id: 'memory',
    title: 'Memory',
    subtitle: '5 Sequential Stages',
    summary: 'Use the display (1–4) at each stage to choose the right position or label. Mistakes reset to Stage 1.',
    blocks: [
      {
        heading: 'Stage 1',
        items: [
          'Display 1: press button in 2nd position.',
          'Display 2: press button in 2nd position.',
          'Display 3: press button in 3rd position.',
          'Display 4: press button in 4th position.',
        ],
      },
      {
        heading: 'Stage 2',
        items: [
          'Display 1: press button labeled "4".',
          'Display 2: press button in same position as Stage 1.',
          'Display 3: press button in 1st position.',
          'Display 4: press button in same position as Stage 1.',
        ],
      },
      {
        heading: 'Stage 3',
        items: [
          'Display 1: press button with same label as Stage 2.',
          'Display 2: press button with same label as Stage 1.',
          'Display 3: press button in 3rd position.',
          'Display 4: press button labeled "4".',
        ],
      },
      {
        heading: 'Stage 4',
        items: [
          'Display 1: press button in same position as Stage 1.',
          'Display 2: press button in 1st position.',
          'Display 3: press button in same position as Stage 2.',
          'Display 4: press button in same position as Stage 2.',
        ],
      },
      {
        heading: 'Stage 5',
        items: [
          'Display 1: press button with same label as Stage 1.',
          'Display 2: press button with same label as Stage 2.',
          'Display 3: press button with same label as Stage 4.',
          'Display 4: press button with same label as Stage 3.',
        ],
      },
    ],
  },
];

export interface KtaneViewData {
  players: string[];
  defuserId: string;
  role: 'defuser' | 'expert' | 'spectator';
  bomb: KtaneBombView | null;
  edgework: KtaneEdgework | null;
  modules: KtaneModuleView[] | null;
  manual: readonly KtaneManualSection[] | null;
  solvedModulesCount: number;
  totalModules: number;
  strikes: number;
  maxStrikes: number;
  defused: boolean;
  exploded: boolean;
  done: boolean;
  coopWin: boolean | null;
  scores: Record<string, number>;
  winnerIds: string[] | null;
  lastAction: string;
}

export function serialLastDigitIsOdd(serial: string): boolean {
  for (let i = serial.length - 1; i >= 0; i--) {
    const ch = serial.charCodeAt(i);
    if (ch >= 48 && ch <= 57) {
      return (ch - 48) % 2 === 1;
    }
  }
  return false;
}

export function serialHasVowel(serial: string): boolean {
  return /[AEIOU]/i.test(serial);
}

/**
 * Returns the 0-based wire index to cut for a 3-6 wire module.
 */
export function solveWires(wires: readonly WireColor[], serial: string): number {
  const count = wires.length;
  const odd = serialLastDigitIsOdd(serial);
  const countColor = (c: WireColor): number => wires.filter((w) => w === c).length;
  const lastIndexOfColor = (c: WireColor): number => wires.lastIndexOf(c);

  if (count === 3) {
    if (countColor('red') === 0) return 1;
    if (wires[2] === 'white') return 2;
    if (countColor('blue') > 1) return lastIndexOfColor('blue');
    return 2;
  }

  if (count === 4) {
    if (countColor('red') > 1 && odd) return lastIndexOfColor('red');
    if (wires[3] === 'yellow' && countColor('red') === 0) return 0;
    if (countColor('blue') === 1) return 0;
    if (countColor('yellow') > 1) return 3;
    return 1;
  }

  if (count === 5) {
    if (wires[4] === 'black' && odd) return 3;
    if (countColor('red') === 1 && countColor('yellow') > 1) return 0;
    if (countColor('black') === 0) return 1;
    return 0;
  }

  // 6 wires
  if (countColor('yellow') === 0 && odd) return 2;
  if (countColor('yellow') === 1 && countColor('white') > 1) return 3;
  if (countColor('red') === 0) return 5;
  return 3;
}

/**
 * Returns the next required action for The Button module.
 */
export function solveButtonStep(
  button: {
    color: ButtonColor;
    label: ButtonLabel;
    holding: boolean;
    stripColor: StripColor | null;
  },
  edgework: Pick<KtaneEdgework, 'batteries' | 'litCar' | 'litFrk'>
): { action: 'press' } | { action: 'hold' } | { action: 'release'; releaseDigit: number } {
  if (button.holding) {
    const releaseDigit =
      button.stripColor === 'blue' ? 4 : button.stripColor === 'yellow' ? 5 : 1;
    return { action: 'release', releaseDigit };
  }

  if (button.color === 'blue' && button.label === 'Abort') return { action: 'hold' };
  if (edgework.batteries > 1 && button.label === 'Detonate') return { action: 'press' };
  if (button.color === 'white' && edgework.litCar) return { action: 'hold' };
  if (edgework.batteries > 2 && edgework.litFrk) return { action: 'press' };
  if (button.color === 'yellow') return { action: 'hold' };
  if (button.color === 'red' && button.label === 'Hold') return { action: 'press' };
  return { action: 'hold' };
}

/**
 * Returns the 0-based button indices in the exact order they must be pressed.
 */
export function solveKeypads(symbols: readonly string[]): number[] {
  const column = KEYPAD_COLUMNS.find((col) => symbols.every((sym) => col.includes(sym)));
  if (!column) {
    throw new Error(`Invalid keypad symbol set: ${symbols.join(', ')}`);
  }
  return [0, 1, 2, 3].sort((a, b) => column.indexOf(symbols[a]!) - column.indexOf(symbols[b]!));
}

const SIMON_VOWEL_TABLE: readonly Record<SimonColor, SimonColor>[] = [
  { red: 'blue', blue: 'red', green: 'yellow', yellow: 'green' },
  { red: 'yellow', blue: 'green', green: 'blue', yellow: 'red' },
  { red: 'green', blue: 'red', green: 'yellow', yellow: 'blue' },
];

const SIMON_CONSONANT_TABLE: readonly Record<SimonColor, SimonColor>[] = [
  { red: 'blue', blue: 'yellow', green: 'green', yellow: 'red' },
  { red: 'red', blue: 'blue', green: 'yellow', yellow: 'green' },
  { red: 'yellow', blue: 'green', green: 'blue', yellow: 'red' },
];

/**
 * Returns the color to press for a single Simon Says flash given serial vowel status and strikes.
 */
export function solveSimonColor(
  flashColor: SimonColor,
  hasVowel: boolean,
  strikes: number
): SimonColor {
  const rowIdx = Math.max(0, Math.min(2, strikes));
  const table = hasVowel ? SIMON_VOWEL_TABLE[rowIdx]! : SIMON_CONSONANT_TABLE[rowIdx]!;
  return table[flashColor];
}

/**
 * Returns the 0-based button index (0..3) to press for a Memory stage (stageIndex 0..4).
 */
export function solveMemoryStage(
  stageIndex: number,
  display: 1 | 2 | 3 | 4,
  labels: readonly number[],
  history: readonly MemoryHistoryEntry[]
): number {
  const posOfLabel = (targetLabel: number): number => {
    const idx = labels.indexOf(targetLabel);
    return idx >= 0 ? idx : 0;
  };
  const stage1 = history[0];
  const stage2 = history[1];
  const stage3 = history[2];
  const stage4 = history[3];

  switch (stageIndex) {
    case 0:
      if (display === 1) return 1;
      if (display === 2) return 1;
      if (display === 3) return 2;
      return 3;
    case 1:
      if (display === 1) return posOfLabel(4);
      if (display === 2) return stage1?.position ?? 0;
      if (display === 3) return 0;
      return stage1?.position ?? 0;
    case 2:
      if (display === 1) return posOfLabel(stage2?.label ?? 1);
      if (display === 2) return posOfLabel(stage1?.label ?? 1);
      if (display === 3) return 2;
      return posOfLabel(4);
    case 3:
      if (display === 1) return stage1?.position ?? 0;
      if (display === 2) return 0;
      if (display === 3) return stage2?.position ?? 0;
      return stage2?.position ?? 0;
    case 4:
    default:
      if (display === 1) return posOfLabel(stage1?.label ?? 1);
      if (display === 2) return posOfLabel(stage2?.label ?? 1);
      if (display === 3) return posOfLabel(stage4?.label ?? 1);
      return posOfLabel(stage3?.label ?? 1);
  }
}

const SERIAL_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'.split('');
const SERIAL_ALNUM = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'.split('');
const SERIAL_DIGITS = '0123456789'.split('');

function generateSerial(rng: Rng): string {
  const c0 = rng.pick(SERIAL_LETTERS);
  const c1 = rng.pick(SERIAL_DIGITS);
  const c2 = rng.pick(SERIAL_ALNUM);
  const c3 = rng.pick(SERIAL_ALNUM);
  const c4 = rng.pick(SERIAL_LETTERS);
  const c5 = rng.pick(SERIAL_DIGITS);
  return `${c0}${c1}${c2}${c3}${c4}${c5}`;
}

function generateModule(kind: ModuleKind, rng: Rng): KtaneModuleState {
  switch (kind) {
    case 'wires': {
      const wireCount = 3 + rng.int(4); // 3..6
      const wires: WireColor[] = [];
      for (let i = 0; i < wireCount; i++) {
        wires.push(rng.pick(WIRE_COLORS));
      }
      return {
        kind: 'wires',
        wires,
        cutWires: wires.map(() => false),
        solved: false,
      };
    }
    case 'button':
      return {
        kind: 'button',
        color: rng.pick(BUTTON_COLORS),
        label: rng.pick(BUTTON_LABELS),
        holding: false,
        stripColor: rng.pick(STRIP_COLORS),
        solved: false,
      };
    case 'keypads': {
      const col = rng.pick(KEYPAD_COLUMNS);
      const chosen = rng.shuffle(col).slice(0, 4);
      return {
        kind: 'keypads',
        symbols: chosen,
        pressed: [false, false, false, false],
        nextOrderIndex: 0,
        solved: false,
      };
    }
    case 'simon':
      return {
        kind: 'simon',
        sequence: [rng.pick(SIMON_COLORS), rng.pick(SIMON_COLORS), rng.pick(SIMON_COLORS)],
        inputProgress: 0,
        solved: false,
      };
    case 'memory': {
      const stages: MemoryStageData[] = [];
      for (let i = 0; i < 5; i++) {
        const display = (1 + rng.int(4)) as 1 | 2 | 3 | 4;
        const shuffled = rng.shuffle([1, 2, 3, 4]) as [number, number, number, number];
        stages.push({ display, labels: shuffled });
      }
      return {
        kind: 'memory',
        stages,
        stage: 0,
        history: [],
        solved: false,
      };
    }
  }
}

function cloneModule(mod: KtaneModuleState): KtaneModuleState {
  switch (mod.kind) {
    case 'wires':
      return { ...mod, wires: [...mod.wires], cutWires: [...mod.cutWires] };
    case 'button':
      return { ...mod };
    case 'keypads':
      return { ...mod, symbols: [...mod.symbols], pressed: [...mod.pressed] };
    case 'simon':
      return { ...mod, sequence: [...mod.sequence] };
    case 'memory':
      return {
        ...mod,
        stages: mod.stages.map((s) => ({
          display: s.display,
          labels: [...s.labels] as [number, number, number, number],
        })),
        history: mod.history.map((h) => ({ ...h })),
      };
  }
}

function moveModuleKind(move: KtaneMove): ModuleKind {
  switch (move.type) {
    case 'cut_wire':
      return 'wires';
    case 'button_press':
    case 'button_hold':
    case 'button_release':
      return 'button';
    case 'keypad_press':
      return 'keypads';
    case 'simon_press':
      return 'simon';
    case 'memory_press':
      return 'memory';
  }
}

function resolveModuleIndex(state: KtaneState, move: KtaneMove): number {
  const expectedKind = moveModuleKind(move);
  if (move.moduleIndex !== undefined) {
    if (!Number.isInteger(move.moduleIndex)) return -1;
    const mod = state.modules[move.moduleIndex];
    return mod && mod.kind === expectedKind ? move.moduleIndex : -1;
  }
  return state.modules.findIndex((m) => m.kind === expectedKind);
}

function applyStrike(
  state: KtaneState,
  modules: KtaneModuleState[],
  reason: string
): KtaneState {
  const nextStrikes = state.strikes + 1;
  // Reset any active Simon input because the translation table changes with strike count
  for (const mod of modules) {
    if (mod.kind === 'simon' && !mod.solved) {
      mod.inputProgress = 0;
    }
  }

  const exploded = nextStrikes >= state.maxStrikes;
  const done = exploded;
  const scores: Record<string, number> = {};
  for (const p of state.players) {
    scores[p] = 0;
  }

  return {
    ...state,
    modules,
    strikes: nextStrikes,
    exploded,
    defused: false,
    done,
    scores,
    lastAction: exploded ? `${reason} — 3rd strike! Bomb detonated!` : `${reason} (Strike ${nextStrikes}/${state.maxStrikes})`,
  };
}

function finalizeIfAllSolved(
  state: KtaneState,
  modules: KtaneModuleState[],
  actionMessage: string
): KtaneState {
  const allSolved = modules.every((m) => m.solved);
  if (!allSolved) {
    return {
      ...state,
      modules,
      lastAction: actionMessage,
    };
  }
  const finalScore = Math.max(10, 100 - state.strikes * 20);
  const scores: Record<string, number> = {};
  for (const p of state.players) {
    scores[p] = finalScore;
  }
  return {
    ...state,
    modules,
    defused: true,
    exploded: false,
    done: true,
    scores,
    lastAction: `${actionMessage} All modules disarmed — Bomb Defused!`,
  };
}

function sanitizeModuleForView(mod: KtaneModuleState, revealAll: boolean): KtaneModuleView {
  switch (mod.kind) {
    case 'wires':
      return {
        kind: 'wires',
        wires: [...mod.wires],
        cutWires: [...mod.cutWires],
        solved: mod.solved,
      };
    case 'button':
      return {
        kind: 'button',
        color: mod.color,
        label: mod.label,
        holding: mod.holding,
        stripColor: mod.holding || revealAll ? mod.stripColor : null,
        solved: mod.solved,
      };
    case 'keypads':
      return {
        kind: 'keypads',
        symbols: [...mod.symbols],
        pressed: [...mod.pressed],
        nextOrderIndex: mod.nextOrderIndex,
        solved: mod.solved,
      };
    case 'simon':
      return {
        kind: 'simon',
        sequence: [...mod.sequence],
        inputProgress: mod.inputProgress,
        solved: mod.solved,
      };
    case 'memory':
      return {
        kind: 'memory',
        stage: mod.stage,
        totalStages: mod.stages.length,
        currentStage:
          mod.stage < mod.stages.length
            ? {
                display: mod.stages[mod.stage]!.display,
                labels: [...mod.stages[mod.stage]!.labels] as [number, number, number, number],
              }
            : null,
        history: mod.history.map((h) => ({ ...h })),
        solved: mod.solved,
      };
  }
}

export const ktaneGame: Game<KtaneState, KtaneMove, Record<string, never>> = {
  setup(players, _settings, rng) {
    const defuserId = players[0]!;
    const moduleKinds = rng.shuffle<ModuleKind>([
      'wires',
      'button',
      'keypads',
      'simon',
      'memory',
    ]).slice(0, 3);

    const edgework: KtaneEdgework = {
      serial: generateSerial(rng),
      batteries: rng.int(4), // 0..3
      litCar: rng.int(2) === 1,
      litFrk: rng.int(2) === 1,
      parallelPort: rng.int(2) === 1,
    };

    const modules = moduleKinds.map((kind) => generateModule(kind, rng));
    const scores: Record<string, number> = {};
    for (const p of players) {
      scores[p] = 0;
    }

    return {
      players: [...players],
      defuserId,
      edgework,
      modules,
      strikes: 0,
      maxStrikes: 3,
      defused: false,
      exploded: false,
      done: false,
      scores,
      lastAction: 'Bomb armed — Defuser, read edgework and modules to your Experts!',
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is already finished';
    if (!state.players.includes(player)) return 'Spectators cannot interact with the bomb';
    if (player !== state.defuserId) return 'Only the Defuser can interact with the bomb';

    const modIdx = resolveModuleIndex(state, move);
    if (modIdx < 0) return 'Target module not found';
    const mod = state.modules[modIdx]!;
    if (mod.solved) return 'Module is already disarmed';

    switch (move.type) {
      case 'cut_wire': {
        if (mod.kind !== 'wires') return 'Not a Wires module';
        if (!Number.isInteger(move.wireIndex) || move.wireIndex < 0 || move.wireIndex >= mod.wires.length) {
          return 'Invalid wire index';
        }
        if (mod.cutWires[move.wireIndex]) return 'Wire is already cut';
        return null;
      }
      case 'button_press':
      case 'button_hold': {
        if (mod.kind !== 'button') return 'Not a Button module';
        if (mod.holding) return 'Button is currently held; release it on a timer digit';
        return null;
      }
      case 'button_release': {
        if (mod.kind !== 'button') return 'Not a Button module';
        if (!mod.holding) return 'Hold the button before releasing';
        if (!Number.isInteger(move.digit) || move.digit < 0 || move.digit > 9) {
          return 'Invalid release digit';
        }
        return null;
      }
      case 'keypad_press': {
        if (mod.kind !== 'keypads') return 'Not a Keypads module';
        if (!Number.isInteger(move.buttonIndex) || move.buttonIndex < 0 || move.buttonIndex > 3) {
          return 'Invalid keypad button index';
        }
        if (mod.pressed[move.buttonIndex]) return 'Keypad symbol is already lit';
        return null;
      }
      case 'simon_press': {
        if (mod.kind !== 'simon') return 'Not a Simon Says module';
        if (!SIMON_COLORS.includes(move.color)) return 'Invalid Simon Says color';
        return null;
      }
      case 'memory_press': {
        if (mod.kind !== 'memory') return 'Not a Memory module';
        if (!Number.isInteger(move.buttonIndex) || move.buttonIndex < 0 || move.buttonIndex > 3) {
          return 'Invalid Memory button index';
        }
        return null;
      }
      default:
        return 'Unknown move';
    }
  },

  apply(state, _player, move, _rng) {
    const modules = state.modules.map(cloneModule);
    const modIdx = resolveModuleIndex(state, move);
    const mod = modules[modIdx]!;

    switch (move.type) {
      case 'cut_wire': {
        const wMod = mod as WiresModuleState;
        wMod.cutWires[move.wireIndex] = true;
        const expected = solveWires(wMod.wires, state.edgework.serial);
        if (move.wireIndex === expected) {
          wMod.solved = true;
          return finalizeIfAllSolved(state, modules, `Cut wire #${move.wireIndex + 1} — Wires disarmed!`);
        }
        return applyStrike(state, modules, `Wrong wire #${move.wireIndex + 1} cut!`);
      }

      case 'button_press': {
        const bMod = mod as ButtonModuleState;
        const expected = solveButtonStep(
          { color: bMod.color, label: bMod.label, holding: false, stripColor: null },
          state.edgework
        );
        if (expected.action === 'press') {
          bMod.solved = true;
          return finalizeIfAllSolved(state, modules, 'Button pressed — module disarmed!');
        }
        return applyStrike(state, modules, 'Pressed button when it needed to be held!');
      }

      case 'button_hold': {
        const bMod = mod as ButtonModuleState;
        const expected = solveButtonStep(
          { color: bMod.color, label: bMod.label, holding: false, stripColor: null },
          state.edgework
        );
        if (expected.action === 'hold') {
          bMod.holding = true;
          return {
            ...state,
            modules,
            lastAction: `Holding button — strip glows ${bMod.stripColor.toUpperCase()}!`,
          };
        }
        return applyStrike(state, modules, 'Held button when it needed an immediate press!');
      }

      case 'button_release': {
        const bMod = mod as ButtonModuleState;
        const expected = solveButtonStep(
          {
            color: bMod.color,
            label: bMod.label,
            holding: true,
            stripColor: bMod.stripColor,
          },
          state.edgework
        );
        bMod.holding = false;
        if (expected.action === 'release' && move.digit === expected.releaseDigit) {
          bMod.solved = true;
          return finalizeIfAllSolved(
            state,
            modules,
            `Released button on ${move.digit} — module disarmed!`
          );
        }
        return applyStrike(state, modules, `Released button on wrong digit (${move.digit})!`);
      }

      case 'keypad_press': {
        const kMod = mod as KeypadsModuleState;
        const order = solveKeypads(kMod.symbols);
        const expectedIdx = order[kMod.nextOrderIndex];
        if (move.buttonIndex === expectedIdx) {
          kMod.pressed[move.buttonIndex] = true;
          kMod.nextOrderIndex += 1;
          if (kMod.nextOrderIndex >= kMod.symbols.length) {
            kMod.solved = true;
            return finalizeIfAllSolved(state, modules, 'Keypads sequence complete — module disarmed!');
          }
          return {
            ...state,
            modules,
            lastAction: `Keypad key "${kMod.symbols[move.buttonIndex]}" accepted (${kMod.nextOrderIndex}/4).`,
          };
        }
        return applyStrike(
          state,
          modules,
          `Wrong keypad symbol "${kMod.symbols[move.buttonIndex]}"!`
        );
      }

      case 'simon_press': {
        const sMod = mod as SimonModuleState;
        const flashColor = sMod.sequence[sMod.inputProgress]!;
        const expectedColor = solveSimonColor(
          flashColor,
          serialHasVowel(state.edgework.serial),
          state.strikes
        );
        if (move.color === expectedColor) {
          sMod.inputProgress += 1;
          if (sMod.inputProgress >= sMod.sequence.length) {
            sMod.solved = true;
            return finalizeIfAllSolved(state, modules, 'Simon Says sequence matched — module disarmed!');
          }
          return {
            ...state,
            modules,
            lastAction: `Simon Says ${sMod.inputProgress}/${sMod.sequence.length} accepted.`,
          };
        }
        sMod.inputProgress = 0;
        return applyStrike(state, modules, `Simon Says wrong color (${move.color})!`);
      }

      case 'memory_press': {
        const mMod = mod as MemoryModuleState;
        const curStage = mMod.stages[mMod.stage]!;
        const expectedPos = solveMemoryStage(
          mMod.stage,
          curStage.display,
          curStage.labels,
          mMod.history
        );
        if (move.buttonIndex === expectedPos) {
          const pressedLabel = curStage.labels[move.buttonIndex]!;
          mMod.history.push({ position: move.buttonIndex, label: pressedLabel });
          mMod.stage += 1;
          if (mMod.stage >= mMod.stages.length) {
            mMod.solved = true;
            return finalizeIfAllSolved(state, modules, 'Memory Stage 5 cleared — module disarmed!');
          }
          return {
            ...state,
            modules,
            lastAction: `Memory Stage ${mMod.stage}/${mMod.stages.length} cleared.`,
          };
        }
        mMod.stage = 0;
        mMod.history = [];
        return applyStrike(state, modules, 'Memory mismatch — reset to Stage 1!');
      }
    }
  },

  view(state, viewer): KtaneViewData {
    const isDefuser = viewer === state.defuserId;
    const isExpert = state.players.includes(viewer) && !isDefuser;
    const role: KtaneViewData['role'] = isDefuser ? 'defuser' : isExpert ? 'expert' : 'spectator';

    const showBomb = isDefuser || state.done;
    const showManual = isExpert || state.done;

    const sanitizedModules = showBomb
      ? state.modules.map((m) => sanitizeModuleForView(m, state.done))
      : null;
    const edgeworkCopy = showBomb ? { ...state.edgework } : null;

    const res = state.done ? ktaneGame.result!(state) : null;

    return {
      players: [...state.players],
      defuserId: state.defuserId,
      role,
      bomb:
        showBomb && edgeworkCopy && sanitizedModules
          ? {
              edgework: edgeworkCopy,
              modules: sanitizedModules,
              strikes: state.strikes,
              maxStrikes: state.maxStrikes,
            }
          : null,
      edgework: edgeworkCopy,
      modules: sanitizedModules,
      manual: showManual ? KTANE_MANUAL_SECTIONS : null,
      solvedModulesCount: state.modules.filter((m) => m.solved).length,
      totalModules: state.modules.length,
      strikes: state.strikes,
      maxStrikes: state.maxStrikes,
      defused: state.defused,
      exploded: state.exploded,
      done: state.done,
      coopWin: state.done ? state.defused : null,
      scores: { ...state.scores },
      winnerIds: res?.winnerIds ?? null,
      lastAction: state.lastAction,
    };
  },

  result(state) {
    if (!state.done) return null;
    const coopWin = state.defused;
    const finalScore = coopWin ? Math.max(10, 100 - state.strikes * 20) : 0;
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      scores[p] = finalScore;
    }
    return {
      ...buildScoreResult(state.players, scores, {
        winnerIds: coopWin ? state.players.slice() : [],
      }),
      coopWin,
    };
  },

  onTimeout(state) {
    if (state.done) return state;
    const modules = state.modules.map(cloneModule);
    for (const mod of modules) {
      if (mod.kind === 'button' && mod.holding) {
        mod.holding = false;
      }
    }
    return applyStrike(state, modules, 'Timer expired');
  },
};

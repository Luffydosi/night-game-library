import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const ANTAKSHARI_LETTERS = [
  'M',
  'S',
  'A',
  'K',
  'P',
  'T',
  'D',
  'H',
  'R',
  'B',
  'L',
  'J',
  'N',
  'C',
] as const;

export type AntakshariLetter = (typeof ANTAKSHARI_LETTERS)[number];

const PLAYABLE_LETTER_SET: ReadonlySet<string> = new Set(ANTAKSHARI_LETTERS);

const LETTER_FALLBACK_MAP: Record<string, AntakshariLetter> = {
  E: 'M',
  F: 'P',
  G: 'J',
  I: 'K',
  O: 'S',
  Q: 'K',
  U: 'T',
  V: 'B',
  W: 'R',
  X: 'S',
  Y: 'A',
  Z: 'N',
};

export const ANTAKSHARI_SONGS: Record<AntakshariLetter, readonly string[]> = {
  M: [
    'Mere Sapno Ki Rani',
    'Mera Joota Hai Japani',
    'My Heart Will Go On',
    'Mr. Brightside',
    'Main Hoon Na',
  ],
  S: [
    'Senorita',
    'Shape of You',
    'Suhana Safar Aur Yeh Mausam Haseen',
    'Sweet Child O Mine',
    'Subhanallah',
  ],
  A: [
    'Ajeeb Dastan Hai Yeh',
    'All of Me',
    'Agar Tum Saath Ho',
    'Africa',
    'Aankhon Mein Teri',
  ],
  K: [
    'Kal Ho Naa Ho',
    'Kabira',
    'Karma Chameleon',
    'Kajra Re',
    'Kiss from a Rose',
  ],
  P: [
    'Pehla Nasha',
    'Pal Pal Dil Ke Paas',
    'Purple Rain',
    'Poker Face',
    'Pyar Hua Iqrar Hua',
  ],
  T: [
    'Tujhe Dekha To',
    'Tum Hi Ho',
    'Take On Me',
    'Thriller',
    'Tera Ban Jaunga',
  ],
  D: [
    'Dil Chahta Hai',
    'Dilwale Dulhania Le Jayenge',
    'Dancing Queen',
    'Don’t Stop Believin’',
    'Deewangi Deewangi',
  ],
  H: [
    'Hawa Hawai',
    'Humma Humma',
    'Hotel California',
    'Hey Jude',
    'Haule Haule',
  ],
  R: [
    'Roop Tera Mastana',
    'Raabta',
    'Rolling in the Deep',
    'Respect',
    'Rang Barse',
  ],
  B: [
    'Badtameez Dil',
    'Bole Chudiyan',
    'Bohemian Rhapsody',
    'Billie Jean',
    'Baharon Phool Barsao',
  ],
  L: [
    'Lag Ja Gale',
    'London Thumakda',
    'Let It Be',
    'Levitating',
    'Likhe Jo Khat Tujhe',
  ],
  J: [
    'Jai Ho',
    'Jiya Jale',
    'Jolene',
    'Jump',
    'Jeena Yahan Marna Yahan',
  ],
  N: [
    'Nadaan Parindey',
    'Neele Neele Ambar Par',
    'New York, New York',
    'No Woman No Cry',
    'Nashe Si Chadh Gayi',
  ],
  C: [
    'Chaiyya Chaiyya',
    'Channa Mereya',
    'Chura Liya Hai Tumne',
    'Careless Whisper',
    'Counting Stars',
  ],
};

export type AntakshariPhase = 'singing' | 'judging' | 'finished';

export interface AntakshariHistoryEntry {
  turn: number;
  player: string;
  letter: AntakshariLetter;
  title: string | null;
  nextLetter: AntakshariLetter;
  accepted: boolean;
  outcome: 'accepted' | 'rejected' | 'skipped' | 'timeout';
}

export interface AntakshariPendingSong {
  player: string;
  title: string;
  nextLetter: AntakshariLetter;
}

export interface AntakshariState {
  players: string[];
  scores: Record<string, number>;
  turnIndex: number;
  totalTurns: number;
  currentLetter: AntakshariLetter;
  phase: AntakshariPhase;
  pendingSong: AntakshariPendingSong | null;
  votes: Record<string, boolean>;
  history: AntakshariHistoryEntry[];
  lastAction: string;
  done: boolean;
}

export type AntakshariMove =
  | { type: 'submit_song'; title: string; nextLetter?: string }
  | { type: 'skip_turn' }
  | { type: 'vote_valid'; accept: boolean };

export interface AntakshariViewState {
  players: string[];
  scores: Record<string, number>;
  turn: number;
  totalTurns: number;
  activePlayerId: string;
  isMyTurn: boolean;
  currentLetter: AntakshariLetter;
  phase: AntakshariPhase;
  pendingSong: AntakshariPendingSong | null;
  votes: Record<string, boolean>;
  hasVoted: boolean;
  history: readonly AntakshariHistoryEntry[];
  lastAction: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function toPlayableLetter(letter: string): AntakshariLetter {
  const upper = letter.toUpperCase();
  if (PLAYABLE_LETTER_SET.has(upper)) {
    return upper as AntakshariLetter;
  }
  return LETTER_FALLBACK_MAP[upper] ?? 'M';
}

export function deriveNextLetter(
  title: string,
  explicitNextLetter?: string
): AntakshariLetter | null {
  if (typeof explicitNextLetter === 'string' && explicitNextLetter.trim().length > 0) {
    const match = explicitNextLetter.trim().toUpperCase().match(/[A-Z]/);
    if (match) {
      return toPlayableLetter(match[0]!);
    }
  }
  const letters = title.match(/[a-zA-Z]/g);
  if (!letters || letters.length === 0) {
    return null;
  }
  return toPlayableLetter(letters[letters.length - 1]!);
}

export function getActivePlayer(state: AntakshariState): string {
  return state.players[state.turnIndex % state.players.length]!;
}

function advanceTurn(
  state: AntakshariState,
  scores: Record<string, number>,
  nextLetter: AntakshariLetter,
  entry: AntakshariHistoryEntry,
  lastAction: string
): AntakshariState {
  const nextTurnIndex = state.turnIndex + 1;
  const done = nextTurnIndex >= state.totalTurns;
  return {
    ...state,
    scores,
    turnIndex: nextTurnIndex,
    currentLetter: nextLetter,
    phase: done ? 'finished' : 'singing',
    pendingSong: null,
    votes: {},
    history: [...state.history, entry],
    lastAction,
    done,
  };
}

export const antakshariGame: Game<
  AntakshariState,
  AntakshariMove,
  Record<string, never>
> = {
  setup(players: string[], _settings: Record<string, never>, rng: Rng): AntakshariState {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`Antakshari requires 2–5 players (received ${players.length})`);
    }
    const scores: Record<string, number> = {};
    for (const p of players) {
      scores[p] = 0;
    }
    const startLetter = rng.pick(ANTAKSHARI_LETTERS);
    return {
      players: [...players],
      scores,
      turnIndex: 0,
      totalTurns: players.length * 2,
      currentLetter: startLetter,
      phase: 'singing',
      pendingSong: null,
      votes: {},
      history: [],
      lastAction: `Starting letter is "${startLetter}". ${players[0]} sings first!`,
      done: false,
    };
  },

  validate(state: AntakshariState, player: string, move: AntakshariMove): string | null {
    if (state.done || state.phase === 'finished') {
      return 'Match has already finished';
    }
    if (!state.players.includes(player)) {
      return 'Unknown player';
    }
    if (!move || typeof move !== 'object' || !('type' in move)) {
      return 'Invalid move';
    }

    const activePlayer = getActivePlayer(state);

    switch (move.type) {
      case 'submit_song': {
        if (state.phase !== 'singing') {
          return 'Songs can only be submitted during the singing phase';
        }
        if (player !== activePlayer) {
          return 'Only the active singer may submit a song';
        }
        if (typeof move.title !== 'string' || move.title.trim().length < 2) {
          return 'Song title must be at least 2 characters';
        }
        if (move.title.trim().length > 120) {
          return 'Song title is too long';
        }
        if (deriveNextLetter(move.title, move.nextLetter) === null) {
          return 'Song title must include at least one letter';
        }
        return null;
      }

      case 'skip_turn': {
        if (state.phase !== 'singing') {
          return 'Can only skip during the singing phase';
        }
        if (player !== activePlayer) {
          return 'Only the active singer may skip their turn';
        }
        return null;
      }

      case 'vote_valid': {
        if (state.phase !== 'judging') {
          return 'Votes are only allowed during the judging phase';
        }
        if (player === activePlayer) {
          return 'Active singer cannot vote on their own song';
        }
        if (typeof move.accept !== 'boolean') {
          return 'Vote must specify accept: true or false';
        }
        if (state.votes[player] !== undefined) {
          return 'You have already voted on this song';
        }
        return null;
      }

      default:
        return 'Unknown move type';
    }
  },

  apply(
    state: AntakshariState,
    player: string,
    move: AntakshariMove,
    _rng: Rng
  ): AntakshariState {
    const activePlayer = getActivePlayer(state);

    switch (move.type) {
      case 'submit_song': {
        const cleanTitle = move.title.trim();
        const nextLetter =
          deriveNextLetter(cleanTitle, move.nextLetter) ?? state.currentLetter;
        return {
          ...state,
          phase: 'judging',
          pendingSong: {
            player,
            title: cleanTitle,
            nextLetter,
          },
          votes: {},
          lastAction: `${player} sang "${cleanTitle}" (next letter: ${nextLetter}) — waiting for judges`,
        };
      }

      case 'skip_turn': {
        return advanceTurn(
          state,
          state.scores,
          state.currentLetter,
          {
            turn: state.turnIndex + 1,
            player: activePlayer,
            letter: state.currentLetter,
            title: null,
            nextLetter: state.currentLetter,
            accepted: false,
            outcome: 'skipped',
          },
          `${activePlayer} skipped their turn. Letter remains "${state.currentLetter}".`
        );
      }

      case 'vote_valid': {
        const pending = state.pendingSong!;
        if (move.accept) {
          const nextScores = {
            ...state.scores,
            [activePlayer]: (state.scores[activePlayer] ?? 0) + 2,
          };
          return advanceTurn(
            state,
            nextScores,
            pending.nextLetter,
            {
              turn: state.turnIndex + 1,
              player: activePlayer,
              letter: state.currentLetter,
              title: pending.title,
              nextLetter: pending.nextLetter,
              accepted: true,
              outcome: 'accepted',
            },
            `"${pending.title}" accepted! ${activePlayer} +2 pts. Next letter: "${pending.nextLetter}".`
          );
        }

        const nextVotes = { ...state.votes, [player]: false };
        const nonActiveCount = state.players.length - 1;
        if (Object.keys(nextVotes).length >= nonActiveCount) {
          return advanceTurn(
            state,
            state.scores,
            state.currentLetter,
            {
              turn: state.turnIndex + 1,
              player: activePlayer,
              letter: state.currentLetter,
              title: pending.title,
              nextLetter: state.currentLetter,
              accepted: false,
              outcome: 'rejected',
            },
            `"${pending.title}" was challenged (0 pts). Letter stays "${state.currentLetter}".`
          );
        }

        return {
          ...state,
          votes: nextVotes,
          lastAction: `${player} challenged "${pending.title}" — waiting for other judges`,
        };
      }
    }
  },

  onTimeout(state: AntakshariState, _rng: Rng): AntakshariState {
    if (state.done || state.phase === 'finished') {
      return state;
    }
    const activePlayer = getActivePlayer(state);

    if (state.phase === 'singing') {
      return advanceTurn(
        state,
        state.scores,
        state.currentLetter,
        {
          turn: state.turnIndex + 1,
          player: activePlayer,
          letter: state.currentLetter,
          title: null,
          nextLetter: state.currentLetter,
          accepted: false,
          outcome: 'timeout',
        },
        `${activePlayer} ran out of time. Letter remains "${state.currentLetter}".`
      );
    }

    const pending = state.pendingSong;
    if (!pending) {
      return state;
    }
    const nextScores = {
      ...state.scores,
      [activePlayer]: (state.scores[activePlayer] ?? 0) + 2,
    };
    return advanceTurn(
      state,
      nextScores,
      pending.nextLetter,
      {
        turn: state.turnIndex + 1,
        player: activePlayer,
        letter: state.currentLetter,
        title: pending.title,
        nextLetter: pending.nextLetter,
        accepted: true,
        outcome: 'accepted',
      },
      `Judging timed out — "${pending.title}" accepted! ${activePlayer} +2 pts. Next letter: "${pending.nextLetter}".`
    );
  },

  view(state: AntakshariState, player: string): AntakshariViewState {
    const activePlayerId = getActivePlayer(state);
    const res = state.done ? buildScoreResult(state.players, state.scores) : null;
    return {
      players: state.players,
      scores: state.scores,
      turn: Math.min(state.turnIndex + 1, state.totalTurns),
      totalTurns: state.totalTurns,
      activePlayerId,
      isMyTurn: player === activePlayerId,
      currentLetter: state.currentLetter,
      phase: state.phase,
      pendingSong: state.pendingSong,
      votes: state.votes,
      hasVoted: state.votes[player] !== undefined,
      history: state.history,
      lastAction: state.lastAction,
      done: state.done,
      winnerIds: res?.winnerIds ?? null,
    };
  },

  result(state: AntakshariState) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores);
  },
};

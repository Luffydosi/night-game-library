import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const CLUEDO_SUSPECTS = [
  'Miss Scarlett',
  'Colonel Mustard',
  'Mrs. White',
  'Reverend Green',
  'Mrs. Peacock',
  'Professor Plum',
] as const;

export const CLUEDO_WEAPONS = [
  'Candlestick',
  'Dagger',
  'Lead Pipe',
  'Revolver',
  'Rope',
  'Wrench',
] as const;

export const CLUEDO_ROOMS = [
  'Kitchen',
  'Ballroom',
  'Conservatory',
  'Dining Room',
  'Billiard Room',
  'Library',
  'Lounge',
  'Hall',
  'Study',
] as const;

export type CluedoSuspect = (typeof CLUEDO_SUSPECTS)[number];
export type CluedoWeapon = (typeof CLUEDO_WEAPONS)[number];
export type CluedoRoom = (typeof CLUEDO_ROOMS)[number];

const SECRET_PASSAGES: Partial<Record<CluedoRoom, CluedoRoom>> = {
  Kitchen: 'Study',
  Study: 'Kitchen',
  Lounge: 'Conservatory',
  Conservatory: 'Lounge',
};

// Adjacent room graph on classic Tudor Mansion layout
export const ROOM_ADJACENCY: Record<CluedoRoom, readonly CluedoRoom[]> = {
  Kitchen: ['Ballroom', 'Dining Room'],
  Ballroom: ['Kitchen', 'Conservatory', 'Billiard Room'],
  Conservatory: ['Ballroom', 'Billiard Room', 'Library'],
  'Dining Room': ['Kitchen', 'Billiard Room', 'Lounge'],
  'Billiard Room': ['Ballroom', 'Conservatory', 'Dining Room', 'Library', 'Hall'],
  Library: ['Conservatory', 'Billiard Room', 'Study'],
  Lounge: ['Dining Room', 'Hall'],
  Hall: ['Billiard Room', 'Lounge', 'Study'],
  Study: ['Library', 'Hall'],
};

export interface CluedoState {
  players: string[];
  caseFile: { suspect: CluedoSuspect; weapon: CluedoWeapon; room: CluedoRoom };
  hands: Record<string, string[]>;
  playerRooms: Record<string, CluedoRoom>;
  pulledIntoRoom: Record<string, boolean>;
  eliminated: Record<string, boolean>;
  phase: 'move' | 'suggest' | 'refute' | 'end_turn';
  lastRoll: [number, number] | null;
  pendingSuggestion: {
    suggester: string;
    suspect: CluedoSuspect;
    weapon: CluedoWeapon;
    room: CluedoRoom;
    refuter: string;
    matchingCards: string[];
  } | null;
  lastRefutation: {
    suggester: string;
    refuter: string | null;
    shownCard: string | null;
  } | null;
  turnIndex: number;
  winner: string | null;
  done: boolean;
  lastAction: string;
}

export type CluedoMove =
  | { type: 'roll_move'; room: CluedoRoom }
  | { type: 'use_passage' }
  | { type: 'stay_suggest' }
  | { type: 'suggest'; suspect: CluedoSuspect; weapon: CluedoWeapon }
  | { type: 'skip_suggest' }
  | { type: 'refute'; card: string }
  | { type: 'accuse'; suspect: CluedoSuspect; weapon: CluedoWeapon; room: CluedoRoom }
  | { type: 'end_turn' };

function nextActiveTurnIndex(players: string[], eliminated: Record<string, boolean>, fromIdx: number): number {
  for (let step = 1; step <= players.length; step++) {
    const idx = (fromIdx + step) % players.length;
    if (!eliminated[players[idx]!]) return idx;
  }
  return fromIdx;
}

export const cluedoGame: Game<CluedoState, CluedoMove, Record<string, never>> = {
  setup(players, _s, rng) {
    const suspects = rng.shuffle(CLUEDO_SUSPECTS);
    const weapons = rng.shuffle(CLUEDO_WEAPONS);
    const rooms = rng.shuffle(CLUEDO_ROOMS);

    const caseFile = {
      suspect: suspects[0]!,
      weapon: weapons[0]!,
      room: rooms[0]!,
    };

    const remainingDeck = rng.shuffle([
      ...suspects.slice(1),
      ...weapons.slice(1),
      ...rooms.slice(1),
    ]);

    const hands: Record<string, string[]> = {};
    const playerRooms: Record<string, CluedoRoom> = {};
    const pulledIntoRoom: Record<string, boolean> = {};
    const eliminated: Record<string, boolean> = {};
    const startRooms: CluedoRoom[] = ['Hall', 'Lounge', 'Dining Room', 'Kitchen', 'Conservatory'];

    players.forEach((p, idx) => {
      hands[p] = [];
      playerRooms[p] = startRooms[idx % startRooms.length]!;
      pulledIntoRoom[p] = false;
      eliminated[p] = false;
    });

    remainingDeck.forEach((card, i) => {
      hands[players[i % players.length]!]!.push(card);
    });

    return {
      players: [...players],
      caseFile,
      hands,
      playerRooms,
      pulledIntoRoom,
      eliminated,
      phase: 'move',
      lastRoll: null,
      pendingSuggestion: null,
      lastRefutation: null,
      turnIndex: 0,
      winner: null,
      done: false,
      lastAction: 'Case File sealed — match started',
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is over';

    if (move.type === 'refute') {
      if (state.phase !== 'refute' || !state.pendingSuggestion) return 'No suggestion awaiting refutation';
      if (state.pendingSuggestion.refuter !== player) return 'Not your turn to refute';
      if (!state.pendingSuggestion.matchingCards.includes(move.card)) return 'You do not hold that matching card';
      return null;
    }

    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (state.eliminated[player]) return 'Eliminated players cannot act';

    if (move.type === 'accuse') {
      if (!CLUEDO_SUSPECTS.includes(move.suspect)) return 'Invalid suspect';
      if (!CLUEDO_WEAPONS.includes(move.weapon)) return 'Invalid weapon';
      if (!CLUEDO_ROOMS.includes(move.room)) return 'Invalid room';
      if (state.phase === 'refute') return 'Wait for refutation first';
      return null;
    }

    if (move.type === 'roll_move') {
      if (state.phase !== 'move') return 'Not in move phase';
      if (!CLUEDO_ROOMS.includes(move.room)) return 'Invalid destination room';
      return null;
    }

    if (move.type === 'use_passage') {
      if (state.phase !== 'move') return 'Not in move phase';
      const curr = state.playerRooms[player]!;
      if (!SECRET_PASSAGES[curr]) return 'Current room has no secret passage';
      return null;
    }

    if (move.type === 'stay_suggest') {
      if (state.phase !== 'move') return 'Not in move phase';
      if (!state.pulledIntoRoom[player]) return 'Can only stay if pulled in by a suggestion';
      return null;
    }

    if (move.type === 'suggest') {
      if (state.phase !== 'suggest') return 'Move to a room first';
      if (!CLUEDO_SUSPECTS.includes(move.suspect)) return 'Invalid suspect';
      if (!CLUEDO_WEAPONS.includes(move.weapon)) return 'Invalid weapon';
      return null;
    }

    if (move.type === 'skip_suggest') {
      if (state.phase !== 'suggest') return 'Not in suggest phase';
      return null;
    }

    if (move.type === 'end_turn') {
      if (state.phase !== 'end_turn') return 'Finish your turn action first';
      return null;
    }

    return 'Unknown move';
  },

  apply(state, player, move, rng) {
    const playerRooms = { ...state.playerRooms };
    const pulledIntoRoom = { ...state.pulledIntoRoom };
    const eliminated = { ...state.eliminated };

    if (move.type === 'roll_move') {
      const d1 = rng.int(6) + 1;
      const d2 = rng.int(6) + 1;
      playerRooms[player] = move.room;
      pulledIntoRoom[player] = false;
      return {
        ...state,
        playerRooms,
        pulledIntoRoom,
        phase: 'suggest',
        lastRoll: [d1, d2],
        lastAction: `${player} rolled ${d1 + d2} and entered ${move.room}`,
      };
    }

    if (move.type === 'use_passage') {
      const dest = SECRET_PASSAGES[playerRooms[player]!]!;
      playerRooms[player] = dest;
      pulledIntoRoom[player] = false;
      return {
        ...state,
        playerRooms,
        pulledIntoRoom,
        phase: 'suggest',
        lastRoll: null,
        lastAction: `${player} used secret passage to ${dest}`,
      };
    }

    if (move.type === 'stay_suggest') {
      pulledIntoRoom[player] = false;
      return {
        ...state,
        pulledIntoRoom,
        phase: 'suggest',
        lastAction: `${player} stayed in ${playerRooms[player]}`,
      };
    }

    if (move.type === 'skip_suggest') {
      return {
        ...state,
        phase: 'move',
        turnIndex: nextActiveTurnIndex(state.players, eliminated, state.turnIndex),
        lastAction: `${player} skipped suggestion`,
      };
    }

    if (move.type === 'suggest') {
      const room = playerRooms[player]!;
      const named: readonly string[] = [move.suspect, move.weapon, room];
      const suspectIdx = CLUEDO_SUSPECTS.indexOf(move.suspect);
      if (suspectIdx >= 0 && suspectIdx < state.players.length) {
        const targetPlayer = state.players[suspectIdx]!;
        if (targetPlayer !== player) {
          playerRooms[targetPlayer] = room;
          pulledIntoRoom[targetPlayer] = true;
        }
      }

      // Find clockwise first rival holding a named card
      const pIdx = state.players.indexOf(player);
      for (let step = 1; step < state.players.length; step++) {
        const rival = state.players[(pIdx + step) % state.players.length]!;
        const matches = state.hands[rival]!.filter((c) => named.includes(c));
        if (matches.length > 0) {
          return {
            ...state,
            playerRooms,
            pulledIntoRoom,
            phase: 'refute',
            pendingSuggestion: {
              suggester: player,
              suspect: move.suspect,
              weapon: move.weapon,
              room,
              refuter: rival,
              matchingCards: matches,
            },
            lastAction: `${player} suggested ${move.suspect}, ${move.weapon} in ${room} · ${rival} can refute`,
          };
        }
      }

      return {
        ...state,
        playerRooms,
        pulledIntoRoom,
        phase: 'end_turn',
        pendingSuggestion: null,
        lastRefutation: { suggester: player, refuter: null, shownCard: null },
        lastAction: `${player} suggested ${move.suspect}, ${move.weapon} in ${room} · Nobody could refute!`,
      };
    }

    if (move.type === 'refute') {
      const pend = state.pendingSuggestion!;
      return {
        ...state,
        phase: 'end_turn',
        pendingSuggestion: null,
        lastRefutation: {
          suggester: pend.suggester,
          refuter: pend.refuter,
          shownCard: move.card,
        },
        lastAction: `${pend.refuter} secretly showed 1 card to ${pend.suggester}`,
      };
    }

    if (move.type === 'accuse') {
      const exact =
        move.suspect === state.caseFile.suspect &&
        move.weapon === state.caseFile.weapon &&
        move.room === state.caseFile.room;
      if (exact) {
        return {
          ...state,
          winner: player,
          done: true,
          lastAction: `${player} solved the Case File (${move.suspect}, ${move.weapon}, ${move.room})!`,
        };
      }
      eliminated[player] = true;
      const survivors = state.players.filter((p) => !eliminated[p]);
      if (survivors.length === 1) {
        return {
          ...state,
          eliminated,
          winner: survivors[0]!,
          done: true,
          lastAction: `${player} made a false accusation and was eliminated · ${survivors[0]} wins!`,
        };
      }
      return {
        ...state,
        eliminated,
        phase: 'move',
        pendingSuggestion: null,
        turnIndex: nextActiveTurnIndex(state.players, eliminated, state.turnIndex),
        lastAction: `${player} made a false accusation and is eliminated from winning`,
      };
    }

    // end_turn
    return {
      ...state,
      phase: 'move',
      turnIndex: nextActiveTurnIndex(state.players, eliminated, state.turnIndex),
      lastAction: `${player} ended turn`,
    };
  },

  view(state, viewer) {
    const handCounts: Record<string, number> = {};
    for (const p of state.players) {
      handCounts[p] = state.hands[p]?.length ?? 0;
    }

    const pendingView = state.pendingSuggestion
      ? {
          suggester: state.pendingSuggestion.suggester,
          suspect: state.pendingSuggestion.suspect,
          weapon: state.pendingSuggestion.weapon,
          room: state.pendingSuggestion.room,
          refuter: state.pendingSuggestion.refuter,
          matchingCards:
            state.pendingSuggestion.refuter === viewer ? state.pendingSuggestion.matchingCards : undefined,
        }
      : null;

    const lastRefutationView = state.lastRefutation
      ? {
          suggester: state.lastRefutation.suggester,
          refuter: state.lastRefutation.refuter,
          shownCard:
            state.lastRefutation.suggester === viewer || state.lastRefutation.refuter === viewer
              ? state.lastRefutation.shownCard
              : null,
        }
      : null;

    return {
      players: state.players,
      currentPlayer: state.players[state.turnIndex]!,
      myHand: state.hands[viewer] ?? [],
      handCounts,
      playerRooms: state.playerRooms,
      pulledIntoRoom: state.pulledIntoRoom,
      eliminated: state.eliminated,
      phase: state.phase,
      lastRoll: state.lastRoll,
      pendingSuggestion: pendingView,
      lastRefutation: lastRefutationView,
      caseFile: state.done ? state.caseFile : null,
      winner: state.winner,
      done: state.done,
      lastAction: state.lastAction,
    };
  },

  result(state) {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      scores[p] = p === state.winner ? 1 : 0;
    }
    return buildScoreResult(state.players, scores, { winnerIds: state.winner ? [state.winner] : [] });
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'refute' && state.pendingSuggestion) {
      return this.apply(
        state,
        state.pendingSuggestion.refuter,
        { type: 'refute', card: state.pendingSuggestion.matchingCards[0]! },
        rng,
      );
    }
    const player = state.players[state.turnIndex]!;
    if (state.phase === 'move') {
      const curr = state.playerRooms[player]!;
      const adj = ROOM_ADJACENCY[curr];
      return this.apply(state, player, { type: 'roll_move', room: adj[0]! }, rng);
    }
    if (state.phase === 'suggest') {
      return this.apply(state, player, { type: 'skip_suggest' }, rng);
    }
    return this.apply(state, player, { type: 'end_turn' }, rng);
  },
};

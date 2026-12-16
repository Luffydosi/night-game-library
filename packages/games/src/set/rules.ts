import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type SetCount = 1 | 2 | 3;
export type SetShape = 'oval' | 'squiggle' | 'diamond';
export type SetColor = 'red' | 'green' | 'purple';
export type SetShading = 'solid' | 'striped' | 'open';

export interface SetCard {
  id: string;
  count: SetCount;
  shape: SetShape;
  color: SetColor;
  shading: SetShading;
}

export interface SetState {
  players: string[];
  table: SetCard[];
  stock: SetCard[];
  scores: Record<string, number>;
  lastClaim: { playerId: string; valid: boolean; cardIds: string[] } | null;
  lastAction: string;
  done: boolean;
}

export type SetMove = { type: 'claim_set'; cardIds: [string, string, string] };

const COUNTS: SetCount[] = [1, 2, 3];
const SHAPES: SetShape[] = ['oval', 'squiggle', 'diamond'];
const COLORS: SetColor[] = ['red', 'green', 'purple'];
const SHADINGS: SetShading[] = ['solid', 'striped', 'open'];

export function createSetDeck(rng: Rng): SetCard[] {
  const deck: SetCard[] = [];
  for (const count of COUNTS) {
    for (const shape of SHAPES) {
      for (const color of COLORS) {
        for (const shading of SHADINGS) {
          deck.push({
            id: `set-${count}-${shape}-${color}-${shading}`,
            count,
            shape,
            color,
            shading,
          });
        }
      }
    }
  }
  return rng.shuffle(deck);
}

function allSameOrAllDiff<T>(a: T, b: T, c: T): boolean {
  return (a === b && b === c) || (a !== b && b !== c && a !== c);
}

export function isValidSet(a: SetCard, b: SetCard, c: SetCard): boolean {
  return (
    allSameOrAllDiff(a.count, b.count, c.count) &&
    allSameOrAllDiff(a.shape, b.shape, c.shape) &&
    allSameOrAllDiff(a.color, b.color, c.color) &&
    allSameOrAllDiff(a.shading, b.shading, c.shading)
  );
}

export function findValidSetOnTable(table: readonly SetCard[]): [string, string, string] | null {
  for (let i = 0; i < table.length; i++) {
    for (let j = i + 1; j < table.length; j++) {
      for (let k = j + 1; k < table.length; k++) {
        if (isValidSet(table[i]!, table[j]!, table[k]!)) {
          return [table[i]!.id, table[j]!.id, table[k]!.id];
        }
      }
    }
  }
  return null;
}

function replenishTable(table: SetCard[], stock: SetCard[]): void {
  while (table.length < 12 && stock.length > 0) {
    table.push(stock.shift()!);
  }
  while (!findValidSetOnTable(table) && stock.length > 0) {
    for (let i = 0; i < 3 && stock.length > 0; i++) {
      table.push(stock.shift()!);
    }
  }
}

export const setGame: Game<SetState, SetMove, Record<string, unknown>> = {
  setup(players, _settings, rng) {
    const deck = createSetDeck(rng);
    const table = deck.splice(0, 12);
    replenishTable(table, deck);
    const scores: Record<string, number> = {};
    for (const p of players) scores[p] = 0;
    return {
      players: [...players],
      table,
      stock: deck,
      scores,
      lastClaim: null,
      lastAction: 'Find 3 cards that form a valid Set!',
      done: !findValidSetOnTable(table),
    };
  },
  validate: (state, player) =>
    !state.done && state.players.includes(player) ? null : 'Invalid',
  apply(state, player, move) {
    if (state.done || !state.players.includes(player)) return state;
    if (move.type !== 'claim_set') return state;
    const [id1, id2, id3] = move.cardIds;
    if (new Set([id1, id2, id3]).size !== 3) return state;
    const c1 = state.table.find((c) => c.id === id1);
    const c2 = state.table.find((c) => c.id === id2);
    const c3 = state.table.find((c) => c.id === id3);
    if (!c1 || !c2 || !c3) return state;

    const scores = { ...state.scores };
    if (isValidSet(c1, c2, c3)) {
      scores[player] = (scores[player] ?? 0) + 1;
      const picked = new Set([id1, id2, id3]);
      const table = state.table.filter((c) => !picked.has(c.id));
      const stock = [...state.stock];
      replenishTable(table, stock);
      const done = !findValidSetOnTable(table);
      return {
        ...state,
        table,
        stock,
        scores,
        lastClaim: { playerId: player, valid: true, cardIds: [id1, id2, id3] },
        lastAction: `${player} found a valid Set! (+1)`,
        done,
      };
    }

    scores[player] = (scores[player] ?? 0) - 1;
    return {
      ...state,
      scores,
      lastClaim: { playerId: player, valid: false, cardIds: [id1, id2, id3] },
      lastAction: `${player} called an invalid Set (-1)`,
    };
  },
  view(state) {
    return {
      players: state.players,
      table: state.table,
      stockCount: state.stock.length,
      scores: state.scores,
      lastClaim: state.lastClaim,
      lastAction: state.lastAction,
      done: state.done,
    };
  },
  result: (state) => (state.done ? buildScoreResult(state.players, state.scores) : null),
  onTimeout(state, rng) {
    if (state.done) return state;
    const validIds = findValidSetOnTable(state.table);
    if (!validIds) {
      return { ...state, done: true, lastAction: 'Timed out with no remaining Sets.' };
    }
    const actor = state.players[rng.int(state.players.length)]!;
    return setGame.apply(state, actor, { type: 'claim_set', cardIds: validIds }, rng);
  },
};

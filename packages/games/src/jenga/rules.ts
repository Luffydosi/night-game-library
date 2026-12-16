import type { Game, GameResult, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const JENGA_INITIAL_LAYERS = 18;

export interface JengaBlock {
  readonly id: number;
  readonly offset: number; // Horizontal micro-offset along layer axis [-0.35..0.35]
}

export interface JengaState {
  readonly players: string[];
  readonly turnIndex: number;
  readonly layers: Array<[JengaBlock | null, JengaBlock | null, JengaBlock | null]>;
  readonly eliminatedPlayers: string[];
  readonly pullsCompleted: number;
  readonly collapsed: boolean;
  readonly collapsedBy: string | null;
  readonly lastPullPlayer: string | null;
  readonly done: boolean;
  readonly winnerId: string | null;
  readonly lastMessage: string;
}

export type JengaMove =
  | { type: 'pull'; layer: number; slot: 0 | 1 | 2; placeOffset?: number }
  | { type: 'forfeit' };

export function getMaxPullableLayer(layers: JengaState['layers']): number {
  const topIdx = layers.length - 1;
  const topRow = layers[topIdx]!;
  const topCount = topRow.filter((b) => b !== null).length;
  return topCount === 3 ? topIdx - 1 : topIdx - 2;
}

export function isLayerStable(
  row: readonly [JengaBlock | null, JengaBlock | null, JengaBlock | null],
  upperWeightCoM: number,
  upperBlockCount: number,
  tremor: number
): boolean {
  const presentSlots = [0, 1, 2].filter((s) => row[s] !== null);
  if (presentSlots.length === 0) return false;
  // Removing middle + one edge leaves only 1 edge block supporting upper layers -> unstable when load > 0
  if (presentSlots.length === 1 && presentSlots[0] !== 1 && upperBlockCount >= 3) {
    return false;
  }
  const leftBound = (presentSlots[0]! - 1) - 0.48 + (row[presentSlots[0]!]?.offset ?? 0);
  const rightBound = (presentSlots[presentSlots.length - 1]! - 1) + 0.48 + (row[presentSlots[presentSlots.length - 1]!]?.offset ?? 0);
  const effectiveCoM = upperWeightCoM + tremor;
  return effectiveCoM >= leftBound && effectiveCoM <= rightBound;
}

export const jengaGame: Game<JengaState, JengaMove, { difficulty?: string }> = {
  setup(players) {
    let nextId = 1;
    const layers: JengaState['layers'] = [];
    for (let l = 0; l < JENGA_INITIAL_LAYERS; l++) {
      layers.push([
        { id: nextId++, offset: 0 },
        { id: nextId++, offset: 0 },
        { id: nextId++, offset: 0 },
      ]);
    }
    return {
      players: [...players],
      turnIndex: 0,
      layers,
      eliminatedPlayers: [],
      pullsCompleted: 0,
      collapsed: false,
      collapsedBy: null,
      lastPullPlayer: null,
      done: false,
      winnerId: null,
      lastMessage: '18-story tower standing steady.',
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Tower game has ended';
    if (!state.players.includes(player)) return 'Not seated in Jenga';
    if (move.type === 'forfeit') return null;
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'pull') return 'Invalid Jenga move';
    const maxLayer = getMaxPullableLayer(state.layers);
    if (!Number.isInteger(move.layer) || move.layer < 0 || move.layer > maxLayer) {
      return `Must pull from below top completed layer (0..${maxLayer})`;
    }
    if (move.slot !== 0 && move.slot !== 1 && move.slot !== 2) return 'Invalid slot (0..2)';
    if (!state.layers[move.layer]?.[move.slot]) return 'That block has already been pulled';
    return null;
  },

  apply(state, player, move, rng) {
    if (state.done) return state;
    if (move.type === 'forfeit') {
      const winnerId = state.lastPullPlayer && state.lastPullPlayer !== player
        ? state.lastPullPlayer
        : state.players.find((p) => p !== player) ?? null;
      return {
        ...state,
        collapsed: true,
        collapsedBy: player,
        done: true,
        winnerId,
        lastMessage: 'Player tipped the tower (conceded).',
      };
    }

    const block = state.layers[move.layer]![move.slot]!;
    const nextLayers = state.layers.map((row, idx) =>
      idx === move.layer
        ? ([
            move.slot === 0 ? null : row[0],
            move.slot === 1 ? null : row[1],
            move.slot === 2 ? null : row[2],
          ] as [JengaBlock | null, JengaBlock | null, JengaBlock | null])
        : ([row[0], row[1], row[2]] as [JengaBlock | null, JengaBlock | null, JengaBlock | null])
    );

    const placeOffset = Math.max(-0.22, Math.min(0.22, move.placeOffset ?? (rng.next() - 0.5) * 0.16));
    const placedBlock: JengaBlock = { id: block.id, offset: Number(placeOffset.toFixed(3)) };

    // Place extracted block onto top incomplete layer or start a new top layer
    const topIdx = nextLayers.length - 1;
    const topRow = nextLayers[topIdx]!;
    const openTopSlot = topRow.findIndex((b) => b === null);
    if (openTopSlot >= 0) {
      nextLayers[topIdx] = [
        openTopSlot === 0 ? placedBlock : topRow[0],
        openTopSlot === 1 ? placedBlock : topRow[1],
        openTopSlot === 2 ? placedBlock : topRow[2],
      ];
    } else {
      nextLayers.push([placedBlock, null, null]);
    }

    // Check structural center-of-mass stability bottom-to-top
    let upperWeightSum = 0;
    let upperCount = 0;
    let stable = true;
    for (let l = nextLayers.length - 1; l >= 0; l--) {
      const row = nextLayers[l]!;
      const isEven = l % 2 === 0;
      const tremor = (rng.next() - 0.5) * (isEven ? 0.08 : 0.08);
      if (upperCount > 0 && !isLayerStable(row, upperWeightSum / upperCount, upperCount, tremor)) {
        stable = false;
        break;
      }
      for (let s = 0; s < 3; s++) {
        const b = row[s];
        if (b) {
          upperWeightSum += (s - 1) + b.offset;
          upperCount += 1;
        }
      }
    }

    if (!stable) {
      const prevWinner = state.lastPullPlayer ?? state.players.find((p) => p !== player) ?? null;
      return {
        ...state,
        layers: nextLayers,
        collapsed: true,
        collapsedBy: player,
        done: true,
        winnerId: prevWinner,
        lastMessage: `CRASH! Layer ${move.layer + 1} gave way!`,
      };
    }

    const nextTurn = (state.turnIndex + 1) % state.players.length;
    return {
      ...state,
      layers: nextLayers,
      turnIndex: nextTurn,
      pullsCompleted: state.pullsCompleted + 1,
      lastPullPlayer: player,
      lastMessage: `Pulled L${move.layer + 1}-${move.slot + 1} -> stacked on top (Layer ${nextLayers.length})`,
    };
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const player = state.players[state.turnIndex]!;
    const maxLayer = getMaxPullableLayer(state.layers);
    for (let l = maxLayer; l >= 0; l--) {
      const row = state.layers[l]!;
      const candidates = ([1, 0, 2] as const).filter((s) => row[s] !== null);
      if (candidates.length > 0) {
        return jengaGame.apply(state, player, { type: 'pull', layer: l, slot: candidates[0]! }, rng);
      }
    }
    return jengaGame.apply(state, player, { type: 'forfeit' }, rng);
  },

  view(state) {
    return state;
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      if (p === state.collapsedBy) scores[p] = 0;
      else if (p === state.winnerId) scores[p] = state.pullsCompleted + 10;
      else scores[p] = state.pullsCompleted;
    }
    return buildScoreResult(
      state.players,
      scores,
      state.winnerId ? { winnerIds: [state.winnerId] } : undefined
    );
  },
};

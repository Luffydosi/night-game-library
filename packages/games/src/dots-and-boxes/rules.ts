import type { Game, GameEvent } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface DotsAndBoxesState {
  players: string[];
  hEdges: (number | null)[]; // 5 rows x 4 cols = 20
  vEdges: (number | null)[]; // 4 rows x 5 cols = 20
  boxes: (number | null)[];  // 4 rows x 4 cols = 16
  scores: Record<string, number>;
  turnIndex: number;
  done: boolean;
}

export interface DotsAndBoxesMove {
  type: 'edge';
  kind: 'h' | 'v';
  index: number;
}

export const dotsAndBoxesGame: Game<DotsAndBoxesState, DotsAndBoxesMove> = {
  slug: 'dots-and-boxes',
  name: 'Dots and Boxes',
  minPlayers: 2,
  maxPlayers: 5,
  init: (players) => ({
    players: [...players],
    hEdges: Array<number | null>(20).fill(null),
    vEdges: Array<number | null>(20).fill(null),
    boxes: Array<number | null>(16).fill(null),
    scores: Object.fromEntries(players.map((p) => [p, 0])),
    turnIndex: 0,
    done: false,
  }),
  validate: (state, player, move) => {
    if (state.done) return 'Game is already over';
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'edge' || (move.kind !== 'h' && move.kind !== 'v')) return 'Invalid edge';
    if (!Number.isInteger(move.index) || move.index < 0 || move.index >= 20) return 'Invalid index';
    const arr = move.kind === 'h' ? state.hEdges : state.vEdges;
    if (arr[move.index] !== null) return 'Edge already claimed';
    return null;
  },
  apply: (state, player, move) => {
    const pIdx = state.players.indexOf(player);
    const hEdges = [...state.hEdges];
    const vEdges = [...state.vEdges];
    const boxes = [...state.boxes];
    if (move.kind === 'h') hEdges[move.index] = pIdx;
    else vEdges[move.index] = pIdx;

    let completed = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const bIdx = r * 4 + c;
        if (boxes[bIdx] !== null) continue;
        const top = hEdges[r * 4 + c] !== null;
        const bottom = hEdges[(r + 1) * 4 + c] !== null;
        const left = vEdges[r * 5 + c] !== null;
        const right = vEdges[r * 5 + c + 1] !== null;
        if (top && bottom && left && right) {
          boxes[bIdx] = pIdx;
          completed++;
        }
      }
    }

    const scores = { ...state.scores, [player]: (state.scores[player] ?? 0) + completed };
    const done = boxes.every((b) => b !== null);
    const nextTurn = completed > 0 && !done ? state.turnIndex : (state.turnIndex + 1) % state.players.length;
    const events: GameEvent[] = [{ type: 'edge', player, data: { ...move, completed } }];
    return {
      state: { ...state, hEdges, vEdges, boxes, scores, turnIndex: nextTurn, done },
      events,
    };
  },
  viewFor: (state) => ({
    players: state.players,
    hEdges: state.hEdges,
    vEdges: state.vEdges,
    boxes: state.boxes,
    scores: state.scores,
    currentPlayer: state.players[state.turnIndex],
    done: state.done,
  }),
  result: (state) => (state.done ? buildScoreResult(state.players, state.scores) : null),
};

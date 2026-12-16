import { Chess } from 'chess.js';
import type { Game } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface ChessState {
  players: string[]; // [white, black]
  fen: string;
  turnIndex: number;
  winnerIndex: number | null;
  isDraw: boolean;
  done: boolean;
  lastMove?: { from: string; to: string };
}

export type ChessMove =
  | { type: 'move'; from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' }
  | { type: 'resign' };

export const chessGame: Game<ChessState, ChessMove, Record<string, never>> = {
  setup(players) {
    const chess = new Chess();
    return {
      players: [...players],
      fen: chess.fen(),
      turnIndex: 0,
      winnerIndex: null,
      isDraw: false,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Game is already over';
    if (move.type === 'resign') {
      if (!state.players.includes(player)) return 'Not a player';
      return null;
    }
    if (state.players[state.turnIndex] !== player) return 'Not your turn';
    if (move.type !== 'move') return 'Invalid move';
    const chess = new Chess(state.fen);
    try {
      const res = chess.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion ?? 'q',
      });
      if (!res) return 'Illegal chess move';
    } catch {
      return 'Illegal chess move';
    }
    return null;
  },

  apply(state, player, move) {
    if (move.type === 'resign') {
      const pIdx = state.players.indexOf(player);
      return {
        ...state,
        winnerIndex: 1 - pIdx,
        done: true,
      };
    }
    const chess = new Chess(state.fen);
    chess.move({
      from: move.from,
      to: move.to,
      promotion: move.promotion ?? 'q',
    });
    if (chess.isCheckmate()) {
      return {
        ...state,
        fen: chess.fen(),
        winnerIndex: state.turnIndex,
        done: true,
        lastMove: { from: move.from, to: move.to },
      };
    }
    if (chess.isDraw()) {
      return {
        ...state,
        fen: chess.fen(),
        isDraw: true,
        done: true,
        lastMove: { from: move.from, to: move.to },
      };
    }
    return {
      ...state,
      fen: chess.fen(),
      turnIndex: 1 - state.turnIndex,
      lastMove: { from: move.from, to: move.to },
    };
  },

  view(state) {
    const chess = new Chess(state.fen);
    return {
      players: state.players,
      fen: state.fen,
      inCheck: chess.inCheck(),
      currentPlayer: state.players[state.turnIndex],
      winner: state.winnerIndex !== null ? state.players[state.winnerIndex] : null,
      isDraw: state.isDraw,
      done: state.done,
      lastMove: state.lastMove ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (let i = 0; i < state.players.length; i++) {
      scores[state.players[i]!] = state.isDraw ? 0.5 : state.winnerIndex === i ? 1 : 0;
    }
    return buildScoreResult(state.players, scores);
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const player = state.players[state.turnIndex]!;
    const chess = new Chess(state.fen);
    const moves = chess.moves({ verbose: true });
    if (moves.length === 0) {
      return chessGame.apply(state, player, { type: 'resign' }, rng);
    }
    const m = rng.pick(moves);
    return chessGame.apply(
      state,
      player,
      { type: 'move', from: m.from, to: m.to, promotion: m.promotion as 'q' | 'r' | 'b' | 'n' | undefined },
      rng
    );
  },
};

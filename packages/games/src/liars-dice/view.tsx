import { useEffect, useState } from 'react';
import type { GameViewProps } from '../views';
import { BOARD_PLAYER_HEX, DieSvg, getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { LiarsDiceBid, LiarsDiceMove } from './rules';

export function LiarsDiceView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    diceCounts: number[];
    myDice: number[];
    currentPlayer: string;
    currentBid: LiarsDiceBid | null;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;
  const totalDice = v.diceCounts.reduce((a, b) => a + b, 0);
  const [selectedQty, setSelectedQty] = useState<number>(1);
  const [selectedFace, setSelectedFace] = useState<number>(2);

  useEffect(() => {
    if (!v.currentBid) {
      setSelectedQty(1);
      setSelectedFace(2);
    } else {
      const nextFace = v.currentBid.face < 6 ? v.currentBid.face + 1 : 2;
      const neededQty = v.currentBid.face < 6 ? v.currentBid.quantity : v.currentBid.quantity + 1;
      setSelectedFace(nextFace);
      setSelectedQty(Math.min(Math.max(1, totalDice), neededQty));
    }
  }, [v.currentBid?.quantity, v.currentBid?.face, totalDice]);

  const minQty = v.currentBid
    ? selectedFace > v.currentBid.face
      ? v.currentBid.quantity
      : v.currentBid.quantity + 1
    : 1;
  const bidQty = Math.min(Math.max(1, totalDice), Math.max(minQty, selectedQty));
  const canBid = isMyTurn && minQty <= totalDice;

  return (
    <div className="game-stage-col" style={{ justifyContent: 'center' }}>
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Liar’s Dice</strong> ·{' '}
          {v.done
            ? `Winner: ${getDisplayName(lobby, v.winner)}`
            : isMyTurn
              ? 'Your turn — Raise bid or call Liar!'
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        <span className="badge badge-warn">
          {v.currentBid ? `Bid: ${v.currentBid.quantity}× ${v.currentBid.face}s` : 'Opening Bid'}
        </span>
      </div>

      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 480,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          {v.players.map((p, idx) => (
            <span
              key={p}
              className="badge"
              style={{
                borderColor: BOARD_PLAYER_HEX[idx % BOARD_PLAYER_HEX.length],
                opacity: (v.diceCounts[idx] ?? 0) === 0 ? 0.45 : 1,
              }}
            >
              {getDisplayName(lobby, p)}: {v.diceCounts[idx] ?? 0} dice
            </span>
          ))}
        </div>

        <div
          style={{
            padding: '0.65rem 0.9rem',
            borderRadius: 'var(--radius-md)',
            background: '#0f172a',
            border: '1px solid var(--border-strong)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.4rem',
          }}
        >
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
            YOUR SECRET CUP ({v.myDice.length} dice — 1s are Wild)
          </span>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {v.myDice.map((d, i) => (
              <DieSvg key={i} face={d} size={44} dark />
            ))}
          </div>
        </div>

        <div className="wrap-controls">
          {[2, 3, 4, 5, 6].map((f) => (
            <button
              key={f}
              type="button"
              className={selectedFace === f ? 'btn-teal btn-compact' : 'btn-compact'}
              disabled={!isMyTurn}
              onClick={() => setSelectedFace(f)}
            >
              Face {f}
            </button>
          ))}
        </div>

        <div className="wrap-controls">
          <button
            type="button"
            className="btn-compact"
            disabled={!isMyTurn || bidQty <= minQty}
            onClick={() => setSelectedQty(Math.max(minQty, bidQty - 1))}
          >
            - Qty
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!canBid}
            onClick={() => {
              playGameSfx('dice');
              vibrateGame(14);
              onSendMove({ type: 'bid', quantity: bidQty, face: selectedFace } satisfies LiarsDiceMove);
            }}
          >
            Bid {bidQty}× {selectedFace}s
          </button>
          <button
            type="button"
            className="btn-compact"
            disabled={!isMyTurn || bidQty >= totalDice}
            onClick={() => setSelectedQty(Math.min(totalDice, bidQty + 1))}
          >
            + Qty
          </button>
          <button
            type="button"
            className="btn-danger"
            disabled={!isMyTurn || !v.currentBid}
            onClick={() => {
              playGameSfx('alert');
              vibrateGame(25);
              onSendMove({ type: 'liar' } satisfies LiarsDiceMove);
            }}
          >
            Liar!
          </button>
        </div>
      </div>
    </div>
  );
}

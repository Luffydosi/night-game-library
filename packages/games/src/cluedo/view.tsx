import { useState } from 'react';
import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { formatOutcomeWithNames } from '../shared/ScorePodium';
import {
  CLUEDO_ROOMS,
  CLUEDO_SUSPECTS,
  CLUEDO_WEAPONS,
  type CluedoMove,
  type CluedoRoom,
  type CluedoSuspect,
  type CluedoWeapon,
} from './rules';

export function CluedoView({ view, userId, lobby, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    currentPlayer: string;
    myHand: string[];
    handCounts: Record<string, number>;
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
      matchingCards?: string[];
    } | null;
    lastRefutation: {
      suggester: string;
      refuter: string | null;
      shownCard: string | null;
    } | null;
    caseFile: { suspect: CluedoSuspect; weapon: CluedoWeapon; room: CluedoRoom } | null;
    winner: string | null;
    done: boolean;
    lastAction: string;
  };

  const [suspect, setSuspect] = useState<CluedoSuspect>(CLUEDO_SUSPECTS[0]);
  const [weapon, setWeapon] = useState<CluedoWeapon>(CLUEDO_WEAPONS[0]);
  const [accuseRoom, setAccuseRoom] = useState<CluedoRoom>(CLUEDO_ROOMS[0]);

  const isMyTurn = v.currentPlayer === userId && !v.done && !v.eliminated[userId];
  const isRefuter = v.phase === 'refute' && v.pendingSuggestion?.refuter === userId && !v.done;
  const myRoom = v.playerRooms[userId];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.35rem',
        overflow: 'hidden',
        padding: '0.15rem',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.3rem', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', flexShrink: 0 }}>
        <span>
          {v.done
            ? `Winner: ${getDisplayName(lobby, v.winner)}`
            : isRefuter
              ? 'Choose 1 matching card to show secretly'
              : isMyTurn && v.phase !== 'refute'
                ? `Your turn (${v.phase.toUpperCase()}) · Room: ${myRoom}`
                : `Waiting for ${getDisplayName(lobby, v.pendingSuggestion?.refuter ?? v.currentPlayer)}`}
        </span>
        <span style={{ color: 'var(--accent-primary)' }}>{formatOutcomeWithNames(lobby, v.lastAction) ?? v.lastAction}</span>
      </div>

      {/* 3x3 Tudor Mansion Rooms Map (SVG) always inside board area */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg viewBox="0 0 360 195" role="img" aria-label="Cluedo Mansion Rooms">
          <rect x="0" y="0" width="360" height="195" rx="10" fill="#0f172a" />
          {CLUEDO_ROOMS.map((room, idx) => {
            const r = Math.floor(idx / 3);
            const c = idx % 3;
            const x = 10 + c * 116;
            const y = 8 + r * 61;
            const occupants = v.players.filter((p) => v.playerRooms[p] === room);
            const canMoveHere = isMyTurn && v.phase === 'move';
            return (
              <g
                key={room}
                data-room={room}
                data-movable={canMoveHere ? '1' : undefined}
                style={{ cursor: canMoveHere ? 'pointer' : 'default' }}
                onClick={() => {
                  if (canMoveHere) {
                    onSendMove({ type: 'roll_move', room } satisfies CluedoMove);
                  }
                }}
              >
                <rect
                  x={x}
                  y={y}
                  width="108"
                  height="53"
                  rx="6"
                  fill={myRoom === room ? '#1e3a5f' : '#1e293b'}
                  stroke={canMoveHere ? '#e09f3e' : '#475569'}
                  strokeWidth={myRoom === room ? 2.2 : 1.2}
                />
                <text x={x + 54} y={y + 22} textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">
                  {room}
                </text>
                <text x={x + 54} y={y + 40} textAnchor="middle" fill="#94a3b8" fontSize="8.5">
                  {occupants.length > 0 ? occupants.map((p) => getDisplayName(lobby, p).slice(0, 7)).join(', ') : ''}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Scrollable clues & turn controls */}
      <div style={{ maxHeight: '48%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.3rem', flexShrink: 0 }}>
        <div className="card" style={{ padding: '0.35rem', display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
          <strong style={{ fontSize: 'var(--text-xs)' }}>Your Clues:</strong>
          {v.myHand.map((c) => (
            <span key={c} className="badge badge-ok">
              {c}
            </span>
          ))}
          {v.lastRefutation && v.lastRefutation.suggester === userId && v.lastRefutation.shownCard && (
            <span className="badge badge-warn">
              Secretly shown: {v.lastRefutation.shownCard}
            </span>
          )}
        </div>

        {isRefuter && v.pendingSuggestion?.matchingCards && (
          <div className="banner banner-warn">
            <span>
              {getDisplayName(lobby, v.pendingSuggestion.suggester)} suggested {v.pendingSuggestion.suspect}, {v.pendingSuggestion.weapon} in{' '}
              {v.pendingSuggestion.room}. Show 1 card:
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
              {v.pendingSuggestion.matchingCards.map((c) => (
                <button
                  key={c}
                  type="button"
                  data-refute-card={c}
                  className="btn-primary btn-compact"
                  onClick={() => onSendMove({ type: 'refute', card: c } satisfies CluedoMove)}
                >
                  Show {c}
                </button>
              ))}
            </div>
          </div>
        )}

        {isMyTurn && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
            {v.phase === 'move' && v.pulledIntoRoom[userId] && (
              <button type="button" className="btn-teal btn-compact" onClick={() => onSendMove({ type: 'stay_suggest' } satisfies CluedoMove)}>
                Stay & Suggest
              </button>
            )}
            {v.phase === 'suggest' && (
              <>
                <select
                  className="select"
                  style={{ width: 'auto' }}
                  aria-label="Suspect"
                  value={suspect}
                  onChange={(e) => setSuspect((e.currentTarget as unknown as { value: string }).value as CluedoSuspect)}
                >
                  {CLUEDO_SUSPECTS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <select
                  className="select"
                  style={{ width: 'auto' }}
                  aria-label="Weapon"
                  value={weapon}
                  onChange={(e) => setWeapon((e.currentTarget as unknown as { value: string }).value as CluedoWeapon)}
                >
                  {CLUEDO_WEAPONS.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn-primary btn-compact"
                  onClick={() => onSendMove({ type: 'suggest', suspect, weapon } satisfies CluedoMove)}
                >
                  Suggest in {myRoom}
                </button>
                <button type="button" className="btn-compact" onClick={() => onSendMove({ type: 'skip_suggest' } satisfies CluedoMove)}>
                  Skip Suggest
                </button>
              </>
            )}
            {v.phase === 'end_turn' && (
              <button type="button" className="btn-primary btn-compact" onClick={() => onSendMove({ type: 'end_turn' } satisfies CluedoMove)}>
                End Turn
              </button>
            )}
            {v.phase !== 'refute' && (
              <>
                <select
                  className="select"
                  style={{ width: 'auto' }}
                  aria-label="Accuse Room"
                  value={accuseRoom}
                  onChange={(e) => setAccuseRoom((e.currentTarget as unknown as { value: string }).value as CluedoRoom)}
                >
                  {CLUEDO_ROOMS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn-danger btn-compact"
                  onClick={() => onSendMove({ type: 'accuse', suspect, weapon, room: accuseRoom } satisfies CluedoMove)}
                >
                  Accuse!
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

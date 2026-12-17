import { useState } from 'react';
import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { formatOutcomeWithNames } from '../shared/ScorePodium';
import {
  RAIL_CITIES,
  RAIL_ROUTES,
  TRAIN_COLORS,
  type DestinationTicket,
  type TicketToRideMove,
  type TrainCardColor,
} from './rules';

const CARD_HEX: Record<TrainCardColor | 'grey', string> = {
  pink: '#ec4899',
  white: '#e2e8f0',
  blue: '#3b82f6',
  yellow: '#eab308',
  orange: '#f97316',
  black: '#1e293b',
  red: '#ef4444',
  green: '#22c55e',
  locomotive: '#a855f7',
  grey: '#64748b',
};

const PLAYER_HEX = ['#ef4444', '#38bdf8', '#10b981', '#f59e0b', '#c084fc'];

export function TicketToRideView({ view, userId, lobby, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    currentPlayer: string;
    phase: 'initial_tickets' | 'play';
    drawsRemaining: number;
    faceUp: (TrainCardColor | null)[];
    deckCount: number;
    canDrawDeck: boolean;
    ticketDeckCount: number;
    myHand: TrainCardColor[];
    myTickets: DestinationTicket[];
    myPendingTickets: DestinationTicket[];
    trainsLeft: Record<string, number>;
    claimedRoutes: Record<string, string>;
    routePoints: Record<string, number>;
    done: boolean;
    lastAction: string;
  };

  const [selectedTickets, setSelectedTickets] = useState<string[]>([]);
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const minKeep = v.phase === 'initial_tickets' ? 2 : 1;

  const toggleTicket = (id: string) => {
    setSelectedTickets((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const canKeep = v.myPendingTickets.length > 0 && selectedTickets.length >= minKeep;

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
            ? 'Match Complete!'
            : v.myPendingTickets.length > 0
              ? `Keep at least ${minKeep} Destination Ticket(s)`
              : isMyTurn
                ? `Your turn (Trains: ${v.trainsLeft[userId]})`
                : `Waiting for ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        <span style={{ color: 'var(--accent-primary)' }}>{formatOutcomeWithNames(lobby, v.lastAction) ?? v.lastAction}</span>
      </div>

      {/* Rail Network Map SVG always visible inside board area */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg viewBox="0 0 400 250" role="img" aria-label="Ticket to Ride Rail Map">
          <rect x="0" y="0" width="400" height="250" rx="10" fill="#132238" />
          {RAIL_ROUTES.map((r) => {
            const a = RAIL_CITIES[r.cityA]!;
            const b = RAIL_CITIES[r.cityB]!;
            const owner = v.claimedRoutes[r.id];
            const ownerIdx = owner ? v.players.indexOf(owner) : -1;
            const offset = r.doubleGroup ? (r.id === 'r39' ? -3 : 3) : 0;
            const locos = v.myHand.filter((c) => c === 'locomotive').length;
            const canAfford =
              r.color !== 'grey'
                ? v.myHand.filter((c) => c === r.color).length + locos >= r.length
                : TRAIN_COLORS.some((tc) => v.myHand.filter((c) => c === tc).length + locos >= r.length);
            const doubleLocked =
              Boolean(r.doubleGroup) &&
              RAIL_ROUTES.some(
                (other) =>
                  other.id !== r.id &&
                  other.doubleGroup === r.doubleGroup &&
                  (v.claimedRoutes[other.id] === userId || (v.players.length <= 3 && Boolean(v.claimedRoutes[other.id]))),
              );
            const canClaim =
              isMyTurn &&
              !owner &&
              !doubleLocked &&
              v.drawsRemaining === 0 &&
              v.myPendingTickets.length === 0 &&
              (v.trainsLeft[userId] ?? 0) >= r.length &&
              canAfford;
            const strokeColor = ownerIdx >= 0 ? PLAYER_HEX[ownerIdx % PLAYER_HEX.length] : CARD_HEX[r.color];
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2 + offset;
            return (
              <g
                key={r.id}
                data-route={r.id}
                data-claimable={canClaim ? '1' : '0'}
                style={{ cursor: canClaim ? 'pointer' : 'default' }}
                onClick={() => {
                  if (canClaim) {
                    onSendMove({ type: 'claim_route', routeId: r.id } satisfies TicketToRideMove);
                  }
                }}
              >
                <line
                  x1={a.x}
                  y1={a.y + offset}
                  x2={b.x}
                  y2={b.y + offset}
                  stroke={strokeColor}
                  strokeWidth={owner ? 5 : canClaim ? 4.5 : 3}
                  strokeDasharray={owner ? undefined : '4 2'}
                />
                <circle cx={mx} cy={my} r={6} fill="#0f172a" stroke={strokeColor} strokeWidth="1.2" />
                <text x={mx} y={my + 3} textAnchor="middle" fill="#ffffff" fontSize="7" fontWeight="700">
                  {r.length}
                </text>
              </g>
            );
          })}
          {Object.entries(RAIL_CITIES).map(([name, pos]) => (
            <g key={name}>
              <circle cx={pos.x} cy={pos.y} r={3.8} fill="#f8fafc" stroke="#0f172a" strokeWidth="1" />
              <text x={pos.x} y={pos.y - 5} textAnchor="middle" fill="#cbd5e1" fontSize="6.2">
                {name}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Scrollable controls, tickets & hand */}
      <div style={{ maxHeight: '46%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.3rem', flexShrink: 0 }}>
        {v.myPendingTickets.length > 0 && (
          <div className="banner banner-warn">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
              {v.myPendingTickets.map((t) => {
                const sel = selectedTickets.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    data-ticket={t.id}
                    className={`btn-compact ${sel ? 'btn-primary' : ''}`}
                    onClick={() => toggleTicket(t.id)}
                  >
                    {t.cityA}–{t.cityB} ({t.points})
                  </button>
                );
              })}
              <button
                type="button"
                className="btn-teal btn-compact"
                disabled={!canKeep}
                onClick={() => {
                  onSendMove({ type: 'keep_tickets', keepIds: selectedTickets } satisfies TicketToRideMove);
                  setSelectedTickets([]);
                }}
              >
                Keep Selected ({selectedTickets.length}/{minKeep}+)
              </button>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn-primary btn-compact"
            disabled={!isMyTurn || v.myPendingTickets.length > 0 || !v.canDrawDeck}
            onClick={() => onSendMove({ type: 'draw_train', source: 'deck' } satisfies TicketToRideMove)}
          >
            Draw Deck ({v.deckCount})
          </button>
          {v.faceUp.map((c, slot) => (
            <button
              key={slot}
              type="button"
              data-faceup={slot}
              className="btn-compact"
              disabled={!isMyTurn || !c || v.myPendingTickets.length > 0 || (v.drawsRemaining === 1 && c === 'locomotive')}
              onClick={() => onSendMove({ type: 'draw_train', source: slot } satisfies TicketToRideMove)}
              style={{
                background: c ? CARD_HEX[c] : undefined,
                color: c === 'white' || c === 'yellow' ? '#0f172a' : '#ffffff',
              }}
            >
              {c ? c.slice(0, 4).toUpperCase() : '—'}
            </button>
          ))}
          <button
            type="button"
            className="btn-teal btn-compact"
            disabled={!isMyTurn || v.drawsRemaining > 0 || v.myPendingTickets.length > 0 || v.ticketDeckCount === 0}
            onClick={() => onSendMove({ type: 'draw_tickets' } satisfies TicketToRideMove)}
          >
            +Tickets ({v.ticketDeckCount})
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center', fontSize: '11px' }}>
          <strong>Hand ({v.myHand.length}):</strong>
          {(['pink', 'white', 'blue', 'yellow', 'orange', 'black', 'red', 'green', 'locomotive'] as TrainCardColor[]).map((c) => {
            const n = v.myHand.filter((x) => x === c).length;
            if (n === 0) return null;
            return (
              <span key={c} className="badge" style={{ background: CARD_HEX[c], color: c === 'white' || c === 'yellow' ? '#0f172a' : '#fff' }}>
                {c.slice(0, 4)}:{n}
              </span>
            );
          })}
          <span>· Tickets: {v.myTickets.map((t) => `${t.cityA}–${t.cityB}(${t.points})`).join(', ')}</span>
        </div>
      </div>
    </div>
  );
}

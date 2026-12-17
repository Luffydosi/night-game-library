import { useState } from 'react';
import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { formatOutcomeWithNames } from '../shared/ScorePodium';
import {
  BOARD_SPACES,
  COLOR_GROUP_HEX,
  canBuildHouse,
  canMortgage,
  canSellHouse,
  canUnmortgage,
  unmortgageCost,
  type BoardSpace,
  type MonopolyMove,
  type MonopolyState,
  type MonopolyViewState,
} from './rules';

const PLAYER_HEX = ['#ef4444', '#38bdf8', '#10b981', '#f59e0b', '#c084fc'];
const PLAYER_SHAPES = ['O', 'A', 'S', 'D', '*'];

interface TileRect {
  x: number;
  y: number;
  w: number;
  h: number;
  side: 'bottom' | 'left' | 'top' | 'right' | 'corner';
}

function getTileRect(idx: number): TileRect {
  if (idx === 0) return { x: 315, y: 315, w: 45, h: 45, side: 'corner' };
  if (idx > 0 && idx < 10) return { x: 315 - idx * 30, y: 315, w: 30, h: 45, side: 'bottom' };
  if (idx === 10) return { x: 0, y: 315, w: 45, h: 45, side: 'corner' };
  if (idx > 10 && idx < 20) return { x: 0, y: 315 - (idx - 10) * 30, w: 45, h: 30, side: 'left' };
  if (idx === 20) return { x: 0, y: 0, w: 45, h: 45, side: 'corner' };
  if (idx > 20 && idx < 30) return { x: 45 + (idx - 21) * 30, y: 0, w: 30, h: 45, side: 'top' };
  if (idx === 30) return { x: 315, y: 0, w: 45, h: 45, side: 'corner' };
  return { x: 315, y: 45 + (idx - 31) * 30, w: 45, h: 30, side: 'right' };
}

function getColorBarRect(sp: BoardSpace, r: TileRect): { x: number; y: number; w: number; h: number } | null {
  if (!sp.group) return null;
  if (r.side === 'bottom') return { x: r.x + 1, y: r.y + 1, w: r.w - 2, h: 8 };
  if (r.side === 'left') return { x: r.x + r.w - 9, y: r.y + 1, w: 8, h: r.h - 2 };
  if (r.side === 'top') return { x: r.x + 1, y: r.y + r.h - 9, w: r.w - 2, h: 8 };
  if (r.side === 'right') return { x: r.x + 1, y: r.y + 1, w: 8, h: r.h - 2 };
  return null;
}

function getTileBg(sp: BoardSpace): string {
  if (sp.kind === 'go') return '#18362a';
  if (sp.kind === 'jail') return '#2c221a';
  if (sp.kind === 'free_parking') return '#1c2a3a';
  if (sp.kind === 'go_to_jail') return '#3b1c22';
  if (sp.kind === 'chance') return '#2f2318';
  if (sp.kind === 'chest') return '#1a2c3b';
  if (sp.kind === 'tax') return '#2a1f2d';
  return '#15202b';
}

export function MonopolyView({ view, userId, lobby, onSendMove }: GameViewProps) {
  const v = view as MonopolyViewState;
  const [selectedSpace, setSelectedSpace] = useState<number | null>(null);

  const myCash = v.cash[userId] ?? 0;
  const myBankrupt = Boolean(v.bankrupt[userId]);
  const isMyTurn = v.currentPlayer === userId && !v.done && !myBankrupt;
  const isMyAuctionTurn = v.phase === 'auction' && v.auction?.bidderTurn === userId && !v.done;
  const isMyDebt = v.phase === 'debt' && v.debt?.debtor === userId && !v.done;
  const hasPendingTradeForMe = v.pendingTrade?.to === userId && !v.done;
  const hasPendingTradeFromMe = v.pendingTrade?.from === userId && !v.done;

  const myPos = v.positions[userId] ?? 0;
  const landedSpace = BOARD_SPACES[myPos]!;
  const myProps = BOARD_SPACES.filter((sp) => v.owners[sp.index] === userId);
  const activeSpaceIdx =
    selectedSpace !== null && v.owners[selectedSpace] === userId
      ? selectedSpace
      : (myProps[0]?.index ?? null);
  const activeSpace = activeSpaceIdx !== null ? BOARD_SPACES[activeSpaceIdx] : undefined;

  // Build pseudo-state slice for shared rule helpers
  const ruleCheckState = {
    players: v.players,
    turnIndex: v.turnIndex,
    round: v.round,
    phase: v.phase,
    positions: v.positions,
    cash: v.cash,
    inJail: v.inJail,
    jailTurns: v.jailTurns,
    bankrupt: v.bankrupt,
    jailCards: {},
    owners: v.owners,
    mortgaged: v.mortgaged,
    houses: v.houses,
    bankHouses: v.bankHouses,
    bankHotels: v.bankHotels,
    chanceDeck: [],
    chestDeck: [],
    lastDice: v.lastDice,
    doublesCount: v.doublesCount,
    canRollAgain: v.canRollAgain,
    auction: v.auction,
    pendingAuctions: [],
    debt: v.debt,
    pendingPayments: [],
    resumeJailMoveSteps: null,
    pendingTrade: v.pendingTrade,
    lastCard: v.lastCard,
    lastAction: v.lastAction,
    done: v.done,
    winnerIds: v.winnerIds,
  } as unknown as MonopolyState;

  const canBuildSelected =
    activeSpaceIdx !== null &&
    isMyTurn &&
    (v.phase === 'roll' || v.phase === 'end_turn') &&
    !v.pendingTrade &&
    canBuildHouse(ruleCheckState, userId, activeSpaceIdx) === null;

  const canSellSelected =
    activeSpaceIdx !== null &&
    ((isMyTurn && (v.phase === 'roll' || v.phase === 'buy_or_auction' || v.phase === 'end_turn') && !v.pendingTrade) ||
      isMyDebt) &&
    canSellHouse(ruleCheckState, userId, activeSpaceIdx) === null;

  const canMortgageSelected =
    activeSpaceIdx !== null &&
    ((isMyTurn && (v.phase === 'roll' || v.phase === 'buy_or_auction' || v.phase === 'end_turn') && !v.pendingTrade) ||
      isMyDebt) &&
    canMortgage(ruleCheckState, userId, activeSpaceIdx) === null;

  const canUnmortgageSelected =
    activeSpaceIdx !== null &&
    isMyTurn &&
    (v.phase === 'roll' || v.phase === 'end_turn') &&
    !v.pendingTrade &&
    canUnmortgage(ruleCheckState, userId, activeSpaceIdx) === null;

  const nextBid10 = v.auction ? Math.max(10, v.auction.highestBid + 10) : 10;
  const nextBid1 = v.auction ? v.auction.highestBid + 1 : 1;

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
      {/* Top status bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.3rem',
          fontSize: 'var(--text-xs)',
          color: 'var(--text-secondary)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
          <span className="badge">
            {v.done
              ? `Winner: ${(v.winnerIds ?? []).map((id) => getDisplayName(lobby, id)).join(', ') || 'None'}`
              : `${getDisplayName(lobby, v.currentPlayer)} · ${v.phase.replace(/_/g, ' ')} (R${v.round})`}
          </span>
          <span className="badge badge-ok">${myCash}</span>
          {v.inJail[userId] && <span className="badge badge-warn">JAIL ({v.jailTurns[userId] ?? 0}/3)</span>}
          {v.myJailCards.length > 0 && <span className="badge badge-ok">GOOJF×{v.myJailCards.length}</span>}
          {myBankrupt && <span className="badge badge-danger">BANKRUPT</span>}
        </div>
        <span style={{ color: 'var(--accent-primary)', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {formatOutcomeWithNames(lobby, v.lastAction) ?? v.lastAction}
        </span>
      </div>

      {/* Classic 40-space square Monopoly SVG board */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg viewBox="0 0 360 360" role="img" aria-label="Monopoly Board">
          <rect x="0" y="0" width="360" height="360" rx="6" fill="#0f172a" />
          {/* Center felt */}
          <rect x="45" y="45" width="270" height="270" fill="#132a20" stroke="#334155" strokeWidth="1" />

          {/* Center board branding, decks, dice & player standings */}
          <g>
            <rect x="115" y="156" width="130" height="28" rx="4" fill="#991b1b" stroke="#fecaca" strokeWidth="1" />
            <text x="180" y="175" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800" letterSpacing="1.5">
              MONOPOLY
            </text>

            {/* Community Chest deck box */}
            <rect x="64" y="64" width="66" height="40" rx="4" fill="#1e3a5f" stroke="#60a5fa" strokeWidth="1" />
            <text x="97" y="80" textAnchor="middle" fill="#bfdbfe" fontSize="6.5" fontWeight="700">
              CHEST
            </text>
            <text x="97" y="94" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="700">
              {v.chestDeckCount} cards
            </text>

            {/* Chance deck box */}
            <rect x="230" y="256" width="66" height="40" rx="4" fill="#5c2b12" stroke="#fb923c" strokeWidth="1" />
            <text x="263" y="272" textAnchor="middle" fill="#fed7aa" fontSize="6.5" fontWeight="700">
              CHANCE
            </text>
            <text x="263" y="286" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="700">
              {v.chanceDeckCount} cards
            </text>

            {/* Dice display */}
            {v.lastDice && (
              <g>
                <rect x="148" y="194" width="26" height="26" rx="4" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.2" />
                <text x="161" y="212" textAnchor="middle" fill="#0f172a" fontSize="13" fontWeight="800">
                  {v.lastDice[0]}
                </text>
                <rect x="186" y="194" width="26" height="26" rx="4" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.2" />
                <text x="199" y="212" textAnchor="middle" fill="#0f172a" fontSize="13" fontWeight="800">
                  {v.lastDice[1]}
                </text>
              </g>
            )}

            {/* Bank building supply */}
            <text x="180" y="236" textAnchor="middle" fill="#94a3b8" fontSize="7">
              Bank: {v.bankHouses}H · {v.bankHotels}HT
            </text>

            {/* Player cash summary in center */}
            {v.players.map((p, idx) => {
              const yPos = 72 + idx * 14;
              const color = PLAYER_HEX[idx % PLAYER_HEX.length]!;
              const shape = PLAYER_SHAPES[idx % PLAYER_SHAPES.length]!;
              const isCur = p === v.currentPlayer && !v.done;
              return (
                <g key={p}>
                  <text
                    x="140"
                    y={yPos}
                    fill={v.bankrupt[p] ? '#64748b' : isCur ? '#fde047' : '#e2e8f0'}
                    fontSize="8"
                    fontWeight={isCur ? '700' : '500'}
                    textDecoration={v.bankrupt[p] ? 'line-through' : undefined}
                  >
                    <tspan fill={color}>{shape} </tspan>
                    {getDisplayName(lobby, p).slice(0, 10)}: ${v.cash[p] ?? 0}
                    {v.inJail[p] ? ' [J]' : ''}
                  </text>
                </g>
              );
            })}

            {/* Last drawn card snippet */}
            {v.lastCard && (
              <text x="180" y="250" textAnchor="middle" fill="#cbd5e1" fontSize="6.5">
                {v.lastCard.deck === 'chance' ? 'Chance: ' : 'Chest: '}
                {v.lastCard.text.slice(0, 42)}
              </text>
            )}
          </g>

          {/* 40 perimeter spaces */}
          {BOARD_SPACES.map((sp) => {
            const r = getTileRect(sp.index);
            const bar = getColorBarRect(sp, r);
            const owner = v.owners[sp.index];
            const ownerIdx = owner ? v.players.indexOf(owner) : -1;
            const ownerColor = ownerIdx >= 0 ? PLAYER_HEX[ownerIdx % PLAYER_HEX.length] : null;
            const isMortgaged = Boolean(v.mortgaged[sp.index]);
            const houseCount = v.houses[sp.index] ?? 0;
            const isSelected = activeSpaceIdx === sp.index;
            const canSelect = owner === userId;

            return (
              <g
                key={sp.index}
                data-space={sp.index}
                style={{ cursor: canSelect ? 'pointer' : 'default' }}
                onClick={() => {
                  if (owner === userId) {
                    setSelectedSpace(sp.index);
                  }
                }}
              >
                <rect
                  x={r.x}
                  y={r.y}
                  width={r.w}
                  height={r.h}
                  fill={getTileBg(sp)}
                  stroke={isSelected ? '#fde047' : ownerColor ?? '#475569'}
                  strokeWidth={isSelected ? 2 : ownerColor ? 1.5 : 0.8}
                  opacity={isMortgaged ? 0.55 : 1}
                />

                {/* Color group bar */}
                {bar && sp.group && (
                  <rect
                    x={bar.x}
                    y={bar.y}
                    width={bar.w}
                    height={bar.h}
                    fill={COLOR_GROUP_HEX[sp.group]}
                  />
                )}

                {/* Jail inner cell */}
                {sp.kind === 'jail' && (
                  <rect x={14} y={316} width={30} height={30} fill="#7c2d12" stroke="#fb923c" strokeWidth="0.9" />
                )}

                {/* Label */}
                <text
                  x={r.x + r.w / 2}
                  y={
                    r.side === 'corner'
                      ? r.y + r.h / 2 + 2
                      : r.side === 'bottom'
                        ? r.y + 21
                        : r.side === 'top'
                          ? r.y + 15
                          : r.y + r.h / 2 + 2
                  }
                  textAnchor="middle"
                  fill="#e2e8f0"
                  fontSize={r.side === 'corner' ? '6.8' : '5.4'}
                  fontWeight={r.side === 'corner' ? '700' : '500'}
                >
                  {sp.shortName}
                </text>

                {/* Price tag */}
                {sp.price !== undefined && (
                  <text
                    x={r.x + r.w / 2}
                    y={
                      r.side === 'bottom'
                        ? r.y + 40
                        : r.side === 'top'
                          ? r.y + 27
                          : r.y + r.h - 4
                    }
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="5"
                  >
                    ${sp.price}
                  </text>
                )}

                {/* Owner badge dot */}
                {ownerColor && (
                  <circle
                    cx={r.x + r.w - 5}
                    cy={r.y + 5}
                    r={2.8}
                    fill={ownerColor}
                    stroke="#0f172a"
                    strokeWidth="0.7"
                  />
                )}

                {/* Mortgaged marker */}
                {isMortgaged && (
                  <text x={r.x + 6} y={r.y + 9} fill="#f87171" fontSize="6.5" fontWeight="800">
                    M
                  </text>
                )}

                {/* Houses (1..4) or Hotel (5) */}
                {houseCount > 0 && houseCount < 5 && (
                  <g>
                    {Array.from({ length: houseCount }, (_, hi) => {
                      const hx = bar
                        ? r.side === 'left' || r.side === 'right'
                          ? bar.x + 1.5
                          : bar.x + 2 + hi * 6.5
                        : r.x + 3 + hi * 6;
                      const hy = bar
                        ? r.side === 'left' || r.side === 'right'
                          ? bar.y + 2 + hi * 6.5
                          : bar.y + 1.5
                        : r.y + 2;
                      return (
                        <rect
                          key={hi}
                          x={hx}
                          y={hy}
                          width={5}
                          height={5}
                          rx={0.8}
                          fill="#22c55e"
                          stroke="#052e16"
                          strokeWidth="0.6"
                        />
                      );
                    })}
                  </g>
                )}
                {houseCount === 5 && bar && (
                  <rect
                    x={bar.x + bar.w / 2 - 4}
                    y={bar.y + bar.h / 2 - 3.5}
                    width={8}
                    height={7}
                    rx={1}
                    fill="#ef4444"
                    stroke="#fef2f2"
                    strokeWidth="0.7"
                  />
                )}
              </g>
            );
          })}

          {/* Player tokens */}
          {v.players.map((p, idx) => {
            if (v.bankrupt[p]) return null;
            const pos = v.positions[p] ?? 0;
            const r = getTileRect(pos);
            const sameSpot = v.players.filter((o) => !v.bankrupt[o] && (v.positions[o] ?? 0) === pos);
            const slotIdx = sameSpot.indexOf(p);
            const col = PLAYER_HEX[idx % PLAYER_HEX.length]!;
            const shape = PLAYER_SHAPES[idx % PLAYER_SHAPES.length]!;

            let cx = r.x + 8 + (slotIdx % 3) * 10;
            let cy = r.y + r.h / 2 + Math.floor(slotIdx / 3) * 10;
            if (pos === 10) {
              if (v.inJail[p]) {
                cx = 19 + (slotIdx % 2) * 11;
                cy = 326 + Math.floor(slotIdx / 2) * 10;
              } else {
                cx = 6 + slotIdx * 8;
                cy = 353;
              }
            }

            return (
              <g key={`tok-${p}`}>
                <circle cx={cx} cy={cy} r={5.2} fill={col} stroke="#0f172a" strokeWidth="1" />
                <text x={cx} y={cy + 2.2} textAnchor="middle" fill="#ffffff" fontSize="6" fontWeight="800">
                  {shape}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Scrollable control drawer */}
      <div
        style={{
          maxHeight: '46%',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.3rem',
          flexShrink: 0,
        }}
      >
        {/* Pending Trade Banner */}
        {hasPendingTradeForMe && v.pendingTrade && (
          <div className="banner banner-warn">
            <span>
              Trade from {v.pendingTrade.from}: offers ${v.pendingTrade.offerCash} +{' '}
              {v.pendingTrade.offerProps.map((i) => BOARD_SPACES[i]!.shortName).join(', ') || '0 props'} for $
              {v.pendingTrade.requestCash} +{' '}
              {v.pendingTrade.requestProps.map((i) => BOARD_SPACES[i]!.shortName).join(', ') || '0 props'}
            </span>
            <div style={{ display: 'flex', gap: '0.3rem' }}>
              <button
                type="button"
                className="btn-teal btn-compact"
                onClick={() => onSendMove({ type: 'accept_trade' } satisfies MonopolyMove)}
              >
                Accept Trade
              </button>
              <button
                type="button"
                className="btn-danger btn-compact"
                onClick={() => onSendMove({ type: 'decline_trade' } satisfies MonopolyMove)}
              >
                Decline Trade
              </button>
            </div>
          </div>
        )}

        {hasPendingTradeFromMe && (
          <div className="banner">
            <span>Waiting for {v.pendingTrade!.to} to respond to trade...</span>
            <button
              type="button"
              className="btn-compact"
              onClick={() => onSendMove({ type: 'cancel_trade' } satisfies MonopolyMove)}
            >
              Cancel Trade
            </button>
          </div>
        )}

        {/* Auction Banner */}
        {v.phase === 'auction' && v.auction && (
          <div className="banner banner-warn">
            <span>
              Auction: <strong>{BOARD_SPACES[v.auction.spaceIdx]!.name}</strong> · High bid: $
              {v.auction.highestBid} ({v.auction.highestBidder ?? 'none'}) · Turn: {v.auction.bidderTurn}
            </span>
            {isMyAuctionTurn && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                {myCash >= nextBid1 && (
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => onSendMove({ type: 'bid', amount: nextBid1 } satisfies MonopolyMove)}
                  >
                    Bid ${nextBid1}
                  </button>
                )}
                {myCash >= nextBid10 && (
                  <button
                    type="button"
                    className="btn-primary btn-compact"
                    onClick={() => onSendMove({ type: 'bid', amount: nextBid10 } satisfies MonopolyMove)}
                  >
                    Bid +$10 (${nextBid10})
                  </button>
                )}
                <button
                  type="button"
                  className="btn-danger btn-compact"
                  onClick={() => onSendMove({ type: 'pass_bid' } satisfies MonopolyMove)}
                >
                  Pass Auction
                </button>
              </div>
            )}
          </div>
        )}

        {/* Debt Banner */}
        {isMyDebt && v.debt && (
          <div className="banner banner-danger">
            <span>
              You owe <strong>${v.debt.amount}</strong> to {v.debt.creditor === 'bank' ? 'Bank' : v.debt.creditor}. Sell
              houses or mortgage properties, or declare bankruptcy.
            </span>
            <button
              type="button"
              className="btn-danger btn-compact"
              onClick={() => onSendMove({ type: 'declare_bankruptcy' } satisfies MonopolyMove)}
            >
              Declare Bankruptcy
            </button>
          </div>
        )}

        {/* Primary Turn Actions */}
        {!v.done && !v.pendingTrade && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
            {isMyTurn && v.phase === 'roll' && (
              <>
                <button
                  type="button"
                  className="btn-primary btn-compact"
                  onClick={() => onSendMove({ type: 'roll' } satisfies MonopolyMove)}
                >
                  Roll Dice
                </button>
                {v.inJail[userId] && myCash >= 50 && (
                  <button
                    type="button"
                    className="btn-teal btn-compact"
                    onClick={() => onSendMove({ type: 'pay_bail' } satisfies MonopolyMove)}
                  >
                    Pay $50 Bail
                  </button>
                )}
                {v.inJail[userId] && v.myJailCards.length > 0 && (
                  <button
                    type="button"
                    className="btn-teal btn-compact"
                    onClick={() => onSendMove({ type: 'use_jail_card' } satisfies MonopolyMove)}
                  >
                    Use Jail Card
                  </button>
                )}
              </>
            )}

            {isMyTurn && v.phase === 'buy_or_auction' && (
              <>
                <button
                  type="button"
                  className="btn-primary btn-compact"
                  disabled={myCash < (landedSpace.price ?? 0)}
                  onClick={() => onSendMove({ type: 'buy_property' } satisfies MonopolyMove)}
                >
                  Buy {landedSpace.shortName} (${landedSpace.price ?? 0})
                </button>
                <button
                  type="button"
                  className="btn-teal btn-compact"
                  onClick={() => onSendMove({ type: 'auction_property' } satisfies MonopolyMove)}
                >
                  Auction
                </button>
              </>
            )}

            {isMyTurn && v.phase === 'end_turn' && (
              <button
                type="button"
                className="btn-primary btn-compact"
                onClick={() => onSendMove({ type: 'end_turn' } satisfies MonopolyMove)}
              >
                End Turn
              </button>
            )}
          </div>
        )}

        {/* Owned Property Selector & Building/Mortgage Controls */}
        {myProps.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center' }}>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                Owned ({myProps.length}):
              </span>
              {myProps.map((sp) => {
                const sel = activeSpaceIdx === sp.index;
                const h = v.houses[sp.index] ?? 0;
                const m = Boolean(v.mortgaged[sp.index]);
                return (
                  <button
                    key={sp.index}
                    type="button"
                    className={`btn-compact ${sel ? 'btn-primary' : ''}`}
                    style={
                      sp.group && !sel
                        ? { borderLeft: `4px solid ${COLOR_GROUP_HEX[sp.group]}` }
                        : undefined
                    }
                    onClick={() => setSelectedSpace(sp.index)}
                  >
                    {sp.shortName}
                    {h > 0 ? (h === 5 ? ' [Hotel]' : ` ×${h}`) : ''}
                    {m ? ' [M]' : ''}
                  </button>
                );
              })}
            </div>

            {activeSpace && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                  {activeSpace.name}:
                </span>
                {activeSpace.kind === 'property' && (
                  <>
                    <button
                      type="button"
                      data-build={activeSpace.index}
                      className="btn-teal btn-compact"
                      disabled={!canBuildSelected}
                      onClick={() =>
                        onSendMove({ type: 'build_house', spaceIdx: activeSpace.index } satisfies MonopolyMove)
                      }
                    >
                      Build House (${activeSpace.houseCost})
                    </button>
                    <button
                      type="button"
                      className="btn-compact"
                      disabled={!canSellSelected}
                      onClick={() =>
                        onSendMove({ type: 'sell_house', spaceIdx: activeSpace.index } satisfies MonopolyMove)
                      }
                    >
                      Sell House (+${Math.floor((activeSpace.houseCost ?? 0) / 2)})
                    </button>
                  </>
                )}
                {!v.mortgaged[activeSpace.index] ? (
                  <button
                    type="button"
                    className="btn-compact"
                    disabled={!canMortgageSelected}
                    onClick={() =>
                      onSendMove({ type: 'mortgage', spaceIdx: activeSpace.index } satisfies MonopolyMove)
                    }
                  >
                    Mortgage (+${activeSpace.mortgage ?? 0})
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-compact"
                    disabled={!canUnmortgageSelected}
                    onClick={() =>
                      onSendMove({ type: 'unmortgage', spaceIdx: activeSpace.index } satisfies MonopolyMove)
                    }
                  >
                    Unmortgage (-${unmortgageCost(activeSpace.index)})
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

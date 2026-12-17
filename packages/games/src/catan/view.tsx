import { useState } from 'react';
import type { GameViewProps } from '../views';
import { getDisplayName, UiIcon } from '../shared/BoardArt';
import {
  BUILD_COSTS,
  RESOURCES,
  emptyResourceMap,
  getLegalCityVertices,
  getLegalRoadEdges,
  getLegalSettlementVertices,
  getLegalSetupRoads,
  getLegalSetupSettlements,
  getRobberTargetsFromView,
  getTradeRate,
  hasResources,
  totalResources,
  type CatanMove,
  type CatanViewData,
  type ResourceMap,
  type ResourceType,
  type TerrainType,
} from './rules';

const TERRAIN_FILL: Record<TerrainType, string> = {
  brick: '#b45309',
  lumber: '#166534',
  wool: '#65a30d',
  grain: '#ca8a04',
  ore: '#475569',
  desert: '#d6b88d',
};

const RESOURCE_COLOR: Record<ResourceType, { bg: string; fg: string; short: string; label: string }> = {
  brick: { bg: '#c2410c', fg: '#ffffff', short: 'BRK', label: 'Brick' },
  lumber: { bg: '#15803d', fg: '#ffffff', short: 'LUM', label: 'Lumber' },
  wool: { bg: '#65a30d', fg: '#0f172a', short: 'WOL', label: 'Wool' },
  grain: { bg: '#eab308', fg: '#0f172a', short: 'GRN', label: 'Grain' },
  ore: { bg: '#64748b', fg: '#ffffff', short: 'ORE', label: 'Ore' },
};

const PLAYER_HEX = ['#ef4444', '#38bdf8', '#10b981', '#f59e0b', '#c084fc'];
const NEUTRAL_HEX = '#94a3b8';

function hexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const rad = ((60 * i - 30) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(rad)).toFixed(1)},${(cy + r * Math.sin(rad)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function readSelectResource(e: unknown): ResourceType {
  return (e as { target: { value: ResourceType } }).target.value;
}

function formatResourceSummary(map: Partial<ResourceMap>): string {
  return RESOURCES.filter((r) => (map[r] ?? 0) > 0)
    .map((r) => `${map[r]} ${RESOURCE_COLOR[r].label}`)
    .join(', ');
}

export function CatanView({ view, userId, lobby, onSendMove }: GameViewProps) {
  const v = view as CatanViewData;
  const nameOf = (id: string | null | undefined): string => (id ? getDisplayName(lobby, id) : '');
  const formatActionText = (text: string): string => {
    let out = text;
    for (const p of v.players) {
      if (p.length > 0 && out.includes(p)) {
        out = out.split(p).join(getDisplayName(lobby, p));
      }
    }
    return out;
  };

  const [pendingRobberHex, setPendingRobberHex] = useState<string | null>(null);
  const [discardDraft, setDiscardDraft] = useState<ResourceMap>(() => emptyResourceMap());
  const [showTradePanel, setShowTradePanel] = useState(false);
  const [bankGive, setBankGive] = useState<ResourceType>('brick');
  const [bankReceive, setBankReceive] = useState<ResourceType>('ore');
  const [offerDraft, setOfferDraft] = useState<ResourceMap>(() => emptyResourceMap());
  const [requestDraft, setRequestDraft] = useState<ResourceMap>(() => emptyResourceMap());
  const [yopA, setYopA] = useState<ResourceType>('brick');
  const [yopB, setYopB] = useState<ResourceType>('lumber');
  const [monopolyRes, setMonopolyRes] = useState<ResourceType>('ore');
  const [activeDevSubmode, setActiveDevSubmode] = useState<'none' | 'yop' | 'monopoly'>('none');

  const isMyTurn = v.currentPlayer === userId && !v.done;
  const isMySbp = v.phase === 'sbp' && v.sbpActor === userId && !v.done;
  const myDiscardOwed = v.phase === 'discard' ? (v.pendingDiscards[userId] ?? 0) : 0;
  const myPieces = v.piecesLeft[userId] ?? { roads: 0, settlements: 0, cities: 0 };

  const playerColor = (owner: string): string => {
    const idx = v.players.indexOf(owner);
    return idx >= 0 ? PLAYER_HEX[idx % PLAYER_HEX.length]! : NEUTRAL_HEX;
  };

  // Compute legal board targets for the current user
  const canBuildNormally = (isMyTurn && v.phase === 'main' && !v.pendingTrade) || isMySbp;
  const canPlaceFreeRoad = isMyTurn && v.phase === 'main' && v.freeRoadsRemaining > 0 && !v.pendingTrade;

  const legalSetupVertices =
    isMyTurn && v.phase === 'setup_settlement' ? new Set(getLegalSetupSettlements(v)) : new Set<string>();
  const legalSetupEdges =
    isMyTurn && v.phase === 'setup_road' ? new Set(getLegalSetupRoads(v)) : new Set<string>();

  const canPayRoad = canPlaceFreeRoad || (canBuildNormally && hasResources(v.myResources, BUILD_COSTS.road));
  const legalBuildEdges =
    canPayRoad && myPieces.roads > 0
      ? new Set(getLegalRoadEdges(v, userId))
      : new Set<string>();

  const legalBuildSettlements =
    canBuildNormally &&
    v.freeRoadsRemaining === 0 &&
    myPieces.settlements > 0 &&
    hasResources(v.myResources, BUILD_COSTS.settlement)
      ? new Set(getLegalSettlementVertices(v, userId))
      : new Set<string>();

  const legalBuildCities =
    canBuildNormally &&
    v.freeRoadsRemaining === 0 &&
    myPieces.cities > 0 &&
    hasResources(v.myResources, BUILD_COSTS.city)
      ? new Set(getLegalCityVertices(v, userId))
      : new Set<string>();

  const canMoveRobber = isMyTurn && v.phase === 'robber';
  const robberTargets =
    canMoveRobber && pendingRobberHex ? getRobberTargetsFromView(v, pendingRobberHex, userId) : [];

  const canPlayDevCard =
    (isMyTurn && (v.phase === 'roll' || (v.phase === 'main' && v.freeRoadsRemaining === 0 && !v.pendingTrade))) &&
    !v.devCardPlayedThisTurn;

  const playableDevCards = v.myDevCards.filter((c) => c.type !== 'victory_point' && c.boughtOnTurn < v.turnNumber);
  const hasPlayable = (t: string) => canPlayDevCard && playableDevCards.some((c) => c.type === t);

  const canBuyDev =
    canBuildNormally &&
    v.freeRoadsRemaining === 0 &&
    v.devDeckCount > 0 &&
    hasResources(v.myResources, BUILD_COSTS.dev_card);

  const bankRate = getTradeRate(v.myHarbors, bankGive);
  const canBankTrade =
    isMyTurn &&
    v.phase === 'main' &&
    v.freeRoadsRemaining === 0 &&
    !v.pendingTrade &&
    bankGive !== bankReceive &&
    v.myResources[bankGive] >= bankRate &&
    v.bank[bankReceive] >= 1;

  const discardSum = totalResources(discardDraft);

  const sendMove = (move: CatanMove) => {
    onSendMove(move);
  };

  const adjustDraft = (
    setter: React.Dispatch<React.SetStateAction<ResourceMap>>,
    res: ResourceType,
    delta: number,
    maxLimit?: number,
  ) => {
    setter((prev) => {
      const nextVal = Math.max(0, prev[res] + delta);
      return {
        ...prev,
        [res]: maxLimit !== undefined ? Math.min(maxLimit, nextVal) : nextVal,
      };
    });
  };

  const turnStatusText = (() => {
    if (v.done) return `Winner: ${nameOf(v.winnerId)}!`;
    if (v.phase === 'discard') {
      return myDiscardOwed > 0 ? `Discard ${myDiscardOwed} card(s)` : 'Waiting for players to discard';
    }
    if (v.phase === 'sbp') {
      return isMySbp ? 'Your Special Building window' : `SBP: ${nameOf(v.sbpActor)}`;
    }
    if (!isMyTurn) return `Waiting for ${nameOf(v.currentPlayer)}`;
    switch (v.phase) {
      case 'setup_settlement':
        return 'Place a starting settlement';
      case 'setup_road':
        return 'Place a road next to your settlement';
      case 'roll':
        return v.rollsRemaining > 1
          ? `Roll dice (${v.rollsRemaining} rolls left)`
          : 'Roll the dice (or play a Knight)';
      case 'robber':
        return 'Click a hex to move the Robber';
      case 'main':
        return v.freeRoadsRemaining > 0
          ? `Place ${v.freeRoadsRemaining} free road(s)`
          : 'Build, trade, or end turn';
      default:
        return '';
    }
  })();

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.3rem',
        overflow: 'hidden',
        padding: '0.15rem',
      }}
    >
      {/* Top status & player scoreboard bar */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.2rem',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.3rem',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-secondary)',
          }}
        >
          <span style={{ fontWeight: 700, color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', flexWrap: 'wrap' }}>
            {turnStatusText}
            {v.lastDice ? (
              <>
                {' · '}
                <UiIcon name="dice" size={14} /> {v.lastDice[0] + v.lastDice[1]} ({v.lastDice[0]}+{v.lastDice[1]})
              </>
            ) : null}
          </span>
          <span style={{ color: 'var(--accent-primary)' }}>{formatActionText(v.lastAction)}</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.2rem', alignItems: 'center' }}>
          {v.players.map((p) => {
            const isActive =
              v.phase === 'sbp' ? v.sbpActor === p : v.currentPlayer === p;
            const shownVp = v.done
              ? (v.finalVp?.[p] ?? 0)
              : p === userId
                ? v.myTotalVp
                : (v.publicVp[p] ?? 0);
            return (
              <span
                key={p}
                data-player-pill={p}
                className="badge"
                style={{
                  fontSize: '10px',
                  padding: '0.08rem 0.34rem',
                  gap: '0.22rem',
                  borderColor: isActive ? playerColor(p) : undefined,
                  boxShadow: isActive ? `0 0 0 1px ${playerColor(p)}` : undefined,
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: playerColor(p),
                    display: 'inline-block',
                  }}
                />
                <span>{p === userId ? `${nameOf(p)}*` : nameOf(p)}</span>
                <strong>{shownVp}VP</strong>
                <span style={{ color: 'var(--text-muted)' }}>
                  C{v.handCounts[p] ?? 0}
                  {(v.knightsPlayed[p] ?? 0) > 0 ? ` K${v.knightsPlayed[p]}` : ''}
                  {(v.longestRoadLengths[p] ?? 0) > 0 ? ` R${v.longestRoadLengths[p]}` : ''}
                </span>
                {v.longestRoadHolder === p && <span style={{ color: '#facc15' }}>LR</span>}
                {v.largestArmyHolder === p && <span style={{ color: '#fb923c' }}>LA</span>}
              </span>
            );
          })}
        </div>
      </div>

      {/* SVG Island Board */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg viewBox="0 0 420 280" role="img" aria-label="Catan Island Board">
          <rect x="0" y="0" width="420" height="280" rx="10" fill="#0d2b45" />

          {/* Harbors */}
          {v.harbors.map((h) => {
            const v1 = v.vertices[h.v1]!;
            const v2 = v.vertices[h.v2]!;
            const label = h.type === '3:1' ? '3:1' : `2:1 ${RESOURCE_COLOR[h.type].short}`;
            const badgeFill = h.type === '3:1' ? '#1e293b' : RESOURCE_COLOR[h.type].bg;
            return (
              <g key={h.id} data-harbor={h.id}>
                <line x1={h.x} y1={h.y} x2={v1.x} y2={v1.y} stroke="#94a3b8" strokeWidth="1" strokeDasharray="2 2" />
                <line x1={h.x} y1={h.y} x2={v2.x} y2={v2.y} stroke="#94a3b8" strokeWidth="1" strokeDasharray="2 2" />
                <rect
                  x={h.x - 14}
                  y={h.y - 6}
                  width={28}
                  height={12}
                  rx={4}
                  fill={badgeFill}
                  stroke="#e2e8f0"
                  strokeWidth="0.7"
                />
                <text
                  x={h.x}
                  y={h.y + 2.5}
                  textAnchor="middle"
                  fill={h.type === 'wool' || h.type === 'grain' ? '#0f172a' : '#f8fafc'}
                  fontSize="5.4"
                  fontWeight="700"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Terrain Hexes */}
          {v.hexOrder.map((hid) => {
            const h = v.hexes[hid]!;
            const hasRobber = h.id === v.robberHexId;
            const legalRobberHex = canMoveRobber && !hasRobber;
            const isHot = h.token === 6 || h.token === 8;
            return (
              <g
                key={hid}
                data-hex={hid}
                data-legal={legalRobberHex ? '1' : '0'}
                style={{ cursor: legalRobberHex ? 'pointer' : 'default' }}
                onClick={() => {
                  if (!legalRobberHex) return;
                  const targets = getRobberTargetsFromView(v, hid, userId);
                  if (targets.length === 0) {
                    setPendingRobberHex(null);
                    sendMove({ type: 'move_robber', hexId: hid });
                  } else if (targets.length === 1) {
                    setPendingRobberHex(null);
                    sendMove({ type: 'move_robber', hexId: hid, stealFrom: targets[0]! });
                  } else {
                    setPendingRobberHex(hid);
                  }
                }}
              >
                <polygon
                  points={hexPoints(h.cx, h.cy, v.hexRadius)}
                  fill={TERRAIN_FILL[h.terrain]}
                  stroke={
                    pendingRobberHex === hid
                      ? '#facc15'
                      : legalRobberHex
                        ? '#fde68a'
                        : '#0f172a'
                  }
                  strokeWidth={legalRobberHex ? 1.8 : 1.2}
                />
                {h.token > 0 && (
                  <g>
                    <circle
                      cx={h.cx}
                      cy={h.cy}
                      r={v.hexRadius * 0.34}
                      fill="#fef3c7"
                      stroke="#78350f"
                      strokeWidth="0.9"
                    />
                    <text
                      x={h.cx}
                      y={h.cy + 2.8}
                      textAnchor="middle"
                      fill={isHot ? '#dc2626' : '#1e293b'}
                      fontSize={v.hexRadius < 22 ? '7.2' : '8.5'}
                      fontWeight="800"
                    >
                      {h.token}
                    </text>
                  </g>
                )}
                {hasRobber && (
                  <g data-robber={hid}>
                    <circle
                      cx={h.cx + v.hexRadius * 0.32}
                      cy={h.cy - v.hexRadius * 0.25}
                      r={v.hexRadius * 0.24}
                      fill="#111827"
                      stroke="#f8fafc"
                      strokeWidth="1"
                    />
                    <text
                      x={h.cx + v.hexRadius * 0.32}
                      y={h.cy - v.hexRadius * 0.25 + 2.3}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="6.5"
                      fontWeight="800"
                    >
                      R
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Road Edges */}
          {v.edgeOrder.map((eid) => {
            const e = v.edges[eid]!;
            const p1 = v.vertices[e.v1]!;
            const p2 = v.vertices[e.v2]!;
            const owner = v.roads[eid];
            const isLegal = legalSetupEdges.has(eid) || legalBuildEdges.has(eid);
            return (
              <g
                key={eid}
                data-edge={eid}
                data-legal={isLegal ? '1' : '0'}
                style={{ cursor: isLegal ? 'pointer' : 'default' }}
                onClick={() => {
                  if (!isLegal) return;
                  if (v.phase === 'setup_road') {
                    sendMove({ type: 'setup_road', edgeId: eid });
                  } else {
                    sendMove({ type: 'build_road', edgeId: eid });
                  }
                }}
              >
                {owner && (
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#0f172a"
                    strokeWidth={5.2}
                    strokeLinecap="round"
                  />
                )}
                {owner && (
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={playerColor(owner)}
                    strokeWidth={3.4}
                    strokeLinecap="round"
                  />
                )}
                {isLegal && (
                  <>
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="#fde047"
                      strokeWidth={3}
                      strokeDasharray="3 2"
                      strokeLinecap="round"
                    />
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="transparent"
                      strokeWidth={9}
                    />
                  </>
                )}
              </g>
            );
          })}

          {/* Settlement & City Vertices */}
          {v.vertexOrder.map((vid) => {
            const vert = v.vertices[vid]!;
            const b = v.buildings[vid];
            const isLegalSettle = legalSetupVertices.has(vid) || legalBuildSettlements.has(vid);
            const isLegalCity = legalBuildCities.has(vid);
            const isLegal = isLegalSettle || isLegalCity;

            return (
              <g
                key={vid}
                data-vertex={vid}
                data-legal={isLegal ? '1' : '0'}
                style={{ cursor: isLegal ? 'pointer' : 'default' }}
                onClick={() => {
                  if (!isLegal) return;
                  if (v.phase === 'setup_settlement') {
                    sendMove({ type: 'setup_settlement', vertexId: vid });
                  } else if (isLegalCity) {
                    sendMove({ type: 'build_city', vertexId: vid });
                  } else {
                    sendMove({ type: 'build_settlement', vertexId: vid });
                  }
                }}
              >
                {b?.kind === 'settlement' && (
                  <g>
                    {isLegalCity && (
                      <circle cx={vert.x} cy={vert.y} r={8.5} fill="rgba(250,204,21,0.3)" stroke="#fde047" strokeWidth="1.4" />
                    )}
                    <polygon
                      points={`${vert.x},${vert.y - 5.2} ${vert.x + 4.4},${vert.y - 1.2} ${vert.x + 4.4},${vert.y + 4.2} ${vert.x - 4.4},${vert.y + 4.2} ${vert.x - 4.4},${vert.y - 1.2}`}
                      fill={playerColor(b.owner)}
                      stroke="#0f172a"
                      strokeWidth="1.1"
                    />
                  </g>
                )}
                {b?.kind === 'city' && (
                  <rect
                    x={vert.x - 5.6}
                    y={vert.y - 5.6}
                    width={11.2}
                    height={11.2}
                    rx={2.2}
                    fill={playerColor(b.owner)}
                    stroke="#fef08a"
                    strokeWidth="1.4"
                  />
                )}
                {!b && isLegal && (
                  <g>
                    <circle
                      cx={vert.x}
                      cy={vert.y}
                      r={4.8}
                      fill="rgba(250, 204, 21, 0.42)"
                      stroke="#fde047"
                      strokeWidth="1.4"
                    />
                    <circle cx={vert.x} cy={vert.y} r={8.5} fill="transparent" />
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Scrollable controls drawer */}
      <div
        style={{
          maxHeight: '28%',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.22rem',
          flexShrink: 0,
        }}
      >
        {/* Resource Hand Summary */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center', fontSize: 'var(--text-xs)' }}>
          <strong>Hand ({totalResources(v.myResources)}):</strong>
          {RESOURCES.map((r) => (
            <span
              key={r}
              data-res-count={r}
              className="badge"
              style={{ background: RESOURCE_COLOR[r].bg, color: RESOURCE_COLOR[r].fg }}
            >
              {RESOURCE_COLOR[r].short}:{v.myResources[r]}
            </span>
          ))}
          <span className="badge">
            Pieces R:{myPieces.roads} S:{myPieces.settlements} C:{myPieces.cities}
          </span>
          {v.players.length === 2 && (
            <span className="badge badge-ok" data-trade-tokens={v.tradeTokens[userId] ?? 0}>
              Tokens:{v.tradeTokens[userId] ?? 0}
            </span>
          )}
          {v.myHarbors.length > 0 && (
            <span className="badge">
              Ports:{v.myHarbors.join(',')}
            </span>
          )}
        </div>

        {/* Discard Panel */}
        {myDiscardOwed > 0 && (
          <div className="banner banner-warn">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', width: '100%' }}>
              <strong>Discard {myDiscardOwed} cards ({discardSum}/{myDiscardOwed})</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center' }}>
                {RESOURCES.map((r) => (
                  <div key={r} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.15rem' }}>
                    <button
                      type="button"
                      className="btn-compact"
                      disabled={discardDraft[r] <= 0}
                      onClick={() => adjustDraft(setDiscardDraft, r, -1)}
                    >
                      -{RESOURCE_COLOR[r].short}
                    </button>
                    <span className="badge">{discardDraft[r]}/{v.myResources[r]}</span>
                    <button
                      type="button"
                      className="btn-compact"
                      disabled={discardDraft[r] >= v.myResources[r] || discardSum >= myDiscardOwed}
                      onClick={() => adjustDraft(setDiscardDraft, r, 1, v.myResources[r])}
                    >
                      +{RESOURCE_COLOR[r].short}
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  data-action="confirm-discard"
                  className="btn-primary btn-compact"
                  disabled={discardSum !== myDiscardOwed}
                  onClick={() => {
                    sendMove({ type: 'discard', cards: discardDraft });
                    setDiscardDraft(emptyResourceMap());
                  }}
                >
                  Confirm Discard
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Robber Steal Target Picker */}
        {canMoveRobber && pendingRobberHex && robberTargets.length > 1 && (
          <div className="banner banner-warn">
            <span>Steal 1 random card from:</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
              {robberTargets.map((target) => (
                <button
                  key={target}
                  type="button"
                  data-steal={target}
                  className="btn-primary btn-compact"
                  onClick={() => {
                    const hexId = pendingRobberHex;
                    setPendingRobberHex(null);
                    sendMove({ type: 'move_robber', hexId, stealFrom: target });
                  }}
                >
                  {nameOf(target)} ({v.handCounts[target] ?? 0})
                </button>
              ))}
              <button
                type="button"
                className="btn-compact"
                onClick={() => setPendingRobberHex(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Pending Domestic Trade Banner */}
        {v.phase === 'main' && v.pendingTrade && (
          <div className="banner">
            <span>
              Trade from <strong>{nameOf(v.pendingTrade.fromPlayer)}</strong>: offers{' '}
              {formatResourceSummary(v.pendingTrade.offer)} for{' '}
              {formatResourceSummary(v.pendingTrade.request)}
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
              {v.pendingTrade.fromPlayer === userId ? (
                <button
                  type="button"
                  data-action="cancel-trade"
                  className="btn-danger btn-compact"
                  onClick={() => sendMove({ type: 'cancel_trade' })}
                >
                  Cancel Trade
                </button>
              ) : (
                !v.pendingTrade.declinedBy.includes(userId) &&
                (!v.pendingTrade.toPlayer || v.pendingTrade.toPlayer === userId) && (
                  <>
                    <button
                      type="button"
                      data-action="accept-trade"
                      className="btn-primary btn-compact"
                      disabled={!hasResources(v.myResources, v.pendingTrade.request)}
                      onClick={() => sendMove({ type: 'accept_trade' })}
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      data-action="decline-trade"
                      className="btn-compact"
                      onClick={() => sendMove({ type: 'decline_trade' })}
                    >
                      Decline
                    </button>
                  </>
                )
              )}
            </div>
          </div>
        )}

        {/* Primary Action Row */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
          {isMyTurn && v.phase === 'roll' && (
            <button
              type="button"
              data-action="roll-dice"
              className="btn-primary btn-compact"
              onClick={() => sendMove({ type: 'roll_dice' })}
            >
              {v.players.length === 2 && v.rollsRemaining > 0
                ? `Roll Dice (${v.rollsRemaining} left)`
                : 'Roll Dice'}
            </button>
          )}

          {(isMyTurn && v.phase === 'main' && !v.pendingTrade && v.freeRoadsRemaining === 0) || isMySbp ? (
            <button
              type="button"
              data-action="buy-dev-card"
              className="btn-teal btn-compact"
              disabled={!canBuyDev}
              onClick={() => sendMove({ type: 'buy_dev_card' })}
            >
              Buy Dev ({v.devDeckCount})
            </button>
          ) : null}

          {isMyTurn && v.phase === 'main' && !v.pendingTrade && v.freeRoadsRemaining === 0 && (
            <button
              type="button"
              data-action="toggle-trade"
              className="btn-compact"
              onClick={() => setShowTradePanel((prev) => !prev)}
            >
              {showTradePanel ? 'Hide Trade' : 'Trade'}
            </button>
          )}

          {isMyTurn && v.phase === 'main' && (
            <button
              type="button"
              data-action="end-turn"
              className="btn-primary btn-compact"
              onClick={() => {
                setShowTradePanel(false);
                setActiveDevSubmode('none');
                sendMove({ type: 'end_turn' });
              }}
            >
              End Turn
            </button>
          )}

          {isMySbp && (
            <button
              type="button"
              data-action="pass-sbp"
              className="btn-primary btn-compact"
              onClick={() => sendMove({ type: 'pass_sbp' })}
            >
              Pass SBP
            </button>
          )}

          {/* 2-player Trade Token shortcuts */}
          {isMyTurn && v.phase === 'main' && v.players.length === 2 && !v.pendingTrade && v.freeRoadsRemaining === 0 && (
            <>
              <button
                type="button"
                data-action="banish-robber"
                className="btn-compact"
                disabled={(v.tradeTokens[userId] ?? 0) < 1 || v.hexes[v.robberHexId]?.terrain === 'desert'}
                onClick={() => sendMove({ type: 'spend_trade_tokens', mode: 'banish_robber' })}
              >
                Banish Robber (1T)
              </button>
              <button
                type="button"
                data-action="token-swap"
                className="btn-compact"
                disabled={
                  (v.tradeTokens[userId] ?? 0) < 2 ||
                  bankGive === bankReceive ||
                  v.myResources[bankGive] < 1 ||
                  v.bank[bankReceive] < 1
                }
                onClick={() =>
                  sendMove({
                    type: 'spend_trade_tokens',
                    mode: 'force_trade',
                    give: bankGive,
                    receive: bankReceive,
                  })
                }
              >
                Token 1:1 ({RESOURCE_COLOR[bankGive].short}→{RESOURCE_COLOR[bankReceive].short})
              </button>
            </>
          )}
        </div>

        {/* Development Cards Row */}
        {v.myDevCards.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center', fontSize: 'var(--text-xs)' }}>
            <strong>Dev Cards ({v.myDevCards.length}):</strong>
            {hasPlayable('knight') && (
              <button
                type="button"
                data-action="play-knight"
                className="btn-compact"
                onClick={() => sendMove({ type: 'play_dev_card', card: 'knight' })}
              >
                Play Knight
              </button>
            )}
            {hasPlayable('road_building') && isMyTurn && v.phase === 'main' && (
              <button
                type="button"
                data-action="play-road-building"
                className="btn-compact"
                disabled={myPieces.roads <= 0 || getLegalRoadEdges(v, userId).length === 0}
                onClick={() => sendMove({ type: 'play_dev_card', card: 'road_building' })}
              >
                Play Road Building
              </button>
            )}
            {hasPlayable('year_of_plenty') && isMyTurn && v.phase === 'main' && (
              <button
                type="button"
                data-action="open-yop"
                className="btn-compact"
                onClick={() => setActiveDevSubmode((m) => (m === 'yop' ? 'none' : 'yop'))}
              >
                Year of Plenty
              </button>
            )}
            {hasPlayable('monopoly') && isMyTurn && v.phase === 'main' && (
              <button
                type="button"
                data-action="open-monopoly"
                className="btn-compact"
                onClick={() => setActiveDevSubmode((m) => (m === 'monopoly' ? 'none' : 'monopoly'))}
              >
                Monopoly
              </button>
            )}
            {v.myDevCards.filter((c) => c.type === 'victory_point').length > 0 && (
              <span className="badge badge-ok">
                VP Cards: {v.myDevCards.filter((c) => c.type === 'victory_point').length}
              </span>
            )}
            {v.myDevCards.filter((c) => c.type !== 'victory_point' && c.boughtOnTurn >= v.turnNumber).length > 0 && (
              <span className="badge">
                New: {v.myDevCards.filter((c) => c.type !== 'victory_point' && c.boughtOnTurn >= v.turnNumber).length}
              </span>
            )}
          </div>
        )}

        {/* Year of Plenty / Monopoly pickers */}
        {activeDevSubmode === 'yop' && hasPlayable('year_of_plenty') && (
          <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center', padding: '0.4rem' }}>
            <select
              className="select"
              style={{ width: 'auto', minWidth: 85 }}
              value={yopA}
              onChange={(e) => setYopA(readSelectResource(e))}
            >
              {RESOURCES.map((r) => (
                <option key={r} value={r}>{RESOURCE_COLOR[r].label}</option>
              ))}
            </select>
            <select
              className="select"
              style={{ width: 'auto', minWidth: 85 }}
              value={yopB}
              onChange={(e) => setYopB(readSelectResource(e))}
            >
              {RESOURCES.map((r) => (
                <option key={r} value={r}>{RESOURCE_COLOR[r].label}</option>
              ))}
            </select>
            <button
              type="button"
              data-action="confirm-yop"
              className="btn-primary btn-compact"
              disabled={yopA === yopB ? v.bank[yopA] < 2 : v.bank[yopA] < 1 || v.bank[yopB] < 1}
              onClick={() => {
                sendMove({ type: 'play_dev_card', card: 'year_of_plenty', resA: yopA, resB: yopB });
                setActiveDevSubmode('none');
              }}
            >
              Take 2 Cards
            </button>
          </div>
        )}

        {activeDevSubmode === 'monopoly' && hasPlayable('monopoly') && (
          <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center', padding: '0.4rem' }}>
            <select
              className="select"
              style={{ width: 'auto', minWidth: 100 }}
              value={monopolyRes}
              onChange={(e) => setMonopolyRes(readSelectResource(e))}
            >
              {RESOURCES.map((r) => (
                <option key={r} value={r}>{RESOURCE_COLOR[r].label}</option>
              ))}
            </select>
            <button
              type="button"
              data-action="confirm-monopoly"
              className="btn-primary btn-compact"
              onClick={() => {
                sendMove({ type: 'play_dev_card', card: 'monopoly', resource: monopolyRes });
                setActiveDevSubmode('none');
              }}
            >
              Claim Monopoly
            </button>
          </div>
        )}

        {/* Trade Drawer (Maritime Bank + Domestic Offer) */}
        {showTradePanel && isMyTurn && v.phase === 'main' && !v.pendingTrade && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', padding: '0.45rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center' }}>
              <strong style={{ fontSize: 'var(--text-xs)' }}>Bank ({bankRate}:1):</strong>
              <select
                data-trade-give="1"
                className="select"
                style={{ width: 'auto', minWidth: 86 }}
                value={bankGive}
                onChange={(e) => setBankGive(readSelectResource(e))}
              >
                {RESOURCES.map((r) => (
                  <option key={r} value={r}>
                    Give {RESOURCE_COLOR[r].label} ({getTradeRate(v.myHarbors, r)}:1)
                  </option>
                ))}
              </select>
              <span>→</span>
              <select
                data-trade-receive="1"
                className="select"
                style={{ width: 'auto', minWidth: 86 }}
                value={bankReceive}
                onChange={(e) => setBankReceive(readSelectResource(e))}
              >
                {RESOURCES.map((r) => (
                  <option key={r} value={r}>Get {RESOURCE_COLOR[r].label}</option>
                ))}
              </select>
              <button
                type="button"
                data-action="bank-trade"
                className="btn-primary btn-compact"
                disabled={!canBankTrade}
                onClick={() => sendMove({ type: 'bank_trade', give: bankGive, receive: bankReceive })}
              >
                Trade {bankRate}:1
              </button>
            </div>

            {v.tradesProposedThisTurn < 3 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <strong style={{ fontSize: 'var(--text-xs)' }}>Propose Player Trade:</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center' }}>
                  <span style={{ fontSize: 'var(--text-xs)' }}>Offer:</span>
                  {RESOURCES.map((r) => (
                    <button
                      key={`off-${r}`}
                      type="button"
                      className="btn-compact"
                      disabled={offerDraft[r] >= v.myResources[r]}
                      onClick={() => adjustDraft(setOfferDraft, r, 1, v.myResources[r])}
                    >
                      +{RESOURCE_COLOR[r].short} ({offerDraft[r]})
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center' }}>
                  <span style={{ fontSize: 'var(--text-xs)' }}>Want:</span>
                  {RESOURCES.map((r) => (
                    <button
                      key={`req-${r}`}
                      type="button"
                      className="btn-compact"
                      onClick={() => adjustDraft(setRequestDraft, r, 1)}
                    >
                      +{RESOURCE_COLOR[r].short} ({requestDraft[r]})
                    </button>
                  ))}
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => {
                      setOfferDraft(emptyResourceMap());
                      setRequestDraft(emptyResourceMap());
                    }}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    data-action="propose-trade"
                    className="btn-teal btn-compact"
                    disabled={
                      totalResources(offerDraft) === 0 ||
                      totalResources(requestDraft) === 0 ||
                      RESOURCES.some((r) => offerDraft[r] > 0 && requestDraft[r] > 0)
                    }
                    onClick={() => {
                      sendMove({ type: 'propose_trade', offer: offerDraft, request: requestDraft });
                      setOfferDraft(emptyResourceMap());
                      setRequestDraft(emptyResourceMap());
                      setShowTradePanel(false);
                    }}
                  >
                    Send Offer
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Build Costs Legend */}
        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          Costs — Road: 1 Brk+1 Lum · Settlement: 1 Brk+1 Lum+1 Wol+1 Grn · City: 2 Grn+3 Ore · Dev: 1 Wol+1 Grn+1 Ore
        </div>
      </div>
    </div>
  );
}

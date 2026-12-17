import { useState } from 'react';
import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { formatOutcomeWithNames } from '../shared/ScorePodium';
import {
  ADJACENCY,
  CONTINENTS,
  NEUTRAL_OWNER,
  TERRITORIES,
  TERRITORY_BY_ID,
  TERRITORY_EDGES,
  areConnectedOwned,
  findValidRiskSet,
  isValidRiskSet,
  type ContinentId,
  type RiskCard,
  type RiskMove,
  type RiskViewState,
} from './rules';

const PLAYER_HEX = ['#ef4444', '#38bdf8', '#10b981', '#f59e0b', '#c084fc'];
const NEUTRAL_HEX = '#64748b';

const CONTINENT_BOXES: Record<ContinentId, { x: number; y: number; w: number; h: number }> = {
  north_america: { x: 8, y: 8, w: 166, h: 130 },
  south_america: { x: 86, y: 144, w: 78, h: 108 },
  europe: { x: 180, y: 8, w: 112, h: 108 },
  africa: { x: 196, y: 128, w: 108, h: 124 },
  asia: { x: 294, y: 8, w: 178, h: 166 },
  australia: { x: 378, y: 178, w: 92, h: 74 },
};

function ownerColor(owner: string, players: string[]): string {
  if (owner === NEUTRAL_OWNER) return NEUTRAL_HEX;
  const idx = players.indexOf(owner);
  return idx >= 0 ? PLAYER_HEX[idx % PLAYER_HEX.length]! : NEUTRAL_HEX;
}

function symbolShort(symbol: RiskCard['symbol']): string {
  switch (symbol) {
    case 'infantry':
      return 'Inf';
    case 'cavalry':
      return 'Cav';
    case 'artillery':
      return 'Art';
    case 'wild':
      return 'Wild';
  }
}

function targetValue(e: { currentTarget: unknown }): string {
  return (e.currentTarget as { value?: string }).value ?? '';
}

const compactSelectStyle = {
  flex: '1 1 110px',
  minWidth: 90,
  minHeight: 44,
  padding: '0.25rem 0.45rem',
  background: 'var(--bg-input)',
  color: 'var(--text-primary)',
  border: '1px solid var(--border-subtle)',
  borderRadius: 'var(--radius-sm)',
  fontSize: 'var(--text-xs)',
} as const;

export function RiskView({ view, userId, lobby, onSendMove }: GameViewProps) {
  const v = view as RiskViewState;

  const [reinforceTarget, setReinforceTarget] = useState<string>('');
  const [reinforceStep, setReinforceStep] = useState<1 | 5>(1);
  const [attackFrom, setAttackFrom] = useState<string>('');
  const [attackTo, setAttackTo] = useState<string>('');
  const [attackDice, setAttackDice] = useState<1 | 2 | 3>(3);
  const [advanceCount, setAdvanceCount] = useState<number | null>(null);
  const [fortifyFrom, setFortifyFrom] = useState<string>('');
  const [fortifyTo, setFortifyTo] = useState<string>('');
  const [fortifyCount, setFortifyCount] = useState<number | null>(null);
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);

  const isMyTurn = v.currentPlayer === userId && !v.done;

  // Player stats
  const playerStats = v.players.map((p) => {
    let territories = 0;
    let armies = 0;
    for (const t of TERRITORIES) {
      const ts = v.territories[t.id];
      if (ts?.owner === p) {
        territories++;
        armies += ts.armies;
      }
    }
    return { id: p, territories, armies, cards: v.handCounts[p] ?? 0 };
  });

  let neutralTerritories = 0;
  let neutralArmies = 0;
  for (const t of TERRITORIES) {
    const ts = v.territories[t.id];
    if (ts?.owner === NEUTRAL_OWNER) {
      neutralTerritories++;
      neutralArmies += ts.armies;
    }
  }

  const myOwned = TERRITORIES.filter((t) => v.territories[t.id]?.owner === userId);
  const mustTradeCards = isMyTurn && v.myCards.length >= 5;
  const isReinforceActive =
    isMyTurn &&
    !v.pendingCapture &&
    !mustTradeCards &&
    (v.phase === 'reinforce' || (v.phase === 'attack' && v.reinforcementsLeft > 0));
  const isAttackActive =
    isMyTurn && !v.pendingCapture && !mustTradeCards && v.phase === 'attack' && v.reinforcementsLeft === 0;
  const isFortifyActive = isMyTurn && !v.pendingCapture && v.phase === 'fortify';

  // Effective reinforce selection: default to strongest border territory
  const myBorderOwned = myOwned.filter((t) => t.neighbors.some((nb) => v.territories[nb]?.owner !== userId));
  const bestBorderDefault =
    [...myBorderOwned].sort((a, b) => (v.territories[b.id]?.armies ?? 0) - (v.territories[a.id]?.armies ?? 0))[0]
      ?.id ??
    myOwned[0]?.id ??
    '';
  const effReinforceId =
    myOwned.some((t) => t.id === reinforceTarget) ? reinforceTarget : bestBorderDefault;

  // Effective attack source & target: strongest border stack first
  const attackSources = myOwned
    .filter((t) => {
      const ts = v.territories[t.id]!;
      if (ts.armies < 2) return false;
      return t.neighbors.some((nb) => v.territories[nb]?.owner !== userId);
    })
    .sort((a, b) => (v.territories[b.id]?.armies ?? 0) - (v.territories[a.id]?.armies ?? 0));
  const effAttackFrom = attackSources.some((t) => t.id === attackFrom)
    ? attackFrom
    : (attackSources[0]?.id ?? '');
  const attackTargets = effAttackFrom
    ? (ADJACENCY[effAttackFrom] ?? [])
        .filter((nb) => v.territories[nb]?.owner !== userId)
        .map((id) => TERRITORY_BY_ID[id]!)
    : [];
  const effAttackTo = attackTargets.some((t) => t.id === attackTo)
    ? attackTo
    : (attackTargets[0]?.id ?? '');
  const maxAttackDice = effAttackFrom
    ? (Math.min(3, (v.territories[effAttackFrom]?.armies ?? 1) - 1) as 1 | 2 | 3)
    : 1;
  const effAttackDice = Math.min(attackDice, Math.max(1, maxAttackDice)) as 1 | 2 | 3;

  // Effective fortify source & target: interior stacks to strongest connected border first
  const fortifySources = myOwned
    .filter((t) => (v.territories[t.id]?.armies ?? 0) >= 2)
    .sort((a, b) => {
      const aInt = a.neighbors.every((nb) => v.territories[nb]?.owner === userId) ? 1 : 0;
      const bInt = b.neighbors.every((nb) => v.territories[nb]?.owner === userId) ? 1 : 0;
      if (aInt !== bInt) return bInt - aInt;
      return (v.territories[b.id]?.armies ?? 0) - (v.territories[a.id]?.armies ?? 0);
    });
  const effFortifyFrom = fortifySources.some((t) => t.id === fortifyFrom)
    ? fortifyFrom
    : (fortifySources[0]?.id ?? '');
  const fortifyTargets = effFortifyFrom
    ? myOwned
        .filter(
          (t) => t.id !== effFortifyFrom && areConnectedOwned(v.territories, userId, effFortifyFrom, t.id),
        )
        .sort((a, b) => {
          const aBrd = a.neighbors.some((nb) => v.territories[nb]?.owner !== userId) ? 1 : 0;
          const bBrd = b.neighbors.some((nb) => v.territories[nb]?.owner !== userId) ? 1 : 0;
          if (aBrd !== bBrd) return bBrd - aBrd;
          return (v.territories[b.id]?.armies ?? 0) - (v.territories[a.id]?.armies ?? 0);
        })
    : [];
  const effFortifyTo = fortifyTargets.some((t) => t.id === fortifyTo)
    ? fortifyTo
    : (fortifyTargets[0]?.id ?? '');
  const maxFortifyArmies = effFortifyFrom
    ? Math.max(1, (v.territories[effFortifyFrom]?.armies ?? 1) - 1)
    : 1;
  const effFortifyCount = Math.min(Math.max(1, fortifyCount ?? maxFortifyArmies), maxFortifyArmies);

  // Card trading
  const validSelectedCards = selectedCardIds
    .map((id) => v.myCards.find((c) => c.id === id))
    .filter((c): c is RiskCard => Boolean(c));
  const selectedFormsSet = validSelectedCards.length === 3 && isValidRiskSet(validSelectedCards);
  const autoSet = findValidRiskSet(v.myCards);
  const canTradePhase =
    isMyTurn &&
    !v.pendingCapture &&
    ((v.phase === 'reinforce') || (v.phase === 'attack' && v.myCards.length >= 5));
  const tradeIdsToUse = selectedFormsSet ? (selectedCardIds as [string, string, string]) : autoSet;
  const canTradeNow = canTradePhase && tradeIdsToUse !== null;

  // Pending capture count clamped (default to maxArmies to keep stack moving forward)
  const effAdvanceCount = v.pendingCapture
    ? Math.min(Math.max(advanceCount ?? v.pendingCapture.maxArmies, v.pendingCapture.minArmies), v.pendingCapture.maxArmies)
    : 1;

  const toggleCard = (cardId: string) => {
    setSelectedCardIds((prev) => {
      if (prev.includes(cardId)) return prev.filter((id) => id !== cardId);
      if (prev.length >= 3) return [...prev.slice(1), cardId];
      return [...prev, cardId];
    });
  };

  const handleTerritoryClick = (tid: string) => {
    if (!isMyTurn || v.done || v.pendingCapture) return;
    const ts = v.territories[tid];
    if (!ts) return;

    if (isReinforceActive && ts.owner === userId && v.reinforcementsLeft > 0) {
      setReinforceTarget(tid);
      const count = Math.min(reinforceStep, v.reinforcementsLeft);
      onSendMove({ type: 'place_army', territoryId: tid, count } satisfies RiskMove);
      return;
    }

    if (isAttackActive) {
      if (ts.owner === userId && ts.armies >= 2) {
        setAttackFrom(tid);
        const adjEnemy = (ADJACENCY[tid] ?? []).find((nb) => v.territories[nb]?.owner !== userId);
        if (adjEnemy) setAttackTo(adjEnemy);
      } else if (ts.owner !== userId) {
        if (effAttackFrom && (ADJACENCY[effAttackFrom] ?? []).includes(tid)) {
          setAttackTo(tid);
        } else {
          const fallbackFrom = (ADJACENCY[tid] ?? []).find(
            (nb) => v.territories[nb]?.owner === userId && (v.territories[nb]?.armies ?? 0) >= 2,
          );
          if (fallbackFrom) {
            setAttackFrom(fallbackFrom);
            setAttackTo(tid);
          }
        }
      }
      return;
    }

    if (isFortifyActive && ts.owner === userId) {
      if (
        effFortifyFrom &&
        effFortifyFrom !== tid &&
        areConnectedOwned(v.territories, userId, effFortifyFrom, tid)
      ) {
        setFortifyTo(tid);
      } else if (ts.armies >= 2) {
        setFortifyFrom(tid);
      }
    }
  };

  const highlightedFrom = isReinforceActive
    ? effReinforceId
    : isAttackActive
      ? effAttackFrom
      : isFortifyActive
        ? effFortifyFrom
        : '';
  const highlightedTo = isAttackActive ? effAttackTo : isFortifyActive ? effFortifyTo : '';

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
      {/* Top Status Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.25rem 0.5rem',
          fontSize: 'var(--text-xs)',
          color: 'var(--text-secondary)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.35rem' }}>
          <strong style={{ color: 'var(--text-primary)' }}>
            {v.done
              ? `Winner: ${getDisplayName(lobby, v.winnerId)}`
              : isMyTurn
                ? `Your Turn · ${v.phase.toUpperCase()}`
                : `${getDisplayName(lobby, v.currentPlayer)} · ${v.phase.toUpperCase()}`}
          </strong>
          {!v.done && v.reinforcementsLeft > 0 && (
            <span className="badge badge-warn">+{v.reinforcementsLeft} armies</span>
          )}
          <span style={{ color: 'var(--text-muted)' }}>
            Turn {v.turnNumber} · Deck {v.deckCount}
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center' }}>
          {playerStats.map((ps) => {
            const hex = ownerColor(ps.id, v.players);
            const active = ps.id === v.currentPlayer && !v.done;
            return (
              <span
                key={ps.id}
                className="badge"
                style={{
                  fontSize: '10px',
                  padding: '0.08rem 0.34rem',
                  borderColor: active ? hex : 'var(--border-subtle)',
                  background: active ? 'var(--bg-card)' : 'var(--bg-elevated)',
                  opacity: ps.territories === 0 ? 0.45 : 1,
                }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    width: 8,
                    height: 8,
                    borderRadius: '999px',
                    background: hex,
                  }}
                />
                {getDisplayName(lobby, ps.id)}: {ps.territories}T/{ps.armies}A ({ps.cards}c)
              </span>
            );
          })}
          {neutralTerritories > 0 && (
            <span className="badge" style={{ opacity: 0.8 }}>
              <span
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 8,
                  borderRadius: '999px',
                  background: NEUTRAL_HEX,
                }}
              />
              Neutral: {neutralTerritories}T/{neutralArmies}A
            </span>
          )}
        </div>
      </div>

      {/* World Map SVG */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg viewBox="0 0 480 260" role="img" aria-label="Risk World Map">
          <rect x="0" y="0" width="480" height="260" rx="10" fill="#0d1b2a" />

          {/* Continent Cluster Halos */}
          {CONTINENTS.map((c) => {
            const box = CONTINENT_BOXES[c.id];
            return (
              <g key={c.id}>
                <rect
                  x={box.x}
                  y={box.y}
                  width={box.w}
                  height={box.h}
                  rx="10"
                  fill={c.color}
                  fillOpacity="0.08"
                  stroke={c.color}
                  strokeOpacity="0.28"
                  strokeWidth="1"
                />
                <text
                  x={c.labelX}
                  y={c.labelY}
                  textAnchor="middle"
                  fill={c.color}
                  fontSize="6.4"
                  fontWeight="700"
                  opacity="0.85"
                >
                  {c.name.toUpperCase()} +{c.bonus}
                </text>
              </g>
            );
          })}

          {/* Adjacency Borders */}
          {TERRITORY_EDGES.map(([aId, bId]) => {
            if (
              (aId === 'na_alaska' && bId === 'as_kamchatka') ||
              (aId === 'as_kamchatka' && bId === 'na_alaska')
            ) {
              const ala = TERRITORY_BY_ID['na_alaska']!;
              const kam = TERRITORY_BY_ID['as_kamchatka']!;
              return (
                <g key="wrap-alaska-kamchatka">
                  <line
                    x1={ala.x}
                    y1={ala.y}
                    x2={0}
                    y2={ala.y}
                    stroke="#475569"
                    strokeWidth="1.1"
                    strokeDasharray="3 2"
                  />
                  <line
                    x1={kam.x}
                    y1={kam.y}
                    x2={480}
                    y2={kam.y}
                    stroke="#475569"
                    strokeWidth="1.1"
                    strokeDasharray="3 2"
                  />
                </g>
              );
            }
            const a = TERRITORY_BY_ID[aId]!;
            const b = TERRITORY_BY_ID[bId]!;
            const isCrossContinent = a.continent !== b.continent;
            const isActiveEdge =
              (aId === highlightedFrom && bId === highlightedTo) ||
              (bId === highlightedFrom && aId === highlightedTo);
            return (
              <line
                key={`${aId}-${bId}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={isActiveEdge ? '#facc15' : isCrossContinent ? '#64748b' : '#334155'}
                strokeWidth={isActiveEdge ? 2.2 : 1.1}
                strokeDasharray={isCrossContinent && !isActiveEdge ? '3 2' : undefined}
              />
            );
          })}

          {/* 42 Territory Nodes */}
          {TERRITORIES.map((t) => {
            const ts = v.territories[t.id]!;
            const fill = ownerColor(ts.owner, v.players);
            const isSelected = t.id === highlightedFrom || t.id === highlightedTo;
            const isTargetable =
              (isReinforceActive && ts.owner === userId && v.reinforcementsLeft > 0) ||
              (isAttackActive &&
                ((ts.owner === userId && ts.armies >= 2) ||
                  (ts.owner !== userId && Boolean(effAttackFrom) && (ADJACENCY[effAttackFrom] ?? []).includes(t.id)))) ||
              (isFortifyActive && ts.owner === userId);
            const ringColor =
              t.id === highlightedFrom
                ? '#facc15'
                : t.id === highlightedTo
                  ? '#fb7185'
                  : isSelected
                    ? '#ffffff'
                    : '#0f172a';
            return (
              <g
                key={t.id}
                data-territory={t.id}
                data-owner={ts.owner}
                data-border={t.neighbors.some((nb) => v.territories[nb]?.owner !== userId) ? '1' : '0'}
                data-selected={isSelected ? '1' : '0'}
                style={{ cursor: isTargetable ? 'pointer' : 'default' }}
                onClick={() => handleTerritoryClick(t.id)}
              >
                <title>{`${t.name} (${ts.owner === NEUTRAL_OWNER ? 'Neutral' : ts.owner}): ${ts.armies} armies`}</title>
                <circle
                  cx={t.x}
                  cy={t.y}
                  r={isSelected ? 10.5 : 9}
                  fill={fill}
                  stroke={ringColor}
                  strokeWidth={isSelected ? 2.2 : 1.2}
                />
                <text
                  x={t.x}
                  y={t.y + 3}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="7.5"
                  fontWeight="800"
                  style={{ pointerEvents: 'none' }}
                >
                  {ts.armies}
                </text>
                <text
                  x={t.x}
                  y={t.y + 16.5}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="5.4"
                  fontWeight="600"
                  style={{ pointerEvents: 'none' }}
                >
                  {t.short}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Scrollable Control Drawer */}
      <div
        style={{
          maxHeight: '34%',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.25rem',
          flexShrink: 0,
        }}
      >
        {/* Status / Last Battle Banner */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '0.3rem',
            fontSize: 'var(--text-xs)',
            color: 'var(--accent-primary)',
          }}
        >
          <span>{formatOutcomeWithNames(lobby, v.lastAction) ?? v.lastAction}</span>
          {v.lastBattle && (
            <span style={{ color: 'var(--text-secondary)' }}>
              Dice: ATK [{v.lastBattle.attackerDice.join(',')}] vs DEF [
              {v.lastBattle.defenderDice.join(',')}] (−{v.lastBattle.attackerLosses} / −
              {v.lastBattle.defenderLosses})
            </span>
          )}
        </div>

        {/* Mandatory Capture Advance Banner */}
        {isMyTurn && v.pendingCapture && (
          <div className="banner banner-warn">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: 'var(--text-xs)',
              }}
            >
              <strong>
                Conquered {TERRITORY_BY_ID[v.pendingCapture.to]?.name}! Advance armies (
                {v.pendingCapture.minArmies}–{v.pendingCapture.maxArmies}):
              </strong>
              <input
                type="range"
                min={v.pendingCapture.minArmies}
                max={v.pendingCapture.maxArmies}
                value={effAdvanceCount}
                onChange={(e) => setAdvanceCount(Number(targetValue(e)))}
                style={{ flex: '1 1 90px', minWidth: 70 }}
              />
              <span>{effAdvanceCount}</span>
              <button
                type="button"
                className="btn-primary btn-compact"
                onClick={() => {
                  onSendMove({ type: 'advance_armies', count: effAdvanceCount } satisfies RiskMove);
                  setAdvanceCount(null);
                }}
              >
                Advance ({effAdvanceCount})
              </button>
            </div>
          </div>
        )}

        {/* Mandatory Trade Warning */}
        {mustTradeCards && !v.pendingCapture && (
          <div className="banner banner-warn" style={{ fontSize: 'var(--text-xs)' }}>
            You hold {v.myCards.length} cards (5+ limit). Trade in a 3-card set to continue!
          </div>
        )}

        {/* Reinforce Controls */}
        {isReinforceActive && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
            <select
              aria-label="Reinforce territory"
              value={effReinforceId}
              onChange={(e) => setReinforceTarget(targetValue(e))}
              style={compactSelectStyle}
            >
              {myOwned.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({v.territories[t.id]?.armies ?? 0})
                </option>
              ))}
            </select>
            <button
              type="button"
              className={`btn-compact ${reinforceStep === 1 ? 'btn-teal' : ''}`}
              onClick={() => setReinforceStep(1)}
              title="Set map click step to +1"
            >
              Click: +1
            </button>
            <button
              type="button"
              className={`btn-compact ${reinforceStep === 5 ? 'btn-teal' : ''}`}
              onClick={() => setReinforceStep(5)}
              title="Set map click step to +5"
            >
              Click: +5
            </button>
            <button
              type="button"
              className="btn-primary btn-compact"
              disabled={!effReinforceId || v.reinforcementsLeft < 1}
              onClick={() =>
                onSendMove({
                  type: 'place_army',
                  territoryId: effReinforceId,
                  count: 1,
                } satisfies RiskMove)
              }
            >
              +1
            </button>
            <button
              type="button"
              className="btn-primary btn-compact"
              disabled={!effReinforceId || v.reinforcementsLeft < 1}
              onClick={() =>
                onSendMove({
                  type: 'place_army',
                  territoryId: effReinforceId,
                  count: Math.min(5, v.reinforcementsLeft),
                } satisfies RiskMove)
              }
            >
              +{Math.min(5, v.reinforcementsLeft)}
            </button>
            <button
              type="button"
              className="btn-teal btn-compact"
              disabled={!effReinforceId || v.reinforcementsLeft < 1}
              onClick={() =>
                onSendMove({
                  type: 'place_army',
                  territoryId: effReinforceId,
                  count: v.reinforcementsLeft,
                } satisfies RiskMove)
              }
            >
              +All ({v.reinforcementsLeft})
            </button>
          </div>
        )}

        {/* Attack Controls */}
        {isAttackActive && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
            <select
              aria-label="Attack source"
              value={effAttackFrom}
              onChange={(e) => setAttackFrom(targetValue(e))}
              style={compactSelectStyle}
            >
              {attackSources.length === 0 ? (
                <option value="">No attackable territories</option>
              ) : (
                attackSources.map((t) => (
                  <option key={t.id} value={t.id}>
                    From: {t.name} ({v.territories[t.id]?.armies ?? 0})
                  </option>
                ))
              )}
            </select>
            <select
              aria-label="Attack target"
              value={effAttackTo}
              onChange={(e) => setAttackTo(targetValue(e))}
              style={compactSelectStyle}
            >
              {attackTargets.length === 0 ? (
                <option value="">No adjacent enemies</option>
              ) : (
                attackTargets.map((t) => (
                  <option key={t.id} value={t.id}>
                    To: {t.name} ({v.territories[t.id]?.armies ?? 0})
                  </option>
                ))
              )}
            </select>
            {([1, 2, 3] as const).map((d) => (
              <button
                key={d}
                type="button"
                className={`btn-compact ${effAttackDice === d ? 'btn-primary' : ''}`}
                disabled={!effAttackFrom || d > maxAttackDice}
                onClick={() => setAttackDice(d)}
              >
                {d}d
              </button>
            ))}
            <button
              type="button"
              className="btn-primary btn-compact"
              disabled={!effAttackFrom || !effAttackTo}
              onClick={() =>
                onSendMove({
                  type: 'attack',
                  from: effAttackFrom,
                  to: effAttackTo,
                  dice: effAttackDice,
                } satisfies RiskMove)
              }
            >
              Attack
            </button>
            <button
              type="button"
              className="btn-teal btn-compact"
              onClick={() => onSendMove({ type: 'end_attack' } satisfies RiskMove)}
            >
              Advance to Fortify
            </button>
          </div>
        )}

        {/* Fortify Controls */}
        {isFortifyActive && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
            <select
              aria-label="Fortify source"
              value={effFortifyFrom}
              onChange={(e) => setFortifyFrom(targetValue(e))}
              style={compactSelectStyle}
            >
              {fortifySources.length === 0 ? (
                <option value="">No source (need 2+ armies)</option>
              ) : (
                fortifySources.map((t) => (
                  <option key={t.id} value={t.id}>
                    From: {t.name} ({v.territories[t.id]?.armies ?? 0})
                  </option>
                ))
              )}
            </select>
            <select
              aria-label="Fortify target"
              value={effFortifyTo}
              onChange={(e) => setFortifyTo(targetValue(e))}
              style={compactSelectStyle}
            >
              {fortifyTargets.length === 0 ? (
                <option value="">No connected territory</option>
              ) : (
                fortifyTargets.map((t) => (
                  <option key={t.id} value={t.id}>
                    To: {t.name} ({v.territories[t.id]?.armies ?? 0})
                  </option>
                ))
              )}
            </select>
            {effFortifyFrom && effFortifyTo && (
              <>
                <input
                  aria-label="Fortify army count"
                  type="range"
                  min={1}
                  max={maxFortifyArmies}
                  value={effFortifyCount}
                  onChange={(e) => setFortifyCount(Number(targetValue(e)))}
                  style={{ flex: '1 1 70px', minWidth: 60 }}
                />
                <span style={{ fontSize: 'var(--text-xs)' }}>{effFortifyCount}</span>
                <button
                  type="button"
                  className="btn-primary btn-compact"
                  onClick={() =>
                    onSendMove({
                      type: 'fortify',
                      from: effFortifyFrom,
                      to: effFortifyTo,
                      count: effFortifyCount,
                    } satisfies RiskMove)
                  }
                >
                  Fortify ({effFortifyCount})
                </button>
              </>
            )}
            <button
              type="button"
              className="btn-teal btn-compact"
              onClick={() => onSendMove({ type: 'end_turn' } satisfies RiskMove)}
            >
              End Turn
            </button>
          </div>
        )}

        {/* Risk Cards Hand & Trade Set */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.25rem',
            alignItems: 'center',
            fontSize: 'var(--text-xs)',
          }}
        >
          <strong>My Cards ({v.myCards.length}):</strong>
          {v.myCards.length === 0 ? (
            <span style={{ color: 'var(--text-muted)' }}>None yet — conquer a territory to earn one</span>
          ) : (
            v.myCards.map((c) => {
              const sel = selectedCardIds.includes(c.id);
              const ownedMatch = Boolean(c.territoryId && v.territories[c.territoryId]?.owner === userId);
              return (
                <button
                  key={c.id}
                  type="button"
                  data-card={c.id}
                  className={`btn-compact ${sel ? 'btn-primary' : ''}`}
                  onClick={() => toggleCard(c.id)}
                  style={{
                    padding: '0.2rem 0.45rem',
                    borderColor: ownedMatch ? 'var(--accent-ok)' : undefined,
                  }}
                >
                  {c.territoryName} · {symbolShort(c.symbol)}
                  {ownedMatch ? ' [Own]' : ''}
                </button>
              );
            })
          )}
          <button
            type="button"
            className="btn-teal btn-compact"
            disabled={!canTradeNow}
            onClick={() => {
              if (!tradeIdsToUse) return;
              onSendMove({ type: 'trade_cards', cardIds: tradeIdsToUse } satisfies RiskMove);
              setSelectedCardIds([]);
            }}
          >
            Trade Set (+{v.nextSetBonus})
          </button>
        </div>
      </div>
    </div>
  );
}

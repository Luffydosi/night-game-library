import { useEffect, useMemo, useState } from 'react';
import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { formatOutcomeWithNames } from '../shared/ScorePodium';
import {
  TILE_CATALOG,
  coordKey,
  getLegalMeepleSpots,
  getLegalPlacements,
  type CarcassonneMove,
  type CarcassonneView as CarcassonneViewState,
  type EdgeIndex,
  type FeatureKind,
  type PlacedMeeple,
  type Rotation,
  type TileTypeId,
} from './rules';

const PLAYER_HEX = ['#ef4444', '#38bdf8', '#10b981', '#f59e0b', '#c084fc'];
const TILE_SIZE = 100;

const EDGE_MID: Record<EdgeIndex, [number, number]> = {
  0: [50, 0],
  1: [100, 50],
  2: [50, 100],
  3: [0, 50],
};

function rotatePoint(x: number, y: number, rot: Rotation): [number, number] {
  if (rot === 0) return [x, y];
  if (rot === 1) return [100 - y, x];
  if (rot === 2) return [100 - x, 100 - y];
  return [y, 100 - x];
}

function getFeatureAnchor(
  typeId: TileTypeId,
  kind: FeatureKind,
  featureIndex: number,
): [number, number] {
  if (kind === 'monastery') return [50, 50];

  const def = TILE_CATALOG[typeId];
  if (kind === 'city') {
    const city = def.cities[featureIndex];
    if (!city) return [50, 50];
    if (city.edges.length === 4) return [50, 50];
    if (city.edges.length === 3) return [50, 32];
    if (city.edges.length === 2) {
      const e = city.edges;
      if (e.includes(1) && e.includes(3)) return [50, 50];
      if (e.includes(0) && e.includes(3)) return [28, 28];
    }
    const edge = city.edges[0] ?? 0;
    if (edge === 0) return [50, 16];
    if (edge === 1) return [84, 50];
    if (edge === 2) return [50, 84];
    return [16, 50];
  }

  if (kind === 'road') {
    const road = def.roads[featureIndex];
    if (!road) return [50, 50];
    if (road.edges.length === 2) {
      const [a, b] = road.edges;
      if ((a === 0 && b === 2) || (a === 1 && b === 3)) return [50, 50];
      if ((a === 1 && b === 2) || (a === 2 && b === 1)) return [62, 62];
      if ((a === 2 && b === 3) || (a === 3 && b === 2)) return [38, 62];
    }
    const edge = road.edges[0] ?? 2;
    if (edge === 0) return [50, 24];
    if (edge === 1) return [76, 50];
    if (edge === 2) return [50, 78];
    return [24, 50];
  }

  // Field anchors (average of half-edge positions shifted inward)
  const field = def.fields[featureIndex];
  if (!field || field.halfEdges.length === 0) return [50, 50];
  const HALF_POS: Record<number, [number, number]> = {
    0: [30, 18],
    1: [70, 18],
    2: [82, 30],
    3: [82, 70],
    4: [70, 82],
    5: [30, 82],
    6: [18, 70],
    7: [18, 30],
  };
  let sx = 0;
  let sy = 0;
  for (const h of field.halfEdges) {
    const p = HALF_POS[h] ?? [50, 50];
    sx += p[0];
    sy += p[1];
  }
  const avgX = sx / field.halfEdges.length;
  const avgY = sy / field.halfEdges.length;
  // Nudge slightly away from exact center when monastery is present
  if (def.monastery && Math.hypot(avgX - 50, avgY - 50) < 16) {
    return [24, 24];
  }
  return [avgX, avgY];
}

function renderCityShape(edges: EdgeIndex[], pennant: boolean, key: number) {
  let d = '';
  let shieldPos: [number, number] = [50, 20];

  if (edges.length === 4) {
    d = 'M0,0 L100,0 L100,100 L0,100 Z';
    shieldPos = [50, 50];
  } else if (edges.length === 3) {
    // N, E, W connected
    d = 'M0,0 L100,0 L100,100 Q72,62 50,62 Q28,62 0,100 Z';
    shieldPos = [50, 34];
  } else if (edges.length === 2 && edges.includes(1) && edges.includes(3)) {
    // W-E bridge city
    d = 'M0,18 Q50,30 100,18 L100,82 Q50,70 0,82 Z';
    shieldPos = [50, 50];
  } else if (edges.length === 2 && edges.includes(0) && edges.includes(3)) {
    // N-W corner city
    d = 'M0,0 L100,0 Q66,42 0,100 Z';
    shieldPos = [28, 28];
  } else {
    const e = edges[0]!;
    if (e === 0) {
      d = 'M0,0 L100,0 L100,14 Q50,40 0,14 Z';
      shieldPos = [50, 16];
    } else if (e === 1) {
      d = 'M100,0 L100,100 L86,100 Q60,50 86,0 Z';
      shieldPos = [84, 50];
    } else if (e === 2) {
      d = 'M0,100 L100,100 L100,86 Q50,60 0,86 Z';
      shieldPos = [50, 84];
    } else {
      d = 'M0,0 L0,100 L14,100 Q40,50 14,0 Z';
      shieldPos = [16, 50];
    }
  }

  return (
    <g key={`c-${key}`}>
      <path d={d} fill="#b7793e" stroke="#fde68a" strokeWidth={2.5} strokeLinejoin="round" />
      {pennant && (
        <g transform={`translate(${shieldPos[0] - 8}, ${shieldPos[1] - 9})`}>
          <path
            d="M0,0 L16,0 L16,10 Q8,18 0,10 Z"
            fill="#2563eb"
            stroke="#facc15"
            strokeWidth={1.8}
          />
          <path d="M8,2 L8,14 M3,7 L13,7" stroke="#facc15" strokeWidth={1.5} />
        </g>
      )}
    </g>
  );
}

function TileArtwork({
  typeId,
  rot,
  x = 0,
  y = 0,
  isHighlighted = false,
  meeple = null,
  players,
}: {
  typeId: TileTypeId;
  rot: Rotation;
  x?: number;
  y?: number;
  isHighlighted?: boolean;
  meeple?: PlacedMeeple | null;
  players: string[];
}) {
  const def = TILE_CATALOG[typeId];
  const hasCrossroads = def.roads.length >= 3;
  const hasGateStop = typeId === 'S' || typeId === 'T';

  const roadPaths = def.roads.map((r, idx) => {
    if (r.edges.length === 2) {
      const [a, b] = r.edges as [EdgeIndex, EdgeIndex];
      const [x1, y1] = EDGE_MID[a];
      const [x2, y2] = EDGE_MID[b];
      if ((a === 0 && b === 2) || (a === 1 && b === 3)) {
        return `M${x1},${y1} L${x2},${y2}`;
      }
      return `M${x1},${y1} Q50,50 ${x2},${y2}`;
    }
    const e = r.edges[0]!;
    const [x1, y1] = EDGE_MID[e];
    const endY = hasGateStop && e === 2 ? 64 : 50;
    return `M${x1},${y1} L50,${endY}`;
  });

  let meepleCoords: [number, number] | null = null;
  let meepleColor = '#ffffff';
  let meepleLabel = '';
  if (meeple) {
    const localAnchor = getFeatureAnchor(typeId, meeple.kind, meeple.featureIndex);
    meepleCoords = rotatePoint(localAnchor[0], localAnchor[1], rot);
    const pIdx = Math.max(0, players.indexOf(meeple.player));
    meepleColor = PLAYER_HEX[pIdx % PLAYER_HEX.length]!;
    meepleLabel = meeple.player.slice(0, 1).toUpperCase();
  }

  return (
    <g transform={`translate(${x}, ${y})`}>
      <g transform={`rotate(${rot * 90}, 50, 50)`}>
        <rect
          x={0}
          y={0}
          width={100}
          height={100}
          fill="#4d8b3e"
          stroke={isHighlighted ? '#facc15' : '#264021'}
          strokeWidth={isHighlighted ? 3.5 : 1.5}
        />

        {/* Roads */}
        {roadPaths.map((d, idx) => (
          <g key={`r-${idx}`}>
            <path d={d} fill="none" stroke="#57534e" strokeWidth={14} strokeLinecap="butt" />
            <path d={d} fill="none" stroke="#f5e6c8" strokeWidth={10} strokeLinecap="butt" />
          </g>
        ))}

        {/* Cities */}
        {def.cities.map((c, idx) => renderCityShape(c.edges, c.pennant, idx))}

        {/* Crossroads hub */}
        {hasCrossroads && (
          <circle cx={50} cy={50} r={9} fill="#d6d3d1" stroke="#57534e" strokeWidth={2} />
        )}

        {/* Monastery */}
        {def.monastery && (
          <g>
            <rect
              x={34}
              y={38}
              width={32}
              height={26}
              rx={3}
              fill="#fef2f2"
              stroke="#7f1d1d"
              strokeWidth={2}
            />
            <polygon
              points="31,40 50,24 69,40"
              fill="#dc2626"
              stroke="#7f1d1d"
              strokeWidth={2}
              strokeLinejoin="round"
            />
            <path d="M50,44 L50,58 M45,49 L55,49" stroke="#7f1d1d" strokeWidth={2} />
          </g>
        )}
      </g>

      {/* Upright Meeple Marker */}
      {meeple && meepleCoords && (
        <g transform={`translate(${meepleCoords[0]}, ${meepleCoords[1]})`}>
          <circle r={12} fill="#0f172a" opacity={0.85} />
          <circle r={9.5} fill={meepleColor} stroke="#ffffff" strokeWidth={1.8} />
          <text
            y={3.5}
            textAnchor="middle"
            fill="#ffffff"
            fontSize="10.5"
            fontWeight="700"
          >
            {meepleLabel}
          </text>
        </g>
      )}
    </g>
  );
}

function formatMeepleLabel(kind: FeatureKind, featureIndex: number, sameKindCount: number): string {
  const base =
    kind === 'road'
      ? 'Road'
      : kind === 'city'
        ? 'City'
        : kind === 'monastery'
          ? 'Monastery'
          : 'Field';
  return sameKindCount > 1 ? `${base} #${featureIndex + 1}` : base;
}

export function CarcassonneView({ view, userId, lobby, onSendMove }: GameViewProps) {
  const v = view as CarcassonneViewState;
  const [selectedRot, setSelectedRot] = useState<Rotation>(0);

  const isMyTurn = v.currentPlayer === userId && !v.done;

  const allPlacements = useMemo(() => {
    if (!v.currentTile || v.phase !== 'place_tile') return [];
    return getLegalPlacements(v.board, TILE_CATALOG[v.currentTile]);
  }, [v.board, v.currentTile, v.phase]);

  const matchingSlots = useMemo(
    () => allPlacements.filter((p) => p.rot === selectedRot),
    [allPlacements, selectedRot],
  );

  // Snap to a rotation that has at least one legal slot whenever a new tile is presented
  const boardCount = Object.keys(v.board).length;
  useEffect(() => {
    if (v.phase !== 'place_tile' || !v.currentTile || allPlacements.length === 0) return;
    setSelectedRot((prev) => {
      if (allPlacements.some((p) => p.rot === prev)) return prev;
      return allPlacements[0]!.rot;
    });
  }, [v.currentTile, v.phase, boardCount, allPlacements]);

  const meepleSpots = useMemo(() => {
    if (!isMyTurn || v.phase !== 'place_meeple' || !v.lastPlaced) return [];
    return getLegalMeepleSpots(v.board, v.lastPlaced.x, v.lastPlaced.y, userId);
  }, [isMyTurn, v.phase, v.lastPlaced, v.board, userId]);

  const { vbX, vbY, vbW, vbH } = useMemo(() => {
    const tiles = Object.values(v.board);
    let minX = 0;
    let maxX = 0;
    let minY = 0;
    let maxY = 0;
    for (const t of tiles) {
      if (t.x < minX) minX = t.x;
      if (t.x > maxX) maxX = t.x;
      if (t.y < minY) minY = t.y;
      if (t.y > maxY) maxY = t.y;
    }
    for (const p of allPlacements) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const pad = 28;
    const x0 = minX * TILE_SIZE - pad;
    const y0 = minY * TILE_SIZE - pad;
    const w = (maxX - minX + 1) * TILE_SIZE + pad * 2;
    const h = (maxY - minY + 1) * TILE_SIZE + pad * 2;
    return { vbX: x0, vbY: y0, vbW: w, vbH: h };
  }, [v.board, allPlacements]);

  const handleQuickPlace = () => {
    if (!isMyTurn || v.phase !== 'place_tile' || allPlacements.length === 0) return;
    const chosen = matchingSlots[0] ?? allPlacements[0]!;
    onSendMove({
      type: 'place_tile',
      x: chosen.x,
      y: chosen.y,
      rot: chosen.rot,
    } satisfies CarcassonneMove);
  };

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
        <span>
          {v.done
            ? 'Match Complete!'
            : isMyTurn
              ? v.phase === 'place_tile'
                ? 'Your turn: Place Tile'
                : 'Your turn: Place Meeple or Skip'
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)} (${v.phase === 'place_tile' ? 'tile' : 'meeple'})`}
        </span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center' }}>
          <span className="badge">Tiles: {v.tilesRemaining}</span>
          {v.players.map((p, idx) => (
              <span
                key={p}
                className="badge"
                style={{
                  fontSize: '10px',
                  padding: '0.08rem 0.34rem',
                  background: PLAYER_HEX[idx % PLAYER_HEX.length],
                  color: '#ffffff',
                  border: p === v.currentPlayer && !v.done ? '2px solid #ffffff' : undefined,
                }}
              >
                {getDisplayName(lobby, p)}: {v.scores[p] ?? 0}pt ({v.meeplesLeft[p] ?? 0}m)
              </span>
          ))}
        </div>
      </div>

      {/* Dynamic SVG Board */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`} role="img" aria-label="Carcassonne Board">
          <rect x={vbX} y={vbY} width={vbW} height={vbH} rx={12} fill="#111927" />

          {/* Placed tiles */}
          {Object.values(v.board).map((tile) => {
            const isLast =
              v.lastPlaced !== null && v.lastPlaced.x === tile.x && v.lastPlaced.y === tile.y;
            return (
              <TileArtwork
                key={coordKey(tile.x, tile.y)}
                typeId={tile.typeId}
                rot={tile.rot}
                x={tile.x * TILE_SIZE}
                y={tile.y * TILE_SIZE}
                isHighlighted={isLast}
                meeple={tile.meeple}
                players={v.players}
              />
            );
          })}

          {/* Legal empty slots matching selected rotation */}
          {v.phase === 'place_tile' &&
            matchingSlots.map((slot) => (
              <g
                key={`slot-${slot.x},${slot.y}`}
                data-slot={`${slot.x},${slot.y}`}
                data-rot={slot.rot}
                style={{ cursor: isMyTurn ? 'pointer' : 'default' }}
                onClick={() => {
                  if (isMyTurn) {
                    onSendMove({
                      type: 'place_tile',
                      x: slot.x,
                      y: slot.y,
                      rot: slot.rot,
                    } satisfies CarcassonneMove);
                  }
                }}
              >
                <rect
                  x={slot.x * TILE_SIZE + 3}
                  y={slot.y * TILE_SIZE + 3}
                  width={TILE_SIZE - 6}
                  height={TILE_SIZE - 6}
                  rx={6}
                  fill={isMyTurn ? 'rgba(250, 204, 21, 0.16)' : 'rgba(148, 163, 184, 0.08)'}
                  stroke={isMyTurn ? '#facc15' : '#64748b'}
                  strokeWidth={2.5}
                  strokeDasharray="8 5"
                />
                <text
                  x={slot.x * TILE_SIZE + 50}
                  y={slot.y * TILE_SIZE + 54}
                  textAnchor="middle"
                  fill={isMyTurn ? '#fde047' : '#94a3b8'}
                  fontSize="16"
                  fontWeight="700"
                >
                  +
                </text>
              </g>
            ))}
        </svg>
      </div>

      {/* Scrollable controls drawer */}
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
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
          {formatOutcomeWithNames(lobby, v.lastAction) ?? v.lastAction}
        </div>

        {!v.done && v.phase === 'place_tile' && v.currentTile && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
            <svg
              width={52}
              height={52}
              viewBox="0 0 100 100"
              role="img"
              aria-label={`Current Tile ${v.currentTile}`}
              style={{ flexShrink: 0, borderRadius: '6px' }}
            >
              <TileArtwork
                typeId={v.currentTile}
                rot={selectedRot}
                players={v.players}
              />
            </svg>

            <button
              type="button"
              data-action="rotate"
              className="btn-compact"
              onClick={() => setSelectedRot((r) => ((r + 1) % 4) as Rotation)}
            >
              Rotate 90° ({selectedRot * 90}°)
            </button>

            <button
              type="button"
              data-action="place-legal"
              className="btn-primary btn-compact"
              disabled={!isMyTurn || allPlacements.length === 0}
              onClick={handleQuickPlace}
            >
              Place Legal Slot ({matchingSlots.length})
            </button>
          </div>
        )}

        {!v.done && v.phase === 'place_meeple' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.3rem' }}>
            {meepleSpots.map((spot) => {
              const sameKindCount = meepleSpots.filter((s) => s.kind === spot.kind).length;
              return (
                <button
                  key={`${spot.kind}:${spot.featureIndex}`}
                  type="button"
                  data-meeple={`${spot.kind}:${spot.featureIndex}`}
                  className="btn-primary btn-compact"
                  disabled={!isMyTurn}
                  onClick={() =>
                    onSendMove({
                      type: 'place_meeple',
                      kind: spot.kind,
                      featureIndex: spot.featureIndex,
                    } satisfies CarcassonneMove)
                  }
                >
                  {formatMeepleLabel(spot.kind, spot.featureIndex, sameKindCount)}
                </button>
              );
            })}
            <button
              type="button"
              data-meeple="skip"
              className="btn-teal btn-compact"
              disabled={!isMyTurn}
              onClick={() => onSendMove({ type: 'skip_meeple' } satisfies CarcassonneMove)}
            >
              Skip Meeple
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

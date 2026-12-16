import type { CSSProperties } from 'react';
import {
  PLAYER_BADGE_PALETTE,
  type PlayerBadge as PaletteBadge,
  type PlayerShape,
} from '@ngl/engines';

export function resolvePlayerBadge(
  avatar?: string | null,
  fallbackIndex = 0
): PaletteBadge {
  if (avatar) {
    const found = PLAYER_BADGE_PALETTE.find(
      (b) => b.token === avatar || b.shape === avatar
    );
    if (found) return found;
  }
  const idx = Math.abs(fallbackIndex) % PLAYER_BADGE_PALETTE.length;
  return PLAYER_BADGE_PALETTE[idx]!;
}

export function ShapeIcon({
  shape,
  color,
  size = 18,
}: {
  shape: PlayerShape;
  color: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      {shape === 'circle' && <circle cx="12" cy="12" r="9" fill={color} />}
      {shape === 'triangle' && (
        <polygon points="12,3 21,20 3,20" fill={color} />
      )}
      {shape === 'square' && (
        <rect x="4" y="4" width="16" height="16" rx="2.5" fill={color} />
      )}
      {shape === 'diamond' && (
        <polygon points="12,2 22,12 12,22 2,12" fill={color} />
      )}
      {shape === 'star' && (
        <polygon
          points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6"
          fill={color}
        />
      )}
    </svg>
  );
}

export interface PlayerBadgeProps {
  readonly displayName: string;
  readonly avatar?: string | null;
  readonly fallbackIndex?: number;
  readonly score?: number | string;
  readonly connected?: boolean;
  readonly ready?: boolean;
  readonly isActiveTurn?: boolean;
  readonly isHost?: boolean;
  readonly isChampion?: boolean;
  readonly compact?: boolean;
}

export function PlayerBadge({
  displayName,
  avatar,
  fallbackIndex = 0,
  score,
  connected = true,
  ready,
  isActiveTurn = false,
  isHost = false,
  isChampion = false,
  compact = false,
}: PlayerBadgeProps) {
  const badge = resolvePlayerBadge(avatar, fallbackIndex);

  const style: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: compact ? '0.35rem' : '0.45rem',
    padding: compact ? '0.25rem 0.45rem' : '0.35rem 0.65rem',
    borderRadius: 'var(--radius-pill)',
    border: isActiveTurn
      ? `2px solid ${badge.color}`
      : '1px solid var(--border-subtle)',
    background: isActiveTurn
      ? 'rgba(255, 255, 255, 0.09)'
      : 'var(--bg-elevated)',
    opacity: connected ? 1 : 0.55,
    maxWidth: '100%',
    minWidth: 0,
  };

  return (
    <span
      className="player-badge"
      style={style}
      title={`${displayName} (${badge.token})${connected ? '' : ' — disconnected'}`}
    >
      <ShapeIcon shape={badge.shape} color={badge.color} size={compact ? 15 : 18} />
      <span
        style={{
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          fontWeight: isActiveTurn ? 700 : 600,
          fontSize: compact ? 'var(--text-xs)' : 'var(--text-sm)',
        }}
      >
        {displayName}
      </span>
      {isChampion && (
        <span aria-label="5-game champion" title="5-Game Champion">
          👑
        </span>
      )}
      {isHost && (
        <span
          style={{
            fontSize: '0.7rem',
            padding: '0.05rem 0.35rem',
            borderRadius: 'var(--radius-pill)',
            background: 'rgba(224, 159, 62, 0.2)',
            color: '#ffd591',
          }}
        >
          Host
        </span>
      )}
      {typeof score !== 'undefined' && (
        <span
          style={{
            fontVariantNumeric: 'tabular-nums',
            fontWeight: 700,
            fontSize: 'var(--text-xs)',
            color: 'var(--accent-primary)',
          }}
        >
          {score}
        </span>
      )}
      {typeof ready === 'boolean' && (
        <span
          style={{
            fontSize: '0.7rem',
            color: ready ? '#9ef5c1' : 'var(--text-muted)',
          }}
        >
          {ready ? '✓ Ready' : 'Wait'}
        </span>
      )}
      {!connected && (
        <span
          style={{
            fontSize: '0.68rem',
            color: '#ffb8b0',
          }}
        >
          (reconnecting)
        </span>
      )}
    </span>
  );
}

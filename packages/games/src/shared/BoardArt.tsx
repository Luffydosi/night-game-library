import type { LobbyPublicState } from '@ngl/engines';

export const BOARD_PLAYER_HEX = ['#ef4444', '#14b8a6', '#eab308', '#3b82f6', '#a855f7'] as const;

export function getDisplayName(
  lobby: LobbyPublicState | null | undefined,
  userId: string | null | undefined
): string {
  if (!userId) return '—';
  const match = lobby?.players.find((p) => p.userId === userId);
  return match?.displayName ?? userId.slice(0, 6);
}

const PIP_LAYOUTS: Record<number, ReadonlyArray<readonly [number, number]>> = {
  1: [[24, 24]],
  2: [[14, 14], [34, 34]],
  3: [[13, 13], [24, 24], [35, 35]],
  4: [[14, 14], [34, 14], [14, 34], [34, 34]],
  5: [[13, 13], [35, 13], [24, 24], [13, 35], [35, 35]],
  6: [[14, 12], [34, 12], [14, 24], [34, 24], [14, 36], [34, 36]],
};

export function DieSvg({
  face,
  size = 44,
  dark = false,
}: {
  face: number;
  size?: number;
  dark?: boolean;
}) {
  const pips = PIP_LAYOUTS[Math.max(1, Math.min(6, Math.round(face)))] ?? PIP_LAYOUTS[1]!;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-label={`Die face ${face}`}>
      <rect
        x={2}
        y={2}
        width={44}
        height={44}
        rx={10}
        fill={dark ? '#1e293b' : '#fffbeb'}
        stroke={dark ? '#475569' : '#d6d3d1'}
        strokeWidth={2}
      />
      {pips.map(([cx, cy], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={4.2}
          fill={dark ? '#fde047' : face === 1 ? '#dc2626' : '#0f172a'}
        />
      ))}
    </svg>
  );
}

export type UiIconKind =
  | 'heart'
  | 'heart_off'
  | 'skull'
  | 'crown'
  | 'bomb'
  | 'flag'
  | 'check'
  | 'x'
  | 'star'
  | 'sparkle'
  | 'dice'
  | 'explosion';

export function UiIcon({
  name,
  size = 14,
  color,
}: {
  name: UiIconKind;
  size?: number;
  color?: string;
}) {
  const c =
    color ??
    (name === 'heart'
      ? '#ef4444'
      : name === 'heart_off'
        ? '#475569'
        : name === 'crown' || name === 'star' || name === 'sparkle'
          ? '#fbbf24'
          : name === 'bomb'
            ? '#f97316'
            : name === 'explosion'
              ? '#ef4444'
              : name === 'flag'
                ? '#38bdf8'
                : name === 'check'
                  ? '#34d399'
                  : name === 'x'
                    ? '#f87171'
                    : '#e2e8f0');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: '-0.16em', flexShrink: 0 }}
    >
      {name === 'heart' && (
        <path
          fill={c}
          d="M12 21.35 10.55 20C5.4 15.36 2 12.28 2 8.5A4.5 4.5 0 0 1 6.5 4c1.74 0 3.41.81 4.5 2.09A5.99 5.99 0 0 1 15.5 4 4.5 4.5 0 0 1 20 8.5c0 3.78-3.4 6.86-8.55 11.5L12 21.35Z"
        />
      )}
      {name === 'heart_off' && (
        <path
          fill="none"
          stroke={c}
          strokeWidth={2}
          d="M12 21.35 10.55 20C5.4 15.36 2 12.28 2 8.5A4.5 4.5 0 0 1 6.5 4c1.74 0 3.41.81 4.5 2.09A5.99 5.99 0 0 1 15.5 4 4.5 4.5 0 0 1 20 8.5c0 3.78-3.4 6.86-8.55 11.5L12 21.35Z"
        />
      )}
      {name === 'skull' && (
        <g fill={c}>
          <path d="M12 3a8 8 0 0 0-8 8c0 2.9 1.6 5.4 4 6.8V20a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.2c2.4-1.4 4-3.9 4-6.8a8 8 0 0 0-8-8Zm-3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm6 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z" />
        </g>
      )}
      {name === 'crown' && (
        <path
          fill={c}
          d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18Zm0 2a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-1H3v1Z"
        />
      )}
      {name === 'bomb' && (
        <g>
          <circle cx={10.5} cy={14} r={6.5} fill="#1e293b" stroke={c} strokeWidth={2} />
          <path d="M15 9 18 6m0 0h3m-3 0V3" stroke="#fde047" strokeWidth={2} strokeLinecap="round" />
        </g>
      )}
      {name === 'flag' && (
        <path fill={c} d="M6 3v18h2v-7h9l-2-4 2-4H8V3H6Z" />
      )}
      {name === 'check' && (
        <path fill="none" stroke={c} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
      )}
      {name === 'x' && (
        <path fill="none" stroke={c} strokeWidth={3} strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
      )}
      {name === 'star' && (
        <path fill={c} d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5Z" />
      )}
      {name === 'sparkle' && (
        <path fill={c} d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2Z" />
      )}
      {name === 'dice' && (
        <g>
          <rect x={3} y={3} width={18} height={18} rx={4} fill="#fffbeb" stroke="#0f172a" strokeWidth={1.6} />
          <circle cx={8} cy={8} r={1.8} fill="#0f172a" />
          <circle cx={16} cy={8} r={1.8} fill="#0f172a" />
          <circle cx={12} cy={12} r={1.8} fill="#dc2626" />
          <circle cx={8} cy={16} r={1.8} fill="#0f172a" />
          <circle cx={16} cy={16} r={1.8} fill="#0f172a" />
        </g>
      )}
      {name === 'explosion' && (
        <path fill={c} d="M12 2l2.4 5.2 5.6-1.8-2.4 5.2 4.4 3.4-5.4 1.6L16 21l-4-3.6L8 21l-.6-5.4L2 14l4.4-3.4L4 5.4l5.6 1.8L12 2Z" />
      )}
    </svg>
  );
}

export function SuitIcon({
  suit,
  size = 14,
}: {
  suit: 'spades' | 'hearts' | 'diamonds' | 'clubs';
  size?: number;
}) {
  const color = suit === 'hearts' || suit === 'diamonds' ? '#f43f5e' : '#e2e8f0';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: '-0.16em', flexShrink: 0 }}
    >
      {suit === 'spades' && (
        <path fill={color} d="M12 2C9 6 4 9.5 4 14a4.2 4.2 0 0 0 4.2 4.2c1.5 0 2.7-.7 3.3-1.7-.1 2.2-.8 3.9-2.3 5.5h5.6c-1.5-1.6-2.2-3.3-2.3-5.5.6 1 1.8 1.7 3.3 1.7A4.2 4.2 0 0 0 20 14c0-4.5-5-8-8-12Z" />
      )}
      {suit === 'hearts' && (
        <path fill={color} d="M12 21.35 10.55 20C5.4 15.36 2 12.28 2 8.5A4.5 4.5 0 0 1 6.5 4c1.74 0 3.41.81 4.5 2.09A5.99 5.99 0 0 1 15.5 4 4.5 4.5 0 0 1 20 8.5c0 3.78-3.4 6.86-8.55 11.5L12 21.35Z" />
      )}
      {suit === 'diamonds' && <path fill={color} d="M12 2 20 12 12 22 4 12Z" />}
      {suit === 'clubs' && (
        <path fill={color} d="M12 2.5a3.8 3.8 0 0 0-3.8 3.8c0 1.2.55 2.27 1.42 2.97a3.9 3.9 0 0 0-5.62 3.5c0 2.15 1.75 3.9 3.9 3.9 1.35 0 2.54-.69 3.24-1.73-.18 2.23-.88 4.06-2.24 5.56h6.2c-1.36-1.5-2.06-3.33-2.24-5.56.7 1.04 1.89 1.73 3.24 1.73 2.15 0 3.9-1.75 3.9-3.9a3.9 3.9 0 0 0-5.62-3.5A3.8 3.8 0 0 0 15.8 6.3 3.8 3.8 0 0 0 12 2.5Z" />
      )}
    </svg>
  );
}

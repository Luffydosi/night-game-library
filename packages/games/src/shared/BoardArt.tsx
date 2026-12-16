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

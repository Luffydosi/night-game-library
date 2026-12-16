import { useId, type CSSProperties, type ReactNode } from 'react';
import type {
  PlayerShape,
  Rank,
  SetColor,
  SetCount,
  SetShading,
  SetShape,
  Suit,
  UnoColor,
  UnoValue,
} from '@ngl/engines';

interface TapWrapperProps {
  readonly onClick?: () => void;
  readonly disabled?: boolean;
  readonly selected?: boolean;
  readonly ariaLabel: string;
  readonly style?: CSSProperties;
  readonly children: ReactNode;
}

function InteractiveWrapper({
  onClick,
  disabled,
  selected,
  ariaLabel,
  style,
  children,
}: TapWrapperProps) {
  if (!onClick) {
    return (
      <span
        role="img"
        aria-label={ariaLabel}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: selected ? 'translateY(-6px)' : undefined,
          transition: 'transform 150ms ease',
          ...style,
        }}
      >
        {children}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-pressed={selected}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 44,
        minHeight: 44,
        padding: 2,
        border: 'none',
        background: 'transparent',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        transform: selected ? 'translateY(-8px)' : undefined,
        transition: 'transform 150ms ease',
        ...style,
      }}
    >
      {children}
    </button>
  );
}

function SuitPip({
  suit,
  x,
  y,
  size,
  color,
  rotate = 0,
}: {
  readonly suit: Suit;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly color: string;
  readonly rotate?: number;
}) {
  const s = size / 24;
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${s}) translate(-12, -12)`}>
      {suit === 'spades' && (
        <path
          fill={color}
          d="M12 2C9 6 4 9.5 4 14a4.2 4.2 0 0 0 4.2 4.2c1.5 0 2.7-.7 3.3-1.7-.1 2.2-.8 3.9-2.3 5.5h5.6c-1.5-1.6-2.2-3.3-2.3-5.5.6 1 1.8 1.7 3.3 1.7A4.2 4.2 0 0 0 20 14c0-4.5-5-8-8-12Z"
        />
      )}
      {suit === 'hearts' && (
        <path
          fill={color}
          d="M12 21.35 10.55 20C5.4 15.36 2 12.28 2 8.5A4.5 4.5 0 0 1 6.5 4c1.74 0 3.41.81 4.5 2.09A5.99 5.99 0 0 1 15.5 4 4.5 4.5 0 0 1 20 8.5c0 3.78-3.4 6.86-8.55 11.5L12 21.35Z"
        />
      )}
      {suit === 'diamonds' && (
        <path fill={color} d="M12 2 20 12 12 22 4 12Z" />
      )}
      {suit === 'clubs' && (
        <path
          fill={color}
          d="M12 2.5a3.8 3.8 0 0 0-3.8 3.8c0 1.2.55 2.27 1.42 2.97a3.9 3.9 0 0 0-5.62 3.5c0 2.15 1.75 3.9 3.9 3.9 1.35 0 2.54-.69 3.24-1.73-.18 2.23-.88 4.06-2.24 5.56h6.2c-1.36-1.5-2.06-3.33-2.24-5.56.7 1.04 1.89 1.73 3.24 1.73 2.15 0 3.9-1.75 3.9-3.9a3.9 3.9 0 0 0-5.62-3.5A3.8 3.8 0 0 0 15.8 6.3 3.8 3.8 0 0 0 12 2.5Z"
        />
      )}
    </g>
  );
}

const PIP_POSITIONS: Readonly<Record<string, readonly [number, number, boolean?][]>> = {
  '2': [
    [50, 34, false],
    [50, 106, true],
  ],
  '3': [
    [50, 32, false],
    [50, 70, false],
    [50, 108, true],
  ],
  '4': [
    [35, 34, false],
    [65, 34, false],
    [35, 106, true],
    [65, 106, true],
  ],
  '5': [
    [35, 34, false],
    [65, 34, false],
    [50, 70, false],
    [35, 106, true],
    [65, 106, true],
  ],
  '6': [
    [35, 32, false],
    [65, 32, false],
    [35, 70, false],
    [65, 70, false],
    [35, 108, true],
    [65, 108, true],
  ],
  '7': [
    [35, 32, false],
    [65, 32, false],
    [50, 51, false],
    [35, 70, false],
    [65, 70, false],
    [35, 108, true],
    [65, 108, true],
  ],
  '8': [
    [35, 32, false],
    [65, 32, false],
    [50, 51, false],
    [35, 70, false],
    [65, 70, false],
    [50, 89, true],
    [35, 108, true],
    [65, 108, true],
  ],
  '9': [
    [35, 29, false],
    [65, 29, false],
    [35, 56, false],
    [65, 56, false],
    [50, 70, false],
    [35, 84, true],
    [65, 84, true],
    [35, 111, true],
    [65, 111, true],
  ],
  '10': [
    [35, 29, false],
    [65, 29, false],
    [50, 42, false],
    [35, 56, false],
    [65, 56, false],
    [35, 84, true],
    [65, 84, true],
    [50, 98, true],
    [35, 111, true],
    [65, 111, true],
  ],
};

export interface PlayingCardSvgProps {
  readonly suit?: Suit;
  readonly rank?: Rank;
  readonly faceDown?: boolean;
  readonly backColor?: 'crimson' | 'navy';
  readonly width?: number | string;
  readonly height?: number | string;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly onClick?: () => void;
  readonly ariaLabel?: string;
}

export function PlayingCardSvg({
  suit = 'spades',
  rank = 'A',
  faceDown = false,
  backColor = 'crimson',
  width = 72,
  height = 100,
  selected = false,
  disabled = false,
  onClick,
  ariaLabel,
}: PlayingCardSvgProps) {
  const uid = useId().replace(/:/g, '');
  const backFill = backColor === 'navy' ? '#1C3566' : '#A61C2B';
  const isRed = suit === 'hearts' || suit === 'diamonds';
  const ink = isRed ? '#C81E2B' : '#181A24';
  const isCourt = rank === 'J' || rank === 'Q' || rank === 'K';
  const pips = PIP_POSITIONS[rank];

  const label =
    ariaLabel ?? (faceDown ? 'Face-down playing card' : `${rank} of ${suit}`);

  return (
    <InteractiveWrapper
      onClick={onClick}
      disabled={disabled}
      selected={selected}
      ariaLabel={label}
    >
      <svg
        viewBox="0 0 100 140"
        width={width}
        height={height}
        style={{ display: 'block', flexShrink: 0 }}
      >
        <defs>
          <pattern
            id={`back-${uid}`}
            width="10"
            height="10"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 5 L5 0 L10 5 L5 10 Z"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        <rect
          x="2"
          y="2"
          width="96"
          height="136"
          rx="8"
          fill="#FFFFFF"
          stroke={selected ? '#E09F3E' : '#CBD5E1'}
          strokeWidth={selected ? 3 : 1.5}
        />

        {faceDown ? (
          <>
            <rect x="8" y="8" width="84" height="124" rx="5" fill={backFill} />
            <rect
              x="12"
              y="12"
              width="76"
              height="116"
              rx="4"
              fill={`url(#back-${uid})`}
              stroke="#FFFFFF"
              strokeOpacity="0.8"
              strokeWidth="1.2"
            />
            <circle
              cx="50"
              cy="70"
              r="18"
              fill={backFill}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <path d="M50 56 L60 70 L50 84 L40 70 Z" fill="#FFFFFF" fillOpacity="0.85" />
          </>
        ) : (
          <>
            {/* Top-left index */}
            <text
              x="13"
              y="22"
              textAnchor="middle"
              fill={ink}
              fontSize={rank === '10' ? '13' : '15'}
              fontWeight="800"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
              {rank}
            </text>
            <SuitPip suit={suit} x={13} y={32} size={11} color={ink} />

            {/* Bottom-right inverted index */}
            <g transform="rotate(180 50 70)">
              <text
                x="13"
                y="22"
                textAnchor="middle"
                fill={ink}
                fontSize={rank === '10' ? '13' : '15'}
                fontWeight="800"
                fontFamily="ui-sans-serif, system-ui, sans-serif"
              >
                {rank}
              </text>
              <SuitPip suit={suit} x={13} y={32} size={11} color={ink} />
            </g>

            {/* Center artwork */}
            {rank === 'A' && (
              <g>
                <SuitPip suit={suit} x={50} y={70} size={36} color={ink} />
              </g>
            )}

            {isCourt && (
              <g>
                <rect
                  x="24"
                  y="24"
                  width="52"
                  height="92"
                  rx="4"
                  fill="#F8FAFC"
                  stroke={ink}
                  strokeWidth="1.2"
                />
                {/* Classic court crown emblem */}
                <path
                  d="M36 58 L39 45 L45 52 L50 42 L55 52 L61 45 L64 58 Z"
                  fill="#E09F3E"
                  stroke={ink}
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                <text
                  x="50"
                  y="83"
                  textAnchor="middle"
                  fill={ink}
                  fontSize="24"
                  fontWeight="900"
                  fontFamily="ui-serif, Georgia, serif"
                >
                  {rank}
                </text>
                <SuitPip suit={suit} x={50} y={99} size={16} color={ink} />
              </g>
            )}

            {pips &&
              pips.map(([px, py, flipped], idx) => (
                <SuitPip
                  key={idx}
                  suit={suit}
                  x={px}
                  y={py}
                  size={17}
                  color={ink}
                  rotate={flipped ? 180 : 0}
                />
              ))}
          </>
        )}
      </svg>
    </InteractiveWrapper>
  );
}

const UNO_BG_COLORS: Readonly<Record<UnoColor, string>> = {
  red: '#D72600',
  yellow: '#ECD407',
  green: '#379711',
  blue: '#0956BF',
  wild: '#18181B',
};

function formatUnoLabel(value: UnoValue): string {
  switch (value) {
    case 'skip':
      return '⊘';
    case 'reverse':
      return '⇄';
    case 'draw2':
      return '+2';
    case 'wild':
      return 'W';
    case 'wild4':
      return '+4';
    default:
      return value;
  }
}

export interface UnoCardSvgProps {
  readonly color?: UnoColor;
  readonly value?: UnoValue;
  readonly chosenColor?: Exclude<UnoColor, 'wild'>;
  readonly faceDown?: boolean;
  readonly width?: number | string;
  readonly height?: number | string;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly onClick?: () => void;
  readonly ariaLabel?: string;
}

export function UnoCardSvg({
  color = 'red',
  value = '7',
  chosenColor,
  faceDown = false,
  width = 72,
  height = 104,
  selected = false,
  disabled = false,
  onClick,
  ariaLabel,
}: UnoCardSvgProps) {
  const effectiveBg =
    color === 'wild' && chosenColor ? UNO_BG_COLORS[chosenColor] : UNO_BG_COLORS[color];
  const cornerText = formatUnoLabel(value);
  const textFill = color === 'yellow' ? '#18181B' : effectiveBg;
  const label = ariaLabel ?? (faceDown ? 'Face-down Uno card' : `Uno ${color} ${value}`);

  return (
    <InteractiveWrapper
      onClick={onClick}
      disabled={disabled}
      selected={selected}
      ariaLabel={label}
    >
      <svg
        viewBox="0 0 100 144"
        width={width}
        height={height}
        style={{ display: 'block', flexShrink: 0 }}
      >
        <rect
          x="2"
          y="2"
          width="96"
          height="140"
          rx="10"
          fill="#FFFFFF"
          stroke={selected ? '#E09F3E' : '#1E293B'}
          strokeWidth={selected ? 3 : 1.5}
        />

        {faceDown ? (
          <>
            <rect x="7" y="7" width="86" height="130" rx="7" fill="#18181B" />
            <ellipse
              cx="50"
              cy="72"
              rx="34"
              ry="50"
              transform="rotate(24 50 72)"
              fill="#D72600"
            />
            <text
              x="50"
              y="79"
              textAnchor="middle"
              transform="rotate(-16 50 72)"
              fill="#ECD407"
              stroke="#18181B"
              strokeWidth="1.5"
              fontSize="24"
              fontWeight="900"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
              UNO
            </text>
          </>
        ) : (
          <>
            <rect x="7" y="7" width="86" height="130" rx="7" fill={effectiveBg} />
            <ellipse
              cx="50"
              cy="72"
              rx="34"
              ry="52"
              transform="rotate(24 50 72)"
              fill="#FFFFFF"
              fillOpacity="0.96"
            />

            {/* Corner badges */}
            <text
              x="16"
              y="26"
              textAnchor="middle"
              fill="#FFFFFF"
              stroke="#000000"
              strokeOpacity="0.35"
              strokeWidth="0.8"
              fontSize="15"
              fontWeight="900"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
              {cornerText}
            </text>
            <g transform="rotate(180 50 72)">
              <text
                x="16"
                y="26"
                textAnchor="middle"
                fill="#FFFFFF"
                stroke="#000000"
                strokeOpacity="0.35"
                strokeWidth="0.8"
                fontSize="15"
                fontWeight="900"
                fontFamily="ui-sans-serif, system-ui, sans-serif"
              >
                {cornerText}
              </text>
            </g>

            {/* Center official Uno emblem */}
            {value === 'wild' && (
              <g transform="rotate(24 50 72)">
                <path d="M50 72 L50 32 A26 40 0 0 1 76 72 Z" fill="#D72600" />
                <path d="M50 72 L76 72 A26 40 0 0 1 50 112 Z" fill="#0956BF" />
                <path d="M50 72 L50 112 A26 40 0 0 1 24 72 Z" fill="#379711" />
                <path d="M50 72 L24 72 A26 40 0 0 1 50 32 Z" fill="#ECD407" />
              </g>
            )}

            {value === 'wild4' && (
              <g>
                <rect x="28" y="60" width="16" height="24" rx="3" fill="#D72600" stroke="#FFF" strokeWidth="1" />
                <rect x="37" y="48" width="16" height="24" rx="3" fill="#0956BF" stroke="#FFF" strokeWidth="1" />
                <rect x="47" y="68" width="16" height="24" rx="3" fill="#ECD407" stroke="#FFF" strokeWidth="1" />
                <rect x="56" y="54" width="16" height="24" rx="3" fill="#379711" stroke="#FFF" strokeWidth="1" />
              </g>
            )}

            {value === 'draw2' && (
              <g>
                <rect
                  x="32"
                  y="56"
                  width="22"
                  height="32"
                  rx="3"
                  fill={effectiveBg}
                  stroke="#18181B"
                  strokeWidth="1.2"
                />
                <rect
                  x="46"
                  y="48"
                  width="22"
                  height="32"
                  rx="3"
                  fill={effectiveBg}
                  stroke="#18181B"
                  strokeWidth="1.2"
                />
              </g>
            )}

            {value === 'skip' && (
              <g>
                <circle
                  cx="50"
                  cy="72"
                  r="19"
                  fill="none"
                  stroke={textFill}
                  strokeWidth="6"
                />
                <line
                  x1="36"
                  y1="58"
                  x2="64"
                  y2="86"
                  stroke={textFill}
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </g>
            )}

            {value === 'reverse' && (
              <g fill={textFill}>
                <path d="M32 66 L58 66 L58 58 L70 70 L58 82 L58 74 L32 74 Z" transform="rotate(-25 50 72)" />
                <path d="M68 78 L42 78 L42 86 L30 74 L42 62 L42 70 L68 70 Z" transform="rotate(-25 50 72) translate(0 12)" />
              </g>
            )}

            {value !== 'wild' &&
              value !== 'wild4' &&
              value !== 'draw2' &&
              value !== 'skip' &&
              value !== 'reverse' && (
                <text
                  x="50"
                  y="85"
                  textAnchor="middle"
                  fill={textFill}
                  stroke="#18181B"
                  strokeWidth="1.4"
                  fontSize="42"
                  fontWeight="900"
                  fontFamily="ui-sans-serif, system-ui, sans-serif"
                >
                  {value}
                </text>
              )}
          </>
        )}
      </svg>
    </InteractiveWrapper>
  );
}

const SET_RGB: Readonly<Record<SetColor, string>> = {
  red: '#D92B2B',
  green: '#178A42',
  purple: '#6E2C91',
};

function SetGlyphPath(shape: SetShape): string {
  switch (shape) {
    case 'diamond':
      return 'M 0 -13 L 26 0 L 0 13 L -26 0 Z';
    case 'oval':
      return 'M -15 -11 L 15 -11 A 11 11 0 0 1 15 11 L -15 11 A 11 11 0 0 1 -15 -11 Z';
    case 'squiggle':
      return 'M -24 4 C -24 -10 -10 -14 0 -7 C 9 -1 18 -13 24 -4 C 24 10 10 14 0 7 C -9 1 -18 13 -24 4 Z';
  }
}

export interface SetCardSvgProps {
  readonly shape: SetShape;
  readonly color: SetColor;
  readonly shading: SetShading;
  readonly count: SetCount;
  readonly width?: number | string;
  readonly height?: number | string;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly onClick?: () => void;
  readonly ariaLabel?: string;
}

export function SetCardSvg({
  shape,
  color,
  shading,
  count,
  width = 76,
  height = 110,
  selected = false,
  disabled = false,
  onClick,
  ariaLabel,
}: SetCardSvgProps) {
  const uid = useId().replace(/:/g, '');
  const stroke = SET_RGB[color];
  const patternId = `set-stripe-${uid}`;
  const fill =
    shading === 'solid'
      ? stroke
      : shading === 'striped'
        ? `url(#${patternId})`
        : 'none';
  const yPositions =
    count === 1 ? [70] : count === 2 ? [48, 92] : [36, 70, 104];
  const label = ariaLabel ?? `Set card: ${count} ${shading} ${color} ${shape}`;

  return (
    <InteractiveWrapper
      onClick={onClick}
      disabled={disabled}
      selected={selected}
      ariaLabel={label}
    >
      <svg
        viewBox="0 0 100 140"
        width={width}
        height={height}
        style={{ display: 'block', flexShrink: 0 }}
      >
        <defs>
          <pattern
            id={patternId}
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="5"
              stroke={stroke}
              strokeWidth="2.2"
            />
          </pattern>
        </defs>
        <rect
          x="2"
          y="2"
          width="96"
          height="136"
          rx="9"
          fill="#FFFFFF"
          stroke={selected ? '#E09F3E' : '#CBD5E1'}
          strokeWidth={selected ? 3.5 : 1.5}
        />
        {yPositions.map((cy, idx) => (
          <path
            key={idx}
            d={SetGlyphPath(shape)}
            transform={`translate(50, ${cy})`}
            fill={fill}
            stroke={stroke}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    </InteractiveWrapper>
  );
}

const DIE_PIPS: Readonly<Record<number, readonly [number, number][]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 25],
    [72, 25],
    [28, 50],
    [72, 50],
    [28, 75],
    [72, 75],
  ],
};

export interface DiceSvgProps {
  readonly value: number;
  readonly size?: number | string;
  readonly held?: boolean;
  readonly disabled?: boolean;
  readonly onClick?: () => void;
  readonly ariaLabel?: string;
}

export function DiceSvg({
  value,
  size = 52,
  held = false,
  disabled = false,
  onClick,
  ariaLabel,
}: DiceSvgProps) {
  const clamped = Math.max(1, Math.min(6, Math.round(value)));
  const pips = DIE_PIPS[clamped] ?? DIE_PIPS[1]!;

  return (
    <InteractiveWrapper
      onClick={onClick}
      disabled={disabled}
      selected={held}
      ariaLabel={ariaLabel ?? `Die showing ${clamped}${held ? ' (held)' : ''}`}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        style={{ display: 'block', flexShrink: 0 }}
      >
        <rect
          x="4"
          y="4"
          width="92"
          height="92"
          rx="16"
          fill={held ? '#FEF3C7' : '#FFFDF7'}
          stroke={held ? '#E09F3E' : '#334155'}
          strokeWidth={held ? 5 : 3}
        />
        {pips.map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r="9"
            fill={clamped === 1 ? '#C81E2B' : '#1E293B'}
          />
        ))}
      </svg>
    </InteractiveWrapper>
  );
}

export interface ChipBadgeSvgProps {
  readonly color: string;
  readonly shape?: PlayerShape;
  readonly label?: string;
  readonly size?: number | string;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly onClick?: () => void;
  readonly ariaLabel?: string;
}

export function ChipBadgeSvg({
  color,
  shape = 'circle',
  label,
  size = 44,
  selected = false,
  disabled = false,
  onClick,
  ariaLabel,
}: ChipBadgeSvgProps) {
  return (
    <InteractiveWrapper
      onClick={onClick}
      disabled={disabled}
      selected={selected}
      ariaLabel={ariaLabel ?? (label ? `Chip ${label}` : `Player ${shape} chip`)}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        style={{ display: 'block', flexShrink: 0 }}
      >
        <circle
          cx="50"
          cy="50"
          r="45"
          fill={color}
          stroke={selected ? '#FFFFFF' : '#0F172A'}
          strokeWidth={selected ? 5 : 3}
        />
        <circle
          cx="50"
          cy="50"
          r="37"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeDasharray="10 7"
        />
        <circle cx="50" cy="50" r="28" fill="#0F172A" fillOpacity="0.22" />

        {label ? (
          <text
            x="50"
            y="57"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="22"
            fontWeight="800"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            {label}
          </text>
        ) : (
          <g fill="#FFFFFF">
            {shape === 'circle' && <circle cx="50" cy="50" r="13" />}
            {shape === 'triangle' && <path d="M50 34 L66 63 L34 63 Z" />}
            {shape === 'square' && <rect x="37" y="37" width="26" height="26" rx="3" />}
            {shape === 'diamond' && <path d="M50 32 L67 50 L50 68 L33 50 Z" />}
            {shape === 'star' && (
              <path d="M50 31 L55 43 L68 44 L58 53 L61 66 L50 59 L39 66 L42 53 L32 44 L45 43 Z" />
            )}
          </g>
        )}
      </svg>
    </InteractiveWrapper>
  );
}

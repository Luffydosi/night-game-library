import type { ReactNode } from 'react';

export interface SvgBoardProps {
  readonly viewBox: string;
  readonly ariaLabel: string;
  readonly children: ReactNode;
  readonly className?: string;
}

/**
 * Responsive SVG container using `viewBox` + `preserveAspectRatio="xMidYMid meet"`
 * so all turn/board/card games scale crisply across every phone, tablet, and laptop ratio.
 */
export function SvgBoard({
  viewBox,
  ariaLabel,
  children,
  className = '',
}: SvgBoardProps) {
  return (
    <div className={`svg-board-wrap ${className}`.trim()}>
      <svg
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={ariaLabel}
      >
        {children}
      </svg>
    </div>
  );
}

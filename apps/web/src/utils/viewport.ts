import { useEffect, useState } from 'react';

export type LayoutMode = 'phone-portrait' | 'phone-landscape' | 'tablet-desktop';

/**
 * Mirrors layout.css media queries so JS components (e.g., GameShell, ResponsiveCanvas)
 * can adapt controls cleanly across portrait, compact phone landscape (<= 500px H),
 * and tablet/laptop/desktop viewports.
 */
export function computeLayoutMode(width: number, height: number): LayoutMode {
  if (width > height && height <= 500) {
    return 'phone-landscape';
  }
  if (width >= 768 && height >= 501) {
    return 'tablet-desktop';
  }
  return 'phone-portrait';
}

export function computeVisualViewportVars(
  innerHeight: number,
  visualHeight: number,
  offsetTop = 0
): { vvhPx: number; kbOffsetPx: number } {
  const safeInner = Math.max(0, Number.isFinite(innerHeight) ? innerHeight : 0);
  const safeVisual = Math.max(0, Number.isFinite(visualHeight) ? visualHeight : safeInner);
  const safeOffset = Math.max(0, Number.isFinite(offsetTop) ? offsetTop : 0);
  const kbOffsetPx = Math.max(0, Math.round(safeInner - safeVisual - safeOffset));
  return {
    vvhPx: Math.round(safeVisual),
    kbOffsetPx,
  };
}

export function useVisualViewport(): { layoutMode: LayoutMode; width: number; height: number } {
  const [size, setSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 393,
    height: typeof window !== 'undefined' ? window.innerHeight : 852,
  }));

  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setSize({ width: w, height: h });

      const vv = window.visualViewport;
      const vars = computeVisualViewportVars(
        h,
        vv ? vv.height : h,
        vv ? vv.offsetTop : 0
      );
      document.documentElement.style.setProperty('--vvh', `${vars.vvhPx}px`);
      document.documentElement.style.setProperty('--kb-offset', `${vars.kbOffsetPx}px`);
    };

    update();
    window.addEventListener('resize', update);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);

    return () => {
      window.removeEventListener('resize', update);
      vv?.removeEventListener('resize', update);
      vv?.removeEventListener('scroll', update);
    };
  }, []);

  return {
    layoutMode: computeLayoutMode(size.width, size.height),
    width: size.width,
    height: size.height,
  };
}

/**
 * Acquire Screen Wake Lock during active matches and re-acquire when page returns visible.
 */
export function useWakeLock(active: boolean): boolean {
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    if (!active || typeof navigator === 'undefined') {
      setLocked(false);
      return;
    }

    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const acquire = async () => {
      try {
        if (!navigator.wakeLock || document.visibilityState !== 'visible') return;
        const next = await navigator.wakeLock.request('screen');
        if (cancelled) {
          await next.release().catch(() => {});
          return;
        }
        sentinel = next;
        setLocked(true);
        next.addEventListener('release', () => {
          if (!cancelled) setLocked(false);
        });
      } catch {
        if (!cancelled) setLocked(false);
      }
    };

    void acquire();

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !cancelled) {
        void acquire();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      if (sentinel) {
        void sentinel.release().catch(() => {});
        sentinel = null;
      }
      setLocked(false);
    };
  }, [active]);

  return locked;
}

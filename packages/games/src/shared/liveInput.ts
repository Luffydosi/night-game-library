import { useCallback, useEffect, useRef } from 'react';
import type { LiveInputFrame, LiveInputPayload } from '@ngl/engines';

export interface LiveRectTarget {
  getBoundingClientRect?: () => { left: number; top: number; width: number; height: number };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function readNormalizedSvgPoint(
  target: unknown,
  clientX: number,
  clientY: number
): { x: number; y: number } | null {
  const rect = (target as LiveRectTarget | null)?.getBoundingClientRect?.();
  if (!rect || rect.width <= 0 || rect.height <= 0) return null;
  return {
    x: clamp((clientX - rect.left) / rect.width, 0, 1),
    y: clamp((clientY - rect.top) / rect.height, 0, 1),
  };
}

export interface UseLiveControllerOptions {
  readonly enabled: boolean;
  readonly onLiveInput?: (frame: LiveInputFrame) => boolean;
}

/**
 * Throttles continuous live_input frames cleanly under RoomDO's 33 ms rate limit
 * while sending discrete edge transitions (fire/ability press/release) immediately.
 */
export function useLiveController({ enabled, onLiveInput }: UseLiveControllerOptions) {
  const seqRef = useRef(1);
  const currentRef = useRef<LiveInputPayload>({ dx: 0, dy: 0, fire: false, ability: false, hold: false });
  const lastSentAtRef = useRef(0);
  const callbackRef = useRef(onLiveInput);
  callbackRef.current = onLiveInput;

  const sendInput = useCallback(
    (patch: Partial<LiveInputPayload>, force = false) => {
      if (!enabled || !callbackRef.current) return false;
      const next: LiveInputPayload = {
        ...currentRef.current,
        ...patch,
      };
      currentRef.current = next;
      const now = Date.now();
      if (!force && now - lastSentAtRef.current < 40) {
        return false;
      }
      lastSentAtRef.current = now;
      return callbackRef.current({
        seq: seqRef.current++,
        clientTimeMs: now,
        input: next,
      });
    },
    [enabled]
  );

  useEffect(() => {
    const g = globalThis as unknown as {
      addEventListener?: (ev: string, fn: (e: unknown) => void) => void;
      removeEventListener?: (ev: string, fn: (e: unknown) => void) => void;
    };
    if (!enabled || !g.addEventListener || !g.removeEventListener) return;
    const keys = new Set<string>();

    const flushKeys = (force = false) => {
      let dx = 0;
      let dy = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
      sendInput(
        {
          dx,
          dy,
          fire: keys.has('Space'),
          ability: keys.has('ShiftLeft') || keys.has('ShiftRight'),
          hold: keys.has('KeyC'),
        },
        force
      );
    };

    const onKeyDown = (raw: unknown) => {
      const e = raw as {
        code?: string;
        target?: { tagName?: string } | null;
      };
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!e.code) return;
      if (
        [
          'ArrowLeft',
          'ArrowRight',
          'ArrowUp',
          'ArrowDown',
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'Space',
          'ShiftLeft',
          'ShiftRight',
          'KeyC',
        ].includes(e.code)
      ) {
        const isEdge = e.code === 'Space' || e.code.startsWith('Shift') || e.code === 'KeyC';
        keys.add(e.code);
        flushKeys(isEdge);
      }
    };

    const onKeyUp = (raw: unknown) => {
      const e = raw as { code?: string };
      if (!e.code) return;
      if (keys.delete(e.code)) {
        flushKeys(e.code === 'Space' || e.code.startsWith('Shift') || e.code === 'KeyC');
      }
    };

    g.addEventListener('keydown', onKeyDown);
    g.addEventListener('keyup', onKeyUp);
    return () => {
      g.removeEventListener?.('keydown', onKeyDown);
      g.removeEventListener?.('keyup', onKeyUp);
    };
  }, [enabled, sendInput]);

  return { sendInput };
}

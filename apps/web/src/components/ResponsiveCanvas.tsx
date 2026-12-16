import { useEffect, useRef, useState } from 'react';
import type { LiveInputPayload } from '@ngl/engines';

export interface CanvasSize {
  readonly cssWidth: number;
  readonly cssHeight: number;
  readonly dpr: number;
}

export interface ResponsiveCanvasProps {
  readonly ariaLabel: string;
  readonly aspectRatio?: number;
  readonly onDraw: (
    ctx: CanvasRenderingContext2D,
    size: CanvasSize,
    frameTimeMs: number
  ) => void;
  readonly showVirtualControls?: boolean;
  readonly onInputChange?: (input: LiveInputPayload) => void;
  readonly onPointerDownNorm?: (x: number, y: number) => void;
  readonly onPointerMoveNorm?: (x: number, y: number) => void;
  readonly onPointerUpNorm?: (x: number, y: number) => void;
}

/**
 * Dynamic DPR-aware `<canvas>` using ResizeObserver + optional dual mobile virtual
 * thumbstick / action buttons + desktop keyboard (WASD / Arrows / Space / Shift).
 */
export function ResponsiveCanvas({
  ariaLabel,
  aspectRatio,
  onDraw,
  showVirtualControls = false,
  onInputChange,
  onPointerDownNorm,
  onPointerMoveNorm,
  onPointerUpNorm,
}: ResponsiveCanvasProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<CanvasSize>({ cssWidth: 320, cssHeight: 240, dpr: 1 });
  const drawRef = useRef(onDraw);
  drawRef.current = onDraw;

  const inputCallbackRef = useRef(onInputChange);
  inputCallbackRef.current = onInputChange;

  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const liveInputRef = useRef<LiveInputPayload>({
    dx: 0,
    dy: 0,
    fire: false,
    ability: false,
  });
  const keysPressedRef = useRef<Set<string>>(new Set());

  const emitInput = (patch: Partial<LiveInputPayload>) => {
    const next: LiveInputPayload = {
      ...liveInputRef.current,
      ...patch,
    };
    liveInputRef.current = next;
    inputCallbackRef.current?.(next);
  };

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      let cssWidth = Math.max(120, Math.floor(rect.width));
      let cssHeight = Math.max(120, Math.floor(rect.height));

      if (aspectRatio && aspectRatio > 0) {
        const currentRatio = cssWidth / cssHeight;
        if (currentRatio > aspectRatio) {
          cssWidth = Math.floor(cssHeight * aspectRatio);
        } else {
          cssHeight = Math.floor(cssWidth / aspectRatio);
        }
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;
      canvas.width = Math.max(1, Math.floor(cssWidth * dpr));
      canvas.height = Math.max(1, Math.floor(cssHeight * dpr));
      sizeRef.current = { cssWidth, cssHeight, dpr };
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(stage);

    let rafId = 0;
    const loop = (ts: number) => {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const s = sizeRef.current;
        ctx.save();
        ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
        drawRef.current(ctx, s, ts);
        ctx.restore();
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [aspectRatio]);

  useEffect(() => {
    if (!showVirtualControls && !onInputChange) return;

    const recomputeKeyboard = () => {
      const keys = keysPressedRef.current;
      let dx = 0;
      let dy = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
      emitInput({
        dx,
        dy,
        fire: keys.has('Space'),
        ability: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (
        [
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'Space',
          'ShiftLeft',
          'ShiftRight',
        ].includes(e.code)
      ) {
        keysPressedRef.current.add(e.code);
        recomputeKeyboard();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (keysPressedRef.current.delete(e.code)) {
        recomputeKeyboard();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [showVirtualControls, onInputChange]);

  const toNorm = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0.5, y: 0.5 };
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
    return { x, y };
  };

  const handleStickPointer = (
    e: React.PointerEvent<HTMLDivElement>,
    release = false
  ) => {
    if (release) {
      setStickOffset({ x: 0, y: 0 });
      emitInput({ dx: 0, dy: 0 });
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.4;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR && dist > 0) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setStickOffset({ x: dx, y: dy });
    emitInput({
      dx: Number((dx / maxR).toFixed(3)),
      dy: Number((dy / maxR).toFixed(3)),
    });
  };

  return (
    <div ref={stageRef} className="canvas-stage">
      <canvas
        ref={canvasRef}
        aria-label={ariaLabel}
        onPointerDown={(e) => {
          if (!onPointerDownNorm) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const pt = toNorm(e.clientX, e.clientY);
          onPointerDownNorm(pt.x, pt.y);
        }}
        onPointerMove={(e) => {
          if (!onPointerMoveNorm) return;
          const pt = toNorm(e.clientX, e.clientY);
          onPointerMoveNorm(pt.x, pt.y);
        }}
        onPointerUp={(e) => {
          if (!onPointerUpNorm) return;
          const pt = toNorm(e.clientX, e.clientY);
          onPointerUpNorm(pt.x, pt.y);
        }}
      />

      {showVirtualControls && (
        <div className="virtual-controls-overlay">
          <div
            className="virtual-pad"
            role="application"
            aria-label="Virtual movement thumbstick"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              handleStickPointer(e);
            }}
            onPointerMove={(e) => {
              if (e.buttons > 0 || e.pressure > 0) {
                handleStickPointer(e);
              }
            }}
            onPointerUp={(e) => handleStickPointer(e, true)}
            onPointerCancel={(e) => handleStickPointer(e, true)}
          >
            <div
              className="virtual-stick-knob"
              style={{
                transform: `translate(calc(-50% + ${stickOffset.x}px), calc(-50% + ${stickOffset.y}px))`,
              }}
            />
          </div>

          <div className="virtual-action-buttons">
            <button
              type="button"
              className="btn-teal virtual-action-btn"
              onPointerDown={() => emitInput({ ability: true })}
              onPointerUp={() => emitInput({ ability: false })}
              onPointerCancel={() => emitInput({ ability: false })}
            >
              Skill
            </button>
            <button
              type="button"
              className="btn-primary virtual-action-btn"
              onPointerDown={() => emitInput({ fire: true })}
              onPointerUp={() => emitInput({ fire: false })}
              onPointerCancel={() => emitInput({ fire: false })}
            >
              Fire
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

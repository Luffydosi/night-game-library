import type { SfxKind, NglAudioBridge } from '@ngl/games/shared/sfx';

const SOUND_KEY = 'ngl.soundEnabled';
const VIBRATION_KEY = 'ngl.vibrationEnabled';

function readBoolPref(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === '0' || raw === 'false') return false;
    if (raw === '1' || raw === 'true') return true;
  } catch {
    // ignore storage restriction
  }
  return fallback;
}

let soundEnabled = readBoolPref(SOUND_KEY, true);
let vibrationEnabled = readBoolPref(VIBRATION_KEY, true);
let audioCtx: AudioContext | null = null;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  for (const fn of listeners) fn();
}

export function getAudioPrefs(): { soundEnabled: boolean; vibrationEnabled: boolean } {
  return { soundEnabled, vibrationEnabled };
}

export function subscribeAudioPrefs(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setSoundEnabled(next: boolean): void {
  soundEnabled = next;
  try {
    window.localStorage.setItem(SOUND_KEY, next ? '1' : '0');
  } catch {
    // ignore
  }
  notifyListeners();
}

export function setVibrationEnabled(next: boolean): void {
  vibrationEnabled = next;
  try {
    window.localStorage.setItem(VIBRATION_KEY, next ? '1' : '0');
  } catch {
    // ignore
  }
  notifyListeners();
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainPeak = 0.08,
  delay = 0,
  endFreq?: number
): void {
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (typeof endFreq === 'number') {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.015);
}

function noiseBurst(ctx: AudioContext, duration: number, gainPeak = 0.09): void {
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  src.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}

export function playSfx(kind: SfxKind): void {
  if (!soundEnabled) return;
  queueMicrotask(() => {
    const ctx = getAudioContext();
    if (!ctx) return;
    playSfxWithCtx(ctx, kind);
  });
}

function playSfxWithCtx(ctx: AudioContext, kind: SfxKind): void {

  switch (kind) {
    case 'tap':
      tone(ctx, 560, 0.055, 'sine', 0.055, 0, 420);
      break;
    case 'move':
      tone(ctx, 360, 0.08, 'triangle', 0.075, 0, 520);
      break;
    case 'card':
      noiseBurst(ctx, 0.045, 0.05);
      tone(ctx, 680, 0.06, 'sine', 0.045, 0.01, 480);
      break;
    case 'dice':
      tone(ctx, 300, 0.04, 'square', 0.04, 0, 440);
      tone(ctx, 390, 0.04, 'square', 0.04, 0.05, 560);
      tone(ctx, 480, 0.05, 'triangle', 0.05, 0.1, 640);
      break;
    case 'hit':
      tone(ctx, 220, 0.07, 'square', 0.07, 0, 140);
      break;
    case 'jump':
      tone(ctx, 260, 0.14, 'square', 0.065, 0, 620);
      break;
    case 'laser':
      tone(ctx, 880, 0.11, 'sawtooth', 0.05, 0, 210);
      break;
    case 'explosion':
      noiseBurst(ctx, 0.24, 0.13);
      tone(ctx, 130, 0.22, 'sawtooth', 0.09, 0, 38);
      break;
    case 'splat':
      noiseBurst(ctx, 0.08, 0.08);
      tone(ctx, 440, 0.09, 'sine', 0.06, 0, 190);
      break;
    case 'item':
      tone(ctx, 523, 0.07, 'triangle', 0.07, 0);
      tone(ctx, 659, 0.07, 'triangle', 0.07, 0.06);
      tone(ctx, 784, 0.1, 'triangle', 0.075, 0.12);
      break;
    case 'score':
      tone(ctx, 587, 0.08, 'sine', 0.07, 0);
      tone(ctx, 880, 0.14, 'sine', 0.08, 0.07);
      break;
    case 'countdown':
      tone(ctx, 440, 0.09, 'square', 0.055, 0);
      break;
    case 'win':
      tone(ctx, 523.25, 0.1, 'triangle', 0.08, 0);
      tone(ctx, 659.25, 0.1, 'triangle', 0.08, 0.09);
      tone(ctx, 783.99, 0.12, 'triangle', 0.085, 0.18);
      tone(ctx, 1046.5, 0.24, 'triangle', 0.095, 0.28);
      break;
    case 'lose':
      tone(ctx, 392, 0.13, 'sawtooth', 0.06, 0, 330);
      tone(ctx, 293.66, 0.2, 'sawtooth', 0.065, 0.13, 196);
      break;
    case 'alert':
      tone(ctx, 740, 0.09, 'square', 0.07, 0);
      tone(ctx, 554, 0.12, 'square', 0.07, 0.11);
      break;
  }
}

export function vibrate(pattern: number | number[] = 18): void {
  if (!vibrationEnabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore unsupported vibration call
    }
  }
}

export function installAudioBridge(): void {
  if (typeof window === 'undefined') return;
  const bridge: NglAudioBridge = {
    play: playSfx,
    vibrate,
    isSoundEnabled: () => soundEnabled,
    isVibrationEnabled: () => vibrationEnabled,
  };
  (globalThis as { __nglAudio?: NglAudioBridge }).__nglAudio = bridge;
  const warm = () => {
    if (soundEnabled) getAudioContext();
    window.removeEventListener('pointerdown', warm);
  };
  window.addEventListener('pointerdown', warm, { once: true, passive: true });
}

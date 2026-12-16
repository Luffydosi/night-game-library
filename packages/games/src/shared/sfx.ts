export type SfxKind =
  | 'tap'
  | 'card'
  | 'dice'
  | 'move'
  | 'hit'
  | 'score'
  | 'jump'
  | 'laser'
  | 'explosion'
  | 'splat'
  | 'item'
  | 'countdown'
  | 'win'
  | 'lose'
  | 'alert';

export interface NglAudioBridge {
  play(kind: SfxKind): void;
  vibrate(ms?: number | number[]): void;
  isSoundEnabled(): boolean;
  isVibrationEnabled(): boolean;
}

export function playGameSfx(kind: SfxKind): void {
  const g = globalThis as { __nglAudio?: NglAudioBridge };
  g.__nglAudio?.play(kind);
}

export function vibrateGame(pattern: number | number[] = 18): void {
  const g = globalThis as { __nglAudio?: NglAudioBridge };
  g.__nglAudio?.vibrate(pattern);
}

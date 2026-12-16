import { describe, expect, it } from 'vitest';
import { computeLayoutMode, computeVisualViewportVars } from './viewport';

describe('responsive viewport & layout helpers', () => {
  it('classifies all 21 device matrix viewports accurately', () => {
    const portraitPhones: [number, number][] = [
      [320, 568],
      [360, 640],
      [375, 667],
      [360, 780],
      [393, 852],
      [412, 915],
      [430, 932],
    ];
    for (const [w, h] of portraitPhones) {
      expect(computeLayoutMode(w, h)).toBe('phone-portrait');
    }

    const landscapePhones: [number, number][] = [
      [568, 320],
      [640, 360],
      [667, 375],
      [780, 360],
      [852, 393],
      [915, 412],
      [932, 430],
    ];
    for (const [w, h] of landscapePhones) {
      expect(computeLayoutMode(w, h)).toBe('phone-landscape');
    }

    const tabletsAndDesktops: [number, number][] = [
      [768, 1024],
      [1024, 768],
      [1366, 768],
      [1470, 956],
      [1512, 982],
      [1920, 1080],
      [2560, 1440],
    ];
    for (const [w, h] of tabletsAndDesktops) {
      expect(computeLayoutMode(w, h)).toBe('tablet-desktop');
    }
  });

  it('computes mobile keyboard offset from visualViewport', () => {
    expect(computeVisualViewportVars(852, 852, 0)).toEqual({
      vvhPx: 852,
      kbOffsetPx: 0,
    });
    expect(computeVisualViewportVars(852, 540, 0)).toEqual({
      vvhPx: 540,
      kbOffsetPx: 312,
    });
    expect(computeVisualViewportVars(852, 900, 0)).toEqual({
      vvhPx: 900,
      kbOffsetPx: 0,
    });
  });
});

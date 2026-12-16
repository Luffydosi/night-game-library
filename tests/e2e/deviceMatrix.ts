import { expect, type Page } from '@playwright/test';

export interface DeviceViewport {
  readonly id: string;
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly orientation: 'portrait' | 'landscape';
  readonly isPhoneLandscape: boolean;
}

/**
 * Exact 21-viewport device matrix from SPEC.md §5 & AGENTS.md:
 * - Compact/old phones (320x568, 360x640, 375x667) portrait & landscape
 * - Mid/modern phones (360x780, 393x852, 412x915, 430x932) portrait & landscape
 * - Tablets (768x1024, 1024x768)
 * - Laptops/desktops (1366x768, 1470x956, 1512x982, 1920x1080, 2560x1440)
 */
export const DEVICE_MATRIX: readonly DeviceViewport[] = [
  { id: 'se1-portrait', label: '320x568 (iPhone SE1 portrait)', width: 320, height: 568, orientation: 'portrait', isPhoneLandscape: false },
  { id: 'se1-landscape', label: '568x320 (iPhone SE1 landscape)', width: 568, height: 320, orientation: 'landscape', isPhoneLandscape: true },
  { id: 'android-compact-portrait', label: '360x640 (Android compact portrait)', width: 360, height: 640, orientation: 'portrait', isPhoneLandscape: false },
  { id: 'android-compact-landscape', label: '640x360 (Android compact landscape)', width: 640, height: 360, orientation: 'landscape', isPhoneLandscape: true },
  { id: 'se2-portrait', label: '375x667 (iPhone SE2/3 portrait)', width: 375, height: 667, orientation: 'portrait', isPhoneLandscape: false },
  { id: 'se2-landscape', label: '667x375 (iPhone SE2/3 landscape)', width: 667, height: 375, orientation: 'landscape', isPhoneLandscape: true },
  { id: 'galaxy-f41-portrait', label: '360x780 (Galaxy F41/M31/A16 portrait)', width: 360, height: 780, orientation: 'portrait', isPhoneLandscape: false },
  { id: 'galaxy-f41-landscape', label: '780x360 (Galaxy F41/M31/A16 landscape)', width: 780, height: 360, orientation: 'landscape', isPhoneLandscape: true },
  { id: 'iphone15-portrait', label: '393x852 (iPhone 15 portrait)', width: 393, height: 852, orientation: 'portrait', isPhoneLandscape: false },
  { id: 'iphone15-landscape', label: '852x393 (iPhone 15 landscape)', width: 852, height: 393, orientation: 'landscape', isPhoneLandscape: true },
  { id: 'pixel-portrait', label: '412x915 (Android mid portrait)', width: 412, height: 915, orientation: 'portrait', isPhoneLandscape: false },
  { id: 'pixel-landscape', label: '915x412 (Android mid landscape)', width: 915, height: 412, orientation: 'landscape', isPhoneLandscape: true },
  { id: 'iphone15pm-portrait', label: '430x932 (iPhone 15 Pro Max portrait)', width: 430, height: 932, orientation: 'portrait', isPhoneLandscape: false },
  { id: 'iphone15pm-landscape', label: '932x430 (iPhone 15 Pro Max landscape)', width: 932, height: 430, orientation: 'landscape', isPhoneLandscape: true },
  { id: 'tablet-portrait', label: '768x1024 (Tablet 4:3 portrait)', width: 768, height: 1024, orientation: 'portrait', isPhoneLandscape: false },
  { id: 'tablet-landscape', label: '1024x768 (Tablet 4:3 landscape)', width: 1024, height: 768, orientation: 'landscape', isPhoneLandscape: false },
  { id: 'laptop-1366', label: '1366x768 (Laptop 16:9)', width: 1366, height: 768, orientation: 'landscape', isPhoneLandscape: false },
  { id: 'macbook-air', label: '1470x956 (MacBook Air 13)', width: 1470, height: 956, orientation: 'landscape', isPhoneLandscape: false },
  { id: 'macbook-pro-14', label: '1512x982 (MacBook Pro 14)', width: 1512, height: 982, orientation: 'landscape', isPhoneLandscape: false },
  { id: 'desktop-1080p', label: '1920x1080 (Desktop 1080p)', width: 1920, height: 1080, orientation: 'landscape', isPhoneLandscape: false },
  { id: 'desktop-1440p', label: '2560x1440 (Desktop 1440p)', width: 2560, height: 1440, orientation: 'landscape', isPhoneLandscape: false },
];

export type AuditScreenKind = 'auth' | 'lobby' | 'game-shell';

interface LayoutAuditResult {
  scrollWidth: number;
  innerWidth: number;
  bodyScrollWidth: number;
  clippedContainers: string[];
  undersizedTargets: string[];
  gameShellCheck?: {
    hasShell: boolean;
    boardRect: { left: number; top: number; right: number; bottom: number; width: number; height: number } | null;
    svgRect: { left: number; top: number; right: number; bottom: number; width: number; height: number } | null;
    railDisplay: string | null;
    railRect: { left: number; right: number; width: number; height: number } | null;
    chatbarDisplay: string | null;
    chatbarRect: { left: number; right: number; width: number; height: number } | null;
    desktopChatDisplay: string | null;
  };
}

export async function auditViewportLayout(
  page: Page,
  vp: DeviceViewport,
  screen: AuditScreenKind
): Promise<void> {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      })
  );

  const audit = await page.evaluate((screenKind: AuditScreenKind): LayoutAuditResult => {
    const innerWidth = window.innerWidth;
    const innerHeight = window.innerHeight;
    const scrollWidth = document.documentElement.scrollWidth;
    const bodyScrollWidth = document.body.scrollWidth;

    const isVisible = (el: Element): boolean => {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };

    const clippedContainers: string[] = [];
    const containerSelectors = ['.card', '.gs-board', '.gs-topbar', '.gs-actions', '.svg-board-wrap svg'];
    for (const sel of containerSelectors) {
      for (const el of document.querySelectorAll(sel)) {
        if (!isVisible(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.left < -1.5 || r.right > innerWidth + 1.5) {
          clippedContainers.push(
            `${sel} (left=${Math.round(r.left)}, right=${Math.round(r.right)}, vw=${innerWidth})`
          );
        }
        if (screenKind === 'game-shell' && (sel === '.gs-board' || sel === '.svg-board-wrap svg')) {
          if (r.top < -1.5 || r.bottom > innerHeight + 1.5) {
            clippedContainers.push(
              `${sel} vertical clip (top=${Math.round(r.top)}, bottom=${Math.round(r.bottom)}, vh=${innerHeight})`
            );
          }
        }
      }
    }

    const undersizedTargets: string[] = [];
    const interactiveEls = document.querySelectorAll('button, [role="button"], a.btn, select');
    for (const el of interactiveEls) {
      if (!isVisible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 43.5 || r.height < 43.5) {
        const label = (el.getAttribute('aria-label') || el.textContent || el.tagName)
          .trim()
          .slice(0, 32);
        undersizedTargets.push(`${label} (${Math.round(r.width)}x${Math.round(r.height)})`);
      }
    }

    let gameShellCheck: LayoutAuditResult['gameShellCheck'];
    if (screenKind === 'game-shell') {
      const shell = document.querySelector('[data-testid="game-shell"]');
      const board = document.querySelector('.gs-board');
      const svg = document.querySelector('.svg-board-wrap svg');
      const rail = document.querySelector('.gs-landscape-rail');
      const chatbar = document.querySelector('.gs-chatbar');
      const desktopChat = document.querySelector('.gs-desktop-chat');

      const toRect = (el: Element | null) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
          left: r.left,
          top: r.top,
          right: r.right,
          bottom: r.bottom,
          width: r.width,
          height: r.height,
        };
      };

      gameShellCheck = {
        hasShell: Boolean(shell),
        boardRect: toRect(board),
        svgRect: toRect(svg),
        railDisplay: rail ? window.getComputedStyle(rail).display : null,
        railRect: rail ? toRect(rail) : null,
        chatbarDisplay: chatbar ? window.getComputedStyle(chatbar).display : null,
        chatbarRect: chatbar ? toRect(chatbar) : null,
        desktopChatDisplay: desktopChat ? window.getComputedStyle(desktopChat).display : null,
      };
    }

    return {
      scrollWidth,
      innerWidth,
      bodyScrollWidth,
      clippedContainers,
      undersizedTargets,
      gameShellCheck,
    };
  }, screen);

  expect(
    audit.scrollWidth,
    `[${vp.label} | ${screen}] documentElement.scrollWidth (${audit.scrollWidth}) > innerWidth (${audit.innerWidth})`
  ).toBeLessThanOrEqual(audit.innerWidth);
  expect(
    audit.bodyScrollWidth,
    `[${vp.label} | ${screen}] body.scrollWidth (${audit.bodyScrollWidth}) > innerWidth (${audit.innerWidth})`
  ).toBeLessThanOrEqual(audit.innerWidth);
  expect(
    audit.clippedContainers,
    `[${vp.label} | ${screen}] Clipped containers: ${audit.clippedContainers.join('; ')}`
  ).toEqual([]);
  expect(
    audit.undersizedTargets,
    `[${vp.label} | ${screen}] Touch targets < 44px: ${audit.undersizedTargets.join('; ')}`
  ).toEqual([]);

  if (screen === 'game-shell' && audit.gameShellCheck) {
    const gs = audit.gameShellCheck;
    expect(gs.hasShell, `[${vp.label}] GameShell missing`).toBe(true);
    expect(gs.boardRect, `[${vp.label}] .gs-board missing`).not.toBeNull();
    expect(gs.boardRect!.width, `[${vp.label}] board width too narrow`).toBeGreaterThan(120);
    expect(gs.boardRect!.height, `[${vp.label}] board height too small`).toBeGreaterThan(100);

    if (gs.svgRect) {
      expect(gs.svgRect.right, `[${vp.label}] SVG clipped right of board`).toBeLessThanOrEqual(
        gs.boardRect!.right + 1.5
      );
      expect(gs.svgRect.bottom, `[${vp.label}] SVG clipped bottom of board`).toBeLessThanOrEqual(
        gs.boardRect!.bottom + 1.5
      );
    }

    if (vp.isPhoneLandscape) {
      expect(
        gs.railDisplay,
        `[${vp.label}] Phone landscape compact rail must be flex, got ${gs.railDisplay}`
      ).toBe('flex');
      expect(
        gs.desktopChatDisplay,
        `[${vp.label}] Desktop chat sidebar must be hidden in phone landscape`
      ).toBe('none');
      expect(
        gs.chatbarDisplay,
        `[${vp.label}] Compact chatbar toggle must be visible in phone landscape`
      ).not.toBe('none');
      expect(
        gs.railRect!.right,
        `[${vp.label}] Left rail must sit to the left of board`
      ).toBeLessThanOrEqual(gs.boardRect!.left + 2);
      expect(
        gs.chatbarRect!.left,
        `[${vp.label}] Right chat toggle must sit to the right of board`
      ).toBeGreaterThanOrEqual(gs.boardRect!.right - 2);
      expect(
        gs.boardRect!.height,
        `[${vp.label}] Board height (${gs.boardRect!.height}) must maximize phone-landscape height (>= 75% of ${vp.height})`
      ).toBeGreaterThanOrEqual(vp.height * 0.75);
    } else if (vp.width >= 768 && vp.height >= 501) {
      expect(
        gs.desktopChatDisplay,
        `[${vp.label}] Desktop chat sidebar should be visible on tablet/desktop`
      ).not.toBe('none');
      expect(
        gs.chatbarDisplay,
        `[${vp.label}] Mobile chat toggle should be hidden on tablet/desktop`
      ).toBe('none');
    }
  }
}

export async function auditDeviceMatrix(
  page: Page,
  screen: AuditScreenKind
): Promise<void> {
  const original = page.viewportSize() ?? { width: 1280, height: 800 };
  try {
    for (const vp of DEVICE_MATRIX) {
      await auditViewportLayout(page, vp, screen);
    }
  } finally {
    await page.setViewportSize(original);
  }
}

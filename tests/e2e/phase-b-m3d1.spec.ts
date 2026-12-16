import { expect, test } from '@playwright/test';
import { auditDeviceMatrix } from './deviceMatrix';
import {
  BASE_URL,
  launchGameFromLobby,
  returnToLobby,
  safeClick,
  setupPlayers,
} from './helpers';

test.describe('Phase (b) Batch M3-D1 card games E2E, secrecy, reconnect & 21-viewport matrix', () => {
  test('plays Memory Match, War, Crazy Eights, Cheat, and Kings Cup across 3 sessions', async ({
    browser,
  }) => {
    test.setTimeout(240000);
    const sessions = await setupPlayers(browser, 3);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Memory Match (Easy = 16 cards) + 21-viewport matrix + Disconnect & Reconnect
      await launchGameFromLobby(pages, /Memory Match/i);
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      // Disconnect s1 mid-turn and reconnect seamlessly
      await s1.page.close();
      s1.page = await s1.context.newPage();
      pages[0] = s1.page;
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByTestId('prompt-stage')).toBeVisible({ timeout: 10000 });

      // Memorize seen cards by rank+color pairKey so Memory Match finishes deterministically fast
      const pairMap = new Map<string, number[]>();
      const flippedKnown = new Set<number>();
      let openFlipKey: string | null = null;
      for (let step = 0; step < 90; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        if (await safeClick(s1.page, '[data-testid="mm-next"]')) {
          openFlipKey = null;
          await s1.page.waitForTimeout(25);
          continue;
        }
        for (const p of pages) {
          const availSlots = await p.locator('[data-testid^="mm-slot-"]').evaluateAll((els) =>
            els
              .map((el) => {
                const idx = Number(el.getAttribute('data-testid')?.replace('mm-slot-', '') ?? -1);
                const btn = el.querySelector('button');
                return btn && !btn.disabled ? idx : -1;
              })
              .filter((idx) => idx >= 0)
          );
          if (availSlots.length === 0) continue;

          let pickIdx: number | undefined;
          // If 1 card is already flipped this turn, complete its known pair if memorized!
          if (openFlipKey) {
            const partner = (pairMap.get(openFlipKey) ?? []).find((idx) => availSlots.includes(idx));
            if (partner !== undefined) pickIdx = partner;
          }
          // Otherwise, start flipping any pair where both cards are already known!
          if (pickIdx === undefined) {
            for (const slots of pairMap.values()) {
              const availPair = slots.filter((idx) => availSlots.includes(idx));
              if (availPair.length >= 2) {
                pickIdx = availPair[0]!;
                break;
              }
            }
          }
          if (pickIdx === undefined) {
            pickIdx = availSlots.find((idx) => !flippedKnown.has(idx)) ?? availSlots[0]!;
          }

          await safeClick(p, `[data-testid="mm-slot-${pickIdx}"] button`);
          await p.waitForTimeout(30);
          flippedKnown.add(pickIdx);
          const lbl = await p
            .locator(`[data-testid="mm-slot-${pickIdx}"] [aria-label]`)
            .first()
            .getAttribute('aria-label')
            .catch(() => null);
          if (lbl && !lbl.startsWith('Memory card')) {
            const pairKey = `${lbl.split(' of ')[0]}-${
              lbl.includes('hearts') || lbl.includes('diamonds') ? 'red' : 'black'
            }`;
            const cur = pairMap.get(pairKey) ?? [];
            if (!cur.includes(pickIdx)) {
              cur.push(pickIdx);
              pairMap.set(pairKey, cur);
            }
            openFlipKey = openFlipKey === null ? pairKey : null;
          } else {
            openFlipKey = null;
          }
          break;
        }
      }
      await returnToLobby(pages);

      // 2. Crazy Eights (3 players) + 21-viewport audit
      await launchGameFromLobby(pages, /Crazy Eights/i);
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      for (let step = 0; step < 260; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const p of pages) {
          await safeClick(p, '[data-testid="c8-suit-hearts"]');
          if (!(await safeClick(p, '[data-testid^="c8-play-"] button'))) {
            if (!(await safeClick(p, '[data-testid="c8-draw"]'))) {
              await safeClick(p, '[data-testid="c8-pass"]');
            }
          }
        }
        await s1.page.waitForTimeout(20);
      }
      await returnToLobby(pages);

      // 3. Cheat (3 players, verify total 52 private cards across 3 hands + challenge + 21-viewport audit)
      await launchGameFromLobby(pages, /^Cheat\s/i);
      const handTotals = await Promise.all(pages.map((p) => p.locator('[data-testid^="cheat-card-"]').count()));
      expect(handTotals.reduce((a, b) => a + b, 0)).toBe(52);

      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      let challengedOnce = false;
      for (let step = 0; step < 160; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const p of pages) {
          if (await safeClick(p, '[data-testid^="cheat-card-"] button')) {
            await safeClick(p, '[data-testid="cheat-play"]');
          }
          if (!challengedOnce && (await safeClick(p, '[data-testid="cheat-call"]'))) {
            challengedOnce = true;
          } else {
            await safeClick(p, '[data-testid="cheat-accept"]');
          }
        }
        await s1.page.waitForTimeout(20);
      }
      await returnToLobby(pages);

      // 4. King's Cup (3 players) + 21-viewport audit
      await launchGameFromLobby(pages, /King's Cup/i);
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      for (let step = 0; step < 120; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const p of pages) {
          await safeClick(p, '[data-testid="kc-draw"]');
          await safeClick(p, '[data-testid="kc-complete"]');
        }
        await s1.page.waitForTimeout(20);
      }
      await returnToLobby(pages);

      // 5. War (2 active + 1 spectator via Winner Stays!) + 21-viewport audit
      await launchGameFromLobby(pages, /^War\s/i);
      const activeFlipperCount = await Promise.all(
        pages.map(async (p) => ((await p.locator('[data-testid="war-flip"]').count()) > 0 ? 1 : 0))
      );
      expect(activeFlipperCount.reduce((a, b) => a + b, 0)).toBe(2);

      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      for (let step = 0; step < 260; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        await Promise.all(pages.map((p) => safeClick(p, '[data-testid="war-flip"]')));
        await s1.page.waitForTimeout(15);
      }
      await returnToLobby(pages);
    } finally {
      for (const s of sessions) {
        await s.context.close().catch(() => {});
      }
    }
  });
});

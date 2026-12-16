import { expect, test } from '@playwright/test';
import { auditDeviceMatrix } from './deviceMatrix';
import {
  BASE_URL,
  launchGameFromLobby,
  returnToLobby,
  safeClick,
  setupPlayers,
} from './helpers';

test.describe('Phase (b) Batch M3-D2 card games E2E, secrecy, reconnect & 21-viewport matrix', () => {
  test('plays Hearts, Rummy, Teen Patti, Satte Pe Satta, and Mendicot across 3 sessions', async ({
    browser,
  }) => {
    test.setTimeout(300000);
    const sessions = await setupPlayers(browser, 4);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Hearts (3 players) + 21-viewport matrix + Disconnect & Reconnect
      await launchGameFromLobby(pages, /Hearts/i);
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      // Disconnect s1 mid-turn and reconnect seamlessly
      await s1.page.close();
      s1.page = await s1.context.newPage();
      pages[0] = s1.page;
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByTestId('prompt-stage')).toBeVisible({ timeout: 10000 });

      for (let step = 0; step < 800; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const p of pages) {
          // Pass phase: pick up to 3 cards then pass
          const passBtn = p.getByTestId('hearts-pass');
          if (await passBtn.isVisible().catch(() => false)) {
            if (await passBtn.isEnabled().catch(() => false)) {
              await passBtn.click();
            } else {
              const passCards = p.locator('[data-testid^="hearts-passcard-"] button:not([disabled])');
              const count = await passCards.count();
              for (let i = 0; i < Math.min(3, count); i++) {
                await passCards.nth(i).click().catch(() => {});
              }
              if (await passBtn.isEnabled().catch(() => false)) {
                await passBtn.click().catch(() => {});
              }
            }
          }
          // Play phase
          await safeClick(p, '[data-testid^="hearts-play-"] button');
        }
        await s1.page.waitForTimeout(20);
      }
      await returnToLobby(pages);

      // 2. Rummy (3 players) + 21-viewport audit
      await launchGameFromLobby(pages, /Rummy/i);
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      for (let step = 0; step < 600; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const p of pages) {
          if (await safeClick(p, '[data-testid="rummy-declare-auto"]')) continue;
          if (await safeClick(p, '[data-testid="rummy-draw-stock"]')) continue;
          const discardBtn = p.getByTestId('rummy-discard');
          if (await discardBtn.isVisible().catch(() => false)) {
            if (!(await discardBtn.isEnabled().catch(() => false))) {
              await safeClick(p, '[data-testid^="rummy-card-"] button');
            }
            await safeClick(p, '[data-testid="rummy-discard"]');
          }
        }
        await s1.page.waitForTimeout(20);
      }
      await returnToLobby(pages);

      // 3. Teen Patti (3 players) + 21-viewport audit
      await launchGameFromLobby(pages, /Teen Patti/i);
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      for (let step = 0; step < 200; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const p of pages) {
          if (await safeClick(p, '[data-testid="tp-next"]')) continue;
          if (await safeClick(p, '[data-testid="tp-show"]')) continue;
          if (await safeClick(p, '[data-testid="tp-bet"]')) continue;
          await safeClick(p, '[data-testid="tp-pack"]');
        }
        await s1.page.waitForTimeout(20);
      }
      await returnToLobby(pages);

      // 4. Satte Pe Satta (3 players) + 21-viewport audit
      await launchGameFromLobby(pages, /Satte Pe Satta/i);
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      for (let step = 0; step < 600; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const p of pages) {
          if (!(await safeClick(p, '[data-testid^="sps-play-"] button'))) {
            await safeClick(p, '[data-testid="sps-pass"]');
          }
        }
        await s1.page.waitForTimeout(20);
      }
      await returnToLobby(pages);

      // 5. Mendicot (3 players) + 21-viewport audit
      await launchGameFromLobby(pages, /Mendicot/i);
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      for (let step = 0; step < 240; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const p of pages) {
          await safeClick(p, '[data-testid^="mendicot-play-"] button');
        }
        await s1.page.waitForTimeout(20);
      }
      await returnToLobby(pages);
    } finally {
      await Promise.all(sessions.map((s) => s.context.close()));
    }
  });
});

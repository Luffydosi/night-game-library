import { expect, test } from '@playwright/test';
import { auditDeviceMatrix } from './deviceMatrix';
import {
  BASE_URL,
  launchGameFromLobby,
  returnToLobby,
  safeClick,
  setupPlayers,
} from './helpers';

test.describe('Phase (b) Batch M3-C 5-player E2E, Winner Stays, Secrecy & Reconnect', () => {
  test('plays Mafia (5p), Raja Chor Sipahi (5p), Split or Steal & Hand Cricket (winner-stays) with 21-viewport audit and reconnect', async ({
    browser,
  }) => {
    test.setTimeout(180000);
    const sessions = await setupPlayers(browser, 5);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Mafia (5 players strictly) + role secrecy + disconnect/reconnect + 21-viewport audit
      await launchGameFromLobby(pages, /Mafia/i);
      const mafiaRoleHolders = await Promise.all(
        pages.map(async (p) => ((await p.getByText(/Role: MAFIA/i).count()) > 0 ? 1 : 0))
      );
      expect(mafiaRoleHolders.reduce((a, b) => a + b, 0)).toBe(1);

      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      // Disconnect s1 mid-Night and reconnect
      await s1.page.close();
      s1.page = await s1.context.newPage();
      pages[0] = s1.page;
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByTestId('prompt-stage')).toBeVisible({ timeout: 10000 });

      for (let step = 0; step < 30; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const p of pages) {
          await safeClick(p, '[data-testid^="mafia-night-"]');
          await safeClick(p, '[data-testid^="mafia-vote-"]:not([data-testid="mafia-vote-skip"])');
        }
        await s1.page.waitForTimeout(50);
      }
      await returnToLobby(pages);

      // 2. Raja, Chor, Sipahi (5 players: Raja, Mantri, Rani, Sipahi, Chor) + 21-viewport audit
      await launchGameFromLobby(pages, /Raja, Chor, Sipahi/i);
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      for (let step = 0; step < 25; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const p of pages) {
          await safeClick(p, '[data-testid^="rcs-suspect-"]');
        }
        await safeClick(s1.page, '[data-testid="rcs-next"]');
        await s1.page.waitForTimeout(45);
      }
      await returnToLobby(pages);

      // 3. Split or Steal (2 active players + 3 spectators via Winner Stays!) + secret choice verification
      await launchGameFromLobby(pages, /Split or Steal/i);
      const activeChooserCount = await Promise.all(
        pages.map(async (p) => ((await p.locator('[data-testid="sos-split"]').count()) > 0 ? 1 : 0))
      );
      expect(activeChooserCount.reduce((a, b) => a + b, 0)).toBe(2);

      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      for (let step = 0; step < 20; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const [idx, p] of pages.entries()) {
          await safeClick(p, idx % 2 === 0 ? '[data-testid="sos-split"]' : '[data-testid="sos-steal"]');
        }
        await safeClick(s1.page, '[data-testid="sos-next"]');
        await s1.page.waitForTimeout(45);
      }
      await returnToLobby(pages);

      // 4. Hand Cricket (2 active players + 3 spectators via Winner Stays!)
      await launchGameFromLobby(pages, /Hand Cricket/i);
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      for (let step = 0; step < 35; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const [idx, p] of pages.entries()) {
          await safeClick(p, '[data-testid="hc-toss-3"]');
          await safeClick(p, '[data-testid="hc-role-bat"]');
          const fingerBtn = step < 2 ? String(((idx + 1) % 6) + 1) : '5';
          await safeClick(p, `[data-testid="hc-finger-${fingerBtn}"]`);
          await safeClick(p, '[data-testid="hc-start-chase"]');
        }
        await s1.page.waitForTimeout(40);
      }
      await returnToLobby(pages);
    } finally {
      for (const s of sessions) {
        await s.context.close().catch(() => {});
      }
    }
  });
});

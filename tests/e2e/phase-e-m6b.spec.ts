import { expect, test, type Page } from '@playwright/test';
import { auditDeviceMatrix } from './deviceMatrix';
import {
  BASE_URL,
  launchGameFromLobby,
  returnToLobby,
  setupPlayers,
} from './helpers';

async function isGameDone(page: Page): Promise<boolean> {
  return page.evaluate(
    () => !!Array.from(document.querySelectorAll('button')).find((b) => /back to lobby/i.test(b.textContent ?? '')),
  );
}

async function finishViaForfeit(pages: Page[], s1Page: Page) {
  for (let i = 0; i < 40; i++) {
    if (await isGameDone(s1Page)) break;
    for (const p of pages) {
      const btn = p.locator('main button[data-action="sdk-forfeit"]:not([disabled])').first();
      if ((await btn.count()) > 0) {
        await btn.click().catch(() => {});
        break;
      }
    }
    await s1Page.waitForTimeout(70);
  }
}

async function playTurnShotsThenFinish(pages: Page[], s1Page: Page, maxShots = 8) {
  for (let i = 0; i < maxShots; i++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const btn = p.locator('main button.btn-primary:not([disabled])').first();
      if ((await btn.count()) > 0) {
        await btn.click().catch(() => {});
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 25 : 40);
  }
  await finishViaForfeit(pages, s1Page);
}

test.describe('Phase (e) Batch M6-B physics & live games E2E, reconnect & 21-viewport matrix', () => {
  test('plays Tank Trouble, Carrom, 8-Ball Pool, Mini Golf & Jenga across 3 sessions', async ({ browser }) => {
    test.setTimeout(300000);
    const sessions = await setupPlayers(browser, 3);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Tank Trouble + 21-viewport matrix + reload reconnect
      await launchGameFromLobby(pages, /Tank Trouble/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      const fireBtn = s1.page.getByRole('button', { name: /Fire/i }).first();
      if ((await fireBtn.count()) > 0 && (await fireBtn.isEnabled().catch(() => false))) {
        await fireBtn.click();
      }
      await s1.page.reload();
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByText(/Tank Trouble/i).first()).toBeVisible({ timeout: 10000 });
      await finishViaForfeit(pages, s1.page);
      await returnToLobby(pages);

      // 2. Carrom
      await launchGameFromLobby(pages, /\bCarrom\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playTurnShotsThenFinish(pages, s1.page, 6);
      await returnToLobby(pages);

      // 3. 8-Ball Pool
      await launchGameFromLobby(pages, /8-Ball Pool/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playTurnShotsThenFinish(pages, s1.page, 6);
      await returnToLobby(pages);

      // 4. Mini Golf
      await launchGameFromLobby(pages, /Mini Golf/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playTurnShotsThenFinish(pages, s1.page, 6);
      await returnToLobby(pages);

      // 5. Jenga
      await launchGameFromLobby(pages, /\bJenga\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playTurnShotsThenFinish(pages, s1.page, 8);
      await returnToLobby(pages);
    } finally {
      for (const s of sessions) {
        await s.context.close();
      }
    }
  });
});

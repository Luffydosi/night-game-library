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

async function finishLiveMatch(pages: Page[], s1Page: Page) {
  for (let i = 0; i < 40; i++) {
    if (await isGameDone(s1Page)) break;
    for (const p of pages) {
      if (await isGameDone(s1Page)) break;
      const btn = p.locator('main button[data-action="sdk-forfeit"]:not([disabled])').first();
      if ((await btn.count()) > 0) {
        await btn.click().catch(() => {});
        await s1Page.waitForTimeout(35);
      }
    }
    await s1Page.waitForTimeout(50);
  }
}

test.describe('Phase (e) Batch M6-D live arena, co-op & Among Us E2E, reconnect & 21-viewport matrix', () => {
  test('plays Slither.io, Agar.io, Mario Kart, Splatoon, Zombie Last Stand & Among Us across 4 sessions', async ({ browser }) => {
    test.setTimeout(360000);
    const sessions = await setupPlayers(browser, 4);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Slither.io + 21-viewport matrix + reload reconnect
      await launchGameFromLobby(pages, /Slither\.io/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await s1.page.reload();
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByText(/Slither\.io/i).first()).toBeVisible({ timeout: 10000 });
      await finishLiveMatch(pages, s1.page);
      await returnToLobby(pages);

      // 2. Agar.io
      await launchGameFromLobby(pages, /Agar\.io/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await finishLiveMatch(pages, s1.page);
      await returnToLobby(pages);

      // 3. Mario Kart
      await launchGameFromLobby(pages, /Mario Kart/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await finishLiveMatch(pages, s1.page);
      await returnToLobby(pages);

      // 4. Splatoon
      await launchGameFromLobby(pages, /Splatoon/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await finishLiveMatch(pages, s1.page);
      await returnToLobby(pages);

      // 5. ★ Zombie Last Stand
      await launchGameFromLobby(pages, /Zombie Last Stand/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await finishLiveMatch(pages, s1.page);
      await returnToLobby(pages);

      // 6. Among Us (4 players minimum!)
      await launchGameFromLobby(pages, /Among Us/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await finishLiveMatch(pages, s1.page);
      await returnToLobby(pages);
    } finally {
      for (const s of sessions) {
        await s.context.close();
      }
    }
  });
});

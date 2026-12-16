import { expect, test, type Page } from '@playwright/test';
import { auditDeviceMatrix } from './deviceMatrix';
import {
  BASE_URL,
  launchGameFromLobby,
  returnToLobby,
  setupPlayers,
} from './helpers';

async function playRandomToEnd(pages: Page[], s1Page: Page, maxSteps = 300) {
  for (let step = 0; step < maxSteps; step++) {
    const done = await s1Page.evaluate(
      () => !!Array.from(document.querySelectorAll('button')).find((b) => /back to lobby/i.test(b.textContent ?? '')),
    );
    if (done) break;
    await Promise.all(
      pages.map((p) =>
        p.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('main button:not([disabled])')) as HTMLButtonElement[];
          if (btns.length > 0) {
            const idx = Math.floor(Math.random() * btns.length);
            btns[idx]!.click();
          }
        }),
      ),
    );
    await s1Page.waitForTimeout(50);
  }
}

test.describe('Phase (c) Batch M4-A board games E2E, reconnect & 21-viewport matrix', () => {
  test('plays Connect Four, Tic-Tac-Toe, Dots & Boxes, Nim, Connect Four-Way, and Triple Tac across 3 sessions', async ({
    browser,
  }) => {
    test.setTimeout(300000);
    const sessions = await setupPlayers(browser, 3);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Tic-Tac-Toe
      await launchGameFromLobby(pages, /Tic-Tac-Toe/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playRandomToEnd(pages, s1.page, 100);
      await returnToLobby(pages);

      // 2. Connect Four + 21-viewport matrix + Disconnect & Reconnect
      await launchGameFromLobby(pages, /\bConnect Four\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      await s1.page.close();
      s1.page = await s1.context.newPage();
      pages[0] = s1.page;
      await s1.page.goto(BASE_URL);
      await expect(s1.page.locator('main').first()).toBeVisible({ timeout: 10000 });

      await playRandomToEnd(pages, s1.page, 200);
      await returnToLobby(pages);

      // 3. Dots & Boxes
      await launchGameFromLobby(pages, /Dots & Boxes|Dots and Boxes/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playRandomToEnd(pages, s1.page, 250);
      await returnToLobby(pages);

      // 4. Nim
      await launchGameFromLobby(pages, /\bNim\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playRandomToEnd(pages, s1.page, 200);
      await returnToLobby(pages);
      // 5. Connect Four-Way
      await launchGameFromLobby(pages, /Connect Four-Way/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playRandomToEnd(pages, s1.page, 300);
      await returnToLobby(pages);

      // 6. Triple Tac
      await launchGameFromLobby(pages, /Triple Tac/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playRandomToEnd(pages, s1.page, 200);
      await returnToLobby(pages);
    } finally {
      await Promise.all(sessions.map((s) => s.context.close()));
    }
  });
});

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

async function finishLiveOrTurnGame(pages: Page[], s1Page: Page) {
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

test.describe('Phase (e) Batch M6-C live & physics arcade games E2E, reconnect & 21-viewport matrix', () => {
  test('plays Worms, Puzzle Bobble, Tetris, Chrome Dino, Asteroids & Bomberman across 3 sessions', async ({ browser }) => {
    test.setTimeout(360000);
    const sessions = await setupPlayers(browser, 3);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Worms + 21-viewport matrix + reload reconnect
      await launchGameFromLobby(pages, /\bWorms\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      const fireWorms = s1.page.locator('main button.btn-primary:not([disabled])').first();
      if ((await fireWorms.count()) > 0) await fireWorms.click();
      await s1.page.reload();
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByText(/Worms/i).first()).toBeVisible({ timeout: 10000 });
      await finishLiveOrTurnGame(pages, s1.page);
      await returnToLobby(pages);

      // 2. Puzzle Bobble
      await launchGameFromLobby(pages, /Puzzle Bobble/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await finishLiveOrTurnGame(pages, s1.page);
      await returnToLobby(pages);

      // 3. Tetris
      await launchGameFromLobby(pages, /\bTetris\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      const dropBtn = s1.page.locator('main button.btn-primary:not([disabled])').first();
      if ((await dropBtn.count()) > 0) await dropBtn.click();
      await finishLiveOrTurnGame(pages, s1.page);
      await returnToLobby(pages);

      // 4. Chrome Dino
      await launchGameFromLobby(pages, /Chrome Dino/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await finishLiveOrTurnGame(pages, s1.page);
      await returnToLobby(pages);

      // 5. Asteroids
      await launchGameFromLobby(pages, /\bAsteroids\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await finishLiveOrTurnGame(pages, s1.page);
      await returnToLobby(pages);

      // 6. Bomberman
      await launchGameFromLobby(pages, /\bBomberman\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await finishLiveOrTurnGame(pages, s1.page);
      await returnToLobby(pages);
    } finally {
      for (const s of sessions) {
        await s.context.close();
      }
    }
  });
});

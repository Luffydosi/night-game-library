import { expect, test, type Page } from '@playwright/test';
import { auditDeviceMatrix } from './deviceMatrix';
import {
  BASE_URL,
  launchGameFromLobby,
  returnToLobby,
  setupPlayers,
} from './helpers';

async function playRandomToEnd(pages: Page[], s1Page: Page, maxSteps = 250) {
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
    await s1Page.waitForTimeout(5);
  }
}

test.describe('Phase (c) Batch M4-B board & dice games E2E, reconnect & 21-viewport matrix', () => {
  test('plays Snakes and Ladders, Ludo, Pig Dice, Liars Dice, Tambola, and Book Cricket across 3 sessions', async ({
    browser,
  }) => {
    test.setTimeout(300000);
    const sessions = await setupPlayers(browser, 3);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Snakes and Ladders + 21-viewport matrix + Disconnect & Reconnect
      await launchGameFromLobby(pages, /Snakes and Ladders/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await s1.page.reload();
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByText(/Snakes and Ladders/i).first()).toBeVisible({ timeout: 10000 });
      await playRandomToEnd(pages, s1.page, 5000);
      await returnToLobby(pages);

      // 2. Ludo
      await launchGameFromLobby(pages, /\bLudo\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playRandomToEnd(pages, s1.page, 5000);
      await returnToLobby(pages);

      // 3. Pig Dice
      await launchGameFromLobby(pages, /Pig Dice/i, 'main');
      await playRandomToEnd(pages, s1.page, 500);
      await returnToLobby(pages);

      // 4. Liar's Dice
      await launchGameFromLobby(pages, /Liar's Dice/i, 'main');
      await playRandomToEnd(pages, s1.page, 500);
      await returnToLobby(pages);

      // 5. Tambola
      await launchGameFromLobby(pages, /Tambola/i, 'main');
      await playRandomToEnd(pages, s1.page, 500);
      await returnToLobby(pages);

      // 6. Book Cricket
      await launchGameFromLobby(pages, /Book Cricket/i, 'main');
      await playRandomToEnd(pages, s1.page, 500);
      await returnToLobby(pages);
    } finally {
      await Promise.all(sessions.map((s) => s.context.close()));
    }
  });
});

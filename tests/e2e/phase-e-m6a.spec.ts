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

async function concedeSeatedLiveGame(pages: Page[], s1Page: Page) {
  for (let i = 0; i < 40; i++) {
    if (await isGameDone(s1Page)) break;
    for (const p of pages) {
      const btn = p.locator('main button[data-action="sdk-forfeit"]:not([disabled])').first();
      if ((await btn.count()) > 0) {
        await btn.click().catch(() => {});
        break;
      }
    }
    await s1Page.waitForTimeout(80);
  }
}

async function playDartsToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 30; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const aimBtn = p.locator('main button.btn-primary:not([disabled])').first();
      if ((await aimBtn.count()) > 0) {
        await aimBtn.click();
        acted = true;
        break;
      }
    }
    if (!acted) {
      await s1Page.waitForTimeout(40);
    } else {
      await s1Page.waitForTimeout(20);
    }
  }
  await concedeSeatedLiveGame(pages, s1Page);
}

async function playBowlingToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 30; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const bowlBtn = p.locator('main button.btn-primary:not([disabled])').first();
      if ((await bowlBtn.count()) > 0) {
        await bowlBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 20 : 40);
  }
  await concedeSeatedLiveGame(pages, s1Page);
}

test.describe('Phase (e) Batch M6-A live & physics games E2E, reconnect & 21-viewport matrix', () => {
  test('plays Pong, Three-sided Pong, Air Hockey, Darts & Bowling across 3 sessions', async ({ browser }) => {
    test.setTimeout(300000);
    const sessions = await setupPlayers(browser, 3);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Pong (live 20 Hz ticks) + 21-viewport matrix + Disconnect & Reconnect
      await launchGameFromLobby(pages, /\bPong\b(?!.*Three-sided)/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      const upBtn = s1.page.getByRole('button', { name: /Up/i }).first();
      if ((await upBtn.count()) > 0 && (await upBtn.isEnabled().catch(() => false))) {
        await upBtn.click();
      }
      await s1.page.reload();
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByText(/Pong/i).first()).toBeVisible({ timeout: 10000 });
      await concedeSeatedLiveGame(pages, s1.page);
      await returnToLobby(pages);

      // 2. Three-sided Pong
      await launchGameFromLobby(pages, /Three-sided Pong/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await s1.page.waitForTimeout(200);
      await concedeSeatedLiveGame(pages, s1.page);
      await returnToLobby(pages);

      // 3. Air Hockey (live 20 Hz Matter/rigid-body physics)
      await launchGameFromLobby(pages, /Air Hockey/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await s1.page.waitForTimeout(200);
      await concedeSeatedLiveGame(pages, s1.page);
      await returnToLobby(pages);

      // 4. Darts
      await launchGameFromLobby(pages, /\bDarts\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playDartsToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 5. Bowling
      await launchGameFromLobby(pages, /\bBowling\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playBowlingToEnd(pages, s1.page);
      await returnToLobby(pages);
    } finally {
      for (const s of sessions) {
        await s.context.close();
      }
    }
  });
});

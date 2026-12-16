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

async function playHangmanToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 150; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const nextBtn = p.locator('main button[data-action="hm-next"]:not([disabled])').first();
      if ((await nextBtn.count()) > 0) {
        await nextBtn.click();
        acted = true;
        break;
      }
      const randBtn = p.locator('main button[data-action="hm-random"]:not([disabled])').first();
      if ((await randBtn.count()) > 0) {
        await randBtn.click();
        acted = true;
        break;
      }
      const letterBtn = p.locator('main button[data-letter]:not([disabled])').first();
      if ((await letterBtn.count()) > 0) {
        await letterBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 18 : 25);
  }
}

async function playHangmanDuelToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 160; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const nextBtn = p.locator('main button[data-action="hmd-next"]:not([disabled])').first();
      if ((await nextBtn.count()) > 0) {
        await nextBtn.click();
        acted = true;
        break;
      }
      const letterBtn = p.locator('main button[data-letter]:not([disabled])').first();
      if ((await letterBtn.count()) > 0) {
        await letterBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 15 : 25);
  }
}

async function playWordleToEnd(pages: Page[], s1Page: Page) {
  const words = ['CRANE', 'SLATE', 'AUDIO', 'BRAIN', 'HOUSE', 'STONE'];
  for (let step = 0; step < 30; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const input = p.locator('main input[data-testid="wd-input"]:not([disabled])').first();
      if ((await input.count()) > 0) {
        await input.fill(words[step % words.length]!);
        const sub = p.locator('main button[data-action="wd-submit"]:not([disabled])').first();
        if ((await sub.count()) > 0) {
          await sub.click();
          acted = true;
          break;
        }
      }
    }
    await s1Page.waitForTimeout(acted ? 18 : 25);
  }
}

async function playMinesweeperRaceToEnd(pages: Page[], s1Page: Page) {
  // Tap 1 cell on board cleanly then forfeit to verify SVG click + match termination
  for (const p of pages) {
    await p.evaluate(() => {
      const cell = document.querySelector('main svg g[data-ms-cell="0,0"]') as SVGGElement | null;
      cell?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
  }
  await s1Page.waitForTimeout(60);
  for (let step = 0; step < 20; step++) {
    if (await isGameDone(s1Page)) break;
    for (const p of pages) {
      const fBtn = p.locator('main button[data-action="ms-forfeit"]:not([disabled])').first();
      if ((await fBtn.count()) > 0) await fBtn.click();
    }
    await s1Page.waitForTimeout(25);
  }
}

async function playSudokuRaceToEnd(pages: Page[], s1Page: Page) {
  // Interact with an empty cell + digit button, then forfeit to finish cleanly
  for (const p of pages) {
    const picked = await p.evaluate(() => {
      const cells = Array.from(document.querySelectorAll('main svg g[data-sdk-cell]')) as SVGGElement[];
      const empty = cells.find((c) => !c.textContent?.trim());
      if (empty) {
        empty.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        return true;
      }
      return false;
    });
    if (picked) {
      const nBtn = p.locator('main button[data-sdk-num="5"]:not([disabled])').first();
      if ((await nBtn.count()) > 0) await nBtn.click();
    }
  }
  await s1Page.waitForTimeout(60);
  for (let step = 0; step < 20; step++) {
    if (await isGameDone(s1Page)) break;
    for (const p of pages) {
      const fBtn = p.locator('main button[data-action="sdk-forfeit"]:not([disabled])').first();
      if ((await fBtn.count()) > 0) await fBtn.click();
    }
    await s1Page.waitForTimeout(25);
  }
}

test.describe('Phase (d) Batch M5-D puzzle & word race games E2E, reconnect & 21-viewport matrix', () => {
  test('plays Wordle, Hangman, Hangman Duel, Minesweeper Race & Sudoku Race across 3 sessions', async ({ browser }) => {
    test.setTimeout(300000);
    const sessions = await setupPlayers(browser, 3);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Wordle + 21-viewport matrix + Disconnect & Reconnect
      await launchGameFromLobby(pages, /\bWordle\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await s1.page.reload();
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByText(/Wordle/i).first()).toBeVisible({ timeout: 10000 });
      await playWordleToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 2. Hangman
      await launchGameFromLobby(pages, /^Hangman(?! Duel)/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playHangmanToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 3. Hangman Duel
      await launchGameFromLobby(pages, /Hangman Duel/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playHangmanDuelToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 4. Minesweeper Race
      await launchGameFromLobby(pages, /Minesweeper Race/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playMinesweeperRaceToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 5. Sudoku Race
      await launchGameFromLobby(pages, /Sudoku Race/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playSudokuRaceToEnd(pages, s1.page);
      await returnToLobby(pages);
    } finally {
      await Promise.all(sessions.map((s) => s.context.close()));
    }
  });
});

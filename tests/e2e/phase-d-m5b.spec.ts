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

async function playNpatToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 80; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const nextBtn = p.locator('main button[data-action="npat-next"]:not([disabled])').first();
      if ((await nextBtn.count()) > 0) {
        await nextBtn.click();
        acted = true;
        break;
      }
      const subBtn = p.locator('main button[data-action="npat-submit"]:not([disabled])').first();
      if ((await subBtn.count()) > 0) {
        const sampleBtn = p.locator('main button[data-action="npat-sample"]:not([disabled])').first();
        if ((await sampleBtn.count()) > 0) {
          await sampleBtn.click();
        }
        if (!(await subBtn.isDisabled().catch(() => true))) {
          await subBtn.click();
          acted = true;
          break;
        }
      }
    }
    await s1Page.waitForTimeout(acted ? 18 : 25);
  }
}

async function playWordChainToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 80; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const passBtn = p.locator('main button[data-action="wc-pass"]:not([disabled])').first();
      if ((await passBtn.count()) > 0) {
        const hintBtn = p.locator('main button[data-action="wc-hint"]:not([disabled])').first();
        if ((await hintBtn.count()) > 0) {
          await hintBtn.click();
          const subBtn = p.locator('main button[data-action="wc-submit"]:not([disabled])').first();
          if ((await subBtn.count()) > 0 && !(await subBtn.isDisabled().catch(() => true))) {
            await subBtn.click();
            acted = true;
            break;
          }
        }
        await passBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 18 : 25);
  }
}

async function playAntakshariToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 80; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const acceptBtn = p.locator('main button[data-action="ant-accept"]:not([disabled])').first();
      if ((await acceptBtn.count()) > 0) {
        await acceptBtn.click();
        acted = true;
        break;
      }
      const titleInput = p.locator('main input[data-testid="ant-title"]:not([disabled])').first();
      if ((await titleInput.count()) > 0) {
        const ideaBtn = p.locator('main button[data-action="ant-idea"]:not([disabled])').first();
        if ((await ideaBtn.count()) > 0) await ideaBtn.click();
        else await titleInput.fill('Jai Ho');
        const subBtn = p.locator('main button[data-action="ant-submit"]:not([disabled])').first();
        if ((await subBtn.count()) > 0) {
          await subBtn.click();
          acted = true;
          break;
        }
      }
    }
    await s1Page.waitForTimeout(acted ? 18 : 25);
  }
}

async function playEmojiRiddleToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 60; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const nextBtn = p.locator('main button[data-action="er-next"]:not([disabled])').first();
      if ((await nextBtn.count()) > 0) {
        await nextBtn.click();
        acted = true;
        break;
      }
      const skipBtn = p.locator('main button[data-action="er-skip"]:not([disabled])').first();
      if ((await skipBtn.count()) > 0) {
        await skipBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 18 : 25);
  }
}

async function playMindMeldToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 80; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const nextBtn = p.locator('main button[data-action="mm-next"]:not([disabled])').first();
      if ((await nextBtn.count()) > 0) {
        await nextBtn.click();
        acted = true;
        break;
      }
      const input = p.locator('main input[data-testid="mm-input"]:not([disabled])').first();
      if ((await input.count()) > 0) {
        await input.fill('Bridge');
        const subBtn = p.locator('main button[data-action="mm-submit"]:not([disabled])').first();
        if ((await subBtn.count()) > 0) {
          await subBtn.click();
          acted = true;
          break;
        }
      }
    }
    await s1Page.waitForTimeout(acted ? 18 : 25);
  }
}

async function playDumbCharadesToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 100; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const nextBtn = p.locator('main button[data-action="dc-next"]:not([disabled])').first();
      if ((await nextBtn.count()) > 0) {
        await nextBtn.click();
        acted = true;
        break;
      }
      const awardBtn = p.locator('main button[data-award]:not([disabled])').first();
      if ((await awardBtn.count()) > 0) {
        await awardBtn.click();
        acted = true;
        break;
      }
      const giveUpBtn = p.locator('main button[data-action="dc-giveup"]:not([disabled])').first();
      if ((await giveUpBtn.count()) > 0) {
        await giveUpBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 18 : 25);
  }
}

async function playTwentyQuestionsToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 80; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const nextBtn = p.locator('main button[data-action="tq-next"]:not([disabled])').first();
      if ((await nextBtn.count()) > 0) {
        await nextBtn.click();
        acted = true;
        break;
      }
      const endBtn = p.locator('main button[data-action="tq-end"]:not([disabled])').first();
      if ((await endBtn.count()) > 0) {
        await endBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 18 : 25);
  }
}

async function playAtlasToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 80; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const passBtn = p.locator('main button[data-action="atlas-pass"]:not([disabled])').first();
      if ((await passBtn.count()) > 0) {
        await passBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 18 : 25);
  }
}

test.describe('Phase (d) Batch M5-B party & word games E2E, reconnect & 21-viewport matrix', () => {
  test('plays all 8 M5-B games across 3 sessions with 21-viewport check & reconnect', async ({ browser }) => {
    test.setTimeout(360000);
    const sessions = await setupPlayers(browser, 3);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Name Place Animal Thing + 21-viewport matrix + Disconnect & Reconnect
      await launchGameFromLobby(pages, /Name Place Animal Thing/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await s1.page.reload();
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByText(/Name Place Animal Thing/i).first()).toBeVisible({ timeout: 10000 });
      await playNpatToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 2. Word Chain
      await launchGameFromLobby(pages, /Word Chain/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playWordChainToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 3. Antakshari
      await launchGameFromLobby(pages, /\bAntakshari\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playAntakshariToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 4. Emoji Riddle
      await launchGameFromLobby(pages, /Emoji Riddle/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playEmojiRiddleToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 5. Mind Meld
      await launchGameFromLobby(pages, /Mind Meld/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playMindMeldToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 6. Dumb Charades
      await launchGameFromLobby(pages, /Dumb Charades/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playDumbCharadesToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 7. 20 Questions
      await launchGameFromLobby(pages, /20 Questions/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playTwentyQuestionsToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 8. Atlas
      await launchGameFromLobby(pages, /\bAtlas\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playAtlasToEnd(pages, s1.page);
      await returnToLobby(pages);
    } finally {
      await Promise.all(sessions.map((s) => s.context.close()));
    }
  });
});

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

async function playPictionaryToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 120; step++) {
    if (await isGameDone(s1Page)) break;

    let drawerWord: string | null = null;
    for (const p of pages) {
      const w = await p.evaluate(() => {
        const promptEl = document.querySelector('main [data-testid="pictionary-prompt"]');
        const m = (promptEl?.textContent ?? '').match(/Draw:\s*"([^"]+)"/i);
        return m ? m[1]! : null;
      });
      if (w) {
        drawerWord = w;
        break;
      }
    }

    let acted = false;
    for (const p of pages) {
      const nextBtn = p.locator('main button[data-action="next-round"]:not([disabled])').first();
      if ((await nextBtn.count()) > 0) {
        await nextBtn.click();
        acted = true;
        break;
      }
      if (drawerWord) {
        const guessInput = p.locator('main input[data-guess-input="1"]:not([disabled])').first();
        if ((await guessInput.count()) > 0) {
          await guessInput.fill(drawerWord);
          const submitBtn = p.locator('main form button[type="submit"]:not([disabled])').first();
          if ((await submitBtn.count()) > 0) {
            await submitBtn.click();
            acted = true;
            break;
          }
        }
      }
      const passBtn = p.locator('main button[data-action="pass-round"]:not([disabled])').first();
      if ((await passBtn.count()) > 0) {
        const quickBtn = p.locator('main button[data-action="quick-doodle"]:not([disabled])').first();
        if ((await quickBtn.count()) > 0) await quickBtn.click();
        await passBtn.click();
        acted = true;
        break;
      }
    }
    if (!acted) await s1Page.waitForTimeout(25);
    else await s1Page.waitForTimeout(20);
  }
}

async function playSkribblToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 160; step++) {
    if (await isGameDone(s1Page)) break;
    let handled = false;
    for (const p of pages) {
      const choiceBtn = p.locator('main button[data-word-choice="0"]:not([disabled])').first();
      if ((await choiceBtn.count()) > 0) {
        await choiceBtn.click();
        handled = true;
        break;
      }
      const nextBtn = p.getByRole('button', { name: /next turn/i }).first();
      if ((await nextBtn.count()) > 0 && (await nextBtn.isEnabled().catch(() => false))) {
        await nextBtn.click();
        handled = true;
        break;
      }
      const quickDoodle = p.getByRole('button', { name: /quick doodle/i }).first();
      if ((await quickDoodle.count()) > 0 && (await quickDoodle.isEnabled().catch(() => false))) {
        const hasStroke = (await p.locator('main svg polyline').count()) > 0;
        if (!hasStroke) {
          await quickDoodle.click();
        } else {
          const skipBtn = p.getByRole('button', { name: /skip turn/i }).first();
          if ((await skipBtn.count()) > 0 && (await skipBtn.isEnabled().catch(() => false))) {
            await skipBtn.click();
          }
        }
        handled = true;
        break;
      }
    }
    await s1Page.waitForTimeout(handled ? 20 : 25);
  }
}

async function playGarticPhoneToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 120; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const voteBtn = p.locator('main button[data-action="vote-favorite"]:not([disabled])').first();
      if ((await voteBtn.count()) > 0) {
        await voteBtn.click();
        acted = true;
        break;
      }
      const nextBtn = p.locator('main button[data-action="next-showcase"]:not([disabled])').first();
      if ((await nextBtn.count()) > 0) {
        await nextBtn.click();
        acted = true;
        break;
      }
      const quickBtn = p.locator('main button[data-action="quick-sketch"]:not([disabled])').first();
      if ((await quickBtn.count()) > 0) {
        await quickBtn.click();
        const subBtn = p.locator('main button[data-action="submit"]:not([disabled])').first();
        if ((await subBtn.count()) > 0) await subBtn.click();
        acted = true;
        break;
      }
      const input = p.locator('main input[data-testid="gartic-input"]:not([disabled])').first();
      if ((await input.count()) > 0) {
        const sugBtn = p.locator('main button[data-action="use-suggestion"]:not([disabled])').first();
        if ((await sugBtn.count()) > 0) {
          await sugBtn.click();
        } else {
          await input.fill('A hilarious cat');
        }
        const subBtn = p.locator('main button[data-action="submit"]:not([disabled])').first();
        if ((await subBtn.count()) > 0) await subBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 20 : 25);
  }
}

async function playFakeArtistToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 160; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const qmRandom = p.locator('main button[data-testid="fa-qm-random"]:not([disabled])').first();
      if ((await qmRandom.count()) > 0) {
        await qmRandom.click();
        acted = true;
        break;
      }
      const quickStroke = p.locator('main button[data-testid="fa-quick-stroke"]:not([disabled])').first();
      if ((await quickStroke.count()) > 0) {
        await quickStroke.click();
        acted = true;
        break;
      }
      const voteBtn = p.locator('main button[data-vote]:not([disabled])').first();
      if ((await voteBtn.count()) > 0) {
        await voteBtn.click();
        acted = true;
        break;
      }
      const guessInput = p.locator('main input[data-testid="fa-guess-input"]:not([disabled])').first();
      if ((await guessInput.count()) > 0) {
        await guessInput.fill('pizza');
        await p.locator('main button[data-testid="fa-submit-guess"]').first().click();
        acted = true;
        break;
      }
      const nextBtn = p.locator('main button[data-testid="fa-next-round"]:not([disabled])').first();
      if ((await nextBtn.count()) > 0) {
        await nextBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 20 : 25);
  }
}

async function playBlindArchitectToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 80; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const nextBtn = p.locator('main button[data-action="next-round"]:not([disabled])').first();
      if ((await nextBtn.count()) > 0) {
        await nextBtn.click();
        acted = true;
        break;
      }
      const finishBtn = p.locator('main button[data-action="finish-round"]:not([disabled])').first();
      if ((await finishBtn.count()) > 0) {
        await finishBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 20 : 25);
  }
}

async function playAlibiToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 120; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const storyBtn = p.locator('main button[data-testid="alibi-story-told"]:not([disabled])').first();
      if ((await storyBtn.count()) > 0) {
        await storyBtn.click();
        acted = true;
        break;
      }
      const choiceBtn = p.locator('main button[data-choice="0"]:not([disabled])').first();
      if ((await choiceBtn.count()) > 0) {
        await choiceBtn.click();
        acted = true;
        break;
      }
      const confirmYes = p.locator('main button[data-testid="alibi-confirm-yes"]:not([disabled])').first();
      if ((await confirmYes.count()) > 0) {
        await confirmYes.click();
        acted = true;
        break;
      }
      const nextBtn = p.locator('main button[data-testid="alibi-next"]:not([disabled])').first();
      if ((await nextBtn.count()) > 0) {
        await nextBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 20 : 25);
  }
}

test.describe('Phase (d) Batch M5-A drawing & co-op games E2E, reconnect & 21-viewport matrix', () => {
  test('plays Pictionary, skribbl.io, Gartic Phone, Fake Artist, Blind Architect, and Alibi across 3 sessions', async ({ browser }) => {
    test.setTimeout(300000);
    const sessions = await setupPlayers(browser, 3);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Pictionary + 21-viewport matrix + Disconnect & Reconnect
      await launchGameFromLobby(pages, /\bPictionary\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await s1.page.reload();
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByText(/Pictionary/i).first()).toBeVisible({ timeout: 10000 });
      await playPictionaryToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 2. skribbl.io + 21-viewport matrix
      await launchGameFromLobby(pages, /skribbl\.io/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playSkribblToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 3. Gartic Phone + 21-viewport matrix
      await launchGameFromLobby(pages, /Gartic Phone/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playGarticPhoneToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 4. A Fake Artist Goes to New York + 21-viewport matrix
      await launchGameFromLobby(pages, /Fake Artist/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playFakeArtistToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 5. Blind Architect + 21-viewport matrix
      await launchGameFromLobby(pages, /Blind Architect/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playBlindArchitectToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 6. Alibi + 21-viewport matrix
      await launchGameFromLobby(pages, /\bAlibi\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playAlibiToEnd(pages, s1.page);
      await returnToLobby(pages);
    } finally {
      await Promise.all(sessions.map((s) => s.context.close()));
    }
  });
});

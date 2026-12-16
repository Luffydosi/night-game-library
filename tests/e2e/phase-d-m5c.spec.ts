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

async function playKtaneToEnd(pages: Page[], s1Page: Page) {
  // Confirm asymmetric roles first: one session sees Defuser bomb serial, others see Manual
  let sawDefuser = false;
  let sawManual = false;
  for (const p of pages) {
    if ((await p.locator('[data-testid="ktane-serial"]').count()) > 0) sawDefuser = true;
    if ((await p.locator('[data-testid="ktane-manual"]').count()) > 0) sawManual = true;
  }
  expect(sawDefuser).toBe(true);
  expect(sawManual).toBe(true);

  for (let step = 0; step < 30; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const hit = await p.evaluate(() => {
        const wire = document.querySelector('main button[data-ktane-wire]:not([disabled])') as HTMLButtonElement | null;
        if (wire) {
          wire.click();
          return true;
        }
        const btnPress = document.querySelector('main button[data-ktane-btn-press]:not([disabled])') as HTMLButtonElement | null;
        if (btnPress) {
          btnPress.click();
          return true;
        }
        const rel = document.querySelector('main button[data-ktane-release]:not([disabled])') as HTMLButtonElement | null;
        if (rel) {
          rel.click();
          return true;
        }
        const kp = document.querySelector('main button[data-ktane-keypad]:not([disabled])') as HTMLButtonElement | null;
        if (kp) {
          kp.click();
          return true;
        }
        const simon = document.querySelector('main button[data-ktane-simon]:not([disabled])') as HTMLButtonElement | null;
        if (simon) {
          simon.click();
          return true;
        }
        const mem = document.querySelector('main button[data-ktane-mem]:not([disabled])') as HTMLButtonElement | null;
        if (mem) {
          mem.click();
          return true;
        }
        return false;
      });
      if (hit) {
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 35 : 25);
  }
}

async function playCodenamesToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 60; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const clueInput = p.locator('main input[data-testid="cn-clue-word"]:not([disabled])').first();
      if ((await clueInput.count()) > 0) {
        await clueInput.fill('ZYMURGY');
        const giveBtn = p.locator('main button[data-action="cn-give-clue"]:not([disabled])').first();
        if ((await giveBtn.count()) > 0) {
          await giveBtn.click();
          acted = true;
          break;
        }
      }
      const clickedCard = await p.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('main svg g[data-card-idx]')) as SVGGElement[];
        const clickable = cards.find((g) => (g.style?.cursor ?? '') === 'pointer');
        if (clickable) {
          clickable.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          return true;
        }
        return false;
      });
      if (clickedCard) {
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 20 : 25);
  }
}

async function playWavelengthToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 60; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const nextBtn = p.locator('main button[data-action="wl-next-round"]:not([disabled])').first();
      if ((await nextBtn.count()) > 0) {
        await nextBtn.click();
        acted = true;
        break;
      }
      const clueInput = p.locator('main input[data-testid="wl-clue-input"]:not([disabled])').first();
      if ((await clueInput.count()) > 0) {
        await clueInput.fill('lukewarm');
        const giveBtn = p.locator('main button[data-action="wl-give-clue"]:not([disabled])').first();
        if ((await giveBtn.count()) > 0) {
          await giveBtn.click();
          acted = true;
          break;
        }
      }
      const lockBtn = p.locator('main button[data-action="wl-lock-guess"]:not([disabled])').first();
      if ((await lockBtn.count()) > 0) {
        await lockBtn.click();
        acted = true;
        break;
      }
      const sideBtn = p.locator('main button[data-side="left"]:not([disabled])').first();
      if ((await sideBtn.count()) > 0) {
        await sideBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 20 : 25);
  }
}

async function playScrabbleToEnd(pages: Page[], s1Page: Page) {
  // Tap 1 tile from rack onto board or pass cleanly to finish 6 consecutive passes
  for (let step = 0; step < 30; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const passBtn = p.locator('main button[data-action="scr-pass"]:not([disabled])').first();
      if ((await passBtn.count()) > 0) {
        await passBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 20 : 25);
  }
}

async function playTabooToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 60; step++) {
    if (await isGameDone(s1Page)) break;
    let acted = false;
    for (const p of pages) {
      const nextBtn = p.locator('main button[data-action="tab-next"]:not([disabled])').first();
      if ((await nextBtn.count()) > 0) {
        await nextBtn.click();
        acted = true;
        break;
      }
      const targetEl = p.locator('main [data-testid="tab-target"]').first();
      const targetWord = (await targetEl.count()) > 0 ? (await targetEl.innerText()).trim() : null;
      if (targetWord) {
        // Send solved clue from another player
        for (const gp of pages) {
          if (gp === p) continue;
          const guessInput = gp.locator('main input[data-testid="tab-guess-input"]:not([disabled])').first();
          if ((await guessInput.count()) > 0) {
            await guessInput.fill(targetWord);
            const gBtn = gp.locator('main button[data-action="tab-guess"]:not([disabled])').first();
            if ((await gBtn.count()) > 0) {
              await gBtn.click();
              acted = true;
              break;
            }
          }
        }
        if (acted) break;
      }
      const skipBtn = p.locator('main button[data-action="tab-skip"]:not([disabled])').first();
      if ((await skipBtn.count()) > 0) {
        await skipBtn.click();
        acted = true;
        break;
      }
    }
    await s1Page.waitForTimeout(acted ? 20 : 25);
  }
}

test.describe('Phase (d) Batch M5-C deduction & classic word games E2E, reconnect & 21-viewport matrix', () => {
  test('plays KTANE, Codenames, Wavelength, Scrabble, and Taboo across 3 sessions', async ({ browser }) => {
    test.setTimeout(360000);
    const sessions = await setupPlayers(browser, 3);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Codenames (Duet in 3p) + 21-viewport matrix + Disconnect & Reconnect
      await launchGameFromLobby(pages, /\bCodenames\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await s1.page.reload();
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByText(/Codenames/i).first()).toBeVisible({ timeout: 10000 });
      await playCodenamesToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 2. Keep Talking and Nobody Explodes + 21-viewport matrix
      await launchGameFromLobby(pages, /Keep Talking/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playKtaneToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 3. Wavelength + 21-viewport matrix
      await launchGameFromLobby(pages, /\bWavelength\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playWavelengthToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 4. Scrabble + 21-viewport matrix
      await launchGameFromLobby(pages, /\bScrabble\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playScrabbleToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 5. Taboo + 21-viewport matrix
      await launchGameFromLobby(pages, /\bTaboo\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playTabooToEnd(pages, s1.page);
      await returnToLobby(pages);
    } finally {
      await Promise.all(sessions.map((s) => s.context.close()));
    }
  });
});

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

async function playSplendorToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 300; step++) {
    if (await isGameDone(s1Page)) break;
    for (const p of pages) {
      const acted = await p.evaluate(() => {
        if (!/your turn/i.test(document.body.innerText)) return false;
        const buyBtns = Array.from(document.querySelectorAll('main button[data-buy]:not([disabled])')) as HTMLButtonElement[];
        if (buyBtns.length > 0) {
          buyBtns[0]!.click();
          return true;
        }
        const gemBtns = Array.from(document.querySelectorAll('main button[data-gem]:not([disabled])')) as HTMLButtonElement[];
        if (gemBtns.length > 0) {
          const take = Math.min(3, gemBtns.length);
          for (let i = 0; i < take; i++) gemBtns[i]!.click();
          return 'take';
        }
        const resBtns = Array.from(document.querySelectorAll('main button[data-reserve]:not([disabled])')) as HTMLButtonElement[];
        if (resBtns.length > 0) {
          resBtns[0]!.click();
          return true;
        }
        return false;
      });
      if (acted === 'take') {
        await p.waitForTimeout(10);
        await p.evaluate(() => {
          const confirm = Array.from(document.querySelectorAll('main button')).find((b) =>
            /take gems/i.test(b.textContent ?? ''),
          ) as HTMLButtonElement | undefined;
          confirm?.click();
        });
      }
      if (acted) break;
    }
    await s1Page.waitForTimeout(25);
  }
}

async function playAzulToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 300; step++) {
    if (await isGameDone(s1Page)) break;
    for (const p of pages) {
      const picked = await p.evaluate(() => {
        if (!/your turn/i.test(document.body.innerText)) return false;
        const srcs = Array.from(document.querySelectorAll('main button[data-factory]:not([disabled])')) as HTMLButtonElement[];
        if (srcs.length === 0) return false;
        srcs[0]!.click();
        return true;
      });
      if (picked) {
        await p.waitForTimeout(10);
        await p.evaluate(() => {
          const lines = Array.from(document.querySelectorAll('main button[data-line]:not([disabled])')) as HTMLButtonElement[];
          if (lines.length > 0) lines[0]!.click();
        });
        break;
      }
    }
    await s1Page.waitForTimeout(25);
  }
}

async function playCluedoToEnd(pages: Page[], s1Page: Page) {
  let turnActions = 0;
  for (let step = 0; step < 250; step++) {
    if (await isGameDone(s1Page)) break;
    // Check refutations across all sessions first
    let refuted = false;
    for (const p of pages) {
      const didRefute = await p.evaluate(() => {
        const refuteBtn = document.querySelector('main button[data-refute-card]') as HTMLButtonElement | null;
        if (refuteBtn) {
          refuteBtn.click();
          return true;
        }
        return false;
      });
      if (didRefute) {
        refuted = true;
        break;
      }
    }
    if (refuted) {
      await s1Page.waitForTimeout(35);
      continue;
    }

    for (const p of pages) {
      const acted = await p.evaluate((accuseReady) => {
        const txt = document.body.innerText;
        if (!/your turn/i.test(txt)) return null;
        if (accuseReady) {
          const accuseBtn = Array.from(document.querySelectorAll('main button')).find((b) =>
            /accuse!/i.test(b.textContent ?? ''),
          ) as HTMLButtonElement | undefined;
          if (accuseBtn) {
            accuseBtn.click();
            return 'accuse';
          }
        }
        const stayBtn = Array.from(document.querySelectorAll('main button')).find((b) =>
          /stay & suggest/i.test(b.textContent ?? ''),
        ) as HTMLButtonElement | undefined;
        if (stayBtn) {
          stayBtn.click();
          return 'stay';
        }
        const suggestBtn = Array.from(document.querySelectorAll('main button')).find((b) =>
          /suggest in/i.test(b.textContent ?? ''),
        ) as HTMLButtonElement | undefined;
        if (suggestBtn) {
          suggestBtn.click();
          return 'suggest';
        }
        const endBtn = Array.from(document.querySelectorAll('main button')).find((b) =>
          /end turn/i.test(b.textContent ?? ''),
        ) as HTMLButtonElement | undefined;
        if (endBtn) {
          endBtn.click();
          return 'end';
        }
        const room = document.querySelector('main svg g[data-room][data-movable="1"]') as SVGGElement | null;
        if (room) {
          room.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          return 'move';
        }
        return null;
      }, turnActions >= 4);
      if (acted) {
        if (acted === 'suggest' || acted === 'end') turnActions++;
        break;
      }
    }
    await s1Page.waitForTimeout(35);
  }
}

async function playTicketToRideToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 500; step++) {
    if (await isGameDone(s1Page)) break;
    // Handle ticket keeping across any player holding pending tickets
    for (const p of pages) {
      const hasTickets = await p.evaluate(() => {
        const tBtns = Array.from(document.querySelectorAll('main button[data-ticket]')) as HTMLButtonElement[];
        if (tBtns.length === 0) return false;
        tBtns[0]?.click();
        tBtns[1]?.click();
        return true;
      });
      if (hasTickets) {
        await p.waitForTimeout(10);
        await p.evaluate(() => {
          const keepBtn = Array.from(document.querySelectorAll('main button')).find((b) =>
            /keep selected/i.test(b.textContent ?? ''),
          ) as HTMLButtonElement | undefined;
          keepBtn?.click();
        });
      }
    }

    for (const p of pages) {
      const acted = await p.evaluate(() => {
        if (!/your turn/i.test(document.body.innerText)) return false;
        const route = document.querySelector('main svg g[data-claimable="1"]') as SVGGElement | null;
        if (route) {
          route.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          return true;
        }
        const deckBtn = Array.from(document.querySelectorAll('main button:not([disabled])')).find((b) =>
          /draw deck/i.test(b.textContent ?? ''),
        ) as HTMLButtonElement | undefined;
        if (deckBtn) {
          deckBtn.click();
          return true;
        }
        const faceUp = document.querySelector('main button[data-faceup]:not([disabled])') as HTMLButtonElement | null;
        if (faceUp) {
          faceUp.click();
          return true;
        }
        return false;
      });
      if (acted) break;
    }
    await s1Page.waitForTimeout(20);
  }
}

test.describe('Phase (c) Batch M4-E1 board & strategy games E2E, reconnect & 21-viewport matrix', () => {
  test('plays Splendor, Azul, Cluedo, and Ticket to Ride across 3 sessions', async ({ browser }) => {
    test.setTimeout(300000);
    const sessions = await setupPlayers(browser, 3);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Splendor + 21-viewport matrix + Disconnect & Reconnect
      await launchGameFromLobby(pages, /\bSplendor\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await s1.page.reload();
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByText(/Splendor/i).first()).toBeVisible({ timeout: 10000 });
      await playSplendorToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 2. Azul + 21-viewport matrix
      await launchGameFromLobby(pages, /\bAzul\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playAzulToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 3. Cluedo + 21-viewport matrix
      await launchGameFromLobby(pages, /\bCluedo\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playCluedoToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 4. Ticket to Ride + 21-viewport matrix
      await launchGameFromLobby(pages, /Ticket to Ride/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playTicketToRideToEnd(pages, s1.page);
      await returnToLobby(pages);
    } finally {
      await Promise.all(sessions.map((s) => s.context.close()));
    }
  });
});

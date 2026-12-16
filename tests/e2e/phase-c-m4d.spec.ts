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

async function getActivePage(pages: Page[]): Promise<Page | null> {
  for (const p of pages) {
    const isTurn = await p.evaluate(() => /your turn|mill!/i.test(document.body.innerText));
    if (isTurn) return p;
  }
  return null;
}

async function playGomokuWin(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 9; step++) {
    if (await isGameDone(s1Page)) break;
    const active = await getActivePage(pages);
    if (!active) {
      await s1Page.waitForTimeout(30);
      continue;
    }
    const isP0 = active === pages[0];
    const col = Math.floor(step / 2);
    const cell = isP0 ? col : 15 + col;
    await active.locator(`button[data-cell="${cell}"]`).click();
    await s1Page.waitForTimeout(30);
  }
}

async function playHexWin(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 17; step++) {
    if (await isGameDone(s1Page)) break;
    const active = await getActivePage(pages);
    if (!active) {
      await s1Page.waitForTimeout(30);
      continue;
    }
    const isP0 = active === pages[0];
    const row = Math.floor(step / 2);
    const cell = row * 9 + (isP0 ? 0 : 1);
    await active.locator(`svg circle[data-cell="${cell}"]`).dispatchEvent('click');
    await s1Page.waitForTimeout(30);
  }
}

async function playQuoridorWin(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 40; step++) {
    if (await isGameDone(s1Page)) break;
    for (let pIdx = 0; pIdx < pages.length; pIdx++) {
      const p = pages[pIdx]!;
      const moved = await p.evaluate((playerIdx) => {
        if (!/your turn/i.test(document.body.innerText)) return false;
        const btns = Array.from(document.querySelectorAll('main button[data-cell]:not([disabled])')) as HTMLButtonElement[];
        if (btns.length === 0) return false;
        btns.sort((a, b) => {
          const ac = parseInt(a.getAttribute('data-cell') ?? '0', 10);
          const bc = parseInt(b.getAttribute('data-cell') ?? '0', 10);
          return playerIdx === 0 ? bc - ac : ac - bc;
        });
        btns[0]!.click();
        return true;
      }, pIdx);
      if (moved) break;
    }
    await s1Page.waitForTimeout(20);
  }
}

async function playBlokusPassPass(pages: Page[], s1Page: Page) {
  for (let i = 0; i < 6; i++) {
    if (await isGameDone(s1Page)) break;
    const active = await getActivePage(pages);
    if (active) {
      await active.getByRole('button', { name: /^pass$/i }).click();
    }
    await s1Page.waitForTimeout(30);
  }
}

async function playDominoesToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 300; step++) {
    if (await isGameDone(s1Page)) break;
    await Promise.all(
      pages.map((p) =>
        p.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('main button:not([disabled])')) as HTMLButtonElement[];
          if (btns.length > 0) btns[0]!.click();
        }),
      ),
    );
    await s1Page.waitForTimeout(15);
  }
}

async function playNineMensMorrisToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 400; step++) {
    if (await isGameDone(s1Page)) break;
    for (let pIdx = 0; pIdx < pages.length; pIdx++) {
      const p = pages[pIdx]!;
      const action = await p.evaluate((playerIdx) => {
        const txt = document.body.innerText;
        if (/mill!/i.test(txt)) {
          const opp = Array.from(document.querySelectorAll(`main svg circle[data-owner="${1 - playerIdx}"]`)) as SVGCircleElement[];
          if (opp.length > 0) {
            opp[Math.floor(Math.random() * opp.length)]!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          }
          return 'done';
        }
        if (/place a piece/i.test(txt)) {
          const empty = Array.from(document.querySelectorAll('main svg circle[data-owner=""]')) as SVGCircleElement[];
          if (empty.length > 0) {
            empty[Math.floor(Math.random() * empty.length)]!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          }
          return 'done';
        }
        if (/select and move/i.test(txt)) {
          const mine = Array.from(document.querySelectorAll(`main svg circle[data-owner="${playerIdx}"]`)) as SVGCircleElement[];
          const empty = Array.from(document.querySelectorAll('main svg circle[data-owner=""]')) as SVGCircleElement[];
          if (mine.length > 0 && empty.length > 0) {
            mine[Math.floor(Math.random() * mine.length)]!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
            return empty[Math.floor(Math.random() * empty.length)]!.getAttribute('data-point');
          }
        }
        return null;
      }, pIdx);
      if (action && action !== 'done') {
        await p.waitForTimeout(10);
        await p.evaluate((pt) => {
          const el = document.querySelector(`main svg circle[data-point="${pt}"]`);
          el?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        }, action);
      }
    }
    await s1Page.waitForTimeout(10);
  }
}

async function playSequenceToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 300; step++) {
    if (await isGameDone(s1Page)) break;
    for (const p of pages) {
      await p.evaluate(() => {
        if (!/your turn/i.test(document.body.innerText)) return;
        const cells = Array.from(document.querySelectorAll('main button[data-cell]:not([disabled])')) as HTMLButtonElement[];
        if (cells.length > 0) {
          cells[Math.floor(Math.random() * cells.length)]!.click();
        }
      });
    }
    await s1Page.waitForTimeout(10);
  }
}

test.describe('Phase (c) Batch M4-D board & strategy games E2E, reconnect & 21-viewport matrix', () => {
  test('plays Gomoku, Nine Mens Morris, Hex, Quoridor, Blokus, Dominoes, and Sequence across 2 sessions', async ({
    browser,
  }) => {
    test.setTimeout(300000);
    const sessions = await setupPlayers(browser, 2);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Gomoku + 21-viewport matrix + Disconnect & Reconnect
      await launchGameFromLobby(pages, /Gomoku/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await s1.page.reload();
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByText(/Gomoku/i).first()).toBeVisible({ timeout: 10000 });
      await playGomokuWin(pages, s1.page);
      await returnToLobby(pages);

      // 2. Hex + 21-viewport matrix
      await launchGameFromLobby(pages, /\bHex\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playHexWin(pages, s1.page);
      await returnToLobby(pages);

      // 3. Quoridor
      await launchGameFromLobby(pages, /Quoridor/i, 'main');
      await playQuoridorWin(pages, s1.page);
      await returnToLobby(pages);

      // 4. Blokus
      await launchGameFromLobby(pages, /Blokus/i, 'main');
      await playBlokusPassPass(pages, s1.page);
      await returnToLobby(pages);

      // 5. Dominoes
      await launchGameFromLobby(pages, /Dominoes/i, 'main');
      await playDominoesToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 6. Nine Men's Morris
      await launchGameFromLobby(pages, /Nine Men/i, 'main');
      await playNineMensMorrisToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 7. Sequence
      await launchGameFromLobby(pages, /Sequence/i, 'main');
      await playSequenceToEnd(pages, s1.page);
      await returnToLobby(pages);
    } finally {
      await Promise.all(sessions.map((s) => s.context.close()));
    }
  });
});

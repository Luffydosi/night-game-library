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
  let p0Count = 0;
  let p1Count = 0;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (await isGameDone(s1Page)) break;
    const active = await getActivePage(pages);
    if (!active) {
      await s1Page.waitForTimeout(30);
      continue;
    }
    const isP0 = active === pages[0];
    const col = isP0 ? p0Count : p1Count;
    const cell = isP0 ? col : 15 + col;
    const clicked = await active.evaluate((c) => {
      const el = document.querySelector(`main svg circle[data-cell="${c}"][data-owner=""]`);
      if (!el) return false;
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return true;
    }, cell);
    if (clicked) {
      if (isP0) p0Count++;
      else p1Count++;
    }
    await s1Page.waitForTimeout(30);
  }
}

async function playHexWin(pages: Page[], s1Page: Page) {
  let p0Row = 0;
  let p1Row = 0;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (await isGameDone(s1Page)) break;
    const active = await getActivePage(pages);
    if (!active) {
      await s1Page.waitForTimeout(30);
      continue;
    }
    const isP0 = active === pages[0];
    const row = isP0 ? p0Row : p1Row;
    const cell = row * 9 + (isP0 ? 0 : 1);
    await active.locator(`svg circle[data-cell="${cell}"]`).dispatchEvent('click');
    if (isP0) p0Row++;
    else p1Row++;
    await s1Page.waitForTimeout(30);
  }
}

async function playQuoridorWin(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 60; step++) {
    if (await isGameDone(s1Page)) break;
    for (let pIdx = 0; pIdx < pages.length; pIdx++) {
      const p = pages[pIdx]!;
      const moved = await p.evaluate((playerIdx) => {
        if (!/your turn/i.test(document.body.innerText)) return false;
        const cells = Array.from(document.querySelectorAll('main svg rect[data-legal="1"]')) as SVGRectElement[];
        if (cells.length === 0) return false;
        cells.sort((a, b) => {
          const ac = parseInt(a.getAttribute('data-cell') ?? '0', 10);
          const bc = parseInt(b.getAttribute('data-cell') ?? '0', 10);
          return playerIdx === 0 ? bc - ac : ac - bc;
        });
        cells[0]!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        return true;
      }, pIdx);
      if (moved) break;
    }
    await s1Page.waitForTimeout(25);
  }
}

async function playBlokusPassPass(pages: Page[], s1Page: Page) {
  for (let i = 0; i < 10; i++) {
    if (await isGameDone(s1Page)) break;
    const active = await getActivePage(pages);
    if (active) {
      await active.getByRole('button', { name: /^pass$/i }).click();
    }
    await s1Page.waitForTimeout(40);
  }
}

async function playDominoesToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 300; step++) {
    if (await isGameDone(s1Page)) break;
    await Promise.all(
      pages.map((p) =>
        p.evaluate(() => {
          if (!/your turn/i.test(document.body.innerText)) return;
          const btns = Array.from(document.querySelectorAll('main button:not([disabled])')) as HTMLButtonElement[];
          if (btns.length > 0) btns[0]!.click();
        }),
      ),
    );
    await s1Page.waitForTimeout(20);
  }
}

async function playNineMensMorrisToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 500; step++) {
    if (await isGameDone(s1Page)) break;
    for (let pIdx = 0; pIdx < pages.length; pIdx++) {
      const p = pages[pIdx]!;
      const moved = await p.evaluate((playerIdx) => {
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
          const emptyIds = new Set(empty.map((e) => e.getAttribute('data-point')));
          if (mine.length === 3 && empty.length > 0) {
            mine[0]!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
            return empty[Math.floor(Math.random() * empty.length)]!.getAttribute('data-point');
          }
          for (const m of mine.sort(() => Math.random() - 0.5)) {
            const adj = (m.getAttribute('data-adj') ?? '').split(',').filter((id) => emptyIds.has(id));
            if (adj.length > 0) {
              m.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
              return adj[Math.floor(Math.random() * adj.length)]!;
            }
          }
        }
        return null;
      }, pIdx);
      if (moved && moved !== 'done') {
        await p.waitForTimeout(10);
        await p.evaluate((pt) => {
          document.querySelector(`main svg circle[data-point="${pt}"]`)?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        }, moved);
      }
    }
    await s1Page.waitForTimeout(20);
  }
}

async function playSequenceToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 300; step++) {
    if (await isGameDone(s1Page)) break;
    for (const p of pages) {
      const targetCell = await p.evaluate(() => {
        if (!/your turn/i.test(document.body.innerText)) return null;
        const handBtns = Array.from(document.querySelectorAll('main button[data-hand-idx]')) as HTMLButtonElement[];
        const cells = Array.from(document.querySelectorAll('main svg g[data-cell]')) as SVGGElement[];
        const emptyByLabel = new Map<string, string[]>();
        const emptyAll: string[] = [];
        const oppAll: string[] = [];
        for (const cell of cells) {
          const cid = cell.getAttribute('data-cell')!;
          const lbl = cell.getAttribute('data-label')!;
          const chip = cell.getAttribute('data-chip') ?? '';
          if (lbl === 'FREE') continue;
          if (!chip) {
            emptyAll.push(cid);
            const arr = emptyByLabel.get(lbl) ?? [];
            arr.push(cid);
            emptyByLabel.set(lbl, arr);
          } else {
            oppAll.push(cid);
          }
        }
        for (const hb of handBtns) {
          const code = hb.getAttribute('data-card-code') ?? '';
          if (code === 'JC' || code === 'JD') {
            if (emptyAll.length > 0) {
              hb.click();
              return emptyAll[0]!;
            }
          }
          const matches = emptyByLabel.get(code);
          if (matches && matches.length > 0) {
            hb.click();
            return matches[0]!;
          }
        }
        for (const hb of handBtns) {
          const code = hb.getAttribute('data-card-code') ?? '';
          if ((code === 'JS' || code === 'JH') && oppAll.length > 0) {
            hb.click();
            return oppAll[0]!;
          }
        }
        const discardBtn = Array.from(document.querySelectorAll('main button')).find((b) =>
          /discard dead/i.test(b.textContent ?? ''),
        ) as HTMLButtonElement | undefined;
        if (discardBtn) discardBtn.click();
        return null;
      });
      if (targetCell !== null) {
        await p.waitForTimeout(10);
        await p.evaluate((cid) => {
          document.querySelector(`main svg g[data-cell="${cid}"]`)?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        }, targetCell);
      }
    }
    await s1Page.waitForTimeout(25);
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

      // 3. Quoridor + 21-viewport matrix
      await launchGameFromLobby(pages, /Quoridor/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playQuoridorWin(pages, s1.page);
      await returnToLobby(pages);

      // 4. Blokus + 21-viewport matrix
      await launchGameFromLobby(pages, /Blokus/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playBlokusPassPass(pages, s1.page);
      await returnToLobby(pages);

      // 5. Dominoes + 21-viewport matrix
      await launchGameFromLobby(pages, /Dominoes/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playDominoesToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 6. Nine Men's Morris + 21-viewport matrix
      await launchGameFromLobby(pages, /Nine Men/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playNineMensMorrisToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 7. Sequence + 21-viewport matrix
      await launchGameFromLobby(pages, /Sequence/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playSequenceToEnd(pages, s1.page);
      await returnToLobby(pages);
    } finally {
      await Promise.all(sessions.map((s) => s.context.close()));
    }
  });
});

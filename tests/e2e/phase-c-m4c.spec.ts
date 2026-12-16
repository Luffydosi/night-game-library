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
    const isTurn = await p.evaluate(() => /your turn/i.test(document.body.innerText));
    if (isTurn) return p;
  }
  return null;
}

async function playChessFoolsMate(pages: Page[], s1Page: Page) {
  const moves: [string, string][] = [
    ['f2', 'f3'],
    ['e7', 'e5'],
    ['g2', 'g4'],
    ['d8', 'h4'],
  ];
  for (const [from, to] of moves) {
    if (await isGameDone(s1Page)) break;
    const active = await getActivePage(pages);
    if (!active) {
      await s1Page.waitForTimeout(50);
      continue;
    }
    await active.locator(`button[data-square="${from}"]`).click();
    await active.locator(`button[data-square="${to}"]`).click();
    await s1Page.waitForTimeout(50);
  }
}

async function playGoPassPass(pages: Page[], s1Page: Page) {
  for (let i = 0; i < 10; i++) {
    if (await isGameDone(s1Page)) break;
    const active = await getActivePage(pages);
    if (active) {
      await active.getByRole('button', { name: /^pass$/i }).click();
    }
    await s1Page.waitForTimeout(50);
  }
}

async function playBattleshipToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 250; step++) {
    if (await isGameDone(s1Page)) break;
    const active = await getActivePage(pages);
    if (active) {
      const cell = active.locator('[data-cell]:not([data-fired="true"])').first();
      if ((await cell.count()) > 0) {
        await cell.click();
      }
    }
    await s1Page.waitForTimeout(15);
  }
}

async function playLegalButtonsToEnd(pages: Page[], s1Page: Page, maxSteps = 1500) {
  for (let step = 0; step < maxSteps; step++) {
    if (await isGameDone(s1Page)) break;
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
    await s1Page.waitForTimeout(10);
  }
}

async function playChineseCheckersToEnd(pages: Page[], s1Page: Page, maxSteps = 400) {
  for (let step = 0; step < maxSteps; step++) {
    if (await isGameDone(s1Page)) break;
    for (let pIdx = 0; pIdx < pages.length; pIdx++) {
      const p = pages[pIdx]!;
      const isTurn = await p.evaluate(() => /your turn/i.test(document.body.innerText));
      if (!isTurn) continue;
      let moved = false;
      for (let attempt = 0; attempt < 10 && !moved; attempt++) {
        const fromDist = await p.evaluate(({ playerIdx, attempt }) => {
          const targetY = playerIdx === 0 ? 112 : -112;
          const pegs = Array.from(document.querySelectorAll(`main svg circle[data-owner="${playerIdx}"]`)) as SVGCircleElement[];
          if (pegs.length === 0) return null;
          pegs.sort((a, b) => {
            const ad = Math.hypot(parseFloat(a.getAttribute('cx') ?? '0'), parseFloat(a.getAttribute('cy') ?? '0') - targetY);
            const bd = Math.hypot(parseFloat(b.getAttribute('cx') ?? '0'), parseFloat(b.getAttribute('cy') ?? '0') - targetY);
            return bd - ad;
          });
          const peg = pegs[attempt % pegs.length]!;
          peg.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          return Math.hypot(parseFloat(peg.getAttribute('cx') ?? '0'), parseFloat(peg.getAttribute('cy') ?? '0') - targetY);
        }, { playerIdx: pIdx, attempt });
        if (fromDist === null) break;
        await p.waitForTimeout(10);
        moved = await p.evaluate(({ playerIdx, fromDist, attempt }) => {
          const targetY = playerIdx === 0 ? 112 : -112;
          const reachable = Array.from(document.querySelectorAll('main svg circle[data-reachable="true"]')) as SVGCircleElement[];
          if (reachable.length === 0) return false;
          reachable.sort((a, b) => {
            const ad = Math.hypot(parseFloat(a.getAttribute('cx') ?? '0'), parseFloat(a.getAttribute('cy') ?? '0') - targetY);
            const bd = Math.hypot(parseFloat(b.getAttribute('cx') ?? '0'), parseFloat(b.getAttribute('cy') ?? '0') - targetY);
            return ad - bd;
          });
          const best = reachable[0]!;
          const bestDist = Math.hypot(parseFloat(best.getAttribute('cx') ?? '0'), parseFloat(best.getAttribute('cy') ?? '0') - targetY);
          if (bestDist < fromDist || attempt >= 8) {
            best.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
            return true;
          }
          return false;
        }, { playerIdx: pIdx, fromDist, attempt });
      }
      if (moved) break;
    }
    await s1Page.waitForTimeout(5);
  }
}

async function playDraughtsToEnd(pages: Page[], s1Page: Page, maxSteps = 1200) {
  for (let step = 0; step < maxSteps; step++) {
    if (await isGameDone(s1Page)) break;
    for (let pIdx = 0; pIdx < pages.length; pIdx++) {
      const p = pages[pIdx]!;
      const pick = await p.evaluate((playerIdx) => {
        if (!/your turn/i.test(document.body.innerText)) return null;
        const pieces = Array.from(document.querySelectorAll(`main button[data-owner="${playerIdx}"]`)) as HTMLButtonElement[];
        if (pieces.length === 0) return null;
        const allMoves: { piece: HTMLButtonElement; targetSq: number; isJump: boolean }[] = [];
        for (const piece of pieces) {
          const sq = parseInt(piece.getAttribute('data-square') ?? '-1', 10);
          if (sq < 0) continue;
          const isKing = (piece.textContent ?? '').includes('K');
          const offs = isKing
            ? [18, 14, -18, -14, 9, 7, -9, -7]
            : playerIdx === 0
              ? [18, 14, 9, 7]
              : [-18, -14, -9, -7];
          const col = sq % 8;
          for (const off of offs) {
            const tSq = sq + off;
            if (tSq < 0 || tSq >= 64) continue;
            const isJump = Math.abs(off) > 10;
            const tCol = tSq % 8;
            if (Math.abs(tCol - col) !== (isJump ? 2 : 1)) continue;
            const target = document.querySelector(`main button[data-square="${tSq}"][data-owner=""]`);
            if (!target) continue;
            if (isJump) {
              const mid = document.querySelector(`main button[data-square="${sq + off / 2}"][data-owner="${1 - playerIdx}"]`);
              if (!mid) continue;
            }
            allMoves.push({ piece, targetSq: tSq, isJump });
          }
        }
        const jumps = allMoves.filter((m) => m.isJump);
        const pool = jumps.length > 0 ? jumps : allMoves;
        if (pool.length === 0) return null;
        const chosen = pool[Math.floor(Math.random() * pool.length)]!;
        chosen.piece.click();
        return chosen.targetSq;
      }, pIdx);
      if (pick === null) continue;
      await p.waitForTimeout(10);
      await p.evaluate((targetSq) => {
        const target = document.querySelector(`main button[data-square="${targetSq}"][data-owner=""]`) as HTMLButtonElement | null;
        target?.click();
      }, pick);
      break;
    }
    await s1Page.waitForTimeout(10);
  }
}

test.describe('Phase (c) Batch M4-C board & strategy games E2E, reconnect & 21-viewport matrix', () => {
  test('plays Chinese Checkers, Battleship, Chess, Draughts, Othello, Backgammon, Mancala, and Go across 2 sessions', async ({
    browser,
  }) => {
    test.setTimeout(300000);
    const sessions = await setupPlayers(browser, 2);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Chinese Checkers + 21-viewport matrix + Disconnect & Reconnect
      await launchGameFromLobby(pages, /Chinese Checkers/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await s1.page.reload();
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByText(/Chinese Checkers/i).first()).toBeVisible({ timeout: 10000 });
      await playChineseCheckersToEnd(pages, s1.page, 6);
      if (!(await isGameDone(s1.page))) {
        const active = await getActivePage(pages);
        if (active) await active.getByRole('button', { name: /^resign$/i }).click();
      }
      await returnToLobby(pages);

      // 2. Battleship + 21-viewport matrix
      await launchGameFromLobby(pages, /Battleship/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playBattleshipToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 3. Chess (Fool's Mate)
      await launchGameFromLobby(pages, /\bChess\b/i, 'main');
      await playChessFoolsMate(pages, s1.page);
      await returnToLobby(pages);

      // 4. Draughts
      await launchGameFromLobby(pages, /Draughts/i, 'main');
      await playDraughtsToEnd(pages, s1.page, 800);
      await returnToLobby(pages);

      // 5. Othello
      await launchGameFromLobby(pages, /Othello/i, 'main');
      await playLegalButtonsToEnd(pages, s1.page, 200);
      await returnToLobby(pages);

      // 6. Backgammon
      await launchGameFromLobby(pages, /Backgammon/i, 'main');
      await playLegalButtonsToEnd(pages, s1.page, 1500);
      await returnToLobby(pages);

      // 7. Mancala
      await launchGameFromLobby(pages, /Mancala/i, 'main');
      await playLegalButtonsToEnd(pages, s1.page, 300);
      await returnToLobby(pages);

      // 8. Go (Pass-Pass)
      await launchGameFromLobby(pages, /\bGo\b/i, 'main');
      await playGoPassPass(pages, s1.page);
      await returnToLobby(pages);
    } finally {
      await Promise.all(sessions.map((s) => s.context.close()));
    }
  });
});

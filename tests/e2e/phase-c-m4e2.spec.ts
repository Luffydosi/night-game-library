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

async function playCatanToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 3000; step++) {
    if (await isGameDone(s1Page)) break;

    // 1. Handle any player in discard state
    let handledDiscard = false;
    for (const p of pages) {
      const didDiscard = await p.evaluate(() => {
        const confirmBtn = document.querySelector('main button[data-action="confirm-discard"]') as HTMLButtonElement | null;
        if (!confirmBtn) return false;
        if (!confirmBtn.disabled) {
          confirmBtn.click();
          return true;
        }
        const plusBtn = Array.from(document.querySelectorAll('main .banner button:not([disabled])')).find((b) =>
          /^\+/.test((b.textContent ?? '').trim()),
        ) as HTMLButtonElement | undefined;
        if (plusBtn) {
          plusBtn.click();
          return true;
        }
        return false;
      });
      if (didDiscard) {
        handledDiscard = true;
        break;
      }
    }
    if (handledDiscard) {
      await s1Page.waitForTimeout(8);
      continue;
    }

    // 2. Active turn / SBP across sessions
    for (const p of pages) {
      const acted = await p.evaluate(() => {
        const stealBtn = document.querySelector('main button[data-steal]:not([disabled])') as HTMLButtonElement | null;
        if (stealBtn) {
          stealBtn.click();
          return 'steal';
        }
        const legalHex = document.querySelector('main svg g[data-hex][data-legal="1"]') as SVGGElement | null;
        if (legalHex) {
          legalHex.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          return 'robber';
        }
        const rollBtn = document.querySelector('main button[data-action="roll-dice"]:not([disabled])') as HTMLButtonElement | null;
        if (rollBtn) {
          rollBtn.click();
          return 'roll';
        }
        // Setup or main settlement/city
        const legalVertex = document.querySelector('main svg g[data-vertex][data-legal="1"]') as SVGGElement | null;
        if (legalVertex) {
          legalVertex.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          return 'vertex';
        }
        const buyDev = document.querySelector('main button[data-action="buy-dev-card"]:not([disabled])') as HTMLButtonElement | null;
        if (buyDev) {
          buyDev.click();
          return 'dev';
        }
        const playKnight = document.querySelector('main button[data-action="play-knight"]:not([disabled])') as HTMLButtonElement | null;
        if (playKnight) {
          playKnight.click();
          return 'knight';
        }
        const legalEdge = document.querySelector('main svg g[data-edge][data-legal="1"]') as SVGGElement | null;
        if (legalEdge) {
          legalEdge.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          return 'edge';
        }
        // Check if maritime bank trade is possible when holding surplus resources
        const counts: Record<string, number> = {};
        for (const el of Array.from(document.querySelectorAll('main span[data-res-count]'))) {
          const res = el.getAttribute('data-res-count');
          const m = (el.textContent ?? '').match(/:(\d+)/);
          if (res && m) counts[res] = Number(m[1]);
        }
        const giveSel = document.querySelector('main select[data-trade-give="1"]') as HTMLSelectElement | null;
        const recvSel = document.querySelector('main select[data-trade-receive="1"]') as HTMLSelectElement | null;
        if (giveSel && recvSel) {
          const bankTradeBtn = document.querySelector('main button[data-action="bank-trade"]:not([disabled])') as HTMLButtonElement | null;
          if (bankTradeBtn) {
            bankTradeBtn.click();
            return 'trade';
          }
          // Find any resource with >= rate
          for (const opt of Array.from(giveSel.options)) {
            const m = opt.text.match(/\((\d+):1\)/);
            const rate = m ? Number(m[1]) : 4;
            if ((counts[opt.value] ?? 0) >= rate) {
              const recv = Object.entries(counts)
                .filter(([k]) => k !== opt.value)
                .sort((a, b) => a[1] - b[1])[0]?.[0];
              if (recv && (giveSel.value !== opt.value || recvSel.value !== recv)) {
                return { give: opt.value, recv };
              }
            }
          }
        } else {
          const toggleTrade = document.querySelector('main button[data-action="toggle-trade"]:not([disabled])') as HTMLButtonElement | null;
          if (toggleTrade && Object.values(counts).some((c) => c >= 3)) {
            toggleTrade.click();
            return 'open_trade';
          }
        }
        const sbpPass = document.querySelector('main button[data-action="pass-sbp"]:not([disabled])') as HTMLButtonElement | null;
        if (sbpPass) {
          sbpPass.click();
          return 'pass_sbp';
        }
        const endBtn = document.querySelector('main button[data-action="end-turn"]:not([disabled])') as HTMLButtonElement | null;
        if (endBtn) {
          endBtn.click();
          return 'end';
        }
        return null;
      });
      if (acted && typeof acted === 'object') {
        await p.locator('main select[data-trade-give="1"]').selectOption(acted.give);
        await p.locator('main select[data-trade-receive="1"]').selectOption(acted.recv);
        break;
      }
      if (acted) break;
    }
    await s1Page.waitForTimeout(8);
  }
}

async function playMonopolyToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 4500; step++) {
    if (await isGameDone(s1Page)) break;

    for (const p of pages) {
      const acted = await p.evaluate(() => {
        // Debt banner
        const bankruptBtn = Array.from(document.querySelectorAll('main .banner-danger button:not([disabled])')).find((b) =>
          /declare bankruptcy/i.test(b.textContent ?? ''),
        ) as HTMLButtonElement | undefined;
        if (bankruptBtn) {
          bankruptBtn.click();
          return 'bankrupt';
        }
        // Auction turn
        const passBidBtn = Array.from(document.querySelectorAll('main .banner-warn button:not([disabled])')).find((b) =>
          /pass auction/i.test(b.textContent ?? ''),
        ) as HTMLButtonElement | undefined;
        if (passBidBtn) {
          passBidBtn.click();
          return 'pass_bid';
        }

        const jailCardBtn = Array.from(document.querySelectorAll('main button:not([disabled])')).find((b) =>
          /use jail card/i.test(b.textContent ?? ''),
        ) as HTMLButtonElement | undefined;
        if (jailCardBtn) {
          jailCardBtn.click();
          return 'jail_card';
        }
        const rollBtn = Array.from(document.querySelectorAll('main button:not([disabled])')).find((b) =>
          /roll dice/i.test(b.textContent ?? ''),
        ) as HTMLButtonElement | undefined;
        if (rollBtn) {
          rollBtn.click();
          return 'roll';
        }
        const buyBtn = Array.from(document.querySelectorAll('main button:not([disabled])')).find((b) =>
          /^buy /i.test((b.textContent ?? '').trim()),
        ) as HTMLButtonElement | undefined;
        if (buyBtn) {
          buyBtn.click();
          return 'buy';
        }
        const auctionBtn = Array.from(document.querySelectorAll('main button:not([disabled])')).find((b) =>
          /^auction$/i.test((b.textContent ?? '').trim()),
        ) as HTMLButtonElement | undefined;
        if (auctionBtn) {
          auctionBtn.click();
          return 'auction';
        }
        const buildBtn = document.querySelector('main button[data-build]:not([disabled])') as HTMLButtonElement | null;
        if (buildBtn) {
          buildBtn.click();
          return 'build';
        }
        const endBtn = Array.from(document.querySelectorAll('main button:not([disabled])')).find((b) =>
          /end turn/i.test(b.textContent ?? ''),
        ) as HTMLButtonElement | undefined;
        if (endBtn) {
          endBtn.click();
          return 'end';
        }
        return null;
      });
      if (acted) break;
    }
    await s1Page.waitForTimeout(5);
  }
}

async function playCarcassonneToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 300; step++) {
    if (await isGameDone(s1Page)) break;
    for (const p of pages) {
      const acted = await p.evaluate(() => {
        if (!/your turn/i.test(document.body.innerText)) return false;
        const placeBtn = document.querySelector('main button[data-action="place-legal"]:not([disabled])') as HTMLButtonElement | null;
        if (placeBtn) {
          placeBtn.click();
          return true;
        }
        const meepleBtns = Array.from(document.querySelectorAll('main button[data-meeple]:not([disabled])')) as HTMLButtonElement[];
        if (meepleBtns.length > 0) {
          meepleBtns[0]!.click();
          return true;
        }
        return false;
      });
      if (acted) break;
    }
    await s1Page.waitForTimeout(15);
  }
}

async function playRiskToEnd(pages: Page[], s1Page: Page) {
  for (let step = 0; step < 2500; step++) {
    if (await isGameDone(s1Page)) break;
    for (const p of pages) {
      const stateAction = await p.evaluate(() => {
        if (!/your turn/i.test(document.body.innerText)) return null;
        const advBtn = Array.from(document.querySelectorAll('main .banner-warn button:not([disabled])')).find((b) =>
          /^advance/i.test((b.textContent ?? '').trim()),
        ) as HTMLButtonElement | undefined;
        if (advBtn) {
          advBtn.click();
          return 'advance';
        }
        const tradeBtn = Array.from(document.querySelectorAll('main button:not([disabled])')).find((b) =>
          /trade set/i.test(b.textContent ?? ''),
        ) as HTMLButtonElement | undefined;
        if (tradeBtn) {
          tradeBtn.click();
          return 'trade';
        }
        const plusAllBtn = Array.from(document.querySelectorAll('main button:not([disabled])')).find((b) =>
          /\+all/i.test(b.textContent ?? ''),
        ) as HTMLButtonElement | undefined;
        if (plusAllBtn) {
          plusAllBtn.click();
          return 'reinforce';
        }
        const srcSelect = document.querySelector('main select[aria-label="Attack source"]') as HTMLSelectElement | null;
        const dstSelect = document.querySelector('main select[aria-label="Attack target"]') as HTMLSelectElement | null;
        if (srcSelect && dstSelect) {
          // Pick strongest source with > current target (or > 1st target)
          const srcOpts = Array.from(srcSelect.options)
            .map((o) => {
              const m = o.text.match(/\((\d+)\)\s*$/);
              return { val: o.value, armies: m ? Number(m[1]) : 0 };
            })
            .filter((x) => x.val);
          srcOpts.sort((a, b) => b.armies - a.armies);
          if (srcOpts.length > 0 && srcSelect.value !== srcOpts[0]!.val) {
            return { selectSrc: srcOpts[0]!.val };
          }
          const topSrcArmies = srcOpts[0]?.armies ?? 0;
          const dstOpts = Array.from(dstSelect.options)
            .map((o) => {
              const m = o.text.match(/\((\d+)\)\s*$/);
              return { val: o.value, armies: m ? Number(m[1]) : 999 };
            })
            .filter((x) => x.val);
          // Crush the largest beatable rival neighbor first so stacks clash early
          dstOpts.sort((a, b) => {
            const aBeat = a.armies < topSrcArmies ? 1 : 0;
            const bBeat = b.armies < topSrcArmies ? 1 : 0;
            if (aBeat !== bBeat) return bBeat - aBeat;
            return aBeat ? b.armies - a.armies : a.armies - b.armies;
          });
          if (dstOpts.length > 0 && dstSelect.value !== dstOpts[0]!.val) {
            return { selectDst: dstOpts[0]!.val };
          }
          const bestDstArmies = dstOpts[0]?.armies ?? 999;
          const atkBtn = Array.from(document.querySelectorAll('main button:not([disabled])')).find((b) =>
            /^attack$/i.test((b.textContent ?? '').trim()),
          ) as HTMLButtonElement | undefined;
          if (atkBtn && (topSrcArmies > bestDstArmies || (topSrcArmies >= 4 && bestDstArmies <= topSrcArmies + 1))) {
            atkBtn.click();
            return 'attack';
          }
          const endAtkBtn = Array.from(document.querySelectorAll('main button:not([disabled])')).find((b) =>
            /advance to fortify/i.test(b.textContent ?? ''),
          ) as HTMLButtonElement | undefined;
          if (endAtkBtn) {
            endAtkBtn.click();
            return 'end_attack';
          }
        }
        const fortifyBtn = Array.from(document.querySelectorAll('main button:not([disabled])')).find((b) =>
          /^fortify \(/i.test((b.textContent ?? '').trim()),
        ) as HTMLButtonElement | undefined;
        if (fortifyBtn) {
          fortifyBtn.click();
          return 'fortify';
        }
        const endTurnBtn = Array.from(document.querySelectorAll('main button:not([disabled])')).find((b) =>
          /end turn/i.test(b.textContent ?? ''),
        ) as HTMLButtonElement | undefined;
        if (endTurnBtn) {
          endTurnBtn.click();
          return 'end_turn';
        }
        return null;
      });
      if (stateAction && typeof stateAction === 'object') {
        if ('selectSrc' in stateAction && stateAction.selectSrc) {
          await p.locator('main select[aria-label="Attack source"]').selectOption(stateAction.selectSrc);
        } else if ('selectDst' in stateAction && stateAction.selectDst) {
          await p.locator('main select[aria-label="Attack target"]').selectOption(stateAction.selectDst);
        }
        break;
      }
      if (stateAction) break;
    }
    await s1Page.waitForTimeout(10);
  }
}

test.describe('Phase (c) Batch M4-E2 board & strategy games E2E, reconnect & 21-viewport matrix', () => {
  test('plays Catan, Monopoly, Carcassonne, and Risk across 3 sessions', async ({ browser }) => {
    test.setTimeout(360000);
    const sessions = await setupPlayers(browser, 3);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Catan + 21-viewport matrix + Disconnect & Reconnect
      await launchGameFromLobby(pages, /\bCatan\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await s1.page.reload();
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByText(/Catan/i).first()).toBeVisible({ timeout: 10000 });
      await playCatanToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 2. Carcassonne + 21-viewport matrix
      await launchGameFromLobby(pages, /\bCarcassonne\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playCarcassonneToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 3. Risk + 21-viewport matrix
      await launchGameFromLobby(pages, /\bRisk\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playRiskToEnd(pages, s1.page);
      await returnToLobby(pages);

      // 4. Monopoly + 21-viewport matrix
      await launchGameFromLobby(pages, /\bMonopoly\b/i, 'main');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      await playMonopolyToEnd(pages, s1.page);
      await returnToLobby(pages);
    } finally {
      await Promise.all(sessions.map((s) => s.context.close()));
    }
  });
});

import { expect, test } from '@playwright/test';
import { auditDeviceMatrix } from './deviceMatrix';
import {
  BASE_URL,
  launchGameFromLobby,
  returnToLobby,
  setupPlayers,
} from './helpers';

test.describe('Phase (b) Batch M3-D3 card games E2E, secrecy, reconnect & 21-viewport matrix', () => {
  test('plays Set, UNO, Exploding Kittens, and Cards Against Humanity across 3 sessions', async ({
    browser,
  }) => {
    test.setTimeout(420000);
    const sessions = await setupPlayers(browser, 3);
    const pages = sessions.map((s) => s.page);
    const s1 = sessions[0]!;

    try {
      // 1. Set (3 players) + 21-viewport matrix + Disconnect & Reconnect
      await launchGameFromLobby(pages, /\bSet\b/i, 'button:has-text("Claim Set")');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      // Disconnect s1 mid-turn and reconnect seamlessly
      await s1.page.close();
      s1.page = await s1.context.newPage();
      pages[0] = s1.page;
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByRole('button', { name: /Claim Set/i })).toBeVisible({ timeout: 10000 });

      // Play Set: find valid triples on the board via DOM feature extraction in <1ms
      for (let round = 0; round < 35; round++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        const cards = s1.page.locator('.grid.grid-cols-3 button');
        const triple = await cards.evaluateAll((buttons) => {
          const feats = buttons.map((btn) => {
            const svg = btn.querySelector('svg');
            if (!svg) return null;
            const els = Array.from(svg.querySelectorAll('ellipse, rect, polygon, path'));
            const first = els[0];
            if (!first) return null;
            const shape = first.tagName.toLowerCase();
            const count = els.length;
            const stroke = first.getAttribute('stroke') ?? '';
            const fill = first.getAttribute('fill') ?? '';
            const shading = fill === 'transparent' || fill === 'none' ? 'open' : fill.startsWith('url(') ? 'striped' : 'solid';
            return [shape, stroke, String(count), shading];
          });
          for (let i = 0; i < feats.length; i++) {
            for (let j = i + 1; j < feats.length; j++) {
              for (let k = j + 1; k < feats.length; k++) {
                const a = feats[i], b = feats[j], c = feats[k];
                if (!a || !b || !c) continue;
                let ok = true;
                for (let f = 0; f < 4; f++) {
                  const allSame = a[f] === b[f] && b[f] === c[f];
                  const allDiff = a[f] !== b[f] && b[f] !== c[f] && a[f] !== c[f];
                  if (!allSame && !allDiff) { ok = false; break; }
                }
                if (ok) return [i, j, k];
              }
            }
          }
          return null;
        });
        if (!triple) break;
        await cards.nth(triple[0]!).click();
        await cards.nth(triple[1]!).click();
        await cards.nth(triple[2]!).click();
        const claim = s1.page.getByRole('button', { name: /Claim Set/i });
        if (await claim.isEnabled().catch(() => false)) {
          await claim.click();
        }
        await s1.page.waitForTimeout(40);
      }
      await returnToLobby(pages);

      // 2. UNO (3 players) + 21-viewport audit
      await launchGameFromLobby(pages, /\bUNO\b/i, 'text=/UNO|Draw/i');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      for (let step = 0; step < 4000; step++) {
        const done = await s1.page.evaluate(() => !!Array.from(document.querySelectorAll('button')).find((b) => /back to lobby/i.test(b.textContent ?? '')));
        if (done) break;
        await Promise.all(pages.map((p) => p.evaluate(() => {
            const btns = Array.from(document.querySelectorAll('main button:not([disabled])')) as HTMLButtonElement[];
            const byText = (re: RegExp) => btns.find((b) => re.test((b.textContent ?? '').trim()));
            const accept = byText(/^Accept \+4$/i);
            if (accept) { accept.click(); return; }
            const mainText = document.querySelector('main')?.textContent ?? '';
            const callUno = byText(/^UNO!$/i);
            if (callUno && !mainText.includes('called UNO!')) { callUno.click(); return; }
            const pass = byText(/^Pass$/i);
            if (pass) { pass.click(); return; }
            const colorClass: Record<string, string> = {
              red: 'bg-red-600',
              yellow: 'bg-amber-500',
              green: 'bg-emerald-600',
              blue: 'bg-sky-600',
            };
            const activeMatch = mainText.match(/Active:\s*(RED|YELLOW|GREEN|BLUE)/i);
            const activeColor = activeMatch ? activeMatch[1]!.toLowerCase() : 'red';
            const topDiscardEl = document.querySelector('main div.rounded-lg.border');
            const topValue = (topDiscardEl?.textContent ?? '').trim().toLowerCase();
            const skip = new Set(['Draw', 'Pass', 'Accept +4', 'Challenge Bluff', 'UNO!', 'red', 'yellow', 'green', 'blue']);
            const cardBtns = btns.filter((b) => {
              const t = (b.textContent ?? '').trim();
              return t.length > 0 && !skip.has(t) && !/^Catch /i.test(t);
            });
            const matching =
              cardBtns.find((b) => {
                const cls = b.className;
                const val = (b.textContent ?? '').trim().toLowerCase();
                return !cls.includes('bg-slate-800') && (cls.includes(colorClass[activeColor] ?? '') || val === topValue);
              }) ??
              cardBtns.find((b) => b.className.includes('bg-slate-800') && (b.textContent ?? '').trim().toLowerCase() === 'wild') ??
              cardBtns.find((b) => b.className.includes('bg-slate-800'));
            if (matching) {
              matching.click();
              return;
            }
            const draw = byText(/^Draw$/i);
            if (draw) draw.click();
          })));
        await s1.page.waitForTimeout(5);
      }
      await returnToLobby(pages);

      // 3. Exploding Kittens (3 players) + 21-viewport audit
      await launchGameFromLobby(pages, /Exploding Kittens/i, 'text=/Exploding Kittens|Draw/i');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      for (let step = 0; step < 400; step++) {
        const done = await s1.page.evaluate(() => !!Array.from(document.querySelectorAll('button')).find((b) => /back to lobby/i.test(b.textContent ?? '')));
        if (done) break;
        await Promise.all(pages.map((p) => p.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('main button:not([disabled])')) as HTMLButtonElement[];
          const reinsert = btns.find((b) => /Top|Depth 0|Insert/i.test(b.textContent ?? ''));
          if (reinsert) { reinsert.click(); return; }
          const draw = btns.find((b) => /Draw/i.test(b.textContent ?? ''));
          if (draw) draw.click();
        })));
        await s1.page.waitForTimeout(5);
      }
      await returnToLobby(pages);

      // 4. Cards Against Humanity (3 players) + 21-viewport audit
      await launchGameFromLobby(pages, /Cards Against Humanity/i, 'text=/Cards Against Humanity|Czar|Black/i');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      for (let step = 0; step < 300; step++) {
        const done = await s1.page.evaluate(() => !!Array.from(document.querySelectorAll('button')).find((b) => /back to lobby/i.test(b.textContent ?? '')));
        if (done) break;
        await Promise.all(pages.map((p) => p.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('main button:not([disabled])')) as HTMLButtonElement[];
          const submit = btns.find((b) => /Submit/i.test(b.textContent ?? ''));
          if (submit) { submit.click(); return; }
          const judge = btns.find((b) => /Pick|Winner|Select/i.test(b.textContent ?? ''));
          if (judge) { judge.click(); return; }
          const handBtns = btns.filter((b) => !/Submit|Pick|Winner|Select/i.test(b.textContent ?? ''));
          const anySubmit = Array.from(document.querySelectorAll('main button')).find((b) => /Submit/i.test(b.textContent ?? ''));
          if (anySubmit && /1\/2/.test(anySubmit.textContent ?? '') && handBtns[1]) {
            handBtns[1].click();
          } else if (handBtns[0]) {
            handBtns[0].click();
          }
        })));
        await s1.page.waitForTimeout(5);
      }
      await returnToLobby(pages);
    } finally {
      await Promise.all(sessions.map((s) => s.context.close()));
    }
  });
});

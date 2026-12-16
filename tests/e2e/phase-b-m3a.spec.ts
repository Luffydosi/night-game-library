import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { auditDeviceMatrix } from './deviceMatrix';

const BASE_URL = 'http://127.0.0.1:8788';

async function createAuthedSession(
  browser: Browser,
  endpoint: '/api/auth/setup' | '/api/auth/register',
  payload: Record<string, unknown>
): Promise<{ context: BrowserContext; page: Page; userId: string }> {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 } });
  const res = await context.request.post(`${BASE_URL}${endpoint}`, {
    data: payload,
  });
  expect(res.ok()).toBeTruthy();
  const body = (await res.json()) as { user: { id: string } };
  const page = await context.newPage();
  await page.goto(BASE_URL);
  await page.waitForLoadState('networkidle');
  return { context, page, userId: body.user.id };
}

async function ensureBetaVisible(page: Page): Promise<void> {
  const betaBtn = page.getByRole('button', { name: /show beta/i }).first();
  if ((await betaBtn.count()) > 0 && (await betaBtn.isVisible().catch(() => false))) {
    const pressed = await betaBtn.getAttribute('aria-pressed');
    if (pressed !== 'true') {
      await betaBtn.click();
    }
  }
}

async function launchGameFromLobby(
  pages: Page[],
  gameNameRegex: RegExp
): Promise<void> {
  for (const p of pages) {
    const readyBtn = p.getByRole('button', { name: /tap ready/i }).first();
    if ((await readyBtn.count()) > 0 && (await readyBtn.isEnabled().catch(() => false))) {
      await readyBtn.click({ timeout: 3000 }).catch(() => {});
    }
  }

  let hostPage: Page | null = null;
  for (const p of pages) {
    const btn = p.getByRole('button', { name: gameNameRegex }).first();
    if ((await btn.count()) > 0 && (await btn.isEnabled().catch(() => false))) {
      hostPage = p;
      await btn.click({ timeout: 3000 });
      break;
    }
  }
  if (!hostPage) {
    for (const p of pages) {
      await ensureBetaVisible(p);
      const btn = p.getByRole('button', { name: gameNameRegex }).first();
      if ((await btn.count()) > 0 && (await btn.isEnabled().catch(() => false))) {
        hostPage = p;
        await btn.click({ timeout: 3000 });
        break;
      }
    }
  }
  expect(hostPage).not.toBeNull();

  const timerSelect = hostPage!.getByLabel(/Timer \/ Difficulty/i).first();
  if ((await timerSelect.count()) > 0 && (await timerSelect.isEnabled().catch(() => false))) {
    await timerSelect.selectOption('easy').catch(() => {});
  }

  const finalStart = hostPage!.getByRole('button', { name: /^Start /i }).first();
  await expect(finalStart).toBeEnabled({ timeout: 10000 });
  await finalStart.click();

  for (const p of pages) {
    await expect(p.getByTestId('prompt-stage')).toBeVisible({ timeout: 10000 });
  }
}

async function returnToLobby(pages: Page[]): Promise<void> {
  for (const p of pages) {
    const backBtn = p.getByRole('button', { name: /back to lobby/i }).first();
    await expect(backBtn).toBeVisible({ timeout: 10000 });
    await backBtn.click({ timeout: 3000 });
  }
  await expect(pages[0]!.getByRole('heading', { name: /Game Library/i })).toBeVisible({ timeout: 10000 });
}

async function safeClick(page: Page, selector: string, label: string): Promise<boolean> {
  const loc = page.locator(selector);
  const ready = await loc
    .evaluateAll((els) =>
      els.some((el) => {
        const b = el as HTMLButtonElement;
        const r = b.getBoundingClientRect();
        return !b.disabled && r.width > 0 && r.height > 0;
      })
    )
    .catch(() => false);
  if (!ready) return false;
  try {
    await loc.first().click({ timeout: 1500 });
    return true;
  } catch (err) {
    console.warn(`[safeClick:${label}]`, (err as Error).message);
    return false;
  }
}

test.describe('Phase (b) Batch M3-A E2E matrix & reconnect', () => {
  test('plays all 10 Batch M3-A games with separate sessions, Paranoia secrecy, reconnect, and 21-viewport audit', async ({
    browser,
  }) => {
    test.setTimeout(180000);
    const t0 = Date.now();
    const log = (msg: string) => console.log(`[m3a +${Math.round((Date.now() - t0) / 1000)}s] ${msg}`);

    const s1 = await createAuthedSession(browser, '/api/auth/setup', {
      username: 'alice',
      displayName: 'Alice',
      passphrase: 'alpha bravo charlie delta',
    });

    const inv2Res = await s1.context.request.post(`${BASE_URL}/api/invites`);
    expect(inv2Res.ok()).toBeTruthy();
    const { inviteCode: inv2 } = (await inv2Res.json()) as { inviteCode: string };
    const s2 = await createAuthedSession(browser, '/api/auth/register', {
      username: 'bob',
      displayName: 'Bob',
      passphrase: 'echo foxtrot golf hotel',
      inviteCode: inv2,
    });

    const inv3Res = await s1.context.request.post(`${BASE_URL}/api/invites`);
    expect(inv3Res.ok()).toBeTruthy();
    const { inviteCode: inv3 } = (await inv3Res.json()) as { inviteCode: string };
    const s3 = await createAuthedSession(browser, '/api/auth/register', {
      username: 'charlie',
      displayName: 'Charlie',
      passphrase: 'india juliet kilo lima',
      inviteCode: inv3,
    });

    try {
      await expect(s1.page.getByText(/Alice|Bob|Charlie/).first()).toBeVisible({ timeout: 10000 });
      log('3 players in lobby');

      // 1. Truth or Dare + 21-viewport matrix + mid-turn Disconnect & Reconnect
      await launchGameFromLobby([s1.page, s2.page, s3.page], /Truth or Dare/i);
      log('Truth or Dare launched -> auditing 21 viewports');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      log('Truth or Dare 21 viewports passed');

      for (const s of [s1, s2, s3]) {
        if (await safeClick(s.page, '[data-testid="tod-pick-truth"]', 'tod-init')) break;
      }
      await expect(s1.page.getByTestId('tod-complete')).toBeVisible({ timeout: 10000 });

      await s1.page.close();
      const reconnectedPage1 = await s1.context.newPage();
      await reconnectedPage1.goto(BASE_URL);
      await expect(reconnectedPage1.getByTestId('prompt-stage')).toBeVisible({ timeout: 10000 });
      s1.page = reconnectedPage1;
      log('Truth or Dare reconnect passed');

      for (let step = 0; step < 35; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const s of [s1, s2, s3]) {
          await safeClick(s.page, '[data-testid="tod-pick-truth"]', 'tod-truth');
          await safeClick(s.page, '[data-testid="tod-complete"]', 'tod-complete');
        }
        await s1.page.waitForTimeout(60);
      }
      await returnToLobby([s1.page, s2.page, s3.page]);
      log('Truth or Dare finished');

      // 2. Spin the Bottle + 21-viewport SVG bottle audit
      await launchGameFromLobby([s1.page, s2.page, s3.page], /Spin the Bottle/i);
      log('Spin the Bottle launched -> auditing 21 viewports');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      log('Spin the Bottle 21 viewports passed');

      for (let step = 0; step < 50; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const s of [s1, s2, s3]) {
          await safeClick(s.page, '[data-testid="spin-random"]', 'spin-random');
          await safeClick(s.page, '[data-testid="spin-complete"]', 'spin-complete');
        }
        await s1.page.waitForTimeout(60);
      }
      await returnToLobby([s1.page, s2.page, s3.page]);
      log('Spin the Bottle finished');

      // 3. Paranoia (3p secret whisper hide verification + 21-viewport audit)
      await launchGameFromLobby([s1.page, s2.page, s3.page], /Paranoia/i);
      const maskedCount = await Promise.all(
        [s1.page, s2.page, s3.page].map(async (p) =>
          (await p.getByText(/Secret whispered from/i).count()) > 0 ? 1 : 0
        )
      );
      expect(maskedCount.reduce((a, b) => a + b, 0)).toBe(1);
      log('Paranoia secret whisper mask verified -> auditing 21 viewports');
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      log('Paranoia 21 viewports passed');

      for (let step = 0; step < 50; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const s of [s1, s2, s3]) {
          await safeClick(s.page, '[data-testid^="para-point-"]', 'para-point');
          await safeClick(s.page, '[data-testid="para-flip"]', 'para-flip');
          if (await safeClick(s.page, '[data-testid="para-next"]', 'para-next')) break;
        }
        await s1.page.waitForTimeout(60);
      }
      await returnToLobby([s1.page, s2.page, s3.page]);
      log('Paranoia finished');

      // 4. Remaining 7 prompt games in M3-A
      const quickFlowGames: Array<{ name: RegExp; perPlayerSelector: string; nextTestId?: string; maxSteps?: number }> = [
        { name: /Never Have I Ever/i, perPlayerSelector: '[data-testid="nhie-have"]', nextTestId: 'nhie-next', maxSteps: 60 },
        { name: /Most Likely To/i, perPlayerSelector: '[data-testid^="mlt-vote-"]', nextTestId: 'mlt-next', maxSteps: 40 },
        { name: /Would You Rather/i, perPlayerSelector: '[data-testid="wyr-a"]', nextTestId: 'wyr-next', maxSteps: 40 },
        { name: /Yes or No/i, perPlayerSelector: '[data-testid="yn-yes"]', nextTestId: 'yn-next', maxSteps: 40 },
        { name: /This or That/i, perPlayerSelector: '[data-testid="tot-a"]', nextTestId: 'tot-next', maxSteps: 40 },
        { name: /Hot Takes/i, perPlayerSelector: '[data-testid="ht-agree"]', nextTestId: 'ht-next', maxSteps: 35 },
        { name: /Hot Seat/i, perPlayerSelector: '[data-testid="hs-answer"]', maxSteps: 45 },
      ];

      for (const spec of quickFlowGames) {
        log(`Launching ${spec.name}`);
        await launchGameFromLobby([s1.page, s2.page, s3.page], spec.name);
        for (let step = 0; step < (spec.maxSteps ?? 40); step++) {
          if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
          for (const s of [s1, s2, s3]) {
            await safeClick(s.page, spec.perPlayerSelector, spec.perPlayerSelector);
          }
          if (spec.nextTestId) {
            await safeClick(s1.page, `[data-testid="${spec.nextTestId}"]`, spec.nextTestId);
          }
          await s1.page.waitForTimeout(60);
        }
        await returnToLobby([s1.page, s2.page, s3.page]);
        log(`Finished ${spec.name}`);
      }
    } finally {
      await s1.context.close();
      await s2.context.close();
      await s3.context.close();
    }
  });
});

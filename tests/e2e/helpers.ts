import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test';

export const BASE_URL = 'http://127.0.0.1:8788';

export interface E2ESession {
  context: BrowserContext;
  page: Page;
  userId: string;
}

export async function setupPlayers(
  browser: Browser,
  count: number
): Promise<E2ESession[]> {
  const accounts = [
    { username: 'alice', displayName: 'Alice', passphrase: 'alpha bravo charlie delta' },
    { username: 'bob', displayName: 'Bob', passphrase: 'echo foxtrot golf hotel' },
    { username: 'charlie', displayName: 'Charlie', passphrase: 'india juliet kilo lima' },
    { username: 'dana', displayName: 'Dana', passphrase: 'mike november oscar papa' },
    { username: 'eli', displayName: 'Eli', passphrase: 'quebec romeo sierra tango' },
  ];

  const sessions: E2ESession[] = [];
  const firstCtx = await browser.newContext({ viewport: { width: 393, height: 852 } });
  const setupRes = await firstCtx.request.post(`${BASE_URL}/api/auth/setup`, {
    data: accounts[0],
  });
  expect(setupRes.ok()).toBeTruthy();
  const setupBody = (await setupRes.json()) as { user: { id: string } };
  const p0 = await firstCtx.newPage();
  await p0.goto(BASE_URL);
  await p0.waitForLoadState('networkidle');
  sessions.push({ context: firstCtx, page: p0, userId: setupBody.user.id });

  for (let i = 1; i < count; i++) {
    const invRes = await firstCtx.request.post(`${BASE_URL}/api/invites`);
    expect(invRes.ok()).toBeTruthy();
    const { inviteCode } = (await invRes.json()) as { inviteCode: string };

    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 } });
    const regRes = await ctx.request.post(`${BASE_URL}/api/auth/register`, {
      data: { ...accounts[i]!, inviteCode },
    });
    expect(regRes.ok()).toBeTruthy();
    const regBody = (await regRes.json()) as { user: { id: string } };
    const page = await ctx.newPage();
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');
    sessions.push({ context: ctx, page, userId: regBody.user.id });
  }

  await expect(sessions[0]!.page.getByText(/Alice|Bob|Charlie/).first()).toBeVisible({ timeout: 10000 });
  return sessions;
}

export async function ensureBetaVisible(page: Page): Promise<void> {
  const betaBtn = page.getByRole('button', { name: /show beta/i }).first();
  if ((await betaBtn.count()) > 0 && (await betaBtn.isVisible().catch(() => false))) {
    const pressed = await betaBtn.getAttribute('aria-pressed');
    if (pressed !== 'true') {
      await betaBtn.click();
    }
  }
}

export async function launchGameFromLobby(
  pages: Page[],
  gameNameRegex: RegExp,
  expectedSelector = '[data-testid="prompt-stage"]'
): Promise<void> {
  for (const p of pages) {
    const readyBtn = p.getByRole('button', { name: /tap ready/i }).first();
    if ((await readyBtn.count()) > 0 && (await readyBtn.isEnabled({ timeout: 200 }).catch(() => false))) {
      await readyBtn.click({ timeout: 1500 }).catch(() => {});
    }
  }

  // Only the actual Host page has enabled game selection buttons AND renders the "Start <slug>" button
  let hostPage: Page | null = null;
  for (let attempt = 0; attempt < 25 && !hostPage; attempt++) {
    for (const p of pages) {
      let btn = p.getByRole('button', { name: gameNameRegex }).first();
      if ((await btn.count()) === 0) {
        await ensureBetaVisible(p);
        btn = p.getByRole('button', { name: gameNameRegex }).first();
      }
      if ((await btn.count()) > 0 && (await btn.isEnabled({ timeout: 200 }).catch(() => false))) {
        await btn.click({ timeout: 1500 }).catch(() => {});
        await p.waitForTimeout(100);
        const startBtn = p.getByRole('button', { name: /^Start /i }).first();
        if ((await startBtn.count()) > 0 && (await startBtn.isEnabled({ timeout: 500 }).catch(() => false))) {
          hostPage = p;
          break;
        }
      }
    }
    if (!hostPage) {
      await pages[0]!.waitForTimeout(100);
    }
  }
  expect(hostPage).not.toBeNull();

  const timerSelect = hostPage!.getByLabel(/Timer \/ Difficulty/i).first();
  if ((await timerSelect.count()) > 0 && (await timerSelect.isEnabled({ timeout: 200 }).catch(() => false))) {
    await timerSelect.selectOption('easy').catch(() => {});
  }

  const finalStart = hostPage!.getByRole('button', { name: /^Start /i }).first();
  await expect(finalStart).toBeEnabled({ timeout: 10000 });
  await finalStart.click();

  for (const p of pages) {
    await expect(p.locator(expectedSelector).first()).toBeVisible({ timeout: 10000 });
  }
}

export async function returnToLobby(pages: Page[]): Promise<void> {
  for (const p of pages) {
    const backBtn = p.getByRole('button', { name: /back to lobby/i }).first();
    await expect(backBtn).toBeVisible({ timeout: 10000 });
    await backBtn.click({ timeout: 3000 });
  }
  await expect(pages[0]!.getByRole('heading', { name: /Game Library/i })).toBeVisible({ timeout: 10000 });
}

export async function safeClick(page: Page, selector: string): Promise<boolean> {
  const loc = page.locator(selector);
  const idx = await loc
    .evaluateAll((els) =>
      els.findIndex((el) => {
        const b = el as HTMLButtonElement;
        const r = b.getBoundingClientRect();
        return !b.disabled && r.width > 0 && r.height > 0;
      })
    )
    .catch(() => -1);
  if (idx < 0) return false;
  try {
    await loc.nth(idx).click({ timeout: 1500 });
    return true;
  } catch {
    return false;
  }
}

export async function safeFill(page: Page, selector: string, value: string): Promise<boolean> {
  const loc = page.locator(selector);
  const ready = await loc
    .evaluateAll((els) =>
      els.some((el) => {
        const inp = el as HTMLInputElement;
        const r = inp.getBoundingClientRect();
        return !inp.disabled && r.width > 0 && r.height > 0 && inp.value.length === 0;
      })
    )
    .catch(() => false);
  if (!ready) return false;
  try {
    await loc.first().fill(value, { timeout: 1500 });
    return true;
  } catch {
    return false;
  }
}

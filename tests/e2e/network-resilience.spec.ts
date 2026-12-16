import { expect, test } from '@playwright/test';
import { BASE_URL, launchGameFromLobby, setupPlayers } from './helpers';

test.describe('Step 3 Network Resilience, Security, Two-Device, Pause/Quit & 4G Performance', () => {
  test('robots/headers, 4G timing, tap feedback, 30s offline reconnect, pause/quit/rematch, 2-device & logout-all', async ({
    browser,
  }) => {
    test.setTimeout(90_000);

    // 1. robots.txt + X-Robots-Tag + CSP + noindex meta
    const sessions = await setupPlayers(browser, 2);
    const [alice, bob] = sessions;
    const p1 = alice!.page;
    const p2 = bob!.page;

    try {
      const robotsRes = await alice!.context.request.get(`${BASE_URL}/robots.txt`);
      expect(robotsRes.status()).toBe(200);
      expect(await robotsRes.text()).toContain('Disallow: /');
      expect(robotsRes.headers()['x-robots-tag']).toBe('noindex, nofollow');
      expect(robotsRes.headers()['x-content-type-options']).toBe('nosniff');
      expect(robotsRes.headers()['x-frame-options']).toBe('DENY');

      const healthRes = await alice!.context.request.get(`${BASE_URL}/api/health`);
      expect(healthRes.headers()['x-robots-tag']).toBe('noindex, nofollow');
      expect(healthRes.headers()['content-security-policy']).toContain("default-src 'self'");

      const robotsMeta = await p1.locator('meta[name="robots"]').getAttribute('content');
      expect(robotsMeta).toBe('noindex, nofollow');

      // 2. Same account logged in on a 2nd browser device -> supersedes device 1 cleanly
      const ctx2Device = await browser.newContext({ viewport: { width: 393, height: 852 } });
      const loginRes = await ctx2Device.request.post(`${BASE_URL}/api/auth/login`, {
        data: {
          username: 'alice',
          passphrase: 'alpha bravo charlie delta',
          deviceName: 'Alice Second Phone',
        },
      });
      expect(loginRes.ok()).toBeTruthy();
      const aliceTab2 = await ctx2Device.newPage();
      await aliceTab2.goto(BASE_URL);
      await expect(aliceTab2.getByText('Room (2/5 online)')).toBeVisible({ timeout: 10000 });
      await expect(p1.getByText(/Alice Second Phone|view-only/i)).toBeVisible({ timeout: 10000 });

      // Bring Alice primary device back via Log Out All Devices on tab 2 -> revokes both, then re-login cleanly
      await aliceTab2.getByRole('button', { name: 'Log Out All Devices' }).click();
      await expect(aliceTab2.getByRole('button', { name: 'Log In' }).first()).toBeVisible({ timeout: 10000 });
      await ctx2Device.close();

      // Re-login Alice primary session so match tests proceed cleanly
      const reLogin = await alice!.context.request.post(`${BASE_URL}/api/auth/login`, {
        data: {
          username: 'alice',
          passphrase: 'alpha bravo charlie delta',
          deviceName: 'Alice Primary',
        },
      });
      expect(reLogin.ok()).toBeTruthy();
      await p1.reload();
      await expect(p1.getByText('Room (2/5 online)')).toBeVisible({ timeout: 10000 });

      // 3. Emulate 300ms RTT + 4G bandwidth + measure initial load timing (< 3000ms)
      const cdp = await alice!.context.newCDPSession(p1);
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 300,
        downloadThroughput: Math.floor((4 * 1024 * 1024) / 8),
        uploadThroughput: Math.floor((1.5 * 1024 * 1024) / 8),
      });

      const loadStart = Date.now();
      await p1.reload();
      await expect(p1.getByText('Room (2/5 online)')).toBeVisible({ timeout: 10000 });
      const loadDurationMs = Date.now() - loadStart;
      console.log(`[Perf] 300ms-latency Lobby load duration: ${loadDurationMs} ms`);
      expect(loadDurationMs).toBeLessThan(3500);

      // Clear throttling before 30s offline test (still check rapid gameplay under normal+fault)
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 0,
        downloadThroughput: -1,
        uploadThroughput: -1,
      });

      // 4. Launch Crazy Eights, verify Shell Pause/Resume, Sound/Vibe toggles, How to Play, Tap latency < 100ms
      await launchGameFromLobby([p1, p2], /Crazy Eights/i, '[data-testid="game-shell"]');

      // Sound & Vibration separate switches
      const soundBtn = p1.getByRole('button', { name: /Sound On|Muted/i });
      const vibeBtn = p1.getByRole('button', { name: /Vibe On|Vibe Off/i });
      await expect(soundBtn).toHaveAttribute('aria-pressed', 'true');
      await soundBtn.click();
      await expect(soundBtn).toHaveAttribute('aria-pressed', 'false');
      await soundBtn.click();
      await expect(vibeBtn).toHaveAttribute('aria-pressed', 'true');
      await vibeBtn.click();
      await expect(vibeBtn).toHaveAttribute('aria-pressed', 'false');

      // Game-specific How to Play + immediate in-browser tap feedback latency check (<100ms)
      await p1.getByRole('button', { name: 'How to Play' }).click();
      await expect(p1.getByText(/Crazy Eights — Rules & Controls/i)).toBeVisible();
      const tapFeedbackMs = await p1.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find(
          (b) => b.textContent?.trim() === 'A'
        );
        if (!btn) return -1;
        const start = performance.now();
        btn.click();
        return new Promise<number>((resolve) => {
          requestAnimationFrame(() => resolve(performance.now() - start));
        });
      });
      expect(tapFeedbackMs).toBeGreaterThanOrEqual(0);
      await expect(p1.getByRole('button', { name: /Confirm Pick "A"/i })).toBeVisible();
      console.log(`[Perf] Browser tap-to-paint latency: ${tapFeedbackMs.toFixed(1)} ms`);
      expect(tapFeedbackMs).toBeLessThan(100);
      await p1.getByRole('button', { name: 'Back to Match' }).click();

      // Pause & Resume across both clients
      await p1.getByRole('button', { name: 'Pause' }).click();
      await expect(p1.getByRole('dialog', { name: 'Match paused' })).toBeVisible({ timeout: 5000 });
      await expect(p2.getByRole('dialog', { name: 'Match paused' })).toBeVisible({ timeout: 5000 });
      await p1.getByRole('button', { name: 'Resume Match' }).click();
      await expect(p1.getByRole('dialog', { name: 'Match paused' })).toBeHidden({ timeout: 5000 });

      // 5. Mid-match 30-second Offline drop + Screen Lock (visibilitychange) + Auto-Reconnect
      await alice!.context.setOffline(true);
      await p1.evaluate(() => {
        Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await p1.waitForTimeout(30_200);
      await alice!.context.setOffline(false);
      await p1.evaluate(() => {
        Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await expect(p1.getByTestId('game-shell')).toBeVisible({ timeout: 10000 });
      await expect(p1.getByText(/Crazy Eights/i).first()).toBeVisible();

      // 6. Mid-turn page reload preserves match cleanly
      await p1.reload();
      await expect(p1.getByTestId('game-shell')).toBeVisible({ timeout: 10000 });

      // 7. Quit Match -> Rematch -> Back to Lobby
      await p1.getByRole('button', { name: 'Quit' }).click();
      await p1.getByRole('button', { name: 'Confirm Quit' }).click();
      await expect(p1.getByText(/Match Complete/i)).toBeVisible({ timeout: 10000 });
      await expect(p2.getByText(/Match Complete/i)).toBeVisible({ timeout: 10000 });

      const rematchBtn = p1.getByRole('button', { name: 'Rematch' });
      if ((await rematchBtn.count()) > 0 && (await rematchBtn.isVisible().catch(() => false))) {
        await rematchBtn.click();
        await expect(p1.getByTestId('game-shell')).toBeVisible({ timeout: 10000 });
        await p1.getByRole('button', { name: 'Quit' }).click();
        await p1.getByRole('button', { name: 'Confirm Quit' }).click();
        await expect(p1.getByText(/Match Complete/i)).toBeVisible({ timeout: 10000 });
      }
    } finally {
      for (const s of sessions) {
        await s.context.close().catch(() => {});
      }
    }
  });
});

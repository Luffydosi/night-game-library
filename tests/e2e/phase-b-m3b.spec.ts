import { expect, test } from '@playwright/test';
import { auditDeviceMatrix } from './deviceMatrix';
import {
  BASE_URL,
  launchGameFromLobby,
  returnToLobby,
  safeClick,
  safeFill,
  setupPlayers,
} from './helpers';

test.describe('Phase (b) Batch M3-B E2E matrix & reconnect', () => {
  test('plays all 8 Batch M3-B games across 3 sessions, checks Heads Up secrecy, reconnect, and 21-viewport audit', async ({
    browser,
  }) => {
    test.setTimeout(180000);
    const sessions = await setupPlayers(browser, 3);
    const [s1, s2, s3] = sessions as [typeof sessions[0], typeof sessions[0], typeof sessions[0]];

    try {
      // 1. Fibbage + 21-viewport audit + mid-turn Disconnect & Reconnect
      await launchGameFromLobby([s1.page, s2.page, s3.page], /Fibbage/i);
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      // Disconnect s1 mid-round and reconnect
      await s1.page.close();
      s1.page = await s1.context.newPage();
      await s1.page.goto(BASE_URL);
      await expect(s1.page.getByTestId('prompt-stage')).toBeVisible({ timeout: 10000 });

      for (let step = 0; step < 30; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const [idx, s] of [s1, s2, s3].entries()) {
          await safeFill(s.page, '[data-testid="fib-lie-input"]', `Bluff_${idx}_${step}`);
          await safeClick(s.page, '[data-testid="fib-submit-lie"]');
          await safeClick(s.page, '[data-testid^="fib-opt-"]');
        }
        await safeClick(s1.page, '[data-testid="fib-next"]');
        await s1.page.waitForTimeout(50);
      }
      await returnToLobby([s1.page, s2.page, s3.page]);

      // 2. Heads Up! (Verify Holder sees FOREHEAD CARD masked while Clue-Givers see real prompt!)
      await launchGameFromLobby([s1.page, s2.page, s3.page], /Heads Up/i);
      const maskedHolderCount = await Promise.all(
        [s1.page, s2.page, s3.page].map(async (p) =>
          (await p.getByText(/Secret card on your forehead/i).count()) > 0 ? 1 : 0
        )
      );
      expect(maskedHolderCount.reduce((a, b) => a + b, 0)).toBe(1);
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });

      for (let step = 0; step < 65; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const s of [s1, s2, s3]) {
          await safeClick(s.page, '[data-testid="hu-got-it"]');
        }
        await s1.page.waitForTimeout(35);
      }
      await returnToLobby([s1.page, s2.page, s3.page]);

      // 3. How Well Do You Know Me
      await launchGameFromLobby([s1.page, s2.page, s3.page], /How Well Do You Know Me/i);
      for (let step = 0; step < 65; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const s of [s1, s2, s3]) {
          await safeFill(s.page, '[data-testid="hwkm-answer-input"]', 'Biryani');
          await safeClick(s.page, '[data-testid="hwkm-submit-answer"]');
          await safeFill(s.page, '[data-testid="hwkm-guess-input"]', 'Biryani');
          await safeClick(s.page, '[data-testid="hwkm-submit-guess"]');
          await safeClick(s.page, '[data-testid="hwkm-confirm"]');
        }
        await s1.page.waitForTimeout(40);
      }
      await returnToLobby([s1.page, s2.page, s3.page]);

      // 4. Two Truths, One Lie
      await launchGameFromLobby([s1.page, s2.page, s3.page], /Two Truths, One Lie/i);
      for (let step = 0; step < 65; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const s of [s1, s2, s3]) {
          await safeFill(s.page, '[data-testid="ttol-stmt-0"]', 'I love spicy ramen');
          await safeFill(s.page, '[data-testid="ttol-stmt-1"]', 'I walked on Mars');
          await safeFill(s.page, '[data-testid="ttol-stmt-2"]', 'I have two dogs');
          await safeClick(s.page, '[data-testid="ttol-submit"]');
          await safeClick(s.page, '[data-testid="ttol-vote-1"]');
        }
        await safeClick(s1.page, '[data-testid="ttol-next"]');
        await s1.page.waitForTimeout(40);
      }
      await returnToLobby([s1.page, s2.page, s3.page]);

      // 5. Lifeboat Story + 21-viewport audit
      await launchGameFromLobby([s1.page, s2.page, s3.page], /Lifeboat Story/i);
      await auditDeviceMatrix(s1.page, 'game-shell');
      await s1.page.setViewportSize({ width: 393, height: 852 });
      for (let step = 0; step < 35; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const s of [s1, s2, s3]) {
          await safeClick(s.page, '[data-testid="lb-quick-pitch"]');
          await safeClick(s.page, '[data-testid^="lb-vote-"]');
        }
        await safeClick(s1.page, '[data-testid="lb-next"]');
        await s1.page.waitForTimeout(40);
      }
      await returnToLobby([s1.page, s2.page, s3.page]);

      // 6. Compliment Roulette
      await launchGameFromLobby([s1.page, s2.page, s3.page], /Compliment Roulette/i);
      for (let step = 0; step < 65; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const s of [s1, s2, s3]) {
          await safeClick(s.page, '[data-testid="cr-spin"]');
          await safeFill(s.page, '[data-testid="cr-note-input"]', 'Always brings elite vibes!');
          await safeClick(s.page, '[data-testid="cr-send"]');
          await safeClick(s.page, '[data-testid="cr-thank"]');
        }
        await s1.page.waitForTimeout(40);
      }
      await returnToLobby([s1.page, s2.page, s3.page]);

      // 7. Memory Lane
      await launchGameFromLobby([s1.page, s2.page, s3.page], /Memory Lane/i);
      for (let step = 0; step < 25; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const [idx, s] of [s1, s2, s3].entries()) {
          await safeFill(s.page, '[data-testid="ml-input"]', `Late night chai #${idx}_${step}`);
          await safeClick(s.page, '[data-testid="ml-submit"]');
        }
        await safeClick(s1.page, '[data-testid="ml-next"]');
        await s1.page.waitForTimeout(50);
      }
      await expect(s1.page.getByTestId('ml-export')).toBeVisible({ timeout: 10000 });
      await returnToLobby([s1.page, s2.page, s3.page]);

      // 8. Time Capsule
      await launchGameFromLobby([s1.page, s2.page, s3.page], /Time Capsule\s*prompts/i);
      for (let step = 0; step < 20; step++) {
        if (await s1.page.getByRole('button', { name: /back to lobby/i }).isVisible().catch(() => false)) break;
        for (const [idx, s] of [s1, s2, s3].entries()) {
          await safeFill(s.page, '[data-testid="tc-input"]', `Prediction for 2027 #${idx}_${step}`);
          await safeClick(s.page, '[data-testid="tc-seal"]');
        }
        await safeClick(s1.page, '[data-testid="tc-next"]');
        await s1.page.waitForTimeout(50);
      }
      await returnToLobby([s1.page, s2.page, s3.page]);
    } finally {
      for (const s of sessions) {
        await s.context.close();
      }
    }
  });
});

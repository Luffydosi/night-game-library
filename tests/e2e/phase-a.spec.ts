import { expect, test } from '@playwright/test';
import { DEVICE_MATRIX, auditDeviceMatrix } from './deviceMatrix';

test.describe('Phase (a) E2E: Auth, RoomDO, Lobby, Custom Game, Reconnect & 21-Viewport Matrix', () => {
  test('full 2-player session lifecycle and 21-viewport responsive audit', async ({
    browser,
  }) => {
    expect(DEVICE_MATRIX).toHaveLength(21);

    const context1 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const context2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page1 = await context1.newPage();
    const page2 = await context2.newPage();

    try {
      // 1. Fresh D1 + Auth Screen + 21-Viewport Audit on Auth
      await page1.goto('/');
      await expect(
        page1.getByRole('heading', { name: 'Night Game Library' })
      ).toBeVisible();
      await expect(
        page1.getByRole('button', { name: 'Create Group & Account #1' })
      ).toBeVisible();

      await auditDeviceMatrix(page1, 'auth');

      // Player 1 completes initial group Setup with 4-word passphrase generator
      await page1.getByPlaceholder('e.g. alex').fill('alex');
      await page1.getByPlaceholder('How friends see you').fill('Alex');
      await page1.getByRole('button', { name: 'Select coral-circle' }).click();
      await page1.getByRole('button', { name: 'Generate 4-Word Passphrase' }).click();

      const p1PassInput = page1.getByPlaceholder('e.g. amber-falcon-river-oak');
      const p1Passphrase = await p1PassInput.inputValue();
      expect(p1Passphrase).toMatch(/^[a-z]+-[a-z]+-[a-z]+-[a-z]+$/);

      await page1.getByRole('button', { name: 'Create Group & Account #1' }).click();
      const p1Recovery = await page1.getByTestId('recovery-code-display').textContent();
      expect((p1Recovery ?? '').trim().length).toBeGreaterThanOrEqual(16);

      await page1.getByRole('button', { name: 'I Saved It — Enter Lobby' }).click();
      await expect(page1.getByText('Room (1/5 online)')).toBeVisible();

      // 2. Player 1 generates one-time invite; Player 2 registers & joins room
      await page1.getByRole('button', { name: 'Generate One-Time Invite' }).click();
      const inviteBanner = page1.getByTestId('generated-invite-banner');
      await expect(inviteBanner).toBeVisible();
      const inviteCode = (await inviteBanner.locator('strong').textContent())?.trim() ?? '';
      expect(inviteCode.length).toBeGreaterThanOrEqual(8);

      await page2.goto('/');
      await page2.getByRole('button', { name: 'Join with Invite' }).click();
      await page2.getByPlaceholder('e.g. alex').fill('sam');
      await page2.getByPlaceholder('How friends see you').fill('Sam');
      await page2.getByRole('button', { name: 'Select teal-triangle' }).click();
      await page2.getByPlaceholder('Paste invite code from a friend').fill(inviteCode);
      await page2.getByRole('button', { name: 'Generate 4-Word Passphrase' }).click();
      await page2.getByRole('button', { name: 'Join Group' }).click();

      await expect(page2.getByTestId('recovery-code-display')).toBeVisible();
      await page2.getByRole('button', { name: 'I Saved It — Enter Lobby' }).click();

      // Verify both players appear in Lobby with distinct color+shape badges
      await expect(page1.getByText('Room (2/5 online)')).toBeVisible();
      await expect(page2.getByText('Room (2/5 online)')).toBeVisible();

      const p1AlexBadge = page1.locator('.player-badge', { hasText: 'Alex' }).first();
      const p1SamBadge = page1.locator('.player-badge', { hasText: 'Sam' }).first();
      await expect(p1AlexBadge).toHaveAttribute('title', /coral-circle/);
      await expect(p1SamBadge).toHaveAttribute('title', /teal-triangle/);
      await expect(p1AlexBadge.locator('svg circle')).toHaveCount(1);
      await expect(p1SamBadge.locator('svg polygon')).toHaveCount(1);

      // 3. 21-Viewport Layout Audit on Lobby
      await auditDeviceMatrix(page1, 'lobby');

      // 4. Private Non-veg opt-in privacy & aggregate fallback
      await expect(page1.getByTestId('nonveg-aggregate-status')).toHaveText('Veg fallback');
      await expect(page2.getByTestId('nonveg-aggregate-status')).toHaveText('Veg fallback');

      // Player 1 opts in alone -> still Veg fallback, never reveals who opted out
      await page1.getByRole('button', { name: 'My Non-veg: Off' }).click();
      await expect(page1.getByRole('button', { name: 'My Non-veg: Opted In' })).toBeVisible();
      await expect(page1.getByTestId('nonveg-aggregate-status')).toHaveText('Veg fallback');
      await expect(page2.getByTestId('nonveg-aggregate-status')).toHaveText('Veg fallback');
      await expect(page2.getByRole('button', { name: 'My Non-veg: Off' })).toBeVisible();

      // Player 2 opts in too -> Non-veg active
      await page2.getByRole('button', { name: 'My Non-veg: Off' }).click();
      await expect(page1.getByTestId('nonveg-aggregate-status')).toHaveText('Non-veg active');
      await expect(page2.getByTestId('nonveg-aggregate-status')).toHaveText('Non-veg active');

      // Player 2 opts back out -> Veg fallback restored
      await page2.getByRole('button', { name: 'My Non-veg: Opted In' }).click();
      await expect(page1.getByTestId('nonveg-aggregate-status')).toHaveText('Veg fallback');
      await expect(page2.getByTestId('nonveg-aggregate-status')).toHaveText('Veg fallback');

      // 5. Physical Score Pad sync check
      await page1.getByRole('button', { name: 'Same room, physical' }).click();
      await page2.getByRole('button', { name: 'Same room, physical' }).click();
      await expect(
        page1.getByRole('heading', { name: 'Same Room, Physical — Score Pad' })
      ).toBeVisible();

      await page1.getByRole('button', { name: '+5' }).first().click();
      await page1
        .getByPlaceholder('Write agreed house rules so there are zero disputes mid-game...')
        .fill('Aces are wild');
      await page1.getByRole('button', { name: 'Save House Rules to Room' }).click();

      await expect(page2.locator('.player-badge', { hasText: 'Alex' }).getByText('5')).toBeVisible();
      await expect(
        page2.getByPlaceholder('Write agreed house rules so there are zero disputes mid-game...')
      ).toHaveValue('Aces are wild');

      await page1.getByRole('button', { name: '← Lobby' }).click();
      await page2.getByRole('button', { name: '← Lobby' }).click();

      // 6. Launch Custom Game -> Chat + Reactions -> Reload Persistence -> Disconnect/Reconnect -> Report a Problem
      await page1.getByRole('button', { name: 'Custom Games' }).click();
      await page1.getByPlaceholder('e.g. Friday House Bluff').fill('Friday House Bluff');
      await page1
        .getByPlaceholder('Explain setup, play actions, and how someone wins...')
        .fill('Draw a card or play one from your hand.');
      await page1.getByRole('button', { name: 'Save Custom Game' }).click();
      await expect(page1.getByText('Custom game saved for the group.')).toBeVisible();

      await page1.getByRole('button', { name: 'Select in Lobby' }).first().click();
      const startBtn = page1.getByRole('button', { name: /^Start custom:/ });
      await expect(startBtn).toBeVisible();
      await startBtn.click();

      // Both players enter active GameShell
      await expect(page1.getByTestId('game-shell')).toBeVisible();
      await expect(page2.getByTestId('game-shell')).toBeVisible();
      await expect(page1.getByLabel('Custom card table')).toBeVisible();

      // Chat & reactions across both sessions (desktop chat panel visible at 1280x800)
      const p1Chat = page1.getByLabel('Room chat');
      const p2Chat = page2.getByLabel('Room chat');
      await p1Chat.getByLabel('Chat message').fill('Good luck everyone!');
      await p1Chat.getByRole('button', { name: 'Send' }).click();
      await p1Chat.getByLabel('React 🔥').click();

      await expect(p2Chat.getByText('Good luck everyone!')).toBeVisible();
      await expect(p2Chat.getByText('🔥').first()).toBeVisible();

      // Reload Player 2 -> verify match & chat history persist across reconnect
      await page2.reload();
      await expect(page2.getByTestId('game-shell')).toBeVisible();
      await expect(page2.getByLabel('Custom card table')).toBeVisible();
      await expect(page2.getByLabel('Room chat').getByText('Good luck everyone!')).toBeVisible();
      await expect(page2.getByLabel('Room chat').getByText('🔥').first()).toBeVisible();

      // Mid-session WebSocket disconnect & reconnect
      await context2.setOffline(true);
      await page2.evaluate(() => {
        window.dispatchEvent(new Event('offline'));
      });
      await context2.setOffline(false);
      const reconnectBtn = page2.getByRole('button', { name: 'Reconnect Now' });
      if (await reconnectBtn.isVisible().catch(() => false)) {
        await reconnectBtn.click();
      }
      await page2.evaluate(() => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await expect(page2.getByTestId('game-shell')).toBeVisible();
      await page2.getByLabel('Room chat').getByLabel('Chat message').fill('Reconnected ok!');
      await page2.getByLabel('Room chat').getByRole('button', { name: 'Send' }).click();
      await expect(page1.getByLabel('Room chat').getByText('Reconnected ok!')).toBeVisible();

      // Exercise CustomCardGameView move button (verifies UI/Worker contract)
      await page1.getByRole('button', { name: 'Draw Card' }).click();
      await expect(page1.locator('.gs-board .banner-danger')).toHaveCount(0);

      // Report a problem modal submission
      await page1.getByRole('button', { name: 'Report a problem' }).click();
      await expect(page1.getByRole('dialog', { name: 'Report a problem' })).toBeVisible();
      await page1
        .getByPlaceholder('e.g. Board clipped in landscape or card button stayed disabled after turn')
        .fill('Phase (a) E2E match log verification report');
      await page1.getByRole('button', { name: 'Save Match Report' }).click();
      await expect(page1.getByText(/Saved report \(/)).toBeVisible();
      await page1.getByRole('button', { name: 'Close report modal' }).click();

      // 7. Full 21-Viewport Layout Audit on Active GameShell (including 7 phone-landscape viewports)
      await auditDeviceMatrix(page1, 'game-shell');
    } finally {
      await context1.close();
      await context2.close();
    }
  });
});

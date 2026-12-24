import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const supabaseMock = readFileSync(new URL('./supabase-mock.mjs', import.meta.url), 'utf8');

const seed = {
  currentUser: { id: 'user-1', email: 'test@example.test' },
  profiles: [{ id: 'user-1', username: 'tester', full_name: 'آزمایش‌کننده' }],
  conversations: [
    { id: 'conv-1', kind: 'direct', title: 'گفتگوی ارسال', last_message_at: '2026-01-01T10:00:00.000Z' },
    { id: 'conv-2', kind: 'direct', title: 'گفتگوی دوم', last_message_at: '2026-01-01T09:00:00.000Z' }
  ],
  conversation_members: [
    { conversation_id: 'conv-1', user_id: 'user-1', role: 'member' },
    { conversation_id: 'conv-2', user_id: 'user-1', role: 'member' }
  ],
  messages: [
    { id: 'mock-message-1', conversation_id: 'conv-2', sender_id: 'user-1', body: 'پیام قبلی', created_at: '2026-01-01T09:00:00.000Z', kind: 'text', metadata: null, deleted_at: null }
  ]
};

test('M3 — sends a message, clears the composer, and reloads it from mock state', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.addInitScript(mockSeed => {
    window.__KROVEX_MOCK_SEED__ = mockSeed;
  }, seed);

  await page.route('https://esm.sh/**', route => route.fulfill({
    status: 200,
    contentType: 'text/javascript; charset=utf-8',
    body: supabaseMock
  }));

  await page.goto('/');
  await page.locator('#email').fill('test@example.test');
  await page.locator('#password').fill('MockPassword123!');
  await page.locator('#loginBtn').click();
  await expect(page.locator('#appView')).toBeVisible();

  if (!(await page.locator('#chatDrawer').evaluate(el => el.classList.contains('drawer-open')))) {
    await page.locator('#drawerToggle').click();
  }
  await expect(page.locator('#chatDrawer')).toHaveClass(/drawer-open/);
  await page.locator('.conv[data-id="conv-1"]').click();

  const message = 'پیام آزمایشی مرحله M3';
  await page.locator('#messageInput').fill(message);
  await page.locator('#sendBtn').click();

  const sentBubble = page.locator('#feed .bubble[data-message-id]');
  await expect(sentBubble).toHaveCount(1);
  await expect(sentBubble.first()).toContainText(message);
  await expect(page.locator('#messageInput')).toHaveValue('');

  const sentId = await sentBubble.first().getAttribute('data-message-id');
  expect(sentId).toBe('mock-message-2');
  const storedMessages = await page.evaluate(() => window.__KROVEX_MOCK_STATE__.messages);
  expect(storedMessages).toHaveLength(2);
  expect(new Set(storedMessages.map(row => row.id)).size).toBe(2);

  // Switching away and back forces a fresh loadMessages() query from mockState.
  await page.locator('#drawerToggle').click();
  await expect(page.locator('#chatDrawer')).toHaveClass(/drawer-open/);
  await page.locator('.conv[data-id="conv-2"]').click();

  await page.locator('#drawerToggle').click();
  await expect(page.locator('#chatDrawer')).toHaveClass(/drawer-open/);
  await page.locator('.conv[data-id="conv-1"]').click();

  await expect(page.locator('#feed .bubble[data-message-id]')).toHaveCount(1);
  await expect(page.locator(`#feed .bubble[data-message-id="${sentId}"]`)).toContainText(message);
  await expect(page.locator('#messageInput')).toHaveValue('');
  expect(pageErrors).toEqual([]);
});

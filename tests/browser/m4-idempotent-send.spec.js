import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const supabaseMock = readFileSync(new URL('./supabase-mock.mjs', import.meta.url), 'utf8');
const seed = {
  currentUser: { id: 'user-1', email: 'test@example.test' },
  profiles: [{ id: 'user-1', username: 'tester', full_name: 'آزمایش‌کننده' }],
  conversations: [
    { id: 'conv-1', kind: 'direct', title: 'گفتگوی M4', last_message_at: '2026-01-01T10:00:00.000Z' },
    { id: 'conv-2', kind: 'direct', title: 'گفتگوی دوم M4', last_message_at: '2026-01-01T09:00:00.000Z' }
  ],
  conversation_members: [
    { conversation_id: 'conv-1', user_id: 'user-1', role: 'member' },
    { conversation_id: 'conv-2', user_id: 'user-1', role: 'member' }
  ],
  messages: []
};

test('M4 — retry after lost response reuses client ID and converges with Realtime', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('dialog', dialog => dialog.accept());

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

  const body = 'ارسال با تلاش مجدد M4';
  await page.evaluate(() => { window.__KROVEX_MOCK_DROP_NEXT_INSERT_RESPONSE = true; });
  await page.locator('#messageInput').fill(body);
  await page.locator('#sendBtn').click();

  // The mock commits the row but simulates losing the HTTP response.
  await expect(page.locator('#messageInput')).toHaveValue(body);
  const committed = await page.evaluate(() =>
    window.__KROVEX_MOCK_STATE__.messages.find(row => row.conversation_id === 'conv-1')
  );
  expect(committed).toBeTruthy();
  expect(committed.client_message_id).toMatch(/^[0-9a-f-]{36}$/i);

  // Realtime can deliver the committed row before the client retries REST.
  await page.evaluate(row => {
    const channel = window.__KROVEX_MOCK_CHANNELS__.find(item => item.name === 'messages-conv-1');
    channel.__emit({ new: row });
  }, committed);
  const bubble = page.locator(`#feed .bubble[data-message-id="${committed.id}"]`);
  await expect(bubble).toHaveCount(1);
  await expect(bubble).toContainText(body);

  // The same body in another conversation must receive a different key.
  await page.locator('#drawerToggle').click();
  await expect(page.locator('#chatDrawer')).toHaveClass(/drawer-open/);
  await page.locator('.conv[data-id="conv-2"]').click();
  await page.locator('#messageInput').fill(body);
  await page.locator('#sendBtn').click();
  await expect(page.locator('#messageInput')).toHaveValue('');
  const secondConversationRow = await page.evaluate(() =>
    window.__KROVEX_MOCK_STATE__.messages.find(row => row.conversation_id === 'conv-2')
  );
  expect(secondConversationRow.client_message_id).not.toBe(committed.client_message_id);

  // Return to the first conversation and retry the original uncertain send.
  await page.locator('#drawerToggle').click();
  await expect(page.locator('#chatDrawer')).toHaveClass(/drawer-open/);
  await page.locator('.conv[data-id="conv-1"]').click();
  await page.locator('#messageInput').fill(body);
  await page.locator('#sendBtn').click();
  await expect(page.locator('#messageInput')).toHaveValue('');
  await expect(page.locator('#feed .bubble[data-message-id]')).toHaveCount(1);
  const afterRetry = await page.evaluate(() => window.__KROVEX_MOCK_STATE__.messages);
  expect(afterRetry).toHaveLength(2);
  expect(afterRetry.find(row => row.conversation_id === 'conv-1').client_message_id).toBe(committed.client_message_id);

  // A genuinely different draft receives a fresh idempotency key.
  const secondBody = 'پیام مستقل بعدی';
  await page.locator('#messageInput').fill(secondBody);
  await page.locator('#sendBtn').click();
  await expect(page.locator('#messageInput')).toHaveValue('');
  const finalRows = await page.evaluate(() => window.__KROVEX_MOCK_STATE__.messages);
  expect(finalRows).toHaveLength(3);
  expect(finalRows.find(row => row.body === secondBody).client_message_id).not.toBe(committed.client_message_id);
  await expect(page.locator('#feed .bubble[data-message-id]')).toHaveCount(2);
  expect(pageErrors).toEqual([]);
});

import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const supabaseMock = readFileSync(new URL('./supabase-mock.mjs', import.meta.url), 'utf8');

const seed = {
  currentUser: { id: 'user-1', email: 'test@example.test' },
  profiles: [
    { id: 'user-1', username: 'tester', full_name: 'آزمایش‌کننده' },
    { id: 'user-2', username: 'peer', full_name: 'مخاطب آزمایشی' }
  ],
  conversations: [
    {
      id: 'conv-1',
      kind: 'direct',
      title: 'گفتگوی آزمایشی',
      last_message_at: '2026-01-01T10:03:00.000Z'
    }
  ],
  conversation_members: [
    { conversation_id: 'conv-1', user_id: 'user-1', role: 'member' },
    { conversation_id: 'conv-1', user_id: 'user-2', role: 'member' }
  ],
  // Deliberately unsorted. A foreign-conversation row and a soft-deleted row
  // prove that conversation_id and deleted_at filters are applied by the mock.
  messages: [
    {
      id: 'msg-3',
      conversation_id: 'conv-1',
      sender_id: 'user-1',
      body: 'پیام سوم',
      created_at: '2026-01-01T10:02:00.000Z',
      kind: 'text',
      metadata: null,
      deleted_at: null
    },
    {
      id: 'foreign-msg',
      conversation_id: 'conv-other',
      sender_id: 'user-2',
      body: 'این پیام متعلق به گفتگوی دیگری است',
      created_at: '2026-01-01T09:00:00.000Z',
      kind: 'text',
      metadata: null,
      deleted_at: null
    },
    {
      id: 'msg-1',
      conversation_id: 'conv-1',
      sender_id: 'user-1',
      body: 'پیام اول',
      created_at: '2026-01-01T10:00:00.000Z',
      kind: 'text',
      metadata: null,
      deleted_at: null
    },
    {
      id: 'deleted-msg',
      conversation_id: 'conv-1',
      sender_id: 'user-2',
      body: 'این پیام حذف‌شده است',
      created_at: '2026-01-01T10:01:30.000Z',
      kind: 'text',
      metadata: null,
      deleted_at: '2026-01-01T10:02:00.000Z'
    },
    {
      id: 'msg-2',
      conversation_id: 'conv-1',
      sender_id: 'user-2',
      body: 'پیام دوم',
      created_at: '2026-01-01T10:01:00.000Z',
      kind: 'text',
      metadata: null,
      deleted_at: null
    }
  ]
};

test('M2 — loads exactly three filtered messages in chronological DOM order', async ({ page }) => {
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
  // Open the real mobile drawer before selecting a conversation.
  if (!(await page.locator('#chatDrawer').evaluate(el => el.classList.contains('drawer-open')))) {
    await page.locator('#drawerToggle').click();
  }
  await expect(page.locator('#chatDrawer')).toHaveClass(/drawer-open/);

  const conversation = page.locator('.conv[data-id="conv-1"]');
  await expect(conversation).toBeVisible();
  await conversation.click();

  const bubbles = page.locator('#feed .bubble[data-message-id]');
  await expect(bubbles).toHaveCount(3);

  const bubbleIds = await bubbles.evaluateAll(elements =>
    elements.map(element => element.dataset.messageId)
  );
  expect(bubbleIds).toEqual(['msg-1', 'msg-2', 'msg-3']);

  await expect(page.locator('#feed .bubble[data-message-id="msg-1"]')).toContainText('پیام اول');
  await expect(page.locator('#feed .bubble[data-message-id="msg-2"]')).toContainText('پیام دوم');
  await expect(page.locator('#feed .bubble[data-message-id="msg-3"]')).toContainText('پیام سوم');
  await expect(page.locator('#feed')).not.toContainText('این پیام متعلق به گفتگوی دیگری است');
  await expect(page.locator('#feed')).not.toContainText('این پیام حذف‌شده است');
  expect(pageErrors).toEqual([]);
});

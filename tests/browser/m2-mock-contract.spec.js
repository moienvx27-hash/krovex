import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const supabaseMock = readFileSync(new URL('./supabase-mock.mjs', import.meta.url), 'utf8');

function makeSeed(messages) {
  return {
    currentUser: { id: 'user-1', email: 'test@example.test' },
    profiles: [{ id: 'user-1', username: 'tester', full_name: 'آزمایش‌کننده' }],
    conversations: [{
      id: 'conv-1',
      kind: 'direct',
      title: 'گفتگوی آزمایشی',
      last_message_at: '2026-01-01T10:03:00.000Z'
    }],
    conversation_members: [{ conversation_id: 'conv-1', user_id: 'user-1', role: 'member' }],
    messages
  };
}

async function openSeededConversation(page, messages) {
  await page.addInitScript(mockSeed => {
    window.__KROVEX_MOCK_SEED__ = mockSeed;
  }, makeSeed(messages));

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
  const conversation = page.locator('.conv[data-id="conv-1"]');
  await expect(conversation).toBeVisible();
  await conversation.click();
}

test('M2 contract — maybeSingle returns null for zero, row for one, and PGRST116 for multiple rows', async () => {
  globalThis.__KROVEX_MOCK_SEED__ = {
    profiles: [
      { id: 'duplicate-user', full_name: 'First' },
      { id: 'duplicate-user', full_name: 'Second' }
    ]
  };
  const { createClient } = await import('./supabase-mock.mjs?maybe-single-contract');
  const db = createClient();

  const zero = await db.from('profiles').eq('id', 'missing-user').maybeSingle();
  expect(zero).toEqual({ data: null, error: null });

  const one = await db.from('profiles').eq('full_name', 'First').maybeSingle();
  expect(one.data).toEqual({ id: 'duplicate-user', full_name: 'First' });
  expect(one.error).toBeNull();

  const multiple = await db.from('profiles').eq('id', 'duplicate-user').maybeSingle();
  expect(multiple.data).toBeNull();
  expect(multiple.error).toMatchObject({ code: 'PGRST116' });
});

test('M2.2 — identical timestamps are ordered by id in the actual message feed', async ({ page }) => {
  const timestamp = '2026-01-01T10:00:00.000Z';
  const messages = [
    { id: 'msg-b', conversation_id: 'conv-1', sender_id: 'user-1', body: 'پیام ب', created_at: timestamp, kind: 'text', metadata: null, deleted_at: null },
    { id: 'msg-a', conversation_id: 'conv-1', sender_id: 'user-1', body: 'پیام الف', created_at: timestamp, kind: 'text', metadata: null, deleted_at: null }
  ];

  await openSeededConversation(page, messages);
  const ids = await page.locator('#feed .bubble[data-message-id]').evaluateAll(
    elements => elements.map(element => element.dataset.messageId)
  );
  expect(ids).toEqual(['msg-a', 'msg-b']);
});

test('M2.3 — loadMessages applies limit(100) to 120 seeded messages', async ({ page }) => {
  const messages = Array.from({ length: 120 }, (_, index) => ({
    id: `msg-${String(index).padStart(3, '0')}`,
    conversation_id: 'conv-1',
    sender_id: 'user-1',
    body: `پیام ${index}`,
    created_at: new Date(Date.UTC(2026, 0, 1, 10, 0, index)).toISOString(),
    kind: 'text',
    metadata: null,
    deleted_at: null
  }));

  await openSeededConversation(page, messages);
  const bubbles = page.locator('#feed .bubble[data-message-id]');
  await expect(bubbles).toHaveCount(100);
  const ids = await bubbles.evaluateAll(
    elements => elements.map(element => element.dataset.messageId)
  );
  expect(ids[0]).toBe('msg-000');
  expect(ids[99]).toBe('msg-099');
});

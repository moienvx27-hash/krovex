import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const supabaseMock = readFileSync(new URL('./supabase-mock.mjs', import.meta.url), 'utf8');

test('M5 — creates a group, assigns the creator as owner, and opens it', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('dialog', async dialog => {
    await dialog.accept('گروه آزمایشی M5');
  });

  await page.addInitScript(() => {
    window.__KROVEX_MOCK_SEED__ = {
      currentUser: { id: 'group-owner-1', email: 'owner@example.test' },
      profiles: [
        { id: 'group-owner-1', username: 'groupowner', full_name: 'مدیر آزمایشی' }
      ],
      conversations: [],
      conversation_members: [],
      messages: []
    };
  });

  await page.route('https://esm.sh/**', route => route.fulfill({
    status: 200,
    contentType: 'text/javascript; charset=utf-8',
    body: supabaseMock
  }));

  await page.goto('/');
  await page.locator('#email').fill('owner@example.test');
  await page.locator('#password').fill('MockPassword123!');
  await page.locator('#loginBtn').click();
  await expect(page.locator('#appView')).toBeVisible();

  await page.locator('#newGroupBtn').click();

  await expect(page.locator('.conv[data-id="mock-room-1"]')).toBeVisible();
  await expect(page.locator('#chatTitle')).toHaveText('گروه آزمایشی M5');
  await expect(page.locator('#messageInput')).toBeEnabled();

  const state = await page.evaluate(() => ({
    conversations: window.__KROVEX_MOCK_STATE__.conversations,
    members: window.__KROVEX_MOCK_STATE__.conversation_members
  }));
  expect(state.conversations).toEqual([
    expect.objectContaining({
      id: 'mock-room-1',
      kind: 'group',
      title: 'گروه آزمایشی M5'
    })
  ]);
  expect(state.members).toEqual([
    expect.objectContaining({
      conversation_id: 'mock-room-1',
      user_id: 'group-owner-1',
      role: 'owner'
    })
  ]);
  expect(pageErrors).toEqual([]);
});

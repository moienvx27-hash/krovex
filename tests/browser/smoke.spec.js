import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const supabaseMock = readFileSync(new URL('./supabase-mock.mjs', import.meta.url), 'utf8');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__KROVEX_MOCK_SEED__ = {
      currentUser: { id: 'browser-user-1', email: 'browser@example.test' },
      profiles: [
        { id: 'browser-user-1', username: 'browsertester', full_name: 'Browser Tester' }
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
});

test('renders Persian login screen and signup mode', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/');
  await expect(page.locator('#authView')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'KROVEX' })).toBeVisible();
  await expect(page.locator('#email')).toBeVisible();
  await expect(page.locator('#password')).toBeVisible();

  await page.locator('#usernameLoginMode').click();
  await expect(page.locator('#email')).toBeHidden();
  await expect(page.locator('#loginUsername')).toBeVisible();

  await page.locator('#signupBtn').click();
  await expect(page.locator('#loginMethodSwitch')).toBeHidden();
  await expect(page.locator('#email')).toBeVisible();
  await expect(page.locator('#fullName')).toBeVisible();
  await expect(page.locator('#username')).toBeVisible();
  await expect(page.locator('#loginBtn')).toHaveText('ثبت‌نام');

  await page.locator('#signupBtn').click();
  await expect(page.locator('#fullName')).toBeHidden();
  await expect(page.locator('#username')).toBeHidden();
  await expect(page.locator('#loginMethodSwitch')).toBeVisible();
  await expect(page.locator('#email')).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('mock login opens messenger and sign-out clears the visible session', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/');
  await page.locator('#email').fill('browser@example.test');
  await page.locator('#password').fill('MockPassword123!');
  await page.locator('#loginBtn').click();

  await expect(page.locator('#appView')).toBeVisible();
  await expect(page.locator('#authView')).toBeHidden();
  await expect(page.locator('#myName')).toHaveText('Browser Tester');

  // The sidebar is intentionally a closed drawer until the user opens it.
  await page.locator('#drawerToggle').click();
  await expect(page.locator('#chatDrawer')).toHaveClass(/drawer-open/);
  await page.locator('#logoutBtn').click();
  await expect(page.locator('#authView')).toBeVisible();
  await expect(page.locator('#appView')).toBeHidden();
  await expect(page.locator('#messageInput')).toBeDisabled();
  await expect(page.locator('#sendBtn')).toBeDisabled();
  await expect(page.locator('#fileBtn')).toBeDisabled();
  await expect(page.locator('#chatTitle')).toHaveText('گفتگویی انتخاب نشده');
  await expect(page.locator('#feed')).toBeEmpty();
  expect(pageErrors).toEqual([]);
});

test('username login calls the server-side resolver and establishes the same Supabase session', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/');
  await page.locator('#usernameLoginMode').click();
  await expect(page.locator('#email')).toBeHidden();
  await expect(page.locator('#loginUsername')).toBeVisible();
  await page.locator('#loginUsername').fill('BrowserTester');
  await page.locator('#password').fill('MockPassword123!');
  await page.locator('#loginBtn').click();

  await expect(page.locator('#appView')).toBeVisible();
  await expect(page.locator('#myName')).toHaveText('Browser Tester');
  const calls = await page.evaluate(() => window.__KROVEX_MOCK_FUNCTION_CALLS__ || []);
  expect(calls).toEqual([{ name: 'username-login', username: 'browsertester' }]);
  expect(pageErrors).toEqual([]);
});

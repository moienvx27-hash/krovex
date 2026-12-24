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

test('login stays disabled until the authentication module has initialized', async ({ page }) => {
  let releaseApp;
  const appGate = new Promise(resolve => { releaseApp = resolve; });
  let markIntercepted;
  const appIntercepted = new Promise(resolve => { markIntercepted = resolve; });

  await page.route('**/app.js', async route => {
    markIntercepted();
    await appGate;
    await route.continue();
  });

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await appIntercepted;
  await expect(page.locator('#loginBtn')).toBeDisabled();

  releaseApp();
  await expect(page.locator('#loginBtn')).toBeEnabled();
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

test('signup validates username before calling Supabase and normalizes profile metadata', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.locator('#signupBtn').click();
  await page.locator('#email').fill('new-user@example.test');
  await page.locator('#fullName').fill('  New User  ');
  await page.locator('#password').fill('MockPassword123!');

  await page.locator('#username').fill('bad-name');
  await page.locator('#loginBtn').click();
  await expect(page.locator('#authStatus')).toContainText('نام کاربری باید');
  expect(await page.evaluate(() => window.__KROVEX_MOCK_SIGNUP_CALLS__ || [])).toEqual([]);

  await page.locator('#username').fill('  New_User01  ');
  await page.locator('#loginBtn').click();
  await expect(page.locator('#authStatus')).toContainText('ایمیل را برای تأیید بررسی کن');
  const calls = await page.evaluate(() => window.__KROVEX_MOCK_SIGNUP_CALLS__ || []);
  expect(calls).toHaveLength(1);
  expect(calls[0].email).toBe('new-user@example.test');
  expect(calls[0].options.data).toEqual({
    username: 'new_user01',
    full_name: 'New User'
  });
  expect(pageErrors).toEqual([]);
});

test('mock login opens messenger and sign-out clears the visible session', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  // Force the initial signed-out session lookup to resolve after the user signs in.
  // This reproduces the stale-startup race that previously made this test flaky.
  await page.addInitScript(() => {
    window.__KROVEX_MOCK_DELAY_FIRST_GET_SESSION_MS = 250;
  });

  await page.goto('/');
  await page.locator('#email').fill('browser@example.test');
  await page.locator('#password').fill('MockPassword123!');
  await page.locator('#loginBtn').click();

  await expect(page.locator('#appView')).toBeVisible();
  // Let the deliberately delayed, stale initial lookup finish; it must not hide the app.
  await page.waitForTimeout(350);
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


test('retries a message safely after the server commits but the response is lost', async ({ page }) => {
  await page.addInitScript(() => {
    window.__KROVEX_MOCK_SEED__.conversations = [
      { id: 'group-1', kind: 'group', title: 'گروه آزمایشی', last_message_at: null }
    ];
    window.__KROVEX_MOCK_SEED__.conversation_members = [
      { conversation_id: 'group-1', user_id: 'browser-user-1', role: 'owner' }
    ];
  });

  await page.goto('/');
  await page.locator('#email').fill('browser@example.test');
  await page.locator('#password').fill('MockPassword123!');
  await page.locator('#loginBtn').click();
  await expect(page.locator('#appView')).toBeVisible();

  await page.locator('#drawerToggle').click();
  await page.getByRole('button', { name: /گروه آزمایشی/ }).click();
  await expect(page.locator('#messageInput')).toBeEnabled();

  await page.evaluate(() => {
    window.__KROVEX_MOCK_DROP_NEXT_INSERT_RESPONSE = true;
  });
  await page.locator('#messageInput').fill('پیام آزمون بازیابی ارسال');
  await page.locator('#sendBtn').click();

  await expect(page.locator('#messageInput')).toHaveValue('پیام آزمون بازیابی ارسال');
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.messages.length)).toBe(1);

  // Retrying the same draft must recover the committed row instead of duplicating it.
  await page.locator('#sendBtn').click();
  await expect(page.locator('#messageInput')).toHaveValue('');
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.messages.length)).toBe(1);
  await expect(page.locator('#feed .bubble')).toHaveCount(1);
  await expect(page.locator('#feed')).toContainText('پیام آزمون بازیابی ارسال');
});


test('switching conversations ignores late Realtime events from the previous chat', async ({ page }) => {
  await page.addInitScript(() => {
    window.__KROVEX_MOCK_SEED__.conversations = [
      { id: 'group-1', kind: 'group', title: 'گفتگوی اول', last_message_at: null },
      { id: 'group-2', kind: 'group', title: 'گفتگوی دوم', last_message_at: null }
    ];
    window.__KROVEX_MOCK_SEED__.conversation_members = [
      { conversation_id: 'group-1', user_id: 'browser-user-1', role: 'owner' },
      { conversation_id: 'group-2', user_id: 'browser-user-1', role: 'owner' }
    ];
    window.__KROVEX_MOCK_SEED__.messages = [
      {
        id: 'message-1', conversation_id: 'group-1', sender_id: 'other-user',
        body: 'پیام متعلق به گفتگوی اول', kind: 'text',
        created_at: '2026-12-24T08:00:00.000Z', deleted_at: null
      },
      {
        id: 'message-2', conversation_id: 'group-2', sender_id: 'other-user',
        body: 'پیام متعلق به گفتگوی دوم', kind: 'text',
        created_at: '2026-12-24T08:01:00.000Z', deleted_at: null
      }
    ];
  });

  await page.goto('/');
  await page.locator('#email').fill('browser@example.test');
  await page.locator('#password').fill('MockPassword123!');
  await page.locator('#loginBtn').click();
  await expect(page.locator('#appView')).toBeVisible();

  await page.locator('#drawerToggle').click();
  await page.getByRole('button', { name: /گفتگوی اول/ }).click();
  await expect(page.locator('#feed')).toContainText('پیام متعلق به گفتگوی اول');

  await page.locator('#drawerToggle').click();
  await page.getByRole('button', { name: /گفتگوی دوم/ }).click();
  await expect(page.locator('#feed')).toContainText('پیام متعلق به گفتگوی دوم');
  await expect(page.locator('#feed')).not.toContainText('پیام متعلق به گفتگوی اول');

  // A delayed event from the detached first channel must not leak into the second chat.
  await page.evaluate(() => {
    const oldChannel = window.__KROVEX_MOCK_CHANNELS__[0];
    oldChannel.__emit({
      new: {
        id: 'late-message-1', conversation_id: 'group-1', sender_id: 'other-user',
        body: 'رویداد دیررس گفتگوی قبلی', kind: 'text',
        created_at: '2026-12-24T08:02:00.000Z'
      }
    });
  });
  await expect(page.locator('#feed')).not.toContainText('رویداد دیررس گفتگوی قبلی');
  await expect(page.locator('#feed')).toContainText('پیام متعلق به گفتگوی دوم');
});


test('rejects unsupported attachments before attempting an upload', async ({ page }) => {
  await page.addInitScript(() => {
    window.__KROVEX_MOCK_SEED__.conversations = [
      { id: 'group-files', kind: 'group', title: 'گروه آزمون فایل', last_message_at: null }
    ];
    window.__KROVEX_MOCK_SEED__.conversation_members = [
      { conversation_id: 'group-files', user_id: 'browser-user-1', role: 'owner' }
    ];
  });

  await page.goto('/');
  await page.locator('#email').fill('browser@example.test');
  await page.locator('#password').fill('MockPassword123!');
  await page.locator('#loginBtn').click();
  await expect(page.locator('#appView')).toBeVisible();

  await page.locator('#drawerToggle').click();
  await page.getByRole('button', { name: /گروه آزمون فایل/ }).click();
  await expect(page.locator('#fileBtn')).toBeEnabled();

  const fileInput = page.locator('#fileInput');
  // The production input is intentionally hidden behind the attachment button.
  // Reveal it only in this browser test so Playwright can exercise the change event.
  await fileInput.evaluate(input => input.classList.remove('hidden'));

  const dialogPromise = page.waitForEvent('dialog');
  const setFilesPromise = fileInput.setInputFiles({
    name: 'unsupported-test.bin',
    mimeType: 'application/x-unsupported',
    buffer: Buffer.from('not an allowed attachment')
  });
  // The change handler displays a blocking alert. Accept it while setInputFiles
  // is pending, otherwise the browser action and alert wait can deadlock.
  const dialog = await dialogPromise;
  expect(dialog.message()).toContain('این نوع فایل پشتیبانی نمی‌شود');
  await dialog.accept();
  await setFilesPromise;

  await expect.poll(() => page.locator('#fileInput').evaluate(input => input.files.length)).toBe(0);
  await expect(page.locator('#fileBtn')).toBeEnabled();
});


async function openFileTestConversation(page) {
  await page.addInitScript(() => {
    window.__KROVEX_MOCK_SEED__.conversations = [
      { id: 'group-files', kind: 'group', title: 'گروه آزمون فایل', last_message_at: null }
    ];
    window.__KROVEX_MOCK_SEED__.conversation_members = [
      { conversation_id: 'group-files', user_id: 'browser-user-1', role: 'owner' }
    ];
  });
  await page.goto('/');
  await page.locator('#email').fill('browser@example.test');
  await page.locator('#password').fill('MockPassword123!');
  await page.locator('#loginBtn').click();
  await expect(page.locator('#appView')).toBeVisible();
  await page.locator('#drawerToggle').click();
  await page.getByRole('button', { name: /گروه آزمون فایل/ }).click();
  const fileInput = page.locator('#fileInput');
  await fileInput.evaluate(input => input.classList.remove('hidden'));
  return fileInput;
}

const smallPdf = {
  name: 'recovery-test.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4 KROVEX test')
};

test('recovers a Storage upload whose success response was lost', async ({ page }) => {
  const fileInput = await openFileTestConversation(page);
  await page.evaluate(() => { window.__KROVEX_MOCK_DROP_NEXT_STORAGE_RESPONSE = true; });
  await fileInput.setInputFiles(smallPdf);
  // A verified object after response loss is treated as an already-completed upload.
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.messages.length)).toBe(1);
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.message_attachments.length)).toBe(1);
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.storage_objects.length)).toBe(1);
  expect(await page.evaluate(() => window.__KROVEX_MOCK_REMOVED_PATHS__ || [])).toEqual([]);
  await expect(page.locator('#feed')).toContainText('recovery-test.pdf');
  // No alert should be required for a response loss that was successfully reconciled.
  expect(await page.evaluate(() => window.__KROVEX_MOCK_STATE__.messages[0].metadata.storage_path))
    .toContain('recovery-test.pdf');
});

test('recovers a file message committed before its response was lost without deleting its object', async ({ page }) => {
  const fileInput = await openFileTestConversation(page);
  await page.evaluate(() => { window.__KROVEX_MOCK_DROP_NEXT_INSERT_RESPONSE = true; });
  await fileInput.setInputFiles(smallPdf);
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.messages.length)).toBe(1);
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.storage_objects.length)).toBe(1);
  expect(await page.evaluate(() => window.__KROVEX_MOCK_REMOVED_PATHS__ || [])).toEqual([]);

  await fileInput.setInputFiles(smallPdf);
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.message_attachments.length)).toBe(1);
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.messages.length)).toBe(1);
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.storage_objects.length)).toBe(1);
  const state = await page.evaluate(() => ({
    messagePath: window.__KROVEX_MOCK_STATE__.messages[0].metadata.storage_path,
    attachmentPath: window.__KROVEX_MOCK_STATE__.message_attachments[0].storage_path,
    clientId: window.__KROVEX_MOCK_STATE__.messages[0].client_message_id,
    removed: window.__KROVEX_MOCK_REMOVED_PATHS__ || []
  }));
  expect(state.messagePath).toBe(state.attachmentPath);
  expect(state.clientId).toBeTruthy();
  expect(state.removed).toEqual([]);
});

test('fingerprints large attachments with bounded-memory chunks', async ({ page }) => {
  const fileInput = await openFileTestConversation(page);
  await page.evaluate(() => {
    const originalDigest = crypto.subtle.digest.bind(crypto.subtle);
    window.__KROVEX_DIGEST_INPUT_SIZES__ = [];
    Object.defineProperty(crypto.subtle, 'digest', {
      configurable: true,
      value: async (algorithm, data) => {
        window.__KROVEX_DIGEST_INPUT_SIZES__.push(data.byteLength);
        return originalDigest(algorithm, data);
      }
    });
  });
  await page.evaluate(() => { window.__KROVEX_MOCK_DROP_NEXT_STORAGE_RESPONSE = true; });
  await fileInput.setInputFiles({
    name: 'chunked-fingerprint.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.alloc(2 * 1024 * 1024 + 123, 0x41)
  });
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.message_attachments.length)).toBe(1);
  const sizes = await page.evaluate(() => window.__KROVEX_DIGEST_INPUT_SIZES__);
  expect(sizes.length).toBeGreaterThanOrEqual(4);
  expect(Math.max(...sizes)).toBeLessThanOrEqual(1024 * 1024);
});

test('rejects empty attachments before attempting an upload', async ({ page }) => {
  const fileInput = await openFileTestConversation(page);
  const dialogPromise = page.waitForEvent('dialog');
  const setFilesPromise = fileInput.setInputFiles({
    name: 'empty.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.alloc(0)
  });
  const dialog = await dialogPromise;
  expect(dialog.message()).toContain('فایل خالی قابل ارسال نیست');
  await dialog.accept();
  await setFilesPromise;
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.storage_objects.length)).toBe(0);
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.messages.length)).toBe(0);
});

test('repairs a missing attachment index on retry without duplicating the file message', async ({ page }) => {
  const fileInput = await openFileTestConversation(page);
  await page.evaluate(() => { window.__KROVEX_MOCK_ATTACHMENT_INSERT_ERROR = true; });
  await fileInput.setInputFiles(smallPdf);
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.messages.length)).toBe(1);
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.storage_objects.length)).toBe(1);
  expect(await page.evaluate(() => window.__KROVEX_MOCK_STATE__.message_attachments.length)).toBe(0);
  expect(await page.evaluate(() => window.__KROVEX_MOCK_REMOVED_PATHS__ || [])).toEqual([]);

  await page.evaluate(() => { window.__KROVEX_MOCK_ATTACHMENT_INSERT_ERROR = false; });
  await fileInput.setInputFiles(smallPdf);
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.message_attachments.length)).toBe(1);
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.messages.length)).toBe(1);
  await expect.poll(() => page.evaluate(() => window.__KROVEX_MOCK_STATE__.storage_objects.length)).toBe(1);
});

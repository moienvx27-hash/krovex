import { test, expect } from '@playwright/test';

const INTAKE = 'https://idptmiyntxcleikqtswp.supabase.co/functions/v1/krovex-site-intake';

test.beforeEach(async ({ page }) => {
  await page.route('https://idptmiyntxcleikqtswp.supabase.co/rest/v1/krovex_campaign_results**', route => route.fulfill({
    status: 200, contentType: 'application/json', body: '[]'
  }));
});

test('official VIRA site renders as an introduction website, not a messenger login', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /VIRA.*ویرا/ })).toBeVisible();
  await expect(page.locator('#waitlist-form')).toBeVisible();
  await expect(page.locator('#feedback-form')).toBeVisible();
  await expect(page.locator('#authView')).toHaveCount(0);
  await expect(page.locator('#password')).toHaveCount(0);
  await expect(page.locator('#about')).toBeVisible();
  await expect(page.locator('#guide')).toBeVisible();
  await expect(page.locator('#news')).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('waitlist form submits to the real backend endpoint and shows success', async ({ page }) => {
  let submitted;
  await page.route(INTAKE, async route => {
    submitted = route.request().postDataJSON();
    await route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ ok: true, message: 'ایمیل شما برای اطلاع‌رسانی زمان انتشار ثبت شد.' })
    });
  });
  await page.goto('/');
  await page.locator('#waitlist-email').fill('tester@example.test');
  await page.locator('#waitlist-form input[name="consent"]').check();
  await page.locator('#waitlist-form button[type="submit"]').click();
  await expect(page.locator('#waitlist-status')).toContainText('ثبت شد');
  expect(submitted).toMatchObject({ type: 'waitlist', email: 'tester@example.test', consent: true });
});

test('feedback form submits message, category and optional reply email', async ({ page }) => {
  let submitted;
  await page.route(INTAKE, async route => {
    submitted = route.request().postDataJSON();
    await route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ ok: true, message: 'پیام شما با موفقیت ثبت شد.' })
    });
  });
  await page.goto('/');
  await page.locator('#feedback-name').fill('Browser Tester');
  await page.locator('#feedback-email').fill('tester@example.test');
  await page.locator('#feedback-category').selectOption('suggestion');
  await page.locator('#feedback-message').fill('این یک پیشنهاد آزمایشی برای بررسی عملکرد فرم است.');
  await page.locator('#feedback-form button[type="submit"]').click();
  await expect(page.locator('#feedback-status')).toContainText('ثبت شد');
  expect(submitted).toMatchObject({
    type: 'feedback', name: 'Browser Tester', email: 'tester@example.test',
    category: 'suggestion', message: 'این یک پیشنهاد آزمایشی برای بررسی عملکرد فرم است.'
  });
});

test('theme selector switches and remembers all VIRA themes', async ({ page }) => {
  await page.goto('/');
  const picker = page.locator('#site-theme');
  await expect(picker).toHaveValue('burgundy');
  await picker.selectOption('red-white');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'red-white');
  await page.reload();
  await expect(picker).toHaveValue('red-white');
  await picker.selectOption('marble-gold');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'marble-gold');
  await picker.selectOption('burgundy');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'burgundy');
});


test('campaign results do not delay the initial page and load near the section', async ({ page }) => {
  let requests = 0;
  await page.route('https://idptmiyntxcleikqtswp.supabase.co/rest/v1/krovex_campaign_results**', route => {
    requests += 1;
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /VIRA.*ویرا/ })).toBeVisible();
  expect(requests).toBe(0);
  await page.locator('#campaign-results').scrollIntoViewIfNeeded();
  await expect.poll(() => requests).toBe(1);
});

test('security lab encrypts and decrypts locally with AES-GCM and rejects tampering', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/security-lab.html');
  await expect(page.getByRole('heading', { name: 'امنیت، با استاندارد و شواهد' })).toBeVisible();
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content', /connect-src 'none'/);
  await page.locator('#create-key').click();
  await expect(page.locator('#encrypt')).toBeEnabled();
  await page.locator('#plain-text').fill('پیام آزمایشی VIRA');
  await page.locator('#encrypt').click();
  const cipher = page.locator('#cipher-output');
  await expect(cipher).not.toBeEmpty();
  const envelope = JSON.parse(await cipher.inputValue());
  expect(envelope).toMatchObject({ version: 1, algorithm: 'AES-256-GCM' });
  expect(envelope.iv).toBeTruthy();
  await page.locator('#decrypt').click();
  await expect(page.locator('#decrypted-output')).toHaveValue('پیام آزمایشی VIRA');

  envelope.ciphertext = envelope.ciphertext.slice(0, -4) + 'AAAA';
  await cipher.evaluate((element, value) => { element.value = value; element.dispatchEvent(new Event('input', { bubbles: true })); }, JSON.stringify(envelope));
  await page.locator('#decrypt').click();
  await expect(page.locator('#decrypted-output')).toHaveValue('');
  await expect(page.locator('#demo-status')).toContainText('رمزگشایی ناموفق');
  expect(pageErrors).toEqual([]);
});

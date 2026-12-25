import { test, expect } from '@playwright/test';

const INTAKE = 'https://idptmiyntxcleikqtswp.supabase.co/functions/v1/krovex-site-intake';

test.beforeEach(async ({ page }) => {
  await page.route('https://idptmiyntxcleikqtswp.supabase.co/rest/v1/krovex_campaign_results**', route => route.fulfill({
    status: 200, contentType: 'application/json', body: '[]'
  }));
});

test('official KROVEX site renders as an introduction website, not a messenger login', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /KROVEX.*کرووکس/ })).toBeVisible();
  await expect(page.locator('#waitlist-form')).toBeVisible();
  await expect(page.locator('#feedback-form')).toBeVisible();
  await expect(page.locator('#authView')).toHaveCount(0);
  await expect(page.locator('#password')).toHaveCount(0);
  await expect(page.locator('#about')).toBeVisible();
  await expect(page.locator('#guide')).toBeVisible();
  await expect(page.locator('#giveaways')).toBeVisible();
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


test('waitlist consent is required before any request is sent', async ({ page }) => {
  let requestCount = 0;
  await page.route(INTAKE, async route => {
    requestCount += 1;
    await route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ ok: true, message: 'درخواست ثبت شد.' })
    });
  });
  await page.goto('/');
  await page.locator('#waitlist-email').fill('tester@example.test');
  await page.locator('#waitlist-form button[type="submit"]').click();
  await expect(page.locator('#waitlist-form input[name="consent"]')).toBeFocused();
  expect(requestCount).toBe(0);
});

test('feedback API errors are shown and the submit button is restored', async ({ page }) => {
  await page.route(INTAKE, route => route.fulfill({
    status: 429, contentType: 'application/json',
    body: JSON.stringify({ error: 'تعداد درخواست‌ها زیاد است. ۱۵ دقیقه دیگر دوباره تلاش کنید.' })
  }));
  await page.goto('/');
  const button = page.locator('#feedback-form button[type="submit"]');
  const originalLabel = await button.textContent();
  await page.locator('#feedback-message').fill('این متن برای آزمایش خطای موقت سرویس است.');
  await button.click();
  await expect(page.locator('#feedback-status')).toContainText('تعداد درخواست‌ها زیاد است');
  await expect(button).toBeEnabled();
  await expect(button).toHaveText(originalLabel);
});

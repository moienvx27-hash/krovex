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

test('mobile layout has no page-wide horizontal overflow and keeps header controls usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /VIRA.*ویرا/ })).toBeVisible();

  const dimensions = await page.evaluate(() => {
    const viewport = document.documentElement.clientWidth;
    const offenders = [...document.body.querySelectorAll('*')].map(element => {
      const rect = element.getBoundingClientRect();
      return {
        tag: element.tagName,
        id: element.id || null,
        className: typeof element.className === 'string' ? element.className : null,
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth
      };
    }).filter(item => item.width > viewport + 2 || item.right > viewport + 2 || item.left < -2)
      .sort((a, b) => b.width - a.width).slice(0, 12);
    return {
      viewport,
      document: document.documentElement.scrollWidth,
      bodyBox: Math.round(document.body.getBoundingClientRect().width),
      bodyScroll: document.body.scrollWidth,
      offenders
    };
  });
  console.log('Mobile layout diagnostics:', JSON.stringify(dimensions));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.bodyBox).toBeLessThanOrEqual(dimensions.viewport);

  const themePicker = page.locator('#site-theme');
  await expect(themePicker).toBeVisible();
  await themePicker.selectOption('red-white');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'red-white');

  const nav = page.locator('nav.links');
  await expect(nav).toBeVisible();
  await expect(nav.locator('a[href="#feedback"]')).toBeAttached();
  await nav.locator('a[href="#feedback"]').scrollIntoViewIfNeeded();
  await expect(page.locator('#feedback')).toBeVisible();
});

test('waitlist keeps entered data and restores the button when the backend rejects submission', async ({ page }) => {
  let requests = 0;
  await page.route(INTAKE, async route => {
    requests += 1;
    await route.fulfill({
      status: 429, contentType: 'application/json',
      body: JSON.stringify({ ok: false, error: 'لطفاً کمی بعد دوباره تلاش کنید.' })
    });
  });
  await page.goto('/');
  const email = page.locator('#waitlist-email');
  const button = page.locator('#waitlist-form button[type="submit"]');
  await email.fill('tester@example.test');
  await page.locator('#waitlist-form input[name="consent"]').check();
  await button.click();
  await expect(page.locator('#waitlist-status')).toContainText('دوباره تلاش کنید');
  await expect(button).toBeEnabled();
  await expect(email).toHaveValue('tester@example.test');
  expect(requests).toBe(1);
});

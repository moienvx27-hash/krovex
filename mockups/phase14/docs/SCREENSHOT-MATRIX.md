# ماتریس تحویل اسکرین‌شات‌های مرحله ۱۴

این جدول نگاشت دقیق ۲۰ مورد پذیرش بصری به فایل PNG خروجی Playwright است. فایل‌ها در مسیر `mockups/phase14/screenshots/` ذخیره می‌شوند.

| # | مورد پذیرش | فایل PNG مورد انتظار | اندازه ثبت |
|---:|---|---|---|
| ۱ | فهرست گفتگوها — روشن | `mobile-light/01-conversations-mobile-light.png` | 390×844 |
| ۲ | فهرست گفتگوها — تاریک | `mobile-dark/02-conversations-mobile-dark.png` | 390×844 |
| ۳ | صفحه چت — روشن | `mobile-light/03-chat-mobile-light.png` | 390×844 |
| ۴ | صفحه چت — تاریک | `mobile-dark/04-chat-mobile-dark.png` | 390×844 |
| ۵ | منوی تعاملات Long Press — روشن | `mobile-light/07-interaction-menu-mobile.png` | 390×844 |
| ۶ | منوی تعاملات Long Press — تاریک | `mobile-dark/22-interaction-menu-mobile-dark.png` | 390×844 |
| ۷ | پنل اطلاعات گفتگو / Drawer — روشن | `mobile-light/10-group-info-drawer.png` | 390×844 |
| ۸ | تنظیمات — روشن | `mobile-light/11-settings-light.png` | 390×844 |
| ۹ | تنظیمات — تاریک | `mobile-dark/12-settings-dark.png` | 390×844 |
| ۱۰ | نمای دسکتاپ دو ستونه — روشن | `desktop/05-chat-desktop-light.png` | 1440×900 |
| ۱۱ | نمای دسکتاپ سه ستونه — روشن | `desktop/23-desktop-three-column-light.png` | 1440×900 |
| ۱۲ | نمای دسکتاپ — تاریک | `desktop/06-chat-desktop-dark.png` | 1440×900 |
| ۱۳ | حالت Empty — روشن | `mobile-light/14-state-empty.png` | 390×844 |
| ۱۴ | حالت Loading — روشن | `mobile-light/15-state-loading.png` | 390×844 |
| ۱۵ | حالت Offline — روشن | `mobile-light/16-state-offline.png` | 390×844 |
| ۱۶ | حالت Error — روشن | `mobile-light/17-state-error.png` | 390×844 |
| ۱۷ | بدون نتیجه جست‌وجو — روشن | `mobile-light/19-state-no-results.png` | 390×844 |
| ۱۸ | انتخاب طرح پس‌زمینه — روشن | `mobile-light/13-wallpaper-picker.png` | 390×844 |
| ۱۹ | مقایسه شش طرح پس‌زمینه — روشن | `desktop/20-wallpaper-comparison-light.png` | 1440×900 |
| ۲۰ | مقایسه شش طرح پس‌زمینه — تاریک | `desktop/21-wallpaper-comparison-dark.png` | 1440×900 |

## تصاویر تکمیلی خارج از ۲۰ مورد اصلی

- `mobile-light/08-reactions-bar.png`
- `desktop/09-profile-panel-desktop.png`
- `mobile-light/18-state-retry.png`

## نتیجه تولید و بازبینی — 2026-12-18

- Workflow Playwright: [50364731408](https://github.com/moienvx27-hash/krovex/actions/runs/50364731408) با موفقیت تمام شد.
- 23 فایل PNG واقعی تولید و در شاخه ثبت شدند: 20 مورد پذیرش اصلی + 3 تصویر تکمیلی.
- ابعاد از Header واقعی فایل‌ها بررسی شد: تمام تصاویر موبایل 390×844 و تمام تصاویر دسکتاپ 1440×900 هستند.
- Artifact قابل دانلود: [phase14-mockup-screenshots](https://github.com/moienvx27-hash/krovex/actions/runs/50364731408/artifacts/17257596016).
- بازبینی بصری Contact Sheet موبایل و دسکتاپ و صفحات کلیدی انجام شد. در این بازبینی، فهرست گفتگوهای موبایل، Drawer اطلاعات گفتگو و سایدبار نمای دسکتاپ اصلاح شدند؛ PNGهای نهایی پس از اصلاح دوباره تولید و بررسی شدند.

این نتیجه فقط تحویل تصویری Mockup را تأیید می‌کند؛ عملکرد واقعی UI، Backend یا انطباق کامل WCAG را تأیید نمی‌کند.

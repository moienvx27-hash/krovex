# WCAG Audit — Phase 14

وضعیت: **پیش‌بررسی خودکار واقعی انجام شده؛ تأیید نهایی WCAG هنوز صادر نمی‌شود.**

هدف: WCAG 2.2 AA.

## اجرای اول ابزارها — 2026-12-18 (UTC)

مدرک خام: اجرای GitHub Actions با شناسه [50362803506](https://github.com/moienvx27-hash/krovex/actions/runs/50362803506)، Artifact با نام `phase14-accessibility-audit`.

### axe-core

- ابزار: axe-core نسخه 4.14.1 (اسکن خودکار مرورگر؛ نه گزارش تصویری افزونه axe DevTools).
- زمان تولید گزارش: 2026-12-18T18:40:08.701Z.
- صفحات اسکن‌شده: 21.
- مجموع violationهای صفحه‌ای: 1 مورد با شدت serious.
- مورد: `color-contrast` در `12-settings-dark.html`، لینک `a` با متن `#5B4BD6` روی پس‌زمینه `#252540`؛ نسبت گزارش‌شده 2.41:1، کمتر از حد 4.5:1 برای متن عادی.
- موارد incomplete/نیازمند بازبینی دستی: 15 مورد در مجموع صفحات.

### Lighthouse Accessibility

- ابزار: Lighthouse نسخه 13.9.0.
- صفحات اسکن‌شده: 21.
- امتیاز 20 صفحه: 1.00.
- امتیاز `12-settings-dark.html`: 0.90؛ مشکل کنتراست رنگ نیز گزارش شد.

### اصلاح انجام‌شده پس از اجرای اول

در `assets/themes.css` برای تم تاریک، رنگ لینک برند از `#5B4BD6` به `#A79BFF` تغییر کرد. نسبت محاسبه‌شده با فرمول استاندارد WCAG برای `#A79BFF` روی `#252540` برابر 6.19:1 است. این مقدار **محاسبه برنامه‌ای/پیش‌بررسی** است و خروجی WebAIM محسوب نمی‌شود.

### نسبت‌های محاسبه‌شده دستی برای ترکیب‌های کلیدی

| تم / ترکیب | نسبت محاسبه‌شده | معیار متن عادی |
|---|---:|---|
| روشن: متن اصلی #1A1A2E روی زمینه #F8F9FA | 16.18:1 | 4.5:1 |
| روشن: متن ثانویه #4B5563 روی زمینه #F8F9FA | 7.17:1 | 4.5:1 |
| روشن: متن ثالث #6B7280 روی زمینه #F8F9FA | 4.59:1 | 4.5:1 |
| روشن: متن حباب خود #FFFFFF روی #5B4BD6 | 6.14:1 | 4.5:1 |
| روشن: متن نشان خوانده‌نشده #FFFFFF روی #007A76 | 5.19:1 | 4.5:1 |
| تاریک: متن اصلی #F3F4F6 روی #12121F | 16.86:1 | 4.5:1 |
| تاریک: متن ثانویه #B4B8C5 روی #12121F | 9.37:1 | 4.5:1 |
| تاریک: متن ثالث #8A8FA3 روی #12121F | 5.78:1 | 4.5:1 |
| تاریک: متن حباب خود #0B0B14 روی #A79BFF | 8.18:1 | 4.5:1 |
| تاریک: متن نشان خوانده‌نشده #0B0B14 روی #00E5DF | 12.38:1 | 4.5:1 |
| تاریک: لینک #A79BFF روی پنل #252540 | 6.19:1 | 4.5:1 |
| تاریک: رنگ فوکوس #A79BFF روی زمینه #12121F | 7.75:1 | 3:1 برای مرز قابل‌مشاهده |

این جدول صرفاً محاسبه مستقل از مقادیر CSS است؛ **گزارش WebAIM نیست** و همه وضعیت‌های ترکیبی/تصویری را پوشش نمی‌دهد.

## اجرای دوم پس از اصلاح کنتراست — 2026-12-18 (UTC)

مدرک خام: اجرای GitHub Actions با شناسه [50363363997](https://github.com/moienvx27-hash/krovex/actions/runs/50363363997)، Artifact با نام `phase14-accessibility-audit`.

- axe-core نسخه 4.14.1: هر 23 صفحه اسکن شد؛ 0 violation؛ 16 مورد incomplete/نیازمند بازبینی انسانی.
- Lighthouse نسخه 13.9.0: هر 23 صفحه امتیاز Accessibility برابر 1.00 گرفت.
- این اجرا پس از اصلاح رنگ لینک تم تاریک انجام شد؛ قبل از آخرین تغییرات برچسب/ARIA واکنش‌ها بوده است.

## اجرای سوم پس از اصلاح ARIA واکنش‌ها — 2026-12-18 (UTC)

مدرک خام: اجرای GitHub Actions با شناسه [50363920217](https://github.com/moienvx27-hash/krovex/actions/runs/50363920217)، Artifact با نام `phase14-accessibility-audit`.

- axe-core نسخه 4.14.1: 23 صفحه، 0 violation، 16 مورد incomplete/نیازمند بازبینی انسانی.
- Lighthouse نسخه 13.9.0: 23 صفحه، همگی امتیاز Accessibility برابر 1.00.
- این اجرا تغییرات ARIA برای غیرفعال‌سازی واکنش‌ها را پوشش می‌دهد؛ پیش از آخرین اصلاحات چیدمان صفحات فهرست گفتگو و نمای دسکتاپ دو ستونه بوده است.

## اجرای نهایی پس از آخرین اصلاحات چیدمان — تکمیل‌شده

مدرک خام: اجرای GitHub Actions [50364731468](https://github.com/moienvx27-hash/krovex/actions/runs/50364731468)، Artifact گزارش [phase14-accessibility-audit](https://github.com/moienvx27-hash/krovex/actions/runs/50364731468/artifacts/17256737276). اجرای نهایی روی commit مربوط به آخرین اصلاحات چیدمان یعنی `484d346f1be4718932e1d9f4bef01779a819d71a` انجام شده است.

- axe-core نسخه 4.14.1: 23 صفحه، **0 violation**.
- Lighthouse نسخه 13.9.0: امتیاز Accessibility برابر **1.00 در هر 23 صفحه**.
- مجموع شمارنده‌های incomplete: **16 مورد صفحه‌ای** در 10 صفحه؛ این‌ها موارد نیازمند بررسی انسانی‌اند، نه 16 تخلف قطعی.
- توزیع شمارنده incomplete:
  - `01-conversations-mobile-light.html`: 2
  - `02-conversations-mobile-dark.html`: 2
  - `03-chat-mobile-light.html`: 2
  - `04-chat-mobile-dark.html`: 2
  - `05-chat-desktop-light.html`: 2
  - `06-chat-desktop-dark.html`: 2
  - `09-profile-panel-desktop.html`: 1
  - `10-group-info-drawer.html`: 1
  - `14-state-empty.html`: 1
  - `23-desktop-three-column-light.html`: 1
- **محدودیت گزارش خام:** Workflow فعلی تعداد incomplete هر صفحه را ذخیره کرده، اما جزئیات شناسه/هدف هر مورد incomplete را در JSON خروجی نگه نداشته است. بنابراین نمی‌توان صادقانه 16 مورد را به‌عنوان 16 آزمون یکتا نام‌گذاری کرد. برای فهرست دقیق، Workflow باید در اجرای بعدی فیلدهای `result.incomplete` (rule id، impact، target و توضیح) را نیز ذخیره کند.

این اجرای موفق، آزمون خودکار را برای آخرین چیدمان تأیید می‌کند؛ جایگزین بازبینی انسانی، WebAIM یا آزمون Screen Reader نیست.

## تفکیک شواهد

### محاسبات دستی / پیش‌بررسی
نسبت 6.19:1 بالا فقط محاسبه برنامه‌ای بر اساس رنگ‌های ثبت‌شده است؛ جایگزین WebAIM Contrast Checker نیست.

### خروجی ابزار / مدرک نهایی
axe-core و Lighthouse در سه اجرای مجدد و اجرای نهایی واقعاً اجرا شده‌اند؛ آخرین نتیجه در بخش بالا ثبت شده است. گزارش WebAIM Contrast Checker هنوز اجرا و ضمیمه نشده است. هیچ‌یک از این شواهد به‌تنهایی مجوز اعلام انطباق کامل WCAG نیست.

## آزمون‌های دستی باقی‌مانده

صفحه‌کلید واقعی، Screen Reader (NVDA/JAWS/VoiceOver)، بزرگ‌نمایی ۲۰۰٪، focus-visible، forced-colors و reduced-motion باید در UI عملیاتی و با آزمون انسانی بررسی شوند. Mockup ایستا اثبات‌کننده این موارد نیست.


## اجرای جدید روی Commit 80f4059 — 2026-12-18 (UTC)

مدرک خام:
- Playwright PNG: اجرای [50370080786](https://github.com/moienvx27-hash/krovex/actions/runs/50370080786)، Artifact [17259012295](https://github.com/moienvx27-hash/krovex/actions/runs/50370080786/artifacts/17259012295)، شامل 23 فایل PNG.
- axe-core/Lighthouse: اجرای [50370080785](https://github.com/moienvx27-hash/krovex/actions/runs/50370080785)، Artifact [17258364759](https://github.com/moienvx27-hash/krovex/actions/runs/50370080785/artifacts/17258364759).
- SHA اجراشده برای هر دو Workflow: `80f4059102c6085269ec8eff2439ccc03e689be1`.
- نسخه axe-core: 4.14.1؛ نسخه Lighthouse: 13.9.0.
- هر 23 صفحه توسط هر دو ابزار اسکن شدند.

### نتیجه axe-core — دو تخلف واقعی، هر دو Serious

| صفحه | قانون | هدف | توضیح |
|---|---|---|---|
| `01-conversations-mobile-light.html` | `scrollable-region-focusable` | `.chips` | ناحیه فیلترهای افقی دارای محتوای اسکرول‌شونده است، اما برای دسترسی با صفحه‌کلید Safari قابل فوکوس تشخیص داده نشد. |
| `02-conversations-mobile-dark.html` | `scrollable-region-focusable` | `.chips` | همان مشکل در تم تاریک فهرست گفتگوها. |

بنابراین این Workflow با وجود وضعیت سبز GitHub، **صفر تخلف نداشته است**؛ دو تخلف Serious ثبت شده‌اند و باید اصلاح شوند. موفقیت Workflow فقط به معنی اجرای موفق اسکریپت و تولید گزارش است.

### Lighthouse Accessibility

نسخه 13.9.0 در هر 23 صفحه امتیاز 1.00 (100/100) داده است. این امتیاز، دو یافته axe-core بالا را بی‌اثر نمی‌کند؛ خروجی دو ابزار معیارها و روش‌های متفاوتی دارند.

### موارد incomplete — 18 مورد صفحه‌ای، 2 شناسه قانون یکتا

این موارد تخلف قطعی نیستند؛ axe نتوانسته بعضی وضعیت‌ها را به‌طور خودکار تعیین تکلیف کند و بررسی انسانی لازم است.

| شناسه قانون | صفحه | توضیح گزارش axe |
|---|---|---|
| `color-contrast` | `01-conversations-mobile-light.html` | کنتراست برخی عناصر به‌دلیل متن بسیار کوتاه یا پس‌زمینه گرادیانی قابل محاسبه خودکار نبود. |
| `label-content-name-mismatch` | `01-conversations-mobile-light.html` | axe نتوانست تعیین کند متن قابل مشاهده داخل نام دسترس‌پذیر دکمه وجود دارد یا نه. |
| `color-contrast` | `02-conversations-mobile-dark.html` | پس‌زمینه گرادیانی/پوشیده و محتوای کوتاه برخی عناصر مانع محاسبه قطعی شد. |
| `label-content-name-mismatch` | `02-conversations-mobile-dark.html` | تطبیق متن قابل مشاهده و نام دسترس‌پذیر دکمه به بررسی انسانی نیاز دارد. |
| `color-contrast` | `03-chat-mobile-light.html` | آواتار، نمادها و حباب‌های گرادیانی/پس‌زمینه‌دار قابل ارزیابی قطعی خودکار نبودند. |
| `label-content-name-mismatch` | `03-chat-mobile-light.html` | دکمه‌های پیوست، ایموجی، ضبط صدا و ارسال نیازمند بررسی نام دسترس‌پذیر هستند. |
| `color-contrast` | `04-chat-mobile-dark.html` | آواتار، بنر، متن‌ها و حباب‌های روی گرادیان/تصویر نیازمند بررسی دستی‌اند. |
| `label-content-name-mismatch` | `04-chat-mobile-dark.html` | نام دسترس‌پذیر کنترل‌های غیرفعال باید با متن قابل مشاهده تطبیق داده شود. |
| `color-contrast` | `05-chat-desktop-light.html` | حباب‌های گرادیانی، آواتار و برخی نمادها نیازمند بررسی دستی‌اند. |
| `label-content-name-mismatch` | `05-chat-desktop-light.html` | نام قابل دسترس کنترل‌های غیرفعال/دکمه‌ها به‌صورت خودکار تأیید نشد. |
| `color-contrast` | `06-chat-desktop-dark.html` | پنل‌ها، پیام‌ها، ورودی و کنترل‌های گرادیانی/تصویری نیازمند بررسی دستی‌اند. |
| `label-content-name-mismatch` | `06-chat-desktop-dark.html` | متن قابل مشاهده کنترل غیرفعال با نام دسترس‌پذیر آن باید دستی تطبیق داده شود. |
| `color-contrast` | `09-profile-panel-desktop.html` | محتوای کوتاه آواتار مانع ارزیابی قطعی کنتراست شد. |
| `color-contrast` | `10-group-info-drawer.html` | محتوای کوتاه آواتار مانع ارزیابی قطعی کنتراست شد. |
| `color-contrast` | `12-settings-dark.html` | پس‌زمینه گرادیانی چند عنوان، متن و لینک مانع محاسبه قطعی شد. |
| `color-contrast` | `14-state-empty.html` | محتوای کوتاه نشان/لوگو قابل ارزیابی قطعی نبود. |
| `color-contrast` | `22-interaction-menu-mobile-dark.html` | پس‌زمینه گرادیانی یادداشت محدودیت M5 مانع ارزیابی قطعی شد. |
| `color-contrast` | `23-desktop-three-column-light.html` | عناصر دارای گرادیان و محتوای کوتاه آواتار/نشان نیازمند بررسی دستی‌اند. |

توزیع: `color-contrast` در 12 صفحه و `label-content-name-mismatch` در 6 صفحه؛ در مجموع 18 مورد صفحه‌ای و دو شناسه یکتا. این اعداد با 16 مورد incomplete اجرای قبلی یکسان نیستند؛ این Artifact جدید 18 مورد را گزارش می‌کند.

### محدودیت‌ها و تصمیم

- WebAIM Contrast Checker یا Colour Contrast Analyser (CCA) در این اجرا استفاده نشده است.
- CCA به‌عنوان جایگزین WebAIM قابل قبول است، اما فقط پس از اجرای واقعی ابزار، ثبت نسخه/تاریخ و نگهداری اسکرین‌شات خروجی.
- آزمون صفحه‌کلید واقعی، Screen Reader، بزرگ‌نمایی 200٪، forced-colors و reduced-motion همچنان انجام نشده‌اند.
- تا اصلاح دو مورد `scrollable-region-focusable` و بررسی انسانی موارد incomplete، تأیید نهایی WCAG صادر نمی‌شود.


## اجرای چهارم پس از اصلاح فوکوس چیپ‌ها — 2026-12-18 (UTC)

- اجرای Screenshot: [50371806345](https://github.com/moienvx27-hash/krovex/actions/runs/50371806345)، Artifact [17259986845](https://github.com/moienvx27-hash/krovex/actions/runs/50371806345/artifacts/17259986845).
- اجرای axe/Lighthouse: [50371806393](https://github.com/moienvx27-hash/krovex/actions/runs/50371806393)، Artifact [17261045751](https://github.com/moienvx27-hash/krovex/actions/runs/50371806393/artifacts/17261045751).
- هر دو اجرا دقیقاً روی SHA 237c4dadb8e7cc1b4574fb5b8690aa4db1cba052 انجام شدند؛ هر دو workflow با conclusion=success پایان یافتند.
- axe-core 4.14.1: 23 صفحه، **0 violation قطعی**. دو مورد قبلی scrollable-region-focusable در صفحات 01 و 02 دیگر در فهرست violations نیستند.
- موارد incomplete: **18 مورد صفحه‌ای**؛ شناسه‌های یکتا color-contrast در 12 صفحه و label-content-name-mismatch در 6 صفحه. این‌ها تخلف تأییدشده نیستند، اما بررسی انسانی لازم دارند.
- Lighthouse 13.9.0: امتیاز Accessibility برابر **1.00 در تمام 23 صفحه**.
- گزارش axe-summary تعداد incompleteها و صفحه‌های مربوط را نشان می‌دهد. فایل JSON ساختاریافته، شناسه و target موارد incomplete را نیز نگه می‌دارد؛ جزئیات هدف‌ها شامل عناصر آواتار/نشان کوتاه، سطوح گرادیانی و دکمه‌های دارای متن است که axe نتوانسته کنتراست یا تطبیق نام را به‌طور قطعی محاسبه کند.

### نتیجه
رفع دو تخلف قطعی قبلی در اجرای جدید تأیید شد. با این حال، 18 incomplete همچنان باز هستند و CCA هنوز اجرا نشده است. موفقیت workflow به معنی تأیید کامل WCAG نیست.

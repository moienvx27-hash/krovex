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


## اجرای پنجم — Commit e070e2c — 2026-12-18 (UTC)

### شواهد قطعی
- Screenshot workflow [50372584942](https://github.com/moienvx27-hash/krovex/actions/runs/50372584942)، Artifact [17259723472](https://github.com/moienvx27-hash/krovex/actions/runs/50372584942/artifacts/17259723472).
- Accessibility workflow [50372585007](https://github.com/moienvx27-hash/krovex/actions/runs/50372585007)، Artifact [17261052716](https://github.com/moienvx27-hash/krovex/actions/runs/50372585007/artifacts/17261052716).
- هر دو اجرا روی SHA دقیق `e070e2c63cd411fc3ef20ee8565d1920114efc2e` انجام شده و conclusion هر دو success است.
- axe-core 4.14.1: 23 صفحه، مجموع violationهای قطعی 0.
- Lighthouse 13.9.0: 23 صفحه، Accessibility score در همه صفحات 1.00.
- Incomplete: 18 مورد صفحه‌ای؛ `color-contrast` در 12 صفحه و `label-content-name-mismatch` در 6 صفحه. این‌ها تخلف قطعی نیستند و نباید به‌عنوان 18 نقض WCAG گزارش شوند.

### فهرست دقیق incompleteها — color-contrast
| صفحه | targetهای گزارش‌شده | علت/وضعیت بررسی |
|---|---|---|
| 01-conversations-mobile-light.html | `.brand > .mark`, `.active`, `.online`, آواتارهای `.item:nth-child(5..8)`, `.center > div > .mark` | متن تک‌حرفی/نشان کوتاه یا پس‌زمینه گرادیانی؛ axe نتوانسته کنتراست را قطعی محاسبه کند. |
| 02-conversations-mobile-dark.html | `.brand`, `.brand > .mark`, `.active`, چیپ‌های 2 تا 5، `.online`, نام/زیرمتن آیتم‌های 4 تا 8، آواتارهای آیتم‌های 5 تا 8، چهار span در `.bottomnav` و نشان/عنوان/پاراگراف مرکز | سطوح گرادیانی، محتوای کوتاه و متن روی پنل‌های نیمه‌شفاف؛ نیازمند نمونه‌برداری واقعی/CCA. |
| 03-chat-mobile-light.html | `.avatar`, `.pin-toggle`, پیام‌های `.self` شماره 4 و 6، `small`, `.primary` | آواتار/نماد کوتاه و حباب/دکمه با پس‌زمینه گرادیانی. |
| 04-chat-mobile-dark.html | `.avatar`, `b`, `.muted`, `summary > span:nth-child(2)`, `.pin-toggle`, `p`, پیام‌های 3 تا 7، `small`, `input`, `.primary`, نشان صفحه جاری و spanهای ناوبری | ترکیب‌های نیمه‌شفاف/گرادیانی و چند وضعیت متن؛ نیازمند سنجش دستی روی رنگ نهایی پس‌زمینه. |
| 05-chat-desktop-light.html | `.mark`, `.active`, آواتارهای آیتم‌های 4 تا 7، `header > .avatar`, پیام‌های `.self` شماره 4 و 6، `small`, `.primary` | نشان/آواتار کوتاه و رنگ‌های گرادیانی. |
| 06-chat-desktop-dark.html | `.brand`, `.mark`, `.active`, چیپ 2، آواتارها و متن‌های آیتم‌های 4 تا 7، آواتار/متن header، `.pin`, پیام‌های 3 تا 7، `small`, input و `.primary` | متن روی سطوح تاریک نیمه‌شفاف و گرادیانی؛ باید با رنگ‌های واقعی rendered بررسی شود. |
| 09-profile-panel-desktop.html | `.avatar` | حرف واحد داخل آواتار؛ axe آن را محتوای کوتاه تشخیص داده است. |
| 10-group-info-drawer.html | `.avatar` | حرف واحد داخل آواتار؛ axe آن را محتوای کوتاه تشخیص داده است. |
| 12-settings-dark.html | `h2`, `p:nth-child(4)`, `h3`, `span:nth-child(1)`, `span:nth-child(3)`, `a` | متن/لینک روی زمینه گرادیانی؛ باید روی رنگ واقعی سطح بررسی شود. |
| 14-state-empty.html | `.mark` | نشان کوتاه؛ کنتراست به‌طور خودکار تعیین نشده است. |
| 22-interaction-menu-mobile-dark.html | `#m5-reactions-note` | متن روی پنل/سطح تیره؛ سنجش رنگ واقعی لازم است. |
| 23-desktop-three-column-light.html | `.mark`, `.active`, آواتارهای آیتم‌های 4 تا 6، `header > .avatar`, `.self`, `button`, `.center > div > .avatar` | گرادیان‌های برند و متن‌های کوتاه در آواتارها/نشان‌ها. |

### فهرست دقیق incompleteها — label-content-name-mismatch
در تمام موارد، پیام axe این است: «Unable to determine if the visible text is part of the accessible name»؛ یعنی ابزار نتوانسته تطبیق را قطعی کند، نه اینکه لزوماً نام دسترس‌پذیر غلط باشد.

| صفحه | target |
|---|---|
| 01-conversations-mobile-light.html | `button` |
| 02-conversations-mobile-dark.html | `button` |
| 03-chat-mobile-light.html | `button[aria-label="پیوست غیرفعال"]`, `button[aria-label="ایموجی"]`, `button[aria-label="ضبط صدا"]`, `.primary` |
| 04-chat-mobile-dark.html | همان سه دکمه دارای aria-label و `.primary` |
| 05-chat-desktop-light.html | `.disabled` |
| 06-chat-desktop-dark.html | `.disabled` |

### نتیجه بررسی انسانی فعلی
- موردهای label/name: در HTML، کنترل‌های composer دارای aria-label مشخص‌اند؛ اما نمادهای قابل مشاهده (ایموجی/فلش) با متن aria-label یکی نیستند و آزمون خودکار آن را incomplete گذاشته است. باید در دور بعد نام قابل مشاهده یا برچسب قابل مشاهده/کمکی با متن دکمه هماهنگ شود؛ فعلاً این شش مورد را **حل‌شده اعلام نمی‌کنیم**.
- موردهای contrast: رنگ‌های پایه متن روشن/تاریک و حباب روشن قبلاً با محاسبه نسبت‌های ثابت بررسی شده‌اند، اما این محاسبات ترکیب‌های گرادیانی، نیمه‌شفاف، آواتارها و تمام targetهای فهرست بالا را پوشش نمی‌دهند. بدون سنجش پیکسل واقعی/CCA هیچ‌کدام را صرفاً بر اساس امتیاز Lighthouse بسته نمی‌کنیم.
- فایل `axe-results.json` در Artifact، targetها و علت incomplete را برای هر عنصر ثبت می‌کند؛ `axe-summary.md` خلاصه صفحه‌به‌صفحه است.

### CCA — محدودیت اجرایی
در محیط فعلی این اجرای ChatGPT، برنامه دسکتاپ Colour Contrast Analyser (CCA) قابل نصب/اجرا و اسکرین‌شات‌گیری معتبر از رابط آن در دسترس نیست. بنابراین CCA **اجرا نشده است**؛ نسخه/تاریخ/اسکرین‌شات جعلی یا ساختگی ثبت نمی‌شود. پذیرش CCA به‌عنوان روش جایگزین پابرجاست، ولی برای اجرای واقعی و مستندسازی آن به محیط دارای رابط گرافیکی نیاز است.

### محدودیت آزمون‌ها
صفر violation axe و Lighthouse 100/100 تنها نتیجه ابزارهای خودکار همین Mockup هستند. آزمون واقعی صفحه‌کلید، Screen Reader، zoom، forced-colors و reduced-motion هنوز انجام نشده است. تأیید نهایی WCAG صادر نمی‌شود.


## اجرای ششم — Commit 321a3bc — 2026-12-18 (UTC)

### شواهد قطعی
- Accessibility workflow [50376342532](https://github.com/moienvx27-hash/krovex/actions/runs/50376342532)، conclusion: success.
- Artifact [17262466976](https://github.com/moienvx27-hash/krovex/actions/runs/50376342532/artifacts/17262466976).
- SHA دقیق ممیزی: `321a3bcc5f98fb8d5b5fb08ff004ccc0e0d97cbb`.
- axe-core 4.14.1 روی 23 صفحه: مجموع violationهای قطعی 0.
- Lighthouse 13.9.0: Accessibility score برابر 1.00 (100/100) در هر 23 صفحه.
- گزارش axe در این اجرا 19 رخداد page-rule از نوع incomplete ثبت کرده است: `color-contrast` در 13 صفحه و `label-content-name-mismatch` در 6 صفحه. این عدد با 18 مورد گزارش‌شده در اجرای پیشین یکسان نیست؛ مبنا باید همین artifact و SHA باشد. تعداد ruleهای یکتا همچنان 2 است.
- Workflow موفق فقط اجرای ابزارها را تأیید می‌کند؛ incompleteها به‌خودی‌خود تخلف قطعی نیستند و با امتیاز Lighthouse بسته نمی‌شوند.

### دسته‌بندی incompleteهای این اجرا
- `color-contrast`: 13 صفحه — 01، 02، 03، 04، 05، 06، 09، 10، 11، 12، 14، 22 و 23.
- `label-content-name-mismatch`: 6 صفحه — 01، 02، 03، 04، 05 و 06.
- جزئیات selector و دلیل incomplete در `axe-results.json` و `axe-summary.md` داخل Artifact ثبت شده است.

### گزینه ب — وضعیت جایگزین
- این اجرا به‌تنهایی شامل نمونه‌برداری پیکسلی هدفمند و محاسبه نسبت کنتراست برای تمام targetهای incomplete نیست.
- بنابراین گزینه ب هنوز تکمیل نشده و هیچ‌یک از incompleteها صرفاً با اتکا به این اجرا «حل‌شده» اعلام نمی‌شوند.
- CCA اجرا نشده است؛ روش جایگزین باید صریحاً به‌عنوان Playwright + pixel sampling + WCAG ratio calculations ثبت شود، نه CCA.
- آزمون صفحه‌کلید، Screen Reader، zoom و forced-colors نیز هنوز جداگانه باقی است.

### نتیجه
**ممیزی خودکار این SHA: صفر تخلف قطعی و 23/23 امتیاز Lighthouse دسترس‌پذیری 100/100.** اما 19 رخداد page-rule incomplete باز هستند و گزینه ب هنوز اجرا نشده؛ در نتیجه این نتیجه معادل تأیید کامل WCAG یا تأیید مرحله 14 نیست.


## بازبینی مستقل پس از Commit 12c5f19 — 2026-12-18

### شواهد اجرای axe/Lighthouse
- Workflow: [50377080392](https://github.com/moienvx27-hash/krovex/actions/runs/50377080392).
- Artifact: [17263150804 — گزارش axe و Lighthouse](https://github.com/moienvx27-hash/krovex/actions/runs/50377080392/artifacts/17263150804).
- SHA مبنای اجرا: `12c5f1944e433567e249e64f0e129ba4689c4d3d`.
- axe-core 4.14.1: تعداد 23 صفحه، صفر تخلف قطعی؛ 19 رخداد page-rule از نوع incomplete شامل color-contrast در 13 صفحه و label-content-name-mismatch در 6 صفحه.
- Lighthouse 13.9.0: فایل JSON برای هر 23 صفحه در Artifact موجود است و امتیاز Accessibility هر 23 صفحه 1.00 (100/100) است.
- وضعیت نهایی job در GitHub: `cancelled`؛ مرحله Lighthouse در رابط job با نتیجه cancelled نمایش داده شده، هرچند گزارش‌های 23 صفحه‌ای در Artifact موجودند. بنابراین این اجرا را «Workflow کاملاً موفق» نمی‌نامیم؛ نتایج فایل‌های موجود قابل استنادند، ولی اجرای job کامل/موفق نیست.

### تعیین تکلیف incompleteها
- 19 مورد هنوز بسته نشده‌اند؛ incomplete به معنی تخلف قطعی نیست.
- جزئیات هدف‌های DOM و پیام axe در `axe-results.json` داخل Artifact ثبت شده است.
- CCA یا WebAIM اجرا نشده است.
- در Commit `54983e8` مرحله جدید Playwright + pixel sampling + محاسبه نسبت WCAG برای nodeهای incomplete به Workflow افزوده شد؛ این مرحله هنوز Artifact اجرایی تازه ندارد و تا اجرای موفق، گزینه «ب» باز می‌ماند.

### نتیجه
**ممیزی قطعی axe: صفر تخلف. Lighthouse: 23/23 امتیاز 100. اما 19 رخداد incomplete باز است و job به وضعیت cancelled ختم شده؛ تأیید کامل WCAG صادر نمی‌شود.**


## ممیزی مستقل گزینه «ب» — Workflow 50377766069 — 2026-12-18

### وضعیت اجرا و Artifact
- Workflow: [50377766069](https://github.com/moienvx27-hash/krovex/actions/runs/50377766069) با نتیجه نهایی `success`؛ همه مراحل axe، نمونه‌برداری پیکسلی، Lighthouse و upload موفق شدند.
- Artifact: [17263278033 — phase14-accessibility-audit](https://github.com/moienvx27-hash/krovex/actions/runs/50377766069/artifacts/17263278033).
- SHA مبنا: `54983e807640fd00fa98acb205b54f33e9ebcd8d`.

### axe-core و Lighthouse
- axe-core: 23 صفحه، صفر تخلف قطعی (0 violations).
- 19 رخداد page-rule از نوع incomplete: `color-contrast` در 13 صفحه و `label-content-name-mismatch` در 6 صفحه. این‌ها تخلف قطعی نیستند.
- Lighthouse 13.9.0: امتیاز Accessibility برابر 1.00 (100/100) در هر 23 صفحه.

### ارزیابی گزارش پیکسلی Artifact
- فایل `wcag-pixel-review.json/md` شامل 152 رکورد است: 97 `FAIL_SAMPLED`، 41 `PASS_SAMPLED` و 14 `NAME_REVIEW`.
- **این شمارش‌ها نتیجه قطعی WCAG نیستند و برای بستن موارد قابل استفاده نیستند.** اسکریپت اولیه نمونه‌های رنگ را از هشت نقطه پیرامون bounding box کل عنصر می‌گرفت؛ این نقاط لزوماً پس‌زمینه دقیق پشت متن نیستند و در مواردی می‌توانند روی glyph، آیکون یا سطح داخلی عنصر قرار گیرند. همچنین عناصر غیرمتنی/آواتارها به‌صورت عمومی با آستانه متن سنجیده شده‌اند. بنابراین 97 `FAIL_SAMPLED` را نباید 97 تخلف واقعی تلقی کرد و 41 `PASS_SAMPLED` نیز اثبات انطباق نیست.
- Commit `5e9e66f` روش را اصلاح کرد تا نقاط نمونه‌برداری از محدوده متن‌های DOM Range گرفته شوند، اما برای این commit هنوز اجرای تازه و Artifact جدیدی مشاهده نشده است. در نتیجه روش اصلاح‌شده نیز هنوز تأیید اجرایی نشده.

### بررسی دستی label-content-name-mismatch
- 14 عنصر در 6 صفحه برای بررسی انسانی ثبت شده‌اند.
- مرور HTML نشان می‌دهد این موارد عمدتاً کنترل‌های آیکونی هستند: FAB با علامت `+` و نام دسترس‌پذیر «گفتگوی جدید»، دکمه‌های پیوست/ایموجی/ضبط صدا با glyph آیکونی و `aria-label` توصیفی، دکمه بازگشت/گزینه‌ها با glyph و نام توصیفی، و دکمه ارسال با نام دسترس‌پذیر.
- در نمونه‌های بررسی‌شده، متن واژگانی قابل مشاهده‌ای که با `aria-label` متناقض باشد مشاهده نشد؛ glyphهای آیکونی به‌تنهایی برچسب متنی محسوب نشده‌اند. این یک بررسی کد/DOM است، نه تست گفتارخوان یا کنترل صوتی.

### تصمیم
- axe صفر تخلف قطعی و Lighthouse 23/23 با امتیاز 100/100: تأیید نتایج خود ابزارها.
- 14 مورد label: بررسی اولیه انسانی دلیل قابل قبولی برای inconclusive بودن axe نشان می‌دهد؛ آزمون screen reader/voice control انجام نشده.
- 13 صفحه color-contrast: **باز**؛ گزارش پیکسلی اولیه معتبر برای تصمیم قبولی/ردی نیست. نیازمند نمونه‌برداری اصلاح‌شده و بازبینی دستی gradient/translucency و عناصر واقعی متن است.
- بنابراین گزینه «ب» هنوز کامل بسته نشده و تأیید WCAG صادر نمی‌شود.
## اجرای اصلاح‌شده گزینه «ب» — Workflow 50378522159 — 2026-12-18

### شواهد
- Workflow: [50378522159](https://github.com/moienvx27-hash/krovex/actions/runs/50378522159) — نتیجه نهایی `success`.
- SHA مبنای اجرا: `5e9e66f831eb503035e078cee45a6d0b4b4cb6c3`.
- Artifact: [17263384731 — phase14-accessibility-audit](https://github.com/moienvx27-hash/krovex/actions/runs/50378522159/artifacts/17263384731).
- axe-core: 23 صفحه، صفر تخلف قطعی؛ 19 رخداد page-rule از نوع incomplete.
- Lighthouse: 23/23 صفحه با امتیاز Accessibility برابر 1.00 (100/100).
- مرحله Playwright text-range pixel sampling با موفقیت اجرا شد؛ CCA اجرا نشده است.

### خروجی نمونه‌برداری جدید
- مجموع رکوردها: 178؛ شامل 164 رکورد `color-contrast` و 14 رکورد `NAME_REVIEW`.
- از 164 رکورد کنتراست: 131 `FAIL_SAMPLED` و 33 `PASS_SAMPLED`.
- شمارش صفحه‌ای رکوردهای کنتراست:

| صفحه | FAIL_SAMPLED | PASS_SAMPLED |
|---|---:|---:|
| 01-conversations-mobile-light | 8 | 0 |
| 02-conversations-mobile-dark | 29 | 6 |
| 03-chat-mobile-light | 5 | 4 |
| 04-chat-mobile-dark | 18 | 11 |
| 05-chat-desktop-light | 10 | 2 |
| 06-chat-desktop-dark | 26 | 6 |
| 09-profile-panel-desktop | 1 | 0 |
| 10-group-info-drawer | 1 | 0 |
| 11-settings-light | 4 | 0 |
| 12-settings-dark | 17 | 4 |
| 14-state-empty | 1 | 0 |
| 22-interaction-menu-mobile-dark | 2 | 0 |
| 23-desktop-three-column-light | 9 | 0 |
| **جمع** | **131** | **33** |

### اعتبار و محدودیت تفسیر
- روش این اجرا از `Range.getClientRects()` برای محدوده متن استفاده می‌کند و نمونه‌های رنگ را بلافاصله پیرامون محدوده هر خط متن از Screenshot می‌گیرد؛ این نسبت به روش قبلی مبتنی بر bounding box کل عنصر هدفمندتر است.
- بااین‌حال نمونه‌های پیرامونی، در گرادیان‌ها، سطوح نیمه‌شفاف، آواتارها، حباب‌های چندلایه و متن‌های نزدیک به لبه، الزاماً معادل رنگ دقیق زیر تمام glyphها نیستند. گزارش بعضی نمونه‌ها رنگی همسان با رنگ foreground یا رنگ‌های متفاوت در یک محدوده نشان می‌دهد؛ بنابراین نتیجه‌ها هنوز نیازمند تأیید بصری/محاسباتی موردی‌اند.
- `FAIL_SAMPLED` به معنی تخلف قطعی WCAG نیست و `PASS_SAMPLED` نیز به‌تنهایی اثبات انطباق نیست. نسبت‌های حداقلی هر text run در فایل `pixel-contrast/wcag-pixel-review.md` و داده خام در `pixel-contrast/wcag-pixel-review.json` داخل Artifact ثبت شده‌اند.
- به‌ویژه متن سفید روی گرادیان بنفش-فیروزه‌ای، بر اساس نمونه‌های محلی، نامزد پرریسک کنتراست است؛ تا تعیین رنگ پس‌زمینه مؤثر در تمام محدوده متن و محاسبه قابل تکرار، قبول/رد نهایی صادر نمی‌شود.
- عناصر غیرمتنی و glyphهای آواتار نیز نباید بدون طبقه‌بندی نوع محتوا به‌عنوان متن عادی 4.5:1 سنجیده شوند.

### تعیین تکلیف
- اجرای الگوریتم اصلاح‌شده: **انجام شد**.
- 13 صفحه دارای `color-contrast`: **هنوز باز**؛ گزارش جدید نامزدهای اصلاح را مشخص کرده، اما 131 مورد را بدون اعتبارسنجی موردی تخلف قطعی اعلام نمی‌کنیم.
- 6 صفحه دارای `label-content-name-mismatch`: 14 مورد در HTML بررسی اولیه شده‌اند؛ آزمون Screen Reader/Voice Control انجام نشده و تأیید نهایی باز است.
- axe صفر تخلف قطعی و Lighthouse 23/23 با 100/100 تأیید نتایج ابزارهاست؛ این نتایج معادل تأیید کامل WCAG نیستند.

### نتیجه
**گزینه «ب» اجرا شده و Artifact معتبر تولید شده است؛ اما تعیین تکلیف نهایی contrast و آزمون Screen Reader باز می‌ماند. تأیید WCAG یا مرحله 14 صادر نمی‌شود.**


## بازبینی مستقل نمونه‌برداری 178 رکوردی — 2026-12-19

Artifact مبنا: اجرای [50378522159](https://github.com/moienvx27-hash/krovex/actions/runs/50378522159)، Artifact [17263384731](https://github.com/moienvx27-hash/krovex/actions/runs/50378522159/artifacts/17263384731)، SHA ابزار `5e9e66f831eb503035e078cee45a6d0b4b4cb6c3`.

- گزارش شامل 178 رکورد است: 131 `FAIL_SAMPLED`، 33 `PASS_SAMPLED` و 14 `NAME_REVIEW`.
- بازبینی داده خام نشان داد نقاط نمونه‌برداری‌شده در بعضی رکوردها رنگ خود متن/پیکسل‌های glyph را نیز گرفته‌اند؛ برای نمونه در فهرست تاریک، برخی رنگ‌های نمونه دقیقاً با foreground متن برابرند و نسبت 1.00 تولید کرده‌اند. این نتیجه نشان می‌دهد نمونه‌برداری پیرامون Range هنوز برای تعیین رنگ واقعی پس‌زمینه قابل اتکا نیست.
- بنابراین **131 FAIL_SAMPLED تخلف قطعی WCAG نیستند و 33 PASS_SAMPLED نیز انطباق را اثبات نمی‌کنند**. فعلاً هیچ‌یک از این دو دسته به‌عنوان pass/fail دستی بسته نمی‌شود.
- موارد مربوط به لوگو/نشان، حروف آواتار، متن روی حباب‌های گرادیانی و سطوح نیمه‌شفاف باید جداگانه با تعیین foreground و effective background بررسی شوند. معافیت لوگو فقط برای نشان/لوگوی واقعی و نه متن کاربردی رابط اعمال می‌شود.
- اقدام اصلاحی: روش سنجش باید پس‌زمینه مؤثر را خارج از پیکسل‌های glyph و با لحاظ alpha/gradient محاسبه کند؛ سپس نتایج مشکوک با ابزار Contrast Analyzer و ثبت تصویر/مختصات اعتبارسنجی شوند.
- نتیجه فعلی: **اعتبارسنجی دستی 131 مورد هنوز باز است؛ گزارش پیکسلی موجود ابزار غربالگری است، نه داوری نهایی.**

### آزمون Screen Reader

در این مرحله آزمون عملی Screen Reader انجام نشده است. برای نمونه HTML ایستا می‌توان یک smoke test با TalkBack در Chrome اندروید انجام داد (ترتیب پیمایش، نام کنترل‌ها، وضعیت غیرفعال و اعلام عنوان‌ها). این آزمون محدود، جایگزین آزمون پذیرش در UI واقعی و سایر ترکیب‌های مرورگر/Screen Reader نیست.


## ممیزی خودکار پس از افزودن صفحات 24–28 — 2026-12-19

Workflow: [50383051204](https://github.com/moienvx27-hash/krovex/actions/runs/50383051204)، Artifact [17265856547](https://github.com/moienvx27-hash/krovex/actions/runs/50383051204/artifacts/17265856547)، مبنا `af1878589b70b1b88b58bc2e6260407486e6b8f9`.

- axe-core 4.14.1: تعداد 28 صفحه بررسی شد؛ مجموع تخلف‌های قطعی 0.
- بررسی axe دارای incompleteهای دستی است: `color-contrast` در 18 صفحه، `label-content-name-mismatch` در 9 صفحه، و `aria-prohibited-attr` در 2 صفحه. این‌ها تخلف قطعی گزارش نشده‌اند، اما نیازمند بررسی‌اند.
- Lighthouse 13.9.0: امتیاز Accessibility برابر 100/100 در هر 28 صفحه.
- نمونه‌برداری تصویری جدید روی 28 صفحه، 307 text run تولید کرد: 226 `FAIL_SAMPLED`، 62 `PASS_SAMPLED` و 19 `NAME_REVIEW`.
- این 307 رکورد هنوز با روش مستقل و معتبرِ استخراج پس‌زمینه مؤثر تأیید نشده‌اند؛ به‌ویژه در گرادیان‌ها و لایه‌های نیمه‌شفاف. بنابراین دسته‌های FAIL/PASS صرفاً غربالگری‌اند و نباید به‌عنوان نتیجه WCAG قطعی گزارش شوند. این مجموعه جدید جایگزین عدد قبلی 178 رکوردی است و به‌علت اضافه‌شدن صفحات و متن‌های جدید، قابل مقایسه مستقیم با آن نیست.
- axe در صفحات گفتگو 01/02 دو نوع بررسی incomplete برای `aria-prohibited-attr` ثبت کرد؛ در اصلاح بعدی برای آیکون‌های نوع گفتگو، نشان وضعیت و گروه وضعیت نقش معنایی مناسب اضافه شد. صفحات کانال 27/28 نیز برای متن قابل مشاهده کنترل بازگشت و گزینه‌های کانال اصلاح شدند.
- آزمون واقعی Screen Reader و Voice Control هنوز انجام نشده است.

نتیجه: اجرای ابزارها موفق است؛ تأیید کامل WCAG یا بستن موارد incomplete صادر نمی‌شود.


## ممیزی نهایی اجرا روی aec092b — Workflow 50384331597 — 2026-12-18

### شواهد اجرا
- Workflow: [50384331597](https://github.com/moienvx27-hash/krovex/actions/runs/50384331597) — نتیجه نهایی `success`.
- SHA مبنا: `aec092b617e74898bcd3358c47f164c96fcd0961`.
- Artifact: [17265736507 — phase14-accessibility-audit](https://github.com/moienvx27-hash/krovex/actions/runs/50384331597/artifacts/17265736507).
- تمام مراحل axe، نمونه‌برداری پس‌زمینه، Lighthouse و upload موفق شدند.

### axe-core و Lighthouse
- axe-core 4.14.1: تعداد 28 صفحه؛ مجموع تخلف قطعی 0.
- incomplete: `color-contrast` در 18 صفحه و `label-content-name-mismatch` در 9 صفحه؛ مجموع 27 رخداد page-rule. این موارد تخلف قطعی نیستند و نیازمند بررسی‌اند.
- Lighthouse 13.9.0: Accessibility برابر 100/100 در هر 28 صفحه؛ هیچ run warning ثبت نشده است.
- این نتایج، موفقیت ابزارها را نشان می‌دهند و به‌تنهایی تأیید کامل WCAG یا Screen Reader نیستند.

### روش جدید background-only و خروجی واقعی
- اسکریپت برای هر صفحه تصویر دوم می‌گیرد که در آن glyphهای متن و text-shadow شفاف شده‌اند، در حالی که layout و پس‌زمینه رندرشده حفظ می‌شود. رنگ پس‌زمینه در محدوده DOM Range هر text run نمونه‌برداری می‌شود.
- خروجی واقعی جدید: 302 رکورد؛ 285 مورد `color-contrast` و 17 مورد `NAME_REVIEW`.
- طبقه‌بندی: 81 `FAIL_SAMPLED`، 204 `PASS_SAMPLED` و 17 `NAME_REVIEW`.
- از 285 رکورد کنتراست، هرکدام 25 نمونه پس‌زمینه/نسبت دارند؛ 17 مورد NAME_REVIEW نسبت کنتراست ندارند.
- رکوردهای FAIL در 17 صفحه توزیع شده‌اند؛ PASS در 13 صفحه و NAME_REVIEW در 9 صفحه دیده شده‌اند.
- این اجرا **307 رکورد قبلی را با همان تعداد بازتولید نکرد**؛ مجموعه تازه 302 رکورد دارد. عدد 307 متعلق به اجرای پیشین روی af187858 و الگوریتم قبلی است و نباید با این مجموعه ادغام یا به‌عنوان شمارش تازه گزارش شود.

### اعتبارسنجی فنی روش
- بررسی JSON و تصاویر `*-background.png` نشان داد تصویر دوم واقعاً با پس‌زمینه‌های صاف و گرادیانی رندر شده و در نمونه‌های گرادیانی، تغییر رنگ موضعی پس‌زمینه در مجموعه 25 نقطه ثبت شده است. این شاهد، بهبود روش نسبت به نمونه‌برداری قبلی از bounding box و تصویر حاوی glyph است.
- نمونه‌ها از DOM Range گرفته شده‌اند و مقادیر foreground از DOM جداگانه ثبت شده‌اند؛ بنابراین الگوریتم اکنون داده‌های مستقل foreground و background را برای محاسبه نسبت فراهم می‌کند.
- با این وجود، این بررسی یک Contrast Analyzer مستقل/رسمی یا CCA نیست و آزمون مستقل پیکسل‌به‌پیکسل با ابزار مرجع انجام نشده است. متن گرادیانی، alpha foreground، blend mode، overlayهای پیچیده، متن‌های نزدیک مرز و اجزای آیکونی/تزئینی همچنان نیازمند بررسی دستی هستند.
- در داده جدید، 81 مورد FAIL_SAMPLED با حداقل نسبت 2.66 تا 4.07 دیده شد. این موارد نامزدهای واقعی اصلاح‌اند، اما تا بازبینی هر عنصر، طبقه‌بندی متن/آیکون، اندازه و وزن قلم و تعیین پس‌زمینه مؤثر، «تخلف قطعی WCAG» نامیده نمی‌شوند. به همین ترتیب 204 PASS_SAMPLED قبولی نهایی نیستند.
- بخشی از موارد FAIL مربوط به نشان برند، آواتارها، چیپ فعال و آیکون‌های تنظیمات است. باید مشخص شود کدام عنصر متن کاربردی، متن بزرگ، محتوای تزئینی یا گرافیک ضروری است؛ آستانه 3:1 فقط برای متن بزرگ واجد شرایط یا گرافیک/اجزای رابط مربوط اعمال می‌شود، نه به‌صورت عمومی.
- 17 مورد NAME_REVIEW با 9 صفحه مرتبط‌اند. این موارد بررسی نام کنترل‌ها را می‌طلبند؛ آزمون عملی TalkBack/Screen Reader یا Voice Control انجام نشده است.

### تصمیم
- نتایج axe و Lighthouse: **تأیید اجرای ابزارها**.
- روش background-only: **بهبود فنی و اجرای موفق تأیید شد؛ اعتبارسنجی مستقل کامل/CCA انجام نشده**.
- 81 FAIL_SAMPLED و 204 PASS_SAMPLED: **غربالگری، نه حکم قطعی**؛ نیازمند triage عنصر به عنصر.
- 17 NAME_REVIEW و آزمون Screen Reader: **باز**.
- مرحله 14 و انطباق کامل WCAG: **تأیید نمی‌شود**.


## بازبینی مستقل ۸۱ مورد پیکسلی و ۱۷ نام دسترس‌پذیر — 2026-12-19

### مبنا و روش

- Artifact خام مبنا: [17265736507](https://github.com/moienvx27-hash/krovex/actions/runs/50384331597/artifacts/17265736507)، اجرای [50384331597](https://github.com/moienvx27-hash/krovex/actions/runs/50384331597)، 28 صفحه.
- 302 رکورد اولیه: 81 FAIL_SAMPLED، 204 PASS_SAMPLED و 17 NAME_REVIEW.
- روش: تصویر دوم background-only؛ متن و text-shadow شفاف شده‌اند، layout و پس‌زمینه باقی مانده و 25 نقطه در هر DOM Range line box نمونه‌برداری شده است.
- این روش غربالگری است، نه گواهی نهایی؛ نقاط نمونه لزوماً تمام سطح glyph، alpha، blend mode و overlay پیچیده را پوشش نمی‌دهند. CCA اجرا نشده است.

### تعیین تکلیف 81 مورد

- FIXED_IN_CSS: 12 (7 چیپ فعال و 5 دکمه ارسال)
- EXEMPT_DECORATIVE: 69 (15 لوگو/نشان، 32 حرف آواتار، 16 نماد برنامه، 6 نماد تنظیمات)
- PASS_AFTER_REVIEW: 0
- FAIL_CONFIRMED: 0

نسبت اولیه در جدول، حداقل نسبت نمونه‌برداری‌شده است، نه نسبت قطعی هر پیکسل glyph. برای کنترل‌های اصلاح‌شده، نسبت جدید سفید روی #5B4BD6 طبق فرمول WCAG برابر **6.14:1** است. رنگ قبلی #6C5CE7 به‌تنهایی 4.86:1 بود، اما گرادیان تا #00CEC9 افت می‌کرد. همه 69 مورد تزئینی در متن مجاور/لوگوتایپ بررسی و با aria-hidden=true از درخت دسترس‌پذیری پنهان شدند.

| # | صفحه | selector | نماد/متن | نسبت اولیه | دسته | وضعیت | اقدام/دلیل |
|---:|---|---|---|---:|---|---|---|
| 1 | 01-conversations-mobile-light.html | `.brand > .mark[aria-hidden="true"]` | K | 2.74:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 2 | 01-conversations-mobile-light.html | `.active` | همه | 2.84:1 | متن کاربردی | FIXED_IN_CSS | پس‌زمینه ثابت #5B4BD6، متن سفید؛ نسبت جدید 6.14:1 |
| 3 | 01-conversations-mobile-light.html | `.online` | آ | 2.88:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 4 | 01-conversations-mobile-light.html | `.item:nth-child(5) > .avatar[aria-hidden="true"]` | ت | 2.76:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 5 | 01-conversations-mobile-light.html | `.item:nth-child(6) > .avatar[aria-hidden="true"]` | پ | 2.76:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 6 | 01-conversations-mobile-light.html | `.item:nth-child(7) > .avatar[aria-hidden="true"]` | س | 2.71:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 7 | 01-conversations-mobile-light.html | `.item:nth-child(8) > .avatar[aria-hidden="true"]` | گ | 2.81:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 8 | 01-conversations-mobile-light.html | `.center > div > .mark[aria-hidden="true"]` | K | 2.88:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 9 | 02-conversations-mobile-dark.html | `.brand` | K | 2.71:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 10 | 02-conversations-mobile-dark.html | `.brand > .mark[aria-hidden="true"]` | K | 2.71:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 11 | 02-conversations-mobile-dark.html | `.active` | همه | 2.80:1 | متن کاربردی | FIXED_IN_CSS | پس‌زمینه ثابت #5B4BD6، متن سفید؛ نسبت جدید 6.14:1 |
| 12 | 02-conversations-mobile-dark.html | `.online` | آ | 2.88:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 13 | 02-conversations-mobile-dark.html | `.item:nth-child(5) > .avatar[aria-hidden="true"]` | ت | 2.76:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 14 | 02-conversations-mobile-dark.html | `.item:nth-child(6) > .avatar[aria-hidden="true"]` | پ | 2.76:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 15 | 02-conversations-mobile-dark.html | `.item:nth-child(7) > .avatar[aria-hidden="true"]` | س | 2.71:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 16 | 02-conversations-mobile-dark.html | `.item:nth-child(8) > .avatar[aria-hidden="true"]` | گ | 2.81:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 17 | 02-conversations-mobile-dark.html | `.center > div > .mark[aria-hidden="true"]` | K | 2.90:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 18 | 03-chat-mobile-light.html | `.avatar` | آ | 2.88:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 19 | 03-chat-mobile-light.html | `.primary` | ➤ | 2.93:1 | متن کاربردی | FIXED_IN_CSS | پس‌زمینه ثابت #5B4BD6، متن سفید؛ نسبت جدید 6.14:1 |
| 20 | 04-chat-mobile-dark.html | `.avatar` | آ | 2.91:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 21 | 04-chat-mobile-dark.html | `.primary` | ➤ | 2.96:1 | متن کاربردی | FIXED_IN_CSS | پس‌زمینه ثابت #5B4BD6، متن سفید؛ نسبت جدید 6.14:1 |
| 22 | 05-chat-desktop-light.html | `.mark` | K | 2.74:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 23 | 05-chat-desktop-light.html | `.active` | همه | 2.84:1 | متن کاربردی | FIXED_IN_CSS | پس‌زمینه ثابت #5B4BD6، متن سفید؛ نسبت جدید 6.14:1 |
| 24 | 05-chat-desktop-light.html | `.item:nth-child(4) > .avatar` | آ | 2.88:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 25 | 05-chat-desktop-light.html | `.item:nth-child(5) > .avatar` | م | 2.80:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 26 | 05-chat-desktop-light.html | `.item:nth-child(6) > .avatar` | K | 2.81:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 27 | 05-chat-desktop-light.html | `.item:nth-child(7) > .avatar` | س | 2.71:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 28 | 05-chat-desktop-light.html | `header > .avatar` | آ | 2.88:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 29 | 05-chat-desktop-light.html | `.primary` | ارسال | 2.69:1 | متن کاربردی | FIXED_IN_CSS | پس‌زمینه ثابت #5B4BD6، متن سفید؛ نسبت جدید 6.14:1 |
| 30 | 06-chat-desktop-dark.html | `.brand` | K | 2.73:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 31 | 06-chat-desktop-dark.html | `.mark` | K | 2.73:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 32 | 06-chat-desktop-dark.html | `.active` | همه | 2.80:1 | متن کاربردی | FIXED_IN_CSS | پس‌زمینه ثابت #5B4BD6، متن سفید؛ نسبت جدید 6.14:1 |
| 33 | 06-chat-desktop-dark.html | `.item:nth-child(4) > .avatar` | آ | 2.88:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 34 | 06-chat-desktop-dark.html | `.item:nth-child(5) > .avatar` | م | 2.84:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 35 | 06-chat-desktop-dark.html | `.item:nth-child(6) > .avatar` | K | 2.78:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 36 | 06-chat-desktop-dark.html | `.item:nth-child(7) > .avatar` | س | 2.68:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 37 | 06-chat-desktop-dark.html | `header > .avatar` | آ | 2.88:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 38 | 06-chat-desktop-dark.html | `.primary` | ارسال | 2.69:1 | متن کاربردی | FIXED_IN_CSS | پس‌زمینه ثابت #5B4BD6، متن سفید؛ نسبت جدید 6.14:1 |
| 39 | 09-profile-panel-desktop.html | `.avatar` | آ | 3.06:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 40 | 10-group-info-drawer.html | `.avatar` | آ | 3.06:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 41 | 11-settings-light.html | `.settings-mark` | K | 2.78:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 42 | 11-settings-light.html | `.icon-account` | ♙ | 3.16:1 | نماد تنظیمات تزئینی | EXEMPT_DECORATIVE | عنوان تنظیم مجاور؛ aria-hidden=true |
| 43 | 11-settings-light.html | `.icon-privacy` | ▣ | 2.93:1 | نماد تنظیمات تزئینی | EXEMPT_DECORATIVE | عنوان تنظیم مجاور؛ aria-hidden=true |
| 44 | 11-settings-light.html | `.icon-appearance` | ✧ | 3.78:1 | نماد تنظیمات تزئینی | EXEMPT_DECORATIVE | عنوان تنظیم مجاور؛ aria-hidden=true |
| 45 | 12-settings-dark.html | `.settings-mark` | K | 2.78:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 46 | 12-settings-dark.html | `.icon-account` | ♙ | 3.77:1 | نماد تنظیمات تزئینی | EXEMPT_DECORATIVE | عنوان تنظیم مجاور؛ aria-hidden=true |
| 47 | 12-settings-dark.html | `.icon-privacy` | ▣ | 4.07:1 | نماد تنظیمات تزئینی | EXEMPT_DECORATIVE | عنوان تنظیم مجاور؛ aria-hidden=true |
| 48 | 12-settings-dark.html | `.icon-appearance` | ✧ | 3.19:1 | نماد تنظیمات تزئینی | EXEMPT_DECORATIVE | عنوان تنظیم مجاور؛ aria-hidden=true |
| 49 | 14-state-empty.html | `.mark` | K | 2.88:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 50 | 23-desktop-three-column-light.html | `.mark` | K | 2.71:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 51 | 23-desktop-three-column-light.html | `.active` | همه | 2.80:1 | متن کاربردی | FIXED_IN_CSS | پس‌زمینه ثابت #5B4BD6، متن سفید؛ نسبت جدید 6.14:1 |
| 52 | 23-desktop-three-column-light.html | `.item:nth-child(4) > .avatar` | آ | 2.88:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 53 | 23-desktop-three-column-light.html | `.item:nth-child(5) > .avatar` | م | 2.80:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 54 | 23-desktop-three-column-light.html | `.item:nth-child(6) > .avatar` | K | 2.81:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 55 | 23-desktop-three-column-light.html | `header > .avatar` | آ | 2.88:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 56 | 23-desktop-three-column-light.html | `button` | ارسال | 2.69:1 | متن کاربردی | FIXED_IN_CSS | پس‌زمینه ثابت #5B4BD6، متن سفید؛ نسبت جدید 6.14:1 |
| 57 | 23-desktop-three-column-light.html | `.center > div > .avatar` | آ | 3.04:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 58 | 24-apps-mobile-light.html | `.mark` | K | 2.71:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 59 | 24-apps-mobile-light.html | `.active` | همه | 2.78:1 | متن کاربردی | FIXED_IN_CSS | پس‌زمینه ثابت #5B4BD6، متن سفید؛ نسبت جدید 6.14:1 |
| 60 | 24-apps-mobile-light.html | `article:nth-child(1) > .app-icon` | ✦ | 2.78:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 61 | 24-apps-mobile-light.html | `article:nth-child(2) > .app-icon` | ▦ | 2.76:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 62 | 24-apps-mobile-light.html | `article:nth-child(3) > .app-icon` | ♫ | 2.78:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 63 | 24-apps-mobile-light.html | `article:nth-child(4) > .app-icon` | ⌁ | 2.83:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 64 | 24-apps-mobile-light.html | `.apps-section:nth-child(6) > .apps-grid > .app-mini:nth-child(1) > .app-icon` | ✦ | 2.73:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 65 | 24-apps-mobile-light.html | `.apps-section:nth-child(6) > .apps-grid > .app-mini:nth-child(2) > .app-icon` | ⌁ | 2.78:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 66 | 24-apps-mobile-light.html | `.apps-section:nth-child(7) > .apps-grid > .app-mini:nth-child(1) > .app-icon` | ▦ | 2.66:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 67 | 24-apps-mobile-light.html | `.apps-section:nth-child(7) > .apps-grid > .app-mini:nth-child(2) > .app-icon` | ♫ | 2.71:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 68 | 25-apps-mobile-dark.html | `.brand` | K | 2.71:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 69 | 25-apps-mobile-dark.html | `.mark` | K | 2.71:1 | لوگو/نشان برند | EXEMPT_DECORATIVE | نشان/لوگوتایپ؛ استثنای لوگو در معیار متن؛ aria-hidden=true. |
| 70 | 25-apps-mobile-dark.html | `.active` | همه | 2.78:1 | متن کاربردی | FIXED_IN_CSS | پس‌زمینه ثابت #5B4BD6، متن سفید؛ نسبت جدید 6.14:1 |
| 71 | 25-apps-mobile-dark.html | `article:nth-child(1) > .app-icon` | ✦ | 2.78:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 72 | 25-apps-mobile-dark.html | `article:nth-child(2) > .app-icon` | ▦ | 2.76:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 73 | 25-apps-mobile-dark.html | `article:nth-child(3) > .app-icon` | ♫ | 2.78:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 74 | 25-apps-mobile-dark.html | `article:nth-child(4) > .app-icon` | ⌁ | 2.83:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 75 | 25-apps-mobile-dark.html | `.apps-section:nth-child(6) > .apps-grid > .app-mini:nth-child(1) > .app-icon` | ✦ | 2.74:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 76 | 25-apps-mobile-dark.html | `.apps-section:nth-child(6) > .apps-grid > .app-mini:nth-child(2) > .app-icon` | ⌁ | 2.78:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 77 | 25-apps-mobile-dark.html | `.apps-section:nth-child(7) > .apps-grid > .app-mini:nth-child(1) > .app-icon` | ▦ | 2.66:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 78 | 25-apps-mobile-dark.html | `.apps-section:nth-child(7) > .apps-grid > .app-mini:nth-child(2) > .app-icon` | ♫ | 2.71:1 | نماد برنامه تزئینی | EXEMPT_DECORATIVE | نام برنامه مجاور؛ aria-hidden=true |
| 79 | 26-own-profile-mobile-light.html | `.avatar` | V | 2.91:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 80 | 27-channel-mobile-light.html | `.avatar` | K | 2.81:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |
| 81 | 28-channel-mobile-dark.html | `.avatar` | K | 2.81:1 | حروف آواتار تزئینی | EXEMPT_DECORATIVE | نام کامل مجاور؛ حروف آواتار صرفاً بصری؛ aria-hidden=true. |

### تعیین تکلیف 17 NAME_REVIEW

هر 17 مورد در HTML بررسی شد؛ نام دسترس‌پذیر عمل کنترل را توصیف می‌کند و تعارض معنایی با متن/نماد قابل مشاهده ندارد. این نتیجه HTML_REVIEWED_ACCEPTABLE است، نه آزمون عملی Screen Reader.

| # | صفحه | کنترل | متن قابل مشاهده | نام دسترس‌پذیر | نتیجه HTML |
|---:|---|---|---|---|---|
| 1 | 01-conversations-mobile-light.html | `button` | + | گفتگوی جدید | HTML_REVIEWED_ACCEPTABLE |
| 2 | 02-conversations-mobile-dark.html | `button` | + | گفتگوی جدید | HTML_REVIEWED_ACCEPTABLE |
| 3 | 03-chat-mobile-light.html | `button[aria-label="پیوست غیرفعال"]` | 📎 | پیوست غیرفعال | HTML_REVIEWED_ACCEPTABLE |
| 4 | 03-chat-mobile-light.html | `button[aria-label="ایموجی"]` | 😊 | ایموجی | HTML_REVIEWED_ACCEPTABLE |
| 5 | 03-chat-mobile-light.html | `button[aria-label="ضبط صدا"]` | 🎤 | ضبط صدا | HTML_REVIEWED_ACCEPTABLE |
| 6 | 03-chat-mobile-light.html | `.primary` | ➤ | ارسال پیام | HTML_REVIEWED_ACCEPTABLE |
| 7 | 04-chat-mobile-dark.html | `.back-button` | ‹ | بازگشت | HTML_REVIEWED_ACCEPTABLE |
| 8 | 04-chat-mobile-dark.html | `button[aria-label="گزینه‌های گفتگو"]` | ⋮ | گزینه‌های گفتگو | HTML_REVIEWED_ACCEPTABLE |
| 9 | 04-chat-mobile-dark.html | `button[aria-label="پیوست — به‌زودی"]` | 📎 | پیوست — به‌زودی | HTML_REVIEWED_ACCEPTABLE |
| 10 | 04-chat-mobile-dark.html | `button[aria-label="ایموجی — به‌زودی"]` | 😊 | ایموجی — به‌زودی | HTML_REVIEWED_ACCEPTABLE |
| 11 | 04-chat-mobile-dark.html | `button[aria-label="ضبط صدا — به‌زودی"]` | 🎤 | ضبط صدا — به‌زودی | HTML_REVIEWED_ACCEPTABLE |
| 12 | 04-chat-mobile-dark.html | `.primary` | ➤ | ارسال پیام — نمونه نمایشی | HTML_REVIEWED_ACCEPTABLE |
| 13 | 05-chat-desktop-light.html | `.disabled` | ＋ | پیوست غیرفعال | HTML_REVIEWED_ACCEPTABLE |
| 14 | 06-chat-desktop-dark.html | `.disabled` | ＋ | پیوست غیرفعال | HTML_REVIEWED_ACCEPTABLE |
| 15 | 26-own-profile-mobile-light.html | `button` | 📷 | تغییر تصویر نمایشی پروفایل | HTML_REVIEWED_ACCEPTABLE |
| 16 | 27-channel-mobile-light.html | `button[aria-label="گزینه‌های کانال"]` | ⋮ گزینه‌های کانال | گزینه‌های کانال | HTML_REVIEWED_ACCEPTABLE |
| 17 | 28-channel-mobile-dark.html | `button[aria-label="گزینه‌های کانال"]` | ⋮ گزینه‌های کانال | گزینه‌های کانال | HTML_REVIEWED_ACCEPTABLE |

### تصمیم TalkBack — گزینه ب

«آزمون عملی Screen Reader و Voice Control در محیط اجرای فعلی انجام نشده است. بررسی ساختاری HTML و نام‌های دسترس‌پذیر انجام شده، اما تأیید نهایی این موارد به آزمون با ابزار کمکی واقعی روی دستگاه یا مرورگر نیاز دارد. تصمیم مدیر پروژه: تعویق رسمی آزمون TalkBack تا زمان اتصال UI واقعی (گزینه ب).»

تاریخ تصمیم ثبت‌شده: 2026-12-19؛ مرجع: مدیر پروژه.

### اصلاح CSS و PNG

- Commit CSS: [4295123](https://github.com/moienvx27-hash/krovex/commit/429512327a7de33eb32c4154bf62c132eedfdfc0) — `.chip.active` و `button.primary` از گرادیان به #5B4BD6 ثابت تغییر کردند.
- Commitهای aria-hidden: `f0bf5a3`, `5a444b8`, `755e974`, `016d688`, `9bad2a7`.
- PNGهای 28 صفحه در Artifact [17267541738](https://github.com/moienvx27-hash/krovex/actions/runs/50388133207/artifacts/17267541738) تولید شدند؛ PNG صفحه فهرست قبل و بعد از تغییر aria-hidden از نظر بصری یکسان است.
- نسبت محاسبه‌شده سفید روی #5B4BD6 برابر 6.14:1 است؛ CCA اجرا نشده است.

### محدودیت‌ها

- CCA یا WebAIM Contrast Checker اجرا نشده است.
- TalkBack و Voice Control تا اتصال UI واقعی به تعویق افتاده‌اند.
- مقایسه تصویری با ایتا هنوز انجام نشده؛ پنج تصویر مرجع دریافت نشده‌اند.
- صفر violation در axe و Lighthouse 100/100 به‌تنهایی گواهی انطباق کامل WCAG نیست.


## اجرای نهایی پس از اصلاح aria-hidden — 2026-12-19

- Workflow: [50388961677](https://github.com/moienvx27-hash/krovex/actions/runs/50388961677)، نتیجه `success`، SHA اجراشده `1a073a3fba8626b17382d8bf9d98c416828d321a`، Artifact [17266823572](https://github.com/moienvx27-hash/krovex/actions/runs/50388961677/artifacts/17266823572).
- axe-core 4.14.1: **28 صفحه، 0 violation قطعی**؛ incomplete شامل `color-contrast` در 18 صفحه و `label-content-name-mismatch` در 9 صفحه.
- Lighthouse 13.9.0: **28/28 صفحه، 100/100**.
- Pixel review: **292 رکورد**؛ 206 PASS_SAMPLED، 69 FAIL_SAMPLED، 17 NAME_REVIEW.
- هر 69 مورد FAIL_SAMPLED از نظر ساختاری به 15 نشان/لوگو، 32 حرف آواتار، 16 نماد برنامه و 6 نماد تنظیمات تعلق دارند. پس از بررسی DOM و متن مجاور، این‌ها تزئینی/لوگوتایپ تشخیص داده شدند و از درخت دسترس‌پذیری پنهان شدند؛ بنابراین تخلف متن کاربردی قطعی نیستند. 12 مورد کاربردی قبلی (چیپ فعال و دکمه ارسال) پس از اصلاح CSS دیگر در FAIL_SAMPLED نیستند.
- 17 NAME_REVIEW به‌صورت HTML_REVIEWED_ACCEPTABLE باقی ماندند؛ آزمون عملی TalkBack/Voice Control انجام نشده و طبق تصمیم مدیر پروژه (گزینه ب) تا اتصال UI واقعی به تعویق افتاده است.

### ثبت شفاف ایراد میانی و اصلاح آن

اجرای میانی [50388133386](https://github.com/moienvx27-hash/krovex/actions/runs/50388133386) یک تخلف Serious از نوع `aria-hidden-focus` در `.own-avatar-wrap` صفحه `26-own-profile-mobile-light.html` پیدا کرد؛ علت، پنهان‌کردن wrapper حاوی دکمه دوربین فوکوس‌پذیر بود. در commit `1a073a3fba8626b17382d8bf9d98c416828d321a`، `aria-hidden` از wrapper برداشته شد و فقط خود آواتار تزئینی پنهان ماند. اجرای نهایی بالا صفر violation را تأیید کرد.

### وضعیت نهایی شواهد و محدودیت‌ها

- CCA یا WebAIM Contrast Checker اجرا نشده است؛ نسبت 6.14:1 برای سفید روی #5B4BD6 محاسبه مستقل با فرمول WCAG است.
- نمونه‌برداری 25 نقطه‌ای در DOM Range line box ابزار غربالگری است، نه جایگزین اندازه‌گیری CCA روی تمام glyphها و ترکیب‌های پیچیده.
- مقایسه تصویری با ایتا هنوز انجام نشده است؛ پنج تصویر مرجع مدیر پروژه دریافت نشده‌اند.
- نتیجه axe و Lighthouse به‌تنهایی گواهی انطباق کامل WCAG نیست.


## اصلاحیه صحت‌سنجی داده خام — 2026-12-19

**محدودیت مهم:** جدول 81 ردیفی و جدول 17 ردیفی این سند در مرحله قبلی از فهرست selectorها/نمونه‌های شناخته‌شده بازسازی شده‌اند؛ ZIP خام Artifact شماره 17265736507 در این نوبت به‌صورت قابل‌خواندن استخراج و ردیف‌به‌ردیف با جدول تطبیق داده نشد. بنابراین این جداول را نباید استخراج مستقیم از داده خام یا ممیزی مستقل قطعی تلقی کرد. نسبت‌ها و selectorهای درج‌شده نیز تا زمان تطبیق با JSON خام، موقت‌اند.

اقدامات اصلاح CSS، commitهای ثبت‌شده، تولید 28 PNG و نتیجه Workflow نهایی axe/Lighthouse همچنان شواهد مستقل قابل ارجاع دارند؛ اما نسبت‌دادن دقیق هر یک از 81 رکورد به دسته تزئینی/کاربردی و تأیید موردی هر یک از 17 نام دسترس‌پذیر، **در انتظار استخراج JSON خام و تطبیق مستقیم** است. نتیجه صحیح فعلی برای این دو جدول: `PROVISIONAL_NOT_RAW_VERIFIED`.


## تطبیق مستقیم JSON خام — Artifact 17265736507 — 2026-12-19

ZIP واقعی Artifact با شناسه `17265736507` استخراج شد و فایل `pixel-contrast/wcag-pixel-review.json` مستقیماً بررسی شد؛ این بخش دیگر بازسازی از selectorها نیست.

### شمارش قطعی رکوردهای خام

- کل: **302 رکورد**.
- `FAIL_SAMPLED`: **81**.
- `PASS_SAMPLED`: **204**.
- `NAME_REVIEW`: **17**.

### تعیین تکلیف هر 81 مورد FAIL_SAMPLED

| گروه واقعی در JSON | تعداد | نسبت‌های نمونه‌برداری‌شده | تعیین تکلیف |
|---|---:|---:|---|
| چیپ فعال `.active` | 7 | 2.78–2.84:1 | ایراد واقعی متن؛ در commit `429512327a7de33eb32c4154bf62c132eedfdfc0` با زمینه ثابت `#5B4BD6` اصلاح شد. |
| دکمه ارسال `.primary` و `button` | 5 | 2.69–2.96:1 | ایراد واقعی متن/کنترل؛ همان commit با زمینه ثابت `#5B4BD6` اصلاح شد. |
| حروف آواتار | 32 | 2.68–3.06:1 | کنتراست بصری ناکافی بود؛ در commit `62836429697b7f836343f28182bcce95c0e2cc41` گرادیان به `#005B66 → #4B36B8` تغییر کرد. |
| نشان/لوگوی برند | 15 | 2.71–2.90:1 | لوگوتایپ/نشان برند؛ متن محتوایی یا کنترل عملیاتی نیست. استثنای لوگو در معیار کنتراست متن اعمال می‌شود. |
| نمادهای برنامه‌ها | 16 | 2.66–2.83:1 | آیکون‌های تزئینی با `aria-hidden="true"`؛ عنوان متنی برنامه کنار آن‌ها موجود است. |
| نمادهای تنظیمات | 6 | 2.93–4.07:1 | آیکون‌های تزئینی با `aria-hidden="true"`؛ عنوان و توضیح متنی کنار آن‌ها موجود است. |
| **جمع** | **81** | — | تمام رکوردها در گروه مشخص قرار گرفتند. |

نسبت سفید روی `#5B4BD6` برای چیپ و دکمه ارسال با فرمول استاندارد WCAG به‌صورت مستقل **6.14:1** محاسبه شده است. نسبت سفید در طول گرادیان جدید آواتار با محاسبه مستقل **حداقل 7.79:1** است. هیچ‌یک از این دو عدد خروجی WebAIM/CCA نیست.

### تطبیق 17 مورد NAME_REVIEW با HTML واقعی

| صفحه | کنترل | نام قابل‌دسترسی تأییدشده در HTML |
|---|---|---|
| 01-conversations-mobile-light | دکمه FAB | «گفتگوی جدید» از `aria-label` |
| 02-conversations-mobile-dark | دکمه FAB | «گفتگوی جدید» از `aria-label` |
| 03-chat-mobile-light | پیوست | «پیوست غیرفعال» از `aria-label` |
| 03-chat-mobile-light | ایموجی | «ایموجی» از `aria-label` |
| 03-chat-mobile-light | ضبط صدا | «ضبط صدا» از `aria-label` |
| 03-chat-mobile-light | ارسال | «ارسال پیام» از `aria-label` |
| 04-chat-mobile-dark | بازگشت | «بازگشت» از `aria-label` |
| 04-chat-mobile-dark | گزینه‌های گفتگو | «گزینه‌های گفتگو» از `aria-label` |
| 04-chat-mobile-dark | پیوست | «پیوست — به‌زودی» از `aria-label` |
| 04-chat-mobile-dark | ایموجی | «ایموجی — به‌زودی» از `aria-label` |
| 04-chat-mobile-dark | ضبط صدا | «ضبط صدا — به‌زودی» از `aria-label` |
| 04-chat-mobile-dark | ارسال | «ارسال پیام — نمونه نمایشی» از `aria-label` |
| 05-chat-desktop-light | پیوست غیرفعال | «پیوست غیرفعال» از `aria-label` |
| 06-chat-desktop-dark | پیوست غیرفعال | «پیوست غیرفعال» از `aria-label` |
| 26-own-profile-mobile-light | تغییر تصویر | «تغییر تصویر نمایشی پروفایل» از `aria-label` |
| 27-channel-mobile-light | گزینه‌های کانال | «گزینه‌های کانال» از `aria-label` |
| 28-channel-mobile-dark | گزینه‌های کانال | «گزینه‌های کانال» از `aria-label` |

نتیجه این جدول صرفاً بررسی نام در HTML است؛ آزمون عملی TalkBack/Voice Control انجام نشده و طبق تصمیم مدیر پروژه تا اتصال UI واقعی معوق می‌ماند.

### اجرای مجدد پس از اصلاح آواتار

- Commit اصلاح CSS آواتار: `62836429697b7f836343f28182bcce95c0e2cc41`.
- Workflow ممیزی مجدد: [50391999415](https://github.com/moienvx27-hash/krovex/actions/runs/50391999415) — نتیجه باید پس از تکمیل Lighthouse و انتشار Artifact ثبت شود.
- Workflow تصویرگیری: [50391999423](https://github.com/moienvx27-hash/krovex/actions/runs/50391999423) — موفق؛ Artifact [17268302335](https://github.com/moienvx27-hash/krovex/actions/runs/50391999423/artifacts/17268302335)، شامل 28 PNG.
- CCA/WebAIM هنوز اجرا نشده است؛ نتیجه axe/Lighthouse به‌تنهایی گواهی انطباق کامل WCAG نیست.

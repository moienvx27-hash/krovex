# راهنمای پس‌زمینه

شش طرح در دو تم روشن و تاریک تعریف شده‌اند:

1. `pattern-geometric`
2. `gradient-brand`
3. `waves-soft`
4. `dots-minimal`
5. `paper-warm`
6. `solid-clean`

## فایل‌های پیش‌نمایش

- انتخاب‌گر شش طرح در تم روشن: `pages/13-wallpaper-picker.html` و خروجی متناظر آن در `screenshots/mobile-light/13-wallpaper-picker.png`.
- مقایسه شش طرح در تم روشن: `pages/20-wallpaper-comparison-light.html` و خروجی دسکتاپ متناظر.
- مقایسه شش طرح در تم تاریک: `pages/21-wallpaper-comparison-dark.html` و خروجی دسکتاپ متناظر.

صفحات مقایسه باید هر شش طرح را با CSS واقعی `assets/wallpapers.css` و متغیرهای تم نمایش دهند؛ نمونه رنگ دستی یا صرفاً نام طرح، جایگزین پیش‌نمایش واقعی نیست.

## قواعد

الگو فقط در فضای خالی چت باشد، نه روی حباب پیام. در `prefers-reduced-motion: reduce` هر انیمیشنی خاموش شود. ذخیره ترجیح (در صورت پیاده‌سازی) با کلید `krovex_wallpaper` انجام خواهد شد. کنتراست حباب/زمینه برای هر ۱۲ حالت نیازمند آزمون است؛ این راهنما به‌تنهایی تأیید WCAG نیست.

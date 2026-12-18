window.__krovexReady = false;
document.getElementById('authForm')?.addEventListener('submit', event => event.preventDefault());
window.addEventListener('error', () => {
  if (!window.__krovexReady) {
    const status = document.getElementById('authStatus');
    if (status) status.textContent = 'بخش ورود بارگذاری نشد؛ اتصال اینترنت یا مسدود نبودن سرویس‌های موردنیاز را بررسی کن.';
  }
});
window.addEventListener('unhandledrejection', () => {
  if (!window.__krovexReady) {
    const status = document.getElementById('authStatus');
    if (status) status.textContent = 'اتصال بخش ورود برقرار نشد؛ صفحه را تازه‌سازی کن و دوباره تلاش کن.';
  }
});

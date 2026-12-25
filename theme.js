(() => {
  "use strict";
  const allowed = new Set(["burgundy", "red-white", "marble-gold"]);
  const root = document.documentElement;
  const picker = document.getElementById("site-theme");
  const colorMeta = document.querySelector('meta[name="theme-color"]');
  const colors = {
    burgundy: "#35143a",
    "red-white": "#ffffff",
    "marble-gold": "#171614"
  };
  let selected = "burgundy";
  try {
    const saved = localStorage.getItem("krovex-site-theme");
    if (allowed.has(saved)) selected = saved;
  } catch {}
  function applyTheme(theme) {
    if (!allowed.has(theme)) return;
    selected = theme;
    root.dataset.theme = theme;
    if (picker) picker.value = theme;
    if (colorMeta) colorMeta.setAttribute("content", colors[theme]);
    try { localStorage.setItem("krovex-site-theme", theme); } catch {}
  }
  applyTheme(selected);
  if (picker) picker.addEventListener("change", () => applyTheme(picker.value));
})();
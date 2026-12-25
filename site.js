(() => {
  "use strict";
  const API = "https://idptmiyntxcleikqtswp.supabase.co";
  const PUBLIC_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlkcHRtaXludHhjbGVpa3F0c3dwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1MDE3ODUsImV4cCI6MjExMzA3Nzc4NX0.RoErIX_MjHPJOKJHJcgdx_gxpMs-Hhu7eKGkv5iuWaw";
  const endpoint = API + "/functions/v1/krovex-site-intake";
  const setStatus = (id, text, error = false) => {
    const node = document.getElementById(id);
    if (node) { node.textContent = text; node.style.color = error ? "#ffb5a9" : "#e5c987"; }
  };
  async function submit(form, type, statusId) {
    const button = form.querySelector('button[type="submit"]');
    const original = button.textContent;
    button.disabled = true; button.textContent = "در حال ارسال…";
    setStatus(statusId, "");
    const data = new FormData(form);
    const payload = {
      type,
      email: String(data.get("email") || ""),
      name: String(data.get("name") || ""),
      message: String(data.get("message") || ""),
      category: String(data.get("category") || "other"),
      consent: data.get("consent") === "on",
      website: String(data.get("website") || "")
    };
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", "apikey": PUBLIC_KEY, "authorization": "Bearer " + PUBLIC_KEY },
        body: JSON.stringify(payload),
        mode: "cors",
        credentials: "omit",
        cache: "no-store"
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok || result.ok !== true) throw new Error(result.error || "ارسال انجام نشد.");
      setStatus(statusId, result.message || "درخواست ثبت شد.");
      form.reset();
    } catch (error) {
      setStatus(statusId, error instanceof Error ? error.message : "خطای ارتباط؛ دوباره تلاش کنید.", true);
    } finally {
      button.disabled = false; button.textContent = original;
    }
  }
  const waitlist = document.getElementById("waitlist-form");
  if (waitlist) waitlist.addEventListener("submit", event => {
    event.preventDefault();
    if (!waitlist.reportValidity()) return;
    submit(waitlist, "waitlist", "waitlist-status");
  });
  const feedback = document.getElementById("feedback-form");
  if (feedback) feedback.addEventListener("submit", event => {
    event.preventDefault();
    if (!feedback.reportValidity()) return;
    submit(feedback, "feedback", "feedback-status");
  });
  async function loadResults() {
    const host = document.getElementById("campaign-results");
    if (!host) return;
    try {
      const url = API + "/rest/v1/krovex_campaign_results?select=campaign_title,prize_label,winner_display_name,result_note,drawn_at&published=eq.true&order=published_at.desc&limit=12";
      const res = await fetch(url, { headers: { apikey: PUBLIC_KEY, authorization: "Bearer " + PUBLIC_KEY }, cache: "no-store" });
      if (!res.ok) throw new Error("results unavailable");
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) return;
      host.replaceChildren();
      for (const row of rows) {
        const card = document.createElement("article"); card.className = "card";
        const icon = document.createElement("div"); icon.className = "ico"; icon.textContent = "◇";
        const title = document.createElement("h3"); title.textContent = row.campaign_title;
        const prize = document.createElement("p"); prize.textContent = "جایزه: " + row.prize_label;
        const winner = document.createElement("p"); winner.textContent = "برنده: " + row.winner_display_name;
        const date = document.createElement("p"); date.textContent = "تاریخ اعلام: " + new Date(row.drawn_at).toLocaleDateString("fa-IR");
        card.append(icon, title, prize, winner, date);
        if (row.result_note) { const note = document.createElement("p"); note.textContent = row.result_note; card.append(note); }
        host.append(card);
      }
    } catch {
      setStatus("campaign-results-status", "نتایج در حال حاضر بارگذاری نشدند.", true);
    }
  }
  loadResults();
})();
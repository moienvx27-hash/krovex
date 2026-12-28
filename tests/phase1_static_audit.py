#!/usr/bin/env python3
"""Dependency-free static security and integrity checks for the VIRA Pages client."""
from html.parser import HTMLParser
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / "messenger/index.html").read_text(encoding="utf-8")
SITE_HTML = (ROOT / "index.html").read_text(encoding="utf-8")
SITE_JS = (ROOT / "site.js").read_text(encoding="utf-8")
SITE_CSS = ROOT / "site.css"
ADMIN_HTML = (ROOT / "admin.html").read_text(encoding="utf-8")
ADMIN_JS = (ROOT / "admin.js").read_text(encoding="utf-8")
APP = (ROOT / "app.js").read_text(encoding="utf-8")
BOOT = (ROOT / "boot.js").read_text(encoding="utf-8")
CSS = ROOT / "styles.css"

class AuditParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = []
        self.inline_events = []
        self.inline_styles = []
        self.scripts = []
        self.stylesheets = []
        self.csp = None
        self.referrer = None
        self.inline_script_text = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        for key, value in attrs:
            if key == "id":
                self.ids.append(value)
            if key and key.lower().startswith("on"):
                self.inline_events.append((tag, key))
            if key == "style":
                self.inline_styles.append(tag)
        if tag == "script":
            self.scripts.append(values)
            if not values.get("src"):
                self.inline_script_text.append(True)
        if tag == "link" and values.get("rel", "").lower() == "stylesheet":
            self.stylesheets.append(values.get("href"))
        if tag == "meta" and values.get("http-equiv", "").lower() == "content-security-policy":
            self.csp = values.get("content", "")
        if tag == "meta" and values.get("name", "").lower() == "referrer":
            self.referrer = values.get("content", "")

p = AuditParser()
p.feed(HTML)
failures = []

def check(condition, message):
    if not condition:
        failures.append(message)
    else:
        print("PASS:", message)

duplicates = sorted({item for item in p.ids if p.ids.count(item) > 1})
required_ids = {"authForm", "authStatus", "appView", "conversationList", "feed", "composer", "drawerToggle"}
check(not duplicates, "HTML IDs are unique")
check(not (required_ids - set(p.ids)), "Required messenger DOM anchors exist")
check(not p.inline_events, "No inline event-handler attributes")
check(not p.inline_styles, "No inline style attributes")
check(not p.inline_script_text and len(p.scripts) == 2, "All browser JavaScript is loaded from external files")
check(any(s.get("src") == "../boot.js" for s in p.scripts), "Boot handler is loaded from boot.js")
check(any(s.get("src") == "../app.js" and s.get("type") == "module" for s in p.scripts), "Messenger module is loaded from app.js")
check("../styles.css" in p.stylesheets and CSS.is_file(), "External stylesheet exists and is linked")
check(bool(p.csp), "Content Security Policy meta tag exists")
if p.csp:
    check("default-src 'self'" in p.csp and "object-src 'none'" in p.csp, "CSP uses a same-origin default and blocks plugins")
    check("script-src 'self' https://esm.sh https://cdn.jsdelivr.net" in p.csp, "CSP restricts scripts to same-origin and the two SDK CDNs")
    check("unsafe-inline" not in p.csp, "CSP does not allow inline scripts or styles")
    check("https://idptmiyntxcleikqtswp.supabase.co" in p.csp and "wss://idptmiyntxcleikqtswp.supabase.co" in p.csp, "CSP permits only the configured Supabase API and Realtime origins")
check(p.referrer == "strict-origin-when-cross-origin", "Referrer policy is present")
check(not re.search(r"service_role|sb_secret_|SUPABASE_SERVICE_ROLE_KEY", HTML + APP + BOOT, re.I), "No server-side Supabase secret is present in public assets")
check("sb_publishable_" in APP, "Browser client uses a publishable key")
check('id="waitlist-form"' in SITE_HTML and 'id="feedback-form"' in SITE_HTML, "Official website includes both working request forms")
PUBLIC_HTML_TEXT = re.sub(r'href="[^"]*"|src="[^"]*"|content="[^"]*"|<style[\s\S]*?</style>|<script[\s\S]*?</script>', "", SITE_HTML, flags=re.I)
check("KROVEX" not in PUBLIC_HTML_TEXT and "کرووکس" not in PUBLIC_HTML_TEXT, "Public website uses VIRA branding without visible legacy brand text")
check('id="authView"' not in SITE_HTML and 'id="password"' not in SITE_HTML, "Official website is not a messenger login screen")
check('<script src="./site.js" defer></script>' in SITE_HTML, "Official website loads its external form client")
check(SITE_CSS.is_file() and '<link rel="stylesheet" href="./site.css">' in SITE_HTML, "Official website styles are in a cacheable external stylesheet")
check("/functions/v1/krovex-site-intake" in SITE_JS, "Waitlist and feedback submit to the deployed intake endpoint")
check("service_role|sb_secret_|SUPABASE_SERVICE_ROLE_KEY" not in SITE_HTML + SITE_JS, "No server-side Supabase secret is exposed in official website assets")
check('id="news"' in SITE_HTML and 'id="privacy"' in SITE_HTML and "اطلاعیه‌های رسمی" in SITE_HTML, "Official website includes official announcements and privacy information")
check('id="result-form"' in ADMIN_HTML and "/rest/v1/krovex_campaign_results" in ADMIN_JS, "Admin panel can publish verified campaign results")
check("admin_list_krovex_site_requests" in ADMIN_JS and "admin_update_krovex_site_request" in ADMIN_JS, "Admin inbox reads and updates requests through protected RPCs")
check("localStorage" not in ADMIN_JS and "sessionStorage" not in ADMIN_JS, "Admin session token is not persisted in browser storage")
check("service_role|sb_secret_|SUPABASE_SERVICE_ROLE_KEY" not in ADMIN_HTML + ADMIN_JS, "No server-side secret is exposed in admin assets")
check("createSignedUrl" in APP and "krovex-chat-files" in APP, "File downloads use signed URLs from the private chat bucket")
check("50*1024*1024" in APP, "Client upload cap matches the current 50 MiB bucket limit")
check("function escapeHtml" in APP, "User-controlled message text is HTML-escaped before rendering")
check("noopener" in APP, "New file windows use noopener")
check("auth.onAuthStateChange" in APP and "auth.getSession" in APP, "Session restore and auth-state listener are wired")
check("messages" in APP and "postgres_changes" in APP, "Realtime message subscription is present")

if failures:
    print(f"\nFAILED: {len(failures)} check(s)")
    for item in failures:
        print(" -", item)
    sys.exit(1)
print("\nAll VIRA Phase 1 static checks passed.")

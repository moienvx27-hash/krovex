#!/usr/bin/env python3
"""Static authentication security checks for the KROVEX browser client. No credentials or network calls."""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / "index.html").read_text(encoding="utf-8")
APP = (ROOT / "app.js").read_text(encoding="utf-8")
failures = []

def check(condition, label):
    if condition:
        print("PASS:", label)
    else:
        failures.append(label)
        print("FAIL:", label)

check('id="forgotPasswordBtn"' in HTML and 'id="confirmPassword"' in HTML, "Recovery and confirmation controls exist")
check("novalidate" not in HTML, "Native browser email validation is enabled")
check('id="logoutAllBtn"' in HTML, "All-device sign-out control exists")
check(APP.count("@supabase/supabase-js@2.120.1") == 2, "Both CDN fallbacks pin Supabase JS SDK 2.120.1")
check("flowType:'pkce'" in APP and "detectSessionInUrl:true" in APP, "PKCE flow and callback detection are enabled")
check("autoRefreshToken:true" in APP and "persistSession:true" in APP, "Session refresh and persistence are explicitly configured")
check("resetPasswordForEmail" in APP and "redirectTo:authReturnUrl" in APP, "Password reset uses an explicit same-app redirect")
check("emailRedirectTo:authReturnUrl" in APP, "Signup confirmation uses an explicit same-app redirect")
check("PASSWORD_RECOVERY" in APP and "updateUser({password})" in APP, "Recovery callback and authenticated password update are wired")
check("password!==$('confirmPassword').value" in APP, "Password confirmation is compared before signup and update")
check("signupMode||recoveryMode" in APP, "Signup and recovery both require password confirmation")
check("$('email').required=!recoveryMode" in APP, "Recovery mode does not require the account email again")
check("password.length<10" in APP, "Client enforces the published 10-character minimum")
check("اگر حسابی با این ایمیل وجود داشته باشد" in APP, "Reset response avoids account enumeration")
check("safeAuthError" in APP and "user already registered" in APP, "Auth errors avoid revealing whether an email is registered")
check("scope:'local'" in APP, "Current-device sign-out is explicitly scoped")
check("logoutAllBtn" in APP and "scope:'global'" in APP, "All-device sign-out invokes Supabase global sign-out scope")
check("window.confirm(" in APP, "All-device sign-out requires user confirmation")
check("auth.onAuthStateChange" in APP and "auth.getUser()" in APP, "Auth events and server-verified session restore remain wired")
check("console.error('KROVEX auth operation failed" not in APP, "Raw authentication error objects are not logged")
check(not re.search(r"service_role|sb_secret_|SUPABASE_SERVICE_ROLE_KEY", HTML + APP, re.I), "No server-side Supabase secret is present in public auth assets")
check("user_metadata" not in APP and "raw_user_meta_data" not in APP, "User-editable metadata is not used as an authorization claim")

if failures:
    print(f"\nFAILED: {len(failures)} authentication check(s)")
    sys.exit(1)
print("\nAll KROVEX Phase 2 authentication static checks passed.")

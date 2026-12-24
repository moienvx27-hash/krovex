import test from "node:test";
import assert from "node:assert/strict";
import {
  getPasswordForAuth,
  isValidUsernameLogin,
  normalizeUsername,
} from "../../supabase/functions/username-login/auth-helpers.mjs";

test("normalizes usernames consistently", () => {
  assert.equal(normalizeUsername("  BrowserTester  "), "browsertester");
  assert.equal(normalizeUsername("USER_01"), "user_01");
  assert.equal(normalizeUsername(null), "");
  assert.equal(normalizeUsername(42), "");
});

test("accepts only usernames within the documented format", () => {
  assert.equal(isValidUsernameLogin("user_01", "correct horse"), true);
  assert.equal(isValidUsernameLogin("ab", "password"), false);
  assert.equal(isValidUsernameLogin("a".repeat(25), "password"), false);
  assert.equal(isValidUsernameLogin("bad-name", "password"), false);
  assert.equal(isValidUsernameLogin("valid_user", ""), false);
  assert.equal(isValidUsernameLogin("valid_user", "x".repeat(1025)), false);
  assert.equal(isValidUsernameLogin("valid_user", null), false);
});

test("known usernames preserve the supplied password for Supabase Auth", () => {
  assert.equal(getPasswordForAuth(true, "user-password"), "user-password");
});

test("unknown usernames receive an unpredictable password, not the caller password", () => {
  const first = getPasswordForAuth(false, "attacker-controlled-password");
  const second = getPasswordForAuth(false, "attacker-controlled-password");
  assert.notEqual(first, "attacker-controlled-password");
  assert.notEqual(second, "attacker-controlled-password");
  assert.notEqual(first, second);
  assert.equal(first.length, 72);
});

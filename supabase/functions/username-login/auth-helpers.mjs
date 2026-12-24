export function normalizeUsername(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function isValidUsernameLogin(username, password) {
  return typeof username === "string"
    && /^[a-z0-9_]{3,24}$/.test(username)
    && typeof password === "string"
    && password.length > 0
    && password.length <= 1024;
}

// Unknown usernames must never authenticate against the reserved sentinel email
// using the password supplied by the caller.
export function getPasswordForAuth(usernameResolved, suppliedPassword) {
  return usernameResolved
    ? suppliedPassword
    : crypto.randomUUID() + crypto.randomUUID();
}

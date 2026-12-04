/**
 * Public username policy. Keep this deliberately independent of display names:
 * displayName is Unicode presentation data, while usernames are identifiers.
 */
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 32;
export const USERNAME_CHANGE_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;
export const USERNAME_CHANGE_WINDOW_MS = 24 * 60 * 60 * 1000;
export const USERNAME_CHANGES_PER_WINDOW = 3;

// Explicit, reviewable seed lists by language. These are intentionally small
// policy seeds, not a claim of comprehensive profanity coverage. Moderation
// can extend each list with RAHAL_USERNAME_DENY_WORDS_{EN,AR,TR}.
export const USERNAME_DENY_POLICY = {
  en: new Set(["fuck", "shit", "bitch"]),
  ar: new Set(["كس", "شرموط"]),
  tr: new Set(["sik", "orospu"]),
} as const;
const RESERVED_NAMES = new Set([
  "admin", "administrator", "moderator", "support", "official", "rahal",
  "root", "system", "null", "undefined", "owner", "staff", "security", "help",
]);

export function canonicalizeUsername(input: string): string {
  return input.normalize("NFKC").trim().toLocaleLowerCase("en-US");
}

export function usernameDenyWords(): Set<string> {
  const words = Object.values(USERNAME_DENY_POLICY).flatMap((list) => [...list]);
  for (const language of ["EN", "AR", "TR"]) {
    words.push(...(process.env[`RAHAL_USERNAME_DENY_WORDS_${language}`]?.split(",") ?? []));
  }
  // Legacy global configuration remains supported during rollout.
  words.push(...(process.env.RAHAL_USERNAME_DENY_WORDS?.split(",") ?? []));
  return new Set(words.map((word) => canonicalizeUsername(word)).filter(Boolean));
}

export type UsernameValidation = { ok: true; username: string; canonical: string } |
  { ok: false; code: "INVALID_USERNAME" | "RESERVED_USERNAME" | "PROFANE_USERNAME"; message: string };

export function validateUsername(input: unknown): UsernameValidation {
  if (typeof input !== "string") return { ok: false, code: "INVALID_USERNAME", message: "Username must be a string" };
  const username = input.normalize("NFKC").trim();
  const canonical = canonicalizeUsername(username);
  // Unicode letters/marks/numbers cover Arabic, English, Turkish and other
  // scripts. Separators are intentionally limited to avoid lookalike syntax.
  if (username.length < USERNAME_MIN_LENGTH || username.length > USERNAME_MAX_LENGTH ||
      !/^\p{L}[\p{L}\p{M}\p{N}._-]*[\p{L}\p{N}]$/u.test(username) ||
      /[\u0000-\u001f\u007f]/u.test(username)) {
    return { ok: false, code: "INVALID_USERNAME", message: "Username must be 3–32 Unicode letters or numbers, with limited separators" };
  }
  const deny = usernameDenyWords();
  if (RESERVED_NAMES.has(canonical)) {
    return { ok: false, code: "RESERVED_USERNAME", message: "That username is not available" };
  }
  if (deny.has(canonical) || [...deny].some((word) => word.length >= 4 && canonical.includes(word))) {
    return { ok: false, code: "PROFANE_USERNAME", message: "That username is not available" };
  }
  return { ok: true, username, canonical };
}
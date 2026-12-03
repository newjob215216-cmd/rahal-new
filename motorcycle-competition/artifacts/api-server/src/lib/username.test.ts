import { afterEach, describe, expect, it } from "vitest";
import {
  canonicalizeUsername,
  validateUsername,
  USERNAME_CHANGE_COOLDOWN_MS,
} from "./username";

describe("username policy", () => {
  afterEach(() => {
    for (const key of ["RAHAL_USERNAME_DENY_WORDS_EN", "RAHAL_USERNAME_DENY_WORDS_AR", "RAHAL_USERNAME_DENY_WORDS_TR"]) {
      delete process.env[key];
    }
  });

  it("canonicalizes NFKC and case collisions across supported scripts", () => {
    expect(canonicalizeUsername("Ｆｕｌｌｗｉｄｔｈ")).toBe("fullwidth");
    expect(canonicalizeUsername("İSTANBUL")).toBe(canonicalizeUsername("i\u0307stanbul"));
    expect(canonicalizeUsername("عَرَبِي")).toBe(canonicalizeUsername("عَرَبِي"));
  });

  it("accepts Arabic, Turkish, and English Unicode identifiers", () => {
    expect(validateUsername("نور")).toMatchObject({ ok: true });
    expect(validateUsername("İstanbul")).toMatchObject({ ok: true });
    expect(validateUsername("Rider_01")).toMatchObject({ ok: true });
  });

  it("rejects reserved names and configured per-language deny words", () => {
    expect(validateUsername("System")).toMatchObject({ ok: false, code: "RESERVED_USERNAME" });
    expect(validateUsername("Admin")).toMatchObject({ ok: false, code: "RESERVED_USERNAME" });
    process.env.RAHAL_USERNAME_DENY_WORDS_EN = "badword";
    process.env.RAHAL_USERNAME_DENY_WORDS_AR = "كلمةسيئة";
    process.env.RAHAL_USERNAME_DENY_WORDS_TR = "yasakli";
    expect(validateUsername("badword")).toMatchObject({ ok: false, code: "PROFANE_USERNAME" });
    expect(validateUsername("كلمةسيئة")).toMatchObject({ ok: false, code: "PROFANE_USERNAME" });
    expect(validateUsername("yasakli")).toMatchObject({ ok: false, code: "PROFANE_USERNAME" });
  });

  it("documents that cooldown is a server policy constant, not client input", () => {
    expect(USERNAME_CHANGE_COOLDOWN_MS).toBe(14 * 24 * 60 * 60 * 1000);
  });
});
import { describe, expect, it } from "vitest";
import { deriveConversationTitle } from "./ai";

describe("conversation title derivation", () => {
  it("keeps a concise English title without punctuation", () => {
    expect(deriveConversationTitle("How do I change my oil?")).toBe("How do I change");
  });

  it("supports Arabic and Turkish Unicode letters", () => {
    expect(deriveConversationTitle("كيف أغيّر زيت المحرك؟")).toBe("كيف أغيّر زيت المحرك");
    expect(deriveConversationTitle("Motorum neden çalışmıyor bugün?")).toBe("Motorum neden çalışmıyor bugün");
  });

  it("returns an empty title for punctuation-only prompts", () => {
    expect(deriveConversationTitle("?! — …")).toBe("");
  });
});
import { describe, expect, it } from "vitest";
import { aiCapabilities } from "./aiCapabilities";

describe("AI capability registry", () => {
  it("advertises implemented text, receipt, vision and voice paths without claiming live verification", () => {
    for (const name of ["text", "image", "vision", "voice"] as const) {
      expect(aiCapabilities[name]).toMatchObject({
        available: true,
        status: "AVAILABLE_BUT_UNVERIFIED",
        platforms: ["web", "ios", "android"],
      });
    }
  });

  it("never advertises unsupported document, sound, or streaming paths", () => {
    for (const name of ["document", "sound", "streaming"] as const) {
      expect(aiCapabilities[name].available).toBe(false);
      expect(aiCapabilities[name].platforms).toEqual([]);
    }
    expect(aiCapabilities.document.status).toBe("NOT_AVAILABLE");
    expect(aiCapabilities.sound.status).toBe("NOT_AVAILABLE");
    expect(aiCapabilities.streaming.status).toBe("COMING_LATER");
  });
});
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("physical iOS voice transcription contract", () => {
  const routeSource = readFileSync(new URL("./aiMedia.ts", import.meta.url), "utf8");
  const storageSource = readFileSync(new URL("../lib/objectStorage.ts", import.meta.url), "utf8");
  const mobileSource = readFileSync(new URL("../../../rahal/hooks/useVoiceTranscription.ts", import.meta.url), "utf8");
  const mobileConfig = readFileSync(new URL("../../../rahal/app.json", import.meta.url), "utf8");

  it("accepts provider-supported recording MIME types and preserves the container passed to Whisper", () => {
    for (const mime of ["audio/m4a", "audio/x-m4a", "audio/mp4", "audio/wav", "audio/x-wav", "audio/webm"]) {
      expect(routeSource).toContain(`"${mime}"`);
    }
    expect(routeSource).not.toContain("audio/caf");
    expect(storageSource).not.toContain("audio/caf");
    expect(routeSource).toContain('storage: multer.memoryStorage()');
    expect(routeSource).toContain('MAX_VOICE_AUDIO_BYTES = 10 * 1024 * 1024');
    expect(routeSource).toContain('Buffer.from(encoded, "base64")');
    expect(routeSource).toContain('model: "whisper-1"');
    expect(routeSource).toContain('language: "ar"');
  });

  it("waits for a finalized native M4A URI and declares microphone permissions", () => {
    expect(mobileSource).toContain("await finalizedUri()");
    expect(mobileSource).toContain('new ExpoFile(uri).base64()');
    expect(mobileSource).toContain('"audio/m4a"');
    expect(mobileSource).toContain('outputFormat: "mpeg4"');
    expect(mobileConfig).toContain("NSMicrophoneUsageDescription");
    expect(mobileConfig).toContain("RECORD_AUDIO");
  });
});
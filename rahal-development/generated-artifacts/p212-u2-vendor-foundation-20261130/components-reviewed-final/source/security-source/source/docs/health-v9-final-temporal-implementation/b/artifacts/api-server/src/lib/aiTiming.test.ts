import { describe, expect, it } from "vitest";
import { createAiTiming } from "./aiTiming";

describe("AI timing diagnostics", () => {
  it("records safe monotonic stage durations without payload data", () => {
    const timing = createAiTiming();
    timing.mark("request_start");
    timing.mark("context_load_start");
    timing.mark("context_loaded");
    timing.mark("provider_start");
    timing.mark("response_complete");
    const snapshot = timing.snapshot();
    expect(snapshot.request_start).toBe(0);
    expect(snapshot.context_load_start).toBeGreaterThanOrEqual(0);
    expect(snapshot.context_loaded).toBeGreaterThanOrEqual(snapshot.context_load_start!);
    expect(snapshot.provider_start).toBeGreaterThanOrEqual(snapshot.context_loaded!);
    expect(snapshot.response_complete).toBeGreaterThanOrEqual(snapshot.provider_start!);
    expect(snapshot.first_token).toBeNull();
    expect(snapshot.streaming).toBe(false);
    expect(JSON.stringify(snapshot)).not.toMatch(/"(?:question|content|coordinates?|owner|location|token)"\s*:/i);
  });

  it("does not overwrite a stage when marked repeatedly", () => {
    const timing = createAiTiming();
    timing.mark("provider_start");
    const first = timing.snapshot().provider_start;
    timing.mark("provider_start");
    expect(timing.snapshot().provider_start).toBe(first);
  });
});
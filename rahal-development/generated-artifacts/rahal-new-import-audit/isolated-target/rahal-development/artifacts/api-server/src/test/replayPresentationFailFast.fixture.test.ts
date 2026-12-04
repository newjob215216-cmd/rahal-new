// Selected only by the focused subprocess self-test, never semantic execution.
import { afterAll, describe, it } from "vitest";
import { writeFileSync } from "node:fs";
import { ReplayExecutionGate } from "./replayPresentationExecution";

describe.skipIf(process.env.REPLAY_FAILFAST_SELFTEST !== "1")("platform failure containment fixture", () => {
  const execution = new ReplayExecutionGate();
  const started: string[] = [];
  afterAll(() => writeFileSync(process.env.REPLAY_FAILFAST_EVIDENCE!, JSON.stringify({
    status: execution.blocked ? "HARNESS_BLOCKED" : "COMPLETED", started, failure: execution.failure,
  }, null, 2)));
  it("fixture-first", async () => {
    await execution.run("fixture-first", async () => {
      started.push("fixture-first");
      throw new TypeError("intentional platform fixture API failure");
    });
  });
  it("fixture-dependent", async context => {
    if (execution.blocked) { context.skip(); return; }
    await execution.run("fixture-dependent", async () => { started.push("fixture-dependent"); });
  });
});
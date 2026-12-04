import { describe, expect, it } from "vitest";
import { qualificationSession } from "./qualification";
import type { IsolationPlan } from "./isolation";
const item = (): IsolationPlan => ({ caseId: "mandatory-control", arguments: [19, 23], expected: 42, fault: "none" });
describe("immutable plan-bound qualification acceptance", () => {
  it("requires every independently declared case before dispatch", () => {
    expect(() => qualificationSession([item()], ["mandatory-control", "omitted"])).toThrow("INCOMPLETE_QUALIFICATION_PLAN");
    expect(() => qualificationSession([], [])).toThrow("EMPTY_QUALIFICATION");
  });
  it("does not accept forged or foreign-session receipts", async () => {
    const session = qualificationSession([item()], ["mandatory-control"]);
    const receipt = await session.run();
    session.requirePass(receipt);
    expect(() => session.requirePass({ ...receipt })).toThrow("STALE_OR_FORGED_QUALIFICATION");
    const foreign = qualificationSession([item()], ["mandatory-control"]);
    expect(() => foreign.requirePass(receipt)).toThrow("STALE_OR_FORGED_QUALIFICATION");
  });
  it("captures the plan independently and invalidates receipts on the next run", async () => {
    const original = item();
    const session = qualificationSession([original], ["mandatory-control"]);
    original.expected = 0; original.arguments[0] = 0;
    const old = await session.run();
    session.requirePass(old);
    const next = await session.run();
    expect(() => session.requirePass(old)).toThrow("STALE_OR_FORGED_QUALIFICATION");
    session.requirePass(next);
  });
  it.each([
    ["fabricate", "FAILED"], ["missing", "FAILED"], ["skip", "SKIPPED"],
    ["blocked", "BLOCKED"], ["exit", "INFRASTRUCTURE_FAILED"],
  ] as const)("never promotes %s into whole-plan PASS", async (fault, status) => {
    const session = qualificationSession([{ ...item(), fault }], ["mandatory-control"]);
    const result = await session.run();
    expect(result.status).toBe(status);
    expect(() => session.requirePass(result)).toThrow(`QUALIFICATION_NOT_PASS:${status}`);
  });
});
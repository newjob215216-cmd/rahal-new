import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { currentOperationPlan, currentOperationSession, inventoryPath, verifyInventoryBytes,
  validateDeclarations, validateCorrespondence, validateObservedCase, terminalStatus,
  verifyCandidateReferenceBytes, verifyCandidateSourceBytes } from "./currentOperationHarness";
import { expectedPristine, evaluationTime } from "./currentOperationExpected";
import { auditSources, auditDirectory } from "./importAudit";
import { fileURLToPath } from "node:url";

const root = new URL("../../../../../", import.meta.url);
const inventory = () => readFileSync(new URL(inventoryPath, root));
const plan = () => currentOperationPlan.map(x => ({ ...x }));
describe("G49 inventory and fixed correspondence (negative detections, not operation receipts)", () => {
  it("verifies and recursively freezes the exact approved canonical inventory", () => {
    const value = verifyInventoryBytes(inventory());
    expect(value.operations.map((x: any) => x.id)).toEqual(["health.current", "health.recalculate", "health.history"]);
    expect(Object.isFrozen(value.operations[0].inclusions)).toBe(true);
  });
  for (const [name, transform] of [
    ["hash", (b: Buffer) => Buffer.from(b.toString().replace("local operation", "local Operation"))],
    ["version", (b: Buffer) => Buffer.from(b.toString().replace('"version": 1', '"version": 2'))],
    ["id", (b: Buffer) => Buffer.from(b.toString().replace("G49-health-operation-scope-v1", "other"))],
    ["canonical bytes", (b: Buffer) => Buffer.from(b.toString().trim())],
    ["missing bytes", () => Buffer.alloc(0)],
  ] as const) it(`rejects inventory ${name}`, () => expect(() => verifyInventoryBytes(transform(inventory()))).toThrow());
  it("rejects a missing inventory file without fallback", () =>
    expect(() => readFileSync(new URL(".local/health-runtime-evidence/g49/absent.json", root))).toThrow());
  it("rejects a substituted candidate integrity reference", () =>
    expect(() => verifyCandidateReferenceBytes(Buffer.from('{"tracked":{}}'))).toThrow("CANDIDATE_REFERENCE"));
  it("rejects candidate source bytes differing from the accepted reference", () =>
    expect(() => verifyCandidateSourceBytes(Buffer.from("substituted candidate"),
      "38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b")).toThrow("CANDIDATE_MISMATCH"));
  it("captures the plan without retaining caller mutation", () => {
    const source = plan(), captured = validateDeclarations(source);
    source[0].operation = "other";
    expect(captured[0].operation).toBe("health.current");
    expect(Object.isFrozen(captured[0])).toBe(true);
  });
  it("maps all six current variants to one approved operation", () => {
    const captured = validateDeclarations(plan());
    expect(captured.filter(x => x.operation === "health.current")).toHaveLength(6);
    expect(new Set(captured.map(x => x.operation)).size).toBe(3);
  });
  for (const field of ["dispatch", "callback", "admission", "observation", "expected", "comparison", "receiptAuthority"])
    it(`rejects caller-supplied ${field}`, () => {
      const p = plan(); Object.assign(p[0], { [field]: () => true });
      expect(() => validateDeclarations(p)).toThrow("PLAN_FIELDS");
    });
  it("rejects getters before evaluating them", () => {
    const p = plan(); let invoked = false;
    Object.defineProperty(p[0], "operation", { enumerable: true, get() { invoked = true; return "health.current"; } });
    expect(() => validateDeclarations(p)).toThrow("PLAN_DATA_ONLY");
    expect(invoked).toBe(false);
  });
  it("rejects missing approved operation", () =>
    expect(() => validateDeclarations(plan().filter(x => x.operation !== "health.history"))).toThrow("INCOMPLETE_PLAN"));
  it("rejects duplicate case", () => {
    const p = plan(); p[1] = p[0]; expect(() => validateDeclarations(p)).toThrow("DUPLICATE_CASE");
  });
  it("rejects undeclared operation", () => {
    const p = plan(); p[0].operation = "passport"; expect(() => validateDeclarations(p)).toThrow("OPERATION_CASE_MAPPING");
  });
  it("rejects wrong operation/case mapping", () => {
    const p = plan(); p[0].operation = "health.history"; expect(() => validateDeclarations(p)).toThrow("OPERATION_CASE_MAPPING");
  });
  it("rejects missing terminal record", () =>
    expect(() => validateCorrespondence(plan().slice(1))).toThrow("INCOMPLETE_AGGREGATE"));
  it("rejects duplicate terminal record", () => {
    const rows = plan(); rows[7] = rows[0]; expect(() => validateCorrespondence(rows)).toThrow("DUPLICATE_TERMINAL");
  });
  for (const status of ["SKIPPED", "BLOCKED", "FAILED", "INFRASTRUCTURE_FAILED"] as const)
    it(`does not accept ${status}`, () => expect(terminalStatus([...Array(7).fill("PASSED"), status], true)).toBe(status));
  it("retains infrastructure failure precedence over comparison failure", () =>
    expect(terminalStatus(["FAILED"], false)).toBe("INFRASTRUCTURE_FAILED"));
  it("requires successful parent-observed runner termination", () =>
    expect(terminalStatus(Array(8).fill("PASSED"), false)).toBe("INFRASTRUCTURE_FAILED"));
  it("rejects incomplete aggregate", () =>
    expect(terminalStatus(Array(7).fill("PASSED"), true)).toBe("BLOCKED"));
  it("independent expected root cannot import the observation bridge", () =>
    expect(() => auditSources({
      "currentOperationExpected.ts": 'import "./bridge";', "bridge.ts": 'import "./currentOperationHarness";',
      "currentOperationHarness.ts": "",
    })).toThrow("REFERENCE_SUT_LEAK"));
  it("keeps parent expected answers out of the candidate driver", () =>
    expect(() => auditSources({
      "currentOperationDriver.test.ts": 'import "./currentOperationExpected";',
      "currentOperationExpected.ts": "",
    })).toThrow("EXPECTED_RESULT_IN_SUT_DRIVER"));
  it("audits the entire oracle graph without widening reference privileges", () =>
    expect(auditDirectory(fileURLToPath(new URL("./", import.meta.url))).modules.length).toBeGreaterThan(0));
});
describe("G49 comparison rejection controls (no credentials issued)", () => {
  function specimen() {
    const expected = expectedPristine();
    return { ...currentOperationPlan[0], status: 200, admitted: true, executed: true, observed: true,
      phases: ["capture", "current"], counts: { roots: 1, categories: 10 },
      body: { motorcycleId: "fixture", resultKind: "STORED", calculationVersion: "9.0.0",
        calculatedAt: evaluationTime, ...expected,
        categories: Object.entries(expected.categories).map(([id, value]) => ({ id, ...(value as object) })) } };
  }
  for (const key of ["admitted", "executed", "observed"] as const)
    it(`rejects ${key}=false`, () => {
      const row = specimen(); row[key] = false;
      expect(() => validateObservedCase(row, "fixture")).toThrow();
    });
  it("candidate output cannot provide its own expected answer", () => {
    const row = specimen(); row.body.overallScore = 100;
    expect(() => validateObservedCase(row, "fixture")).toThrow("INDEPENDENT_NUMERICAL_COMPARISON");
  });
  it("rejects substituted wrong-subject observation", () => {
    const row = specimen(); row.body.motorcycleId = "substituted";
    expect(() => validateObservedCase(row, "fixture")).toThrow("SUBJECT");
  });
  it("rejects wrong execution boundary", () => {
    const row = specimen(); row.phases = ["history"];
    expect(() => validateObservedCase(row, "fixture")).toThrow("EXECUTION_BOUNDARY");
  });
});
describe("G49 actual candidate and parent-owned receipt authority", () => {
  it("executes fixed approved operations; binds current evidence; rejects forged, foreign and stale credentials", async () => {
    const session = currentOperationSession(), other = currentOperationSession();
    const detection = await session.runNegativeControl();
    expect("kind" in detection && detection.kind).toBe("NEGATIVE_CONTROL_DETECTION");
    expect(() => session.requirePass(detection)).toThrow("FORGED_FOREIGN");
    const receipt = await session.run();
    // Preserve diagnostics before an assertion can fail.
    if (!("status" in receipt)) throw Error("UNEXPECTED_NEGATIVE_CONTROL");
    console.info("G49_EVIDENCE", receipt.evidenceDirectory, receipt.status);
    session.requirePass(receipt);
    expect(receipt.cases.filter(x => x.receipted)).toHaveLength(8);
    for (const row of receipt.cases) expect(row.compared && row.executed && row.admitted && row.terminallyAccounted).toBe(true);
    expect(() => session.requirePass({ ...receipt })).toThrow("FORGED_FOREIGN");
    expect(() => session.requirePass(JSON.parse(JSON.stringify(receipt)))).toThrow("FORGED_FOREIGN");
    expect(() => session.requirePass({ ...receipt, status: "FAILED" })).toThrow("FORGED_FOREIGN");
    expect(() => session.requirePass({ ...receipt, cases: [
      { ...receipt.cases[0], caseId: "history:get" }, ...receipt.cases.slice(1),
    ] })).toThrow("FORGED_FOREIGN");
    expect(() => session.requirePass({ kind: "negative-control", detected: true })).toThrow("FORGED_FOREIGN");
    expect(() => other.requirePass(receipt)).toThrow("FORGED_FOREIGN");
    for (const key of ["candidateIdentity", "oracleIdentity", "inventoryIdentity", "environmentIdentity", "evidenceIdentity", "run", "session", "generation"])
      expect(() => session.requirePass(receipt, { ...receipt.binding, [key]: "wrong" })).toThrow("WRONG_APPLICABILITY");
    session.invalidate();
    expect(() => session.requirePass(receipt)).toThrow("STALE_GENERATION");
  }, 240000);
});

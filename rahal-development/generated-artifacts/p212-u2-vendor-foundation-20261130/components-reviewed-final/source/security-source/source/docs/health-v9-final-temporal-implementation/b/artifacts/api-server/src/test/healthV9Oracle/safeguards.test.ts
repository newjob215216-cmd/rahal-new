import { describe, expect, it } from "vitest";
import { auditSources } from "./importAudit";
describe("known dependency safeguard bypass classes", () => {
  it("rejects a transitive SUT observation bridge from a reference module", () => {
    expect(() => auditSources({
      "numerical.ts": 'import "./bridge";', "bridge.ts": 'import "./isolation";', "isolation.ts": "",
    })).toThrow("REFERENCE_SUT_LEAK");
  });
  it("does not turn the fixed worker option exception into permission to call eval", () => {
    expect(() => auditSources({ "isolation.ts": 'eval("code")' })).toThrow("FORBIDDEN_ESCAPE");
  });
  it("rejects computed-constructor dynamic loaders without executing their payload", () => {
    expect(() => auditSources({ "entry.ts": 'const f = (() => {})["constructor"]("return import(\\"../lib/healthEngine.js\\")");' }))
      .toThrow("COMPUTED_ESCAPE");
  });
  it("rejects the demonstrated trusted-tool literal filesystem escape", () => {
    expect(() => auditSources({ "importAudit.ts": 'import {readFileSync} from "node:fs"; readFileSync("../lib/healthEngine.ts","utf8");' }))
      .toThrow("FILESYSTEM_READ_ESCAPE");
  });
  it("keeps SUT dependencies forbidden to reference and fixture modules", () => {
    for (const name of ["numerical.ts", "vectors.ts", "identity.ts", "entry.ts"]) {
      expect(() => auditSources({ [name]: 'import { calculateAndPersist } from "../../routes/healthIntelligence";' }))
        .toThrow("FORBIDDEN_DEPENDENCY");
    }
  });
});
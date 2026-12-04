// Compile-only comparison; never imports or executes the fixture.
import fs from "node:fs";
import ts from "typescript";
import { createHash } from "node:crypto";

const out = "generated-artifacts/approved-historical-annotation-20261125";
const file = "docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts";
const before = fs.readFileSync(`${out}/before-images/${file}`, "utf8");
const after = fs.readFileSync(file, "utf8");
const options = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  removeComments: true,
  sourceMap: false,
};
const emit = source => ts.transpileModule(source, { compilerOptions: options }).outputText;
const oldJs = emit(before), newJs = emit(after);
if (oldJs !== newJs) throw Error("Comment-free emitted JavaScript changed");
const receipt = {
  compiler: ts.version,
  emittedJavaScriptEqual: true,
  emittedJavaScriptSha256: createHash("sha256").update(newJs).digest("hex"),
  fixtureExecuted: false,
  nativeQualificationExecuted: false,
};
fs.writeFileSync(`${out}/EMIT_EQUIVALENCE.json`, JSON.stringify(receipt, null, 2) + "\n", { flag: "wx" });
console.log(JSON.stringify(receipt, null, 2));

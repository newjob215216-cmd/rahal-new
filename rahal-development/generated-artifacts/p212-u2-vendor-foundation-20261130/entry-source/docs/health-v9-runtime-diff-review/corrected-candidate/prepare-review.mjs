// DOCUMENT PACKAGING ONLY. Never imports candidate code or invokes a compiler,
// test, SQL client, migration runner, application workflow or git apply.
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
const root=process.cwd(), parent="docs/health-v9-runtime-diff-review";
const out=path.join(root,parent,"corrected-review");
const seed=path.join(root,parent,"complete-review/b");
const overrides=path.join(root,parent,"corrected-candidate");
const protectedPaths=execFileSync("git",["ls-files","-z"],{cwd:root}).toString().split("\0")
  .filter(Boolean).filter(p=>!["docs/","attached_assets/",".agents/"].some(prefix=>p.startsWith(prefix)));
const hash=b=>crypto.createHash("sha256").update(b).digest("hex");
const hashFiles=async()=>Object.fromEntries(await Promise.all(protectedPaths.map(async p=>[p,hash(await fs.readFile(path.join(root,p)))])));
const before=await hashFiles();
const originalManifest=JSON.parse(await fs.readFile(path.join(root,parent,"complete-review/manifest.json"),"utf8"));
for(const p of Object.keys(before)) {
  if(originalManifest.hashAfter[p]!==before[p]) throw Error(`Baseline drift: ${p}`);
}
const read=async p=>fs.readFile(path.join(root,p),"utf8");
const once=(s,a,b)=>{
  if(s.split(a).length!==2) throw Error("Non-unique exact replacement: "+a.slice(0,100));
  return s.replace(a,()=>b);
};
const files=new Map();
for(const p of originalManifest.changedFileList) {
  if(p.includes("healthTimestampCell")) continue;
  files.set(p,await fs.readFile(path.join(seed,p),"utf8"));
}
for(const name of await fs.readdir(overrides)) {
  if(!name.endsWith(".ts")) continue;
  files.set("artifacts/api-server/src/"+(name==="healthIngress.ts"?"middlewares/":"lib/")+name,
    await fs.readFile(path.join(overrides,name),"utf8"));
}
let admission=files.get("artifacts/api-server/src/lib/healthLiveAdmission.ts");
admission=once(admission,'import { assertOwnedSourceReceipts } from "./healthPhaseExecutor";',
  'import { protectedFrameReceipt, type Scope } from "./healthPhaseExecutor";\nimport { calculateHealth } from "./healthEngine";');
admission=once(admission,'  assertOwnedSourceReceipts(db);',
  '  const receipt = protectedFrameReceipt(db, frame);');
admission=once(admission,'  liveFrames.set(frame,structuredClone(frame));',
  '  liveFrames.set(frame,{ frame:structuredClone(frame), receipt });');
admission=once(admission,'  const frame=liveFrames.get(handle);\n  if(!frame) fail();',
  '  const registration=liveFrames.get(handle);\n  if(!registration) fail();\n  const {frame,receipt}=registration;');
admission=once(admission,'decoder: "drizzle-orm@0.45.2/pg@8.22.0:raw-query-text", isoDateStyle: "established",',
  'decoder: receipt.decoder, isoDateStyle: "established",');
admission=once(admission,'  return Object.freeze({\n    digest: canonical.digest,',
  '  const admitted = Object.freeze({\n    digest: canonical.digest,');
admission=once(admission,'if (principal !== nextPrincipal || !bytes.equals(other.copyBytes())) {',
  'if (principal !== receipt.scope.owner || nextPrincipal !== receipt.scope.owner ||\n        !captures.has(other) || !bytes.equals(other.copyBytes()) ||\n        captures.get(other).guard !== guard) {');
admission=once(admission,'  const input = structuredClone(frame.input);',
  '  const input = structuredClone(frame.input);\n  const guard = JSON.stringify({configurationId:frame.bike.configuration_id,\n    context:frame.context,conditions:frame.requestedSevereUseConditions});');
admission=once(admission,'  const canonical = canonicalHealthIdentity(material as any, proof as any);',
  '  let canonical;\n  try { canonical = canonicalHealthIdentity(material as any, proof as any); }\n  catch (cause) { throw Object.assign(new Error("Health source not admitted", {cause}), {code:"HEALTH_ADMISSION_FAILED"}); }');
admission=once(admission,'    copyBytes: () => Buffer.from(bytes),\n  });\n}',
  '    copyBytes: () => Buffer.from(bytes),\n  });\n  captures.set(admitted,{ scope:receipt.scope,guard });\n  return admitted;\n}');
admission+='\n'+await fs.readFile(path.join(overrides,"admission-tail.txt"),"utf8");
files.set("artifacts/api-server/src/lib/healthLiveAdmission.ts",admission);
let maintenance=files.get("artifacts/api-server/src/routes/maintenance.ts");
maintenance=once(maintenance,'           v.version_number\n',
  '           v.version_number, v.source_id as version_source_id,\n           ch.source_version_id as chunk_source_version_id\n');
maintenance=once(maintenance,'    join manufacturer_source_versions v on v.id = f.source_version_id\n',
  '    join manufacturer_source_versions v on v.id = f.source_version_id\n    left join manufacturer_extracted_chunks ch on ch.id = f.source_chunk_id\n');
files.set("artifacts/api-server/src/routes/maintenance.ts",maintenance);
let health=files.get("artifacts/api-server/src/routes/healthIntelligence.ts");
health=once(health,'import { assertOwnedHealthDb } from "../lib/healthPhaseExecutor";',
  'import { assertProtectedCollectionDb } from "../lib/healthPhaseExecutor";');
health=once(health,"  assertOwnedHealthDb(db);","  assertProtectedCollectionDb(db, ownerId, motorcycleId, asOf.getTime());");
health=once(health,'import { createHash, randomUUID } from "node:crypto";\n','');
health=once(health,'  calculateHealth, HEALTH_CALCULATION_VERSION, HEALTH_CODE_CATALOG, type EvidenceProvenance, type HealthCategoryId,\n  type HealthCalculation, type HealthEvidence,',
  '  HEALTH_CODE_CATALOG, type EvidenceProvenance, type HealthCategoryId, type HealthEvidence,');
health=once(health,'import { GarageLockedError, lockGarageOwner, resolveAccessibleMotorcycle } from "../lib/garageAccess";',
  'import { GarageLockedError } from "../lib/garageAccess";');
health=once(health,'const MAX_SNAPSHOTS = 100;\n','');
health=once(health,'function fingerprint(value: unknown) { return createHash("sha256").update(JSON.stringify(value)).digest("hex"); }\n','');
// Full malformed block is replaced exactly. No offsets are reused after edits.
health=once(health,
  '    const motorcycleId = Array.isArray(req.params.motorcycleId) ? req.params.motorcycleId[0] : req.params.motorcyc    const {pool}=await import("@workspace/db");\n    const history=await readOwnedHealthHistory(pool,motorcycleId,ownerId);\n    if (!history) {res.status(404).json({error:"Not found",code:"MOTORCYCLE_NOT_FOUND"});return;}\n    res.json(history);napshots });',
  '    const motorcycleId = Array.isArray(req.params.motorcycleId)\n      ? req.params.motorcycleId[0] : req.params.motorcycleId;\n    const { pool } = await import("@workspace/db");\n    const history = await readOwnedHealthHistory(pool, motorcycleId, ownerId);\n    if (!history) {\n      res.status(404).json({ error: "Not found", code: "MOTORCYCLE_NOT_FOUND" });\n      return;\n    }\n    res.json(history);');
health=once(health,
  '    const { db } = await import("@workspace/db");\n    // History is a health operation too:',
  '    // History is a health operation too:');
// The saved pointer is a separate equality guard, not a new Option B field.
health=once(health,'input,safeHistory:history.map((e:any)=>e.event_type),',
  'input,rawHistory:loaded.history,calculationHistory:loaded.calculationHistory,\n    safeHistory:history.map((e:any)=>e.event_type),');
health=once(health,'export async function calculateAndPersist(db: any, motorcycleId: string, ownerId: string, request: Request) {\n  const key =',
  'export async function calculateAndPersist(db: any, motorcycleId: string, ownerId: string, request: Request) {\n  const shared = await import("@workspace/db");\n  if (db !== shared.db) throw Object.assign(new Error("Health requires its owned coordinator, not a supplied transaction"), {code:"HEALTH_OWNED_COORDINATOR_REQUIRED"});\n  const key =');
files.set("artifacts/api-server/src/routes/healthIntelligence.ts",health);
// Retain the independent mapping oracles. Only their SUT-only observation seam
// changes; private admission is explicitly mocked and is NOT being qualified.
const mappingPath="artifacts/api-server/src/test/healthV9Oracle/mappingBoundary.test.ts";
let mapping=await read(mappingPath);
mapping=once(mapping,'import { calculateAndPersist } from "../../routes/healthIntelligence";',
  'import { loadHealthSourceFrame } from "../../routes/healthIntelligence";');
mapping=once(mapping,'// The calculator is replaced by a capture trap, before persistence is reached.',
  '// Mapping-only observation: guards are explicitly mocked; this suite proves\n// neither source admission nor transaction/provenance qualification.\nvi.mock("../../lib/healthPhaseExecutor", () => ({assertProtectedCollectionDb:vi.fn(),ownedHealthPhase:vi.fn(()=>{throw Error("MAPPING_TEST_FORBIDS_COORDINATOR");})}));\nvi.mock("../../lib/healthLiveAdmission", () => ({registerLiveFrame:(_db:unknown,frame:any)=>frame,calculateDetachedHealth:vi.fn(()=>{throw Error("MAPPING_TEST_FORBIDS_CALCULATION");})}));');
mapping=once(mapping,'requestedSevereUseConditions: ["dust"], facts: [], conflicts: harness.conflicts, calculationHistory: [],',
  'requestedSevereUseConditions: ["dust"], facts: [], conflicts: harness.conflicts, calculationHistory: [],\n    history:[], completionOrigins:new Map(),');
mapping=once(mapping,
  '  await expect(calculateAndPersist({ execute, transaction }, "symbol", "actor",\n    { query: { variant: "untrusted-request" } } as never)).rejects.toThrow("QUALIFICATION_CAPTURE_COMPLETE");',
  '  const frame = await loadHealthSourceFrame({execute,transaction}, "symbol", "actor",\n    new Date("2026-01-01T00:00:00.000Z"), {query:{variant:"untrusted-request"}} as never);\n  harness.input=frame?.input;');
mapping=once(mapping,'expect(await calculateAndPersist({}, "symbol", "actor", { query: {} } as never)).toBeNull();',
  'expect(await loadHealthSourceFrame({}, "symbol", "actor",new Date("2026-01-01T00:00:00.000Z"), { query: {} } as never)).toBeNull();');
files.set(mappingPath,mapping);
let app=await read("artifacts/api-server/src/app.ts");
app='import { healthIngress } from "./middlewares/healthIngress";\nimport { isHealthRequest } from "./lib/healthRuntime";\n'+app;
app=once(app,'app.use("/api", provisionDevelopmentMockAccount);',
  'app.use("/api", (req, res, next) => isHealthRequest(req)\n  ? next() : provisionDevelopmentMockAccount(req, res, next));\napp.use("/api", healthIngress);');
// Sensitive limiter is deliberately unchanged: Health is not in its policy.
files.set("artifacts/api-server/src/app.ts",app);
let garage=await read("artifacts/api-server/src/middlewares/garageAccess.ts");
garage='import { isHealthRequest } from "../lib/healthRuntime";\n'+garage;
garage=once(garage,
  '  if (/^\\/motorcycles\\/[^/]+\\/health\\/recalculate(?:\\/|$)/.test(req.path)) { next(); return; }',
  '  if (isHealthRequest(req)) { next(); return; }');
files.set("artifacts/api-server/src/middlewares/garageAccess.ts",garage);
for(const [p,value] of files) {
  for(const side of ["a","b"]) {
    const dest=path.join(out,side,p);
    await fs.mkdir(path.dirname(dest),{recursive:true});
    if(side==="a"&&!before[p]) continue;
    await fs.writeFile(dest,side==="b"?value:await read(p));
  }
}
const patch=spawnSync("git",["diff","--no-index","--no-ext-diff","--",out+"/a",out+"/b"],
  {encoding:"utf8",maxBuffer:20_000_000});
if(![0,1].includes(patch.status)) throw Error(patch.stderr);
const literal=patch.stdout.replaceAll("a"+out+"/a/","a/").replaceAll("a"+out+"/b/","a/")
  .replaceAll("b"+out+"/b/","b/");
await fs.writeFile(out+"/corrected-implementation.patch",literal);
// Separate history-only diff against a known, original handler.
const oldHealth=await read("artifacts/api-server/src/routes/healthIntelligence.ts");
const oldHistoryStart=oldHealth.indexOf('router.get("/motorcycles/:motorcycleId/health/history"');
const newHistoryStart=health.indexOf('router.get("/motorcycles/:motorcycleId/health/history"');
if(oldHistoryStart<0||newHistoryStart<0) throw Error("History block absent");
await fs.writeFile(out+"/history-before.ts",oldHealth.slice(oldHistoryStart));
await fs.writeFile(out+"/history-after.ts",health.slice(newHistoryStart));
const hd=spawnSync("git",["diff","--no-index","--",out+"/history-before.ts",out+"/history-after.ts"],{encoding:"utf8"});
await fs.writeFile(out+"/health-history-subdiff.patch",hd.stdout);
const after=await hashFiles();
const modified=protectedPaths.filter(p=>before[p]!==after[p]);
const rootDiff=execFileSync("git",["diff","--name-only"],{cwd:root}).toString().trim();
const manifest={classification:"NOT READY FOR IMPLEMENTATION AUTHORIZATION",
  changedFileList:[...files.keys()].sort(),migrationFileList:[...files.keys()].filter(p=>p.endsWith(".sql")),
  testFileList:[...files.keys()].filter(p=>p.endsWith(".test.ts")),
  removedFromPriorCandidate:["artifacts/api-server/src/lib/healthTimestampCell.ts",
    "artifacts/api-server/src/lib/healthTimestampCell.test.ts"],
  protectedFileCount:protectedPaths.length,modifiedProtectedFiles:modified,
  hashBefore:before,hashAfter:after,
  calculatorHash:after["artifacts/api-server/src/lib/healthEngine.ts"],
  literalPatchHash:hash(literal),trackedDiffNameOnly:rootDiff,
  candidateImported:false,compiled:false,testsExecuted:false,sqlExecuted:false,
  migrationsExecuted:false,qualified:false,applied:false};
await fs.writeFile(out+"/manifest.json",JSON.stringify(manifest,null,2)+"\n");
await fs.writeFile(out+"/changed-files.txt",manifest.changedFileList.join("\n")+"\n");
await fs.writeFile(out+"/migrations.txt",manifest.migrationFileList.join("\n")+"\n");
await fs.writeFile(out+"/tests.txt",manifest.testFileList.join("\n")+"\n");
console.log(JSON.stringify({...manifest,hashBefore:undefined,hashAfter:undefined},null,2));
if(modified.length) throw Error("Protected modification detected");
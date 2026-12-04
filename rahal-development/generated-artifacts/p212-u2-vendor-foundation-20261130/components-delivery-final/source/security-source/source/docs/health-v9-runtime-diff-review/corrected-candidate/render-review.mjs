// DOCUMENT RENDERING ONLY: reads assembled documents, never candidate imports.
import fs from "node:fs/promises";
import path from "node:path";
const directory="docs/health-v9-runtime-diff-review/corrected-review";
const read=p=>fs.readFile(path.join(directory,p),"utf8");
const manifest=JSON.parse(await read("manifest.json"));
if(manifest.modifiedProtectedFiles.length||manifest.compiled||manifest.testsExecuted||manifest.sqlExecuted||
  manifest.migrationsExecuted||manifest.applied||manifest.qualified)throw Error("Review preservation gate failed");
const references=[
  ["routes/healthIntelligence.ts",[
    /export async function loadHealthSourceFrame/,/return registerLiveFrame/,
    /export async function calculateAndPersist/,/router.get\("\/motorcycles\/:motorcycleId\/health\/history"/]],
  ["routes/maintenance.ts",[/version_source_id/,/chunk_source_version_id/,/completionOrigins/]],
  ["lib/healthPhaseExecutor.ts",[
    /export function installQualifiedHealthPolicy/,/export function establishProtectedCollection/,
    /export function protectedFrameReceipt/,/export async function ownedHealthPhase/,
    /const bounded=/,/const run=/,/operation="BEGIN"/,/operation="PRECOMMIT"/,/operation="ROLLBACK"/]],
  ["lib/healthPhaseActions.ts",[/export function createHealthActions/,/const authorize=/,/const collect=/,
    /const checkDelivery=/,/bootstrap:/,/capture:/,/current:/,/const expected=/,/history:/]],
  ["lib/healthLiveAdmission.ts",[/export function registerLiveFrame/,/export function admitLiveFrame/,
    /const guard =/,/const captures=/,/export function assertCaptureCurrent/,
    /export function calculateDetachedHealth/,/export function computedHealth/]],
  ["lib/healthProtection.ts",[/export async function protectHealth/,/const required=/,
    /export async function assertCanonicalStorage/,/const expected=/,/for\(const table of/]],
  ["lib/healthRuntime.ts",[/export function isHealthRequest/,/export function healthScope/,
    /export async function captureOwnedHealth/,/export async function calculateOwnedHealth/,
    /export async function readOwnedHealthHistory/]],
  ["middlewares/healthIngress.ts",[/export/]],
  ["lib/healthPhaseExecutor.test.ts",[/it\(/,/it.each/]],
  ["lib/healthAdmission.test.ts",[/it\(/,/it.each/]],
  ["lib/healthRuntime.integration.test.ts",[/beforeEach/,/afterEach/,/it\(/,/it.each/]],
  ["test/healthV9Oracle/mappingBoundary.test.ts",[/Mapping-only observation/,/async function observe/]],
];
let appendix="# Generated source-reference appendix\n\nAll paths are document copies under b/, not installed files.\n\n";
for(const [file,patterns] of references) {
  const full="b/artifacts/api-server/src/"+file;
  const lines=(await read(full)).split("\n");
  appendix+=`## ${full}\n\n`;
  lines.forEach((line,i)=>{if(patterns.some(p=>p.test(line)))appendix+=`- L${i+1}: ${line.trim()}\n`;});
  appendix+="\n";
}
await fs.writeFile(path.join(directory,"source-references.md"),appendix);
await fs.writeFile(path.join(directory,"removed-files.txt"),manifest.removedFromPriorCandidate.join("\n")+"\n");
const names=["REPORT.md","corrected-implementation.patch","health-history-subdiff.patch","changed-files.txt",
  "migrations.txt","tests.txt","removed-files.txt","source-references.md","manifest.json"];
const contents=Object.fromEntries(await Promise.all(names.map(async name=>[name,await read(name)])));
const escape=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const download=(name,label)=>`<a download="${name}" href="data:text/plain;charset=utf-8;base64,${Buffer.from(contents[name]).toString("base64")}">${escape(label)}</a>`;
const headings={ "corrected-implementation.patch":"A. Complete literal unified diff",
  "changed-files.txt":"B. Exact changed-file list","migrations.txt":"C. Migration list","tests.txt":"D. Test list",
  "removed-files.txt":"E. Removed files","source-references.md":"Exact generated source regions",
  "manifest.json":"H. Full preservation manifest" };
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Health V9 corrected candidate — review only</title>
<style>body{font:16px/1.5 system-ui,sans-serif;margin:32px auto;padding:0 20px;max-width:1100px;color:#172033;background:#f8fafc}
h1{font-size:28px}h2{font-size:21px}header,article,details{background:white;border:1px solid #cbd5e1;border-radius:8px;padding:20px;margin:18px 0}
.status{font-weight:700;color:#9f1239}.downloads{display:flex;flex-wrap:wrap;gap:12px}a{color:#1d4ed8}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.55 ui-monospace,monospace}summary{cursor:pointer;font-weight:600}
.proof{font-size:14px}code{overflow-wrap:anywhere}</style>
<header><h1>Health V9 — corrected candidate</h1><p class="status">NOT READY FOR IMPLEMENTATION AUTHORIZATION</p>
<p>Review only. No apply, compilation, tests, SQL, migrations, Main change or qualification resumption. Health and task #8 remain open.</p>
<p class="proof">Protected files checked: ${manifest.protectedFileCount}; modified: ${manifest.modifiedProtectedFiles.length}. Patch SHA-256: <code>${manifest.literalPatchHash}</code>.</p>
<nav class="downloads">${names.map(n=>download(n,n)).join("")}</nav></header>
<article><h2>Correction report, unresolved gates and provider dependencies</h2><pre>${escape(contents["REPORT.md"])}</pre></article>
${Object.entries(headings).map(([name,title])=>`<details><summary>${title}</summary><p>${download(name,"Download "+name)}</p><pre>${escape(contents[name])}</pre></details>`).join("")}
</html>`;
await fs.writeFile(path.join(directory,"corrected-review.html"),html);
console.log(JSON.stringify({report:path.join(directory,"corrected-review.html"),
  patchHash:manifest.literalPatchHash,protected:manifest.protectedFileCount,modified:manifest.modifiedProtectedFiles.length,
  candidateExecuted:false}));
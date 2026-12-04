// DOCUMENT PACKAGING ONLY. No candidate imports, compiler, tests, SQL,
// migrations, workflow operations, qualification or application of a patch.
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
const dir="docs/health-v9-policy-adjudication";
const accepted="docs/health-v9-runtime-diff-review/corrected-review";
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
const prior=JSON.parse(await fs.readFile(path.join(accepted,"manifest.json"),"utf8"));
const rootFiles=Object.keys(prior.hashAfter);
const collect=async directory=>{
  const files=[];
  for(const entry of await fs.readdir(directory,{withFileTypes:true})) {
    const p=path.join(directory,entry.name);
    if(entry.isDirectory())files.push(...await collect(p));
    else if(entry.isFile())files.push(p);
    else throw Error("Unexpected review entry");
  }
  return files;
};
const acceptedFiles=await collect(accepted);
const hashes=async files=>Object.fromEntries(await Promise.all(files.map(async p=>[p,sha(await fs.readFile(p))])));
const before=await hashes(rootFiles);
for(const p of rootFiles)if(before[p]!==prior.hashAfter[p])throw Error("Protected baseline drift: "+p);
const acceptedBefore=await hashes(acceptedFiles);
const report=await fs.readFile(path.join(dir,"ADJUDICATION.md"),"utf8");
const headings=report.match(/^## [1-8]\./gm)??[];
if(headings.length!==8||!report.trim().endsWith("**POLICY BLOCKED / NOT ADJUDICATED**"))
  throw Error("Incomplete policy report structure/status");
const escape=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Health V9 — final policy adjudication</title>
<style>body{font:16px/1.5 system-ui,sans-serif;background:#f8fafc;color:#172033;max-width:1120px;margin:32px auto;padding:0 20px}
header,article{background:white;border:1px solid #cbd5e1;border-radius:8px;padding:22px;margin:18px 0}
h1{font-size:28px}.status{font-weight:700;color:#9f1239}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.6 ui-monospace,monospace}a{color:#1d4ed8}</style>
<header><h1>Health V9 — final policy adjudication</h1><p class="status">POLICY BLOCKED / NOT ADJUDICATED</p>
<p>Read-only. No implementation, apply, compile, tests, SQL, migrations, Main change or qualification resumption. Corrected candidate unchanged. Health and task #8 remain open.</p>
<a download="health-v9-policy-adjudication.md" href="data:text/plain;charset=utf-8;base64,${Buffer.from(report).toString("base64")}">Download the complete adjudication report</a></header>
<article><pre>${escape(report)}</pre></article></html>`;
await fs.writeFile(path.join(dir,"adjudication.html"),html);
const after=await hashes(rootFiles),acceptedAfter=await hashes(acceptedFiles);
const modified=rootFiles.filter(p=>before[p]!==after[p]);
const changedAccepted=acceptedFiles.filter(p=>acceptedBefore[p]!==acceptedAfter[p]);
if(modified.length||changedAccepted.length)throw Error("Preservation failure");
const proof={status:"POLICY BLOCKED / NOT ADJUDICATED",protectedFileCount:rootFiles.length,
  modifiedProtectedFiles:modified,acceptedArtifactFileCount:acceptedFiles.length,
  modifiedAcceptedArtifactFiles:changedAccepted,
  calculatorHash:after["artifacts/api-server/src/lib/healthEngine.ts"],
  correctedCandidatePatchHash:sha(await fs.readFile(path.join(accepted,"corrected-implementation.patch"))),
  reportHash:sha(report),hashBefore:before,hashAfter:after,acceptedBefore,acceptedAfter,
  implementation:false,candidateModified:false,newImplementationPatch:false,compiled:false,
  testsExecuted:false,sqlExecuted:false,migrationsExecuted:false,qualificationResumed:false,taskMarkedComplete:false};
await fs.writeFile(path.join(dir,"preservation.json"),JSON.stringify(proof,null,2)+"\n");
console.log(JSON.stringify({...proof,hashBefore:undefined,hashAfter:undefined,acceptedBefore:undefined,acceptedAfter:undefined}));
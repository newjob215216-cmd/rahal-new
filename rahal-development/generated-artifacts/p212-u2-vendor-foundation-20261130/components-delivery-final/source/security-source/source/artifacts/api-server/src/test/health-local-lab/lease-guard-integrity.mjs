import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../../../../..");
const lab="artifacts/api-server/src/test/health-local-lab/";
export const baselinePath=path.join(root,lab+"lease-guard-corrective-v2-baseline.json");
export const integrityPath=path.join(root,lab+"lease-guard-corrective-v2-integrity.json");
// Exact generated filenames only. Prior evidence and every harness source remain protected.
export const exclusions=Object.fromEntries([
  ["lease-guard-corrective-v2-run.log","Dynamically written stdout/stderr of this V2 campaign"],
  ["lease-guard-corrective-v2-baseline.json","This V2 campaign's generated per-file baseline"],
  ["lease-guard-corrective-v2-integrity.json","This V2 campaign's generated post-run comparisons"],
  ["lease-guard-corrective-v2-report.md","Report generated after this V2 campaign"],
  ["lease-guard-corrective-v2-SHA256SUMS.txt","Digests generated after the final V2 report"],
].map(([name,reason])=>[lab+name,reason]));
export function snapshot() {
  const files={};
  function walk(relative) {
    if(exclusions[relative])return;
    const absolute=path.join(root,relative);
    const stat=fs.lstatSync(absolute);
    if(stat.isDirectory())for(const name of fs.readdirSync(absolute).sort())walk(`${relative}/${name}`);
    else if(stat.isSymbolicLink())files[relative]=crypto.createHash("sha256").update(`symlink:${fs.readlinkSync(absolute)}`).digest("hex");
    else files[relative]=crypto.createHash("sha256").update(fs.readFileSync(absolute)).digest("hex");
  }
  for(const relative of ["artifacts/api-server/src","lib/db/src","lib/db/migrations",
    "artifacts/rahal/context","artifacts/rahal/lib","package.json","pnpm-lock.yaml",
    "pnpm-workspace.yaml","artifacts/api-server/package.json","lib/db/package.json",".replit"])walk(relative);
  return files;
}
export function establishBaseline() {
  const baseline={format:"per-file-sha256-v1",exclusions,files:snapshot()};
  fs.writeFileSync(baselinePath,JSON.stringify(baseline,null,2)+"\n",{flag:"wx"});
  return baseline;
}
export function verifyBaseline() {
  const before=JSON.parse(fs.readFileSync(baselinePath,"utf8")).files,after=snapshot();
  const differences=[...new Set([...Object.keys(before),...Object.keys(after)])].sort()
    .filter(p=>before[p]!==after[p]).map(p=>({path:p,before:before[p]??null,after:after[p]??null}));
  return {count:Object.keys(before).length,unchanged:differences.length===0,differences};
}
export function recordIntegrity(label) {
  const results=fs.existsSync(integrityPath)?JSON.parse(fs.readFileSync(integrityPath,"utf8")):[];
  const result={label,...verifyBaseline()};
  results.push(result);
  fs.writeFileSync(integrityPath,JSON.stringify(results,null,2)+"\n");
  return result;
}

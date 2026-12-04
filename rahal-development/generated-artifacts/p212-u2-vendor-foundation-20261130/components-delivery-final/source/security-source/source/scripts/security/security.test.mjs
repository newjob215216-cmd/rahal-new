import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,writeFileSync,rmSync,readFileSync,existsSync} from "node:fs";
import {join,resolve} from "node:path";
import {tmpdir} from "node:os";
import {execFileSync,spawnSync} from "node:child_process";
import {ensureScanner} from "./install-gitleaks.mjs";
import {scan,reviewFindings} from "./secret-preflight.mjs";
import {digest,forbiddenCredentialPath,normalizeIntegrityMetadata,clientEnvironmentIssues} from "./policy.mjs";
const bin=await ensureScanner();
const fake=["fake","Sentinel","Q83b7x9Y","NoProvider"].join("");
function fixture(work){
 const dir=mkdtempSync(join(tmpdir(),"rahal-secret-test-"));
 try{return work(dir);}finally{rmSync(dir,{recursive:true,force:true});assert.equal(existsSync(dir),false);}
}
function detected(text){
 return fixture(dir=>{writeFileSync(join(dir,"fixture.txt"),text);
  return scan(bin,"dir",dir,dir).rows;});
}
test("fake private-key boundary detected without real key bytes",()=>{
 const header=["-----BEGIN ","PRIVATE KEY","-----"].join("");
 assert.ok(detected(header+"\nFAKE_SENTINEL_NOT_KEY_BYTES\n").some(r=>r.rule==="rahal-private-key-boundary"));
});
test("fake API token detected",()=>{
 assert.ok(detected(`api_key = "${fake}"\n`).length);
});
test("fake password detected, including JSON spelling",()=>{
 assert.ok(detected(`{"password":"${fake}"}\n`).some(r=>r.rule==="rahal-quoted-credential"));
});
test("public configuration is not a server secret",()=>{
 assert.equal(detected('EXPO_PUBLIC_API_URL="https://synthetic.invalid"\nEXPO_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_synthetic"\n').length,0);
});
test("native scanner stdin line contract is pinned",()=>fixture(dir=>{
 const rows=scan(bin,"stdin",null,dir,{input:'"file":"0"\n"file":"0"\n'+`api_key="${fake}"\n`}).rows;
 assert.ok(rows.length);assert.equal(rows[0].line,2);
}));
test("native scanner retains match ranges without exposing detected values",()=>fixture(dir=>{
 writeFileSync(join(dir,"fixture.txt"),`api_key="${fake}"\n`);
 const rows=scan(bin,"dir",dir,dir).rows;
 assert.ok(rows.length);
 for(const r of rows){
  assert.ok(Number.isInteger(r.line)&&Number.isInteger(r.endLine)&&r.endLine>=r.line);
  assert.ok(Number.isInteger(r.startColumn)&&Number.isInteger(r.endColumn));
  assert.equal(JSON.stringify(r).includes(fake),false);
 }
}));
test("multi-line generic match normalizes only known integrity metadata and rescans adjacent candidates",()=>fixture(dir=>{
 const line='"key": "case-fixture",\n"sourceHash": "'+"a".repeat(64)+'"\n';
 writeFileSync(join(dir,"fixture.json"),line);
 const rows=scan(bin,"dir",dir,dir).rows;
 const reviewed=reviewFindings(bin,rows,dir,[],dir);
 assert.equal(reviewed.pending.length,0);
 writeFileSync(join(dir,"fixture.json"),line+`api_key="${fake}"\n`);
 const unsafe=reviewFindings(bin,scan(bin,"dir",dir,dir).rows,dir,[],dir);
 assert.ok(unsafe.pending.length>0);
}));
test("integrity manifests can be adjudicated without suppressing adjacent leaks",()=>fixture(dir=>{
 const line=`"artifacts/api-server/key.ts":"${"a".repeat(64)}"`;
 writeFileSync(join(dir,"fixture.json"),line+"\n");
 const raw=scan(bin,"dir",dir,dir).rows;
 const clean=reviewFindings(bin,raw,dir,[],dir);
 assert.equal(clean.pending.length,0);
 assert.ok(normalizeIntegrityMetadata(line).includes('"0"'));
 writeFileSync(join(dir,"fixture.json"),line+`, "api_key":"${fake}"\n`);
 const raw2=scan(bin,"dir",dir,dir).rows;
 assert.ok(reviewFindings(bin,raw2,dir,[],dir).pending.length);
}));
test("hex API keys are not blanket allowlisted",()=>{
 assert.ok(detected(`api_key="${"a9b7c5d3e1f02468".repeat(4)}"\n`).length);
 assert.equal(normalizeIntegrityMetadata(`"api_key":"${"a".repeat(64)}"`),`"api_key":"${"a".repeat(64)}"`);
 assert.equal(normalizeIntegrityMetadata(`"shared_secret":"${"a".repeat(64)}"`),`"shared_secret":"${"a".repeat(64)}"`);
});
test("review exception requires exact file, rule and line digest",()=>fixture(dir=>{
 const line=`api_key="${fake}"`;writeFileSync(join(dir,"fixture.txt"),line+"\n");
 const raw=scan(bin,"dir",dir,dir).rows;
 const entries=raw.map(r=>({file:r.file,rule:r.rule,lineSha256:digest(line),reason:"Synthetic negative-test sentinel only"}));
 assert.equal(reviewFindings(bin,raw,dir,entries,dir).pending.length,0);
 writeFileSync(join(dir,"fixture.txt"),line+" // changed\n");
 assert.ok(reviewFindings(bin,scan(bin,"dir",dir,dir).rows,dir,entries,dir).pending.length);
}));
test("forbidden credential filenames cannot pass a tracked-path check",()=>{
 for(const path of [".env",".env.production","app/credentials.json","app/credentials.local.json","upload.jks","key.p8","app/distribution.p12","service-account-prod.json"])
  assert.equal(forbiddenCredentialPath(path),true,path);
 for(const path of [".env.example",".env.sample","app/eas.json","app/config.json"])
  assert.equal(forbiddenCredentialPath(path),false,path);
});
test("repository ignore rules cover credential files, but not safe templates",()=>{
 for(const path of ["artifacts/rahal/credentials.json","artifacts/rahal/upload.keystore","artifacts/rahal/distribution.p12","artifacts/rahal/.env.production"])
  assert.equal(spawnSync("git",["check-ignore","--no-index","-q",path]).status,0,path);
 assert.notEqual(spawnSync("git",["check-ignore","--no-index","-q","artifacts/rahal/.env.example"]).status,0);
});
test("client/public variables and server/private variables stay distinct",()=>{
 assert.deepEqual(clientEnvironmentIssues("artifacts/rahal/lib/client.ts","process.env.EXPO_PUBLIC_API_URL"),[]);
 assert.deepEqual(clientEnvironmentIssues("artifacts/rahal/lib/client.ts","process.env.CLERK_SECRET_KEY"),["CLERK_SECRET_KEY"]);
 assert.deepEqual(clientEnvironmentIssues("artifacts/rahal/app.config.js","process.env.EXPO_PUBLIC_SERVER_SECRET"),["EXPO_PUBLIC_SERVER_SECRET"]);
 assert.deepEqual(clientEnvironmentIssues("artifacts/rahal/lib/client.ts",'process.env["CLERK_SECRET_KEY"]'),["CLERK_SECRET_KEY"]);
 assert.deepEqual(clientEnvironmentIssues("artifacts/rahal/lib/client.ts","{...process.env}"),["DYNAMIC_OR_BULK_ENVIRONMENT_ACCESS"]);
});
test("real CLI fails deterministically and does not print sentinel values",()=>fixture(dir=>{
 writeFileSync(join(dir,"fixture.txt"),`api_key="${fake}"\n`);
 for(let i=0;i<2;i++){
  const r=spawnSync(process.execPath,["scripts/security/secret-preflight.mjs","--artifact",dir],{encoding:"utf8"});
  assert.equal(r.status,1);assert.equal((r.stdout+r.stderr).includes(fake),false);
 }
}));
test("clean actual-directory CLI succeeds",()=>fixture(dir=>{
 writeFileSync(join(dir,"config.json"),'{"apiOrigin":"https://synthetic.invalid"}\n');
 assert.equal(spawnSync(process.execPath,["scripts/security/secret-preflight.mjs","--artifact",dir],{encoding:"utf8"}).status,0);
}));
test("large multi-file artifacts preserve native filename and line",()=>fixture(dir=>{
 writeFileSync(join(dir,"a.txt"),"public filler\n".repeat(20000));
 writeFileSync(join(dir,"b.txt"),'public filler\n'+`api_key="${fake}"\n`);
 const report=join(tmpdir(),`rahal-mapping-report-${process.pid}.json`);
 try{
  const r=spawnSync(process.execPath,["scripts/security/secret-preflight.mjs","--artifact",dir,"--report",report],{encoding:"utf8"});
  assert.equal(r.status,1);
  const findings=JSON.parse(readFileSync(report,"utf8")).findings;
  assert.ok(findings.some(f=>f.file==="b.txt"&&f.line===2));
 }finally{rmSync(report,{force:true});}
}));
test("actual build entries enforce preflight and retain profiles",()=>{
 const root=JSON.parse(readFileSync("package.json")),mobile=JSON.parse(readFileSync("artifacts/rahal/package.json"));
 assert.ok(root.scripts.build.startsWith("pnpm run security:preflight &&"));
 assert.ok(mobile.scripts.build.startsWith("node ../../scripts/security/secret-preflight.mjs &&"));
 for(const hook of ["eas-build-pre-install","eas-build-post-install"])assert.ok(mobile.scripts[hook].includes("secret-preflight.mjs --build-tree"));
 for(const hook of ["eas-build-pre-install","eas-build-post-install"])assert.ok(root.scripts[hook].includes("secret-preflight.mjs --build-tree"));
 const build=readFileSync("artifacts/rahal/scripts/build.js","utf8");
 assert.ok(build.indexOf("execFileSync(process.execPath",build.indexOf("async function main"))<build.indexOf("await startMetro",build.indexOf("async function main")));
 assert.ok(build.includes("'--artifact', path.join(projectRoot, 'static-build')"));
});

import {execFileSync,spawnSync} from "node:child_process";
import {readFileSync,writeFileSync,mkdtempSync,rmSync,readdirSync,openSync,readSync,closeSync,mkdirSync,symlinkSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve,relative} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {ensureScanner,VERSION} from "./install-gitleaks.mjs";
import {digest,normalizeIntegrityMetadata,forbiddenCredentialPath,clientEnvironmentIssues} from "./policy.mjs";
const here=fileURLToPath(new URL("./",import.meta.url));
const root=resolve(here,"../..");
const env={PATH:process.env.PATH,HOME:process.env.HOME,LC_ALL:"C",GOMAXPROCS:"4"};
const git=(args,cwd=root)=>execFileSync("git",args,{cwd,env,encoding:"utf8",maxBuffer:64*1024*1024});
export function scan(bin,mode,target,work,{input,history=false,follow=false}={}){
 const output=join(work,`scan-${mode}-${history?"history":"working"}.json`);
 const args=[mode,...(mode==="stdin"?[]:[target]),"--config",join(here,"gitleaks.toml"),
  "--redact=100","--ignore-gitleaks-allow","--gitleaks-ignore-path","/dev/null",
  "--no-banner","--no-color","--log-level","error","--report-format","template",
  "--report-template",join(here,"metadata.tmpl"),"--report-path",output,
  ...(history?["--log-opts=--all --full-history"]:[]),...(follow?["--follow-symlinks"]:[])];
 const result=spawnSync(bin,args,{cwd:root,env,input,encoding:"utf8",maxBuffer:64*1024*1024,timeout:180000});
 if(![0,1].includes(result.status))throw Object.assign(
  Error("Scanner failed; output withheld to prevent diagnostic credential disclosure"),
  {code:result.error?.code??`SCANNER_EXIT_${result.status}_${result.signal}`});
 const rows=JSON.parse(readFileSync(output,"utf8"));
 return{rows,exit:result.status,command:["gitleaks",...args.map(a=>a.startsWith(work)?"[private metadata report]":a)]};
}
export function reviewFindings(bin,findings,work,entries=[],base=root){
 const cache=new Map(),residuals=new Map();
 const classified=[],pending=[];
 for(const f of findings){
  const id=`${f.commit}:${f.file}`;
  if(!cache.has(id)){
   const text=f.commit?git(["show",`${f.commit}:${f.file}`],base):readFileSync(resolve(base,f.file),"utf8");
   cache.set(id,text.split("\n"));
   if(cache.size>8)cache.delete(cache.keys().next().value);
  }
  const line=cache.get(id)[f.line-1];
  if(line===undefined)throw Error("Finding location unavailable; refusing to pass");
  const approved=entries.find(e=>e.file===f.file&&e.rule===f.rule&&e.lineSha256===digest(line)&&e.reason);
  if(approved){classified.push({...f,classification:"FALSE_POSITIVE",reason:approved.reason});continue;}
  if(f.rule!=="generic-api-key"){pending.push({...f,classification:"UNREVIEWED"});continue;}
  // The generic rule can span multiple source lines. StartLine alone can point
  // at "key" prose while the actual candidate digest is on the next line.
  // Preserve range metadata; do not guess a match from unrelated neighboring
  // lines or discard an actual adjacent token while normalizing known hashes.
  const end=f.endLine??f.line;
  if(!Number.isSafeInteger(end)||end<f.line||end-f.line>128){
   pending.push({...f,classification:"UNREVIEWED_RANGE"});continue;
  }
  const span=cache.get(id).slice(f.line-1,end).join("\n");
  const normalized=normalizeIntegrityMetadata(span);
  if(normalized===span){pending.push({...f,classification:"UNREVIEWED"});continue;}
  // Never treat long/minified source or stdin chunk offsets as proof of safety.
  // One bounded residual line per native call, no coordinate translation.
  if(normalized.length>8192){pending.push({...f,classification:"UNREVIEWED"});continue;}
  const k=digest(normalized);
  if(!residuals.has(k))residuals.set(k,scan(bin,"stdin",null,work,{input:normalized+"\n"}).rows.length>0);
  if(residuals.get(k))pending.push({...f,classification:"UNREVIEWED"});
  else classified.push({...f,classification:"FALSE_POSITIVE",reason:"filename-keyed SHA-256 / named integrity metadata; bounded complete matched-line range rescanned"});
 }
 return{classified,pending};
}
async function scanWorkspace(bin,target,work){
 const files=[],binary=[],symlinks=[];
 const excluded=(file,name)=>name==="node_modules"||name===".git"||
  /^\.local\/(?:skills|secondary_skills|share\/pnpm)(?:\/|$)/.test(file)||
  /^\.cache\/(?:uv|pip|ms-playwright|replit\/env)(?:\/|$)/.test(file);
 function walk(dir){
  for(const item of readdirSync(dir,{withFileTypes:true})){
   const path=join(dir,item.name),file=relative(target,path);
   if(excluded(file,item.name))continue;
   if(item.isDirectory())walk(path);
   else if(item.isSymbolicLink())symlinks.push(file);
   else if(item.isFile())files.push({path,file});
  }
 }
 walk(target);
 // A reference-only forest prevents traversing third-party stores. No source
 // bytes or credential values are copied to the private temporary directory.
 const forest=join(work,"source-references");mkdirSync(forest);
 for(const {path,file} of files){
  const fd=openSync(path,"r"),probe=Buffer.alloc(8192);
  let size;try{size=readSync(fd,probe,0,probe.length,0);}finally{closeSync(fd);}
  if(probe.subarray(0,size).includes(0)){binary.push(file);continue;}
  const link=join(forest,file);mkdirSync(resolve(link,".."),{recursive:true});
  symlinkSync(path,link);
 }
 const raw=scan(bin,"dir",forest,work,{follow:true});
 const rows=raw.rows.map(r=>{
  const file=r.file.startsWith(target+"/")?relative(target,r.file):
   r.file.startsWith(forest+"/")?relative(forest,r.file):r.file;
  return{...r,file,fingerprint:`${file}:${r.rule}:${r.line}`};
 });
 return{...raw,rows,inventory:{textFiles:files.length-binary.length,binaryFiles:binary,symlinks,
  exclusions:"Git internals; installed dependencies/tool code; platform-managed environment cache"},
  symlinkFindings:symlinks.filter(file=>forbiddenCredentialPath(file)||file.startsWith("artifacts/rahal/"))
   .map(file=>({file,classification:"FIRST_PARTY_SYMLINK_REQUIRES_REVIEW"}))};
}
function clientInventory(){
 const findings=[],files=[],names=new Set();
 const base=join(root,"artifacts/rahal");
 function walk(dir){
  for(const item of readdirSync(dir,{withFileTypes:true})){
   if(["node_modules","android","ios",".expo","static-build",".web-export","reports","dist"].includes(item.name))continue;
   const path=join(dir,item.name);
   if(item.isDirectory())walk(path);
   else if(item.isFile()&&/\.(?:tsx?|[mc]?js)$/.test(path)){
    const file=relative(root,path),text=readFileSync(path,"utf8");
    files.push(file);
    for(const match of text.matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g))names.add(match[1]);
    for(const variable of clientEnvironmentIssues(file,text))findings.push({file,variable,classification:"FORBIDDEN_CLIENT_ENVIRONMENT"});
   }
  }
 }
 walk(base);
 return{filesScanned:files.length,names:[...names].sort(),findings};
}
function trackedCredentials(){
 return git(["ls-files","-z"]).split("\0").filter(Boolean).filter(forbiddenCredentialPath)
  .map(file=>({file,classification:"FORBIDDEN_TRACKED_CREDENTIAL_FILE"}));
}
function historicalCredentials(){
 return [...new Set(git(["log","--all","--format=","--name-only"]).split("\n").filter(Boolean))]
  .filter(forbiddenCredentialPath).map(file=>({file,classification:"HISTORIC_CREDENTIAL_FILENAME_REQUIRES_REVIEW"}));
}
export async function main(args=process.argv.slice(2)){
 const history=args.includes("--history"),artifact=args.indexOf("--artifact");
 const target=artifact>=0?resolve(args[artifact+1]):root;
 if(artifact>=0&&!args[artifact+1])throw Error("Artifact path required");
 const work=mkdtempSync(join(tmpdir(),"rahal-secret-scan-"));
 try{
  const bin=await ensureScanner();
  const raw=history?scan(bin,"git",target,work,{history:true}):await scanWorkspace(bin,target,work);
  const entries=JSON.parse(readFileSync(join(here,"reviewed-findings.json"),"utf8")).entries;
  const reviewed=reviewFindings(bin,raw.rows,work,entries,artifact>=0?target:root);
  const paths=history?historicalCredentials():artifact>=0?[]:args.includes("--build-tree")?archiveCredentials():trackedCredentials();
  const client=artifact>=0||history?{filesScanned:0,names:[],findings:[]}:clientInventory();
  const blocked=[...reviewed.pending,...paths,...client.findings,...(raw.symlinkFindings??[])];
  const result={scanner:`gitleaks ${VERSION}`,mode:history?"history":artifact>=0?"artifact":"repository",
   coverage:"full working tree (including ignored first-party build outputs) or all reachable Git history; no max-size limit",
   command:raw.command,workspaceInventory:raw.inventory,rawFindings:raw.rows.length,falsePositives:reviewed.classified.length,
   findings:blocked,clientInventory:client,exitCode:blocked.length?1:0,
   tempDirectory:work,cleanup:"removed in finally"};
  const report=args.indexOf("--report");
  if(report>=0)writeFileSync(resolve(args[report+1]),JSON.stringify(result,null,2)+"\n",{mode:0o600});
  console.log(JSON.stringify({scanner:result.scanner,mode:result.mode,rawFindings:raw.rows.length,
   reviewedFalsePositives:reviewed.classified.length,blocked:blocked.length,
   findings:blocked.slice(0,30),exitCode:result.exitCode}));
  return result.exitCode;
 }finally{rmSync(work,{recursive:true,force:true});}
}
function archiveCredentials(){
 const findings=[];
 function walk(dir){
  for(const item of readdirSync(dir,{withFileTypes:true})){
   if([".git","node_modules",".cache",".local",".agents"].includes(item.name))continue;
   const path=join(dir,item.name);
   if(item.isDirectory())walk(path);
   else if(item.isFile()&&forbiddenCredentialPath(relative(root,path)))
    findings.push({file:relative(root,path),classification:"FORBIDDEN_BUILD_ARCHIVE_CREDENTIAL_FILE"});
  }
 }
 walk(root);return findings;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 main().then(code=>{process.exitCode=code;}).catch(error=>{
  console.error(JSON.stringify({error:"Secret preflight could not complete; diagnostic values withheld. Build blocked.",
   type:error.name,code:error.code??null,internalReason:/^(?:Scanner failed|Finding location unavailable)/.test(error.message)?error.message:undefined}));
  process.exitCode=2;
 });
}

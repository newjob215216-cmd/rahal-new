/* Build-time, fail-closed inventory. This is deliberately not an automatic
 * reviewer. Fixed reviewed site IDs, classifications and file hashes live in
 * allocation-review-a402.mjs. Library/implicit/kernel layouts remain OPEN.
 * No package installation or application execution. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {sourceIdentity} from './source-identity.mjs';
import {reviewedSites402} from './allocation-review-a402.mjs';
import {allocationReachability} from './allocation-reachability.mjs';
const require=createRequire(import.meta.url),ts=require('typescript');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const prefix='artifacts/rahal/lib/rawEvidence/';
const cClasses={
  malloc:'C_HEAP',calloc:'C_HEAP',realloc:'C_HEAP',alloca:'C_STACK_DYNAMIC',
  mmap:'KERNEL_VMA',mremap:'KERNEL_VMA',brk:'KERNEL_VMA',sbrk:'KERNEL_VMA',
  fork:'ACTOR_FORK',vfork:'ACTOR_FORK',clone:'ACTOR_CLONE',pthread_create:'ACTOR_THREAD',
  open:'KERNEL_FD',openat:'KERNEL_FD',memfd_create:'KERNEL_FD',socket:'KERNEL_FD',
  socketpair:'KERNEL_FD',pipe:'KERNEL_FD',pipe2:'KERNEL_FD',dup:'KERNEL_FD',
  mkdir:'FILESYSTEM_METADATA',mkdirat:'FILESYSTEM_METADATA',
  fallocate:'FILESYSTEM_EXTENT',ftruncate:'FILESYSTEM_RESIZE',truncate:'FILESYSTEM_RESIZE',
  linkat:'FILESYSTEM_METADATA',renameat2:'FILESYSTEM_METADATA',
  syscall:'KERNEL_SYSCALL_REQUIRES_SEMANTIC_DISPOSITION',
  dup2:'KERNEL_FD',dup3:'KERNEL_FD',fcntl:'KERNEL_FD_OR_CONTROL',fdopendir:'LIBC_DIRECTORY',
  fopen:'LIBC_STREAM',fdopen:'LIBC_STREAM',napi_create_buffer_copy:'NAPI_BUFFER_AND_COPY',
  napi_create_object:'NAPI_OBJECT',napi_create_array_with_length:'NAPI_ARRAY',
  napi_create_string_utf8:'NAPI_STRING',napi_create_external_arraybuffer:'NAPI_EXTERNAL',
  sqlite3_malloc:'SQLITE_HEAP',sqlite3_malloc64:'SQLITE_HEAP',
  sqlite3_realloc:'SQLITE_HEAP',sqlite3_realloc64:'SQLITE_HEAP',
  sqlite3_prepare:'SQLITE_STATEMENT',sqlite3_prepare_v2:'SQLITE_STATEMENT',
  sqlite3_prepare_v3:'SQLITE_STATEMENT',sqlite3_open:'SQLITE_CONNECTION',
  sqlite3_open_v2:'SQLITE_CONNECTION',sqlite3_backup_init:'SQLITE_BACKUP',
  sqlite3_result_blob:'SQLITE_RESULT_OR_COPY',sqlite3_result_blob64:'SQLITE_RESULT_OR_COPY',
  sqlite3_result_text:'SQLITE_RESULT_OR_COPY',sqlite3_result_text64:'SQLITE_RESULT_OR_COPY',
  sqlite3_column_text:'SQLITE_VALUE_OR_CONVERSION',sqlite3_column_blob:'SQLITE_VALUE_OR_CONVERSION',
  sqlite3_column_bytes:'SQLITE_VALUE_OR_CONVERSION',sqlite3_mprintf:'SQLITE_HEAP',
  sqlite3_create_function:'SQLITE_FUNCTION',sqlite3_create_function_v2:'SQLITE_FUNCTION',
  dlopen:'NATIVE_LOADER',dlmopen:'NATIVE_LOADER',opendir:'LIBC_DIRECTORY',
};
function cTokens(source){
  const rows=[];const re=/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_]\w*|[^\s]/g;
  for(const m of source.matchAll(re)){
    if(m[0].startsWith('/*')||m[0].startsWith('//'))continue;
    rows.push({text:m[0],at:m.index});
  }return rows;
}
function cSites(source){
  const tokens=cTokens(source),rows=[];let depth=0,fn='<translation-unit>';
  for(let i=0;i<tokens.length;i++){
    const t=tokens[i];
    if(t.text==='{')depth++;
    if(t.text==='}'){depth--;if(depth===0)fn='<translation-unit>';}
    if(tokens[i+1]?.text!=='('||!/^[A-Za-z_]\w*$/.test(t.text))continue;
    let end=i+1,level=0;
    for(;end<tokens.length;end++){
      if(tokens[end].text==='(')level++;
      if(tokens[end].text===')'&&!--level)break;
    }
    if(depth===0&&tokens[end+1]?.text==='{'){fn=t.text;continue;}
    const allocator=cClasses[t.text]??(t.text==='syscall'?'RAW_SYSCALL_UNCLASSIFIED':
      /^napi_create_/.test(t.text)?'NAPI_CREATOR_UNCLASSIFIED':undefined);
    if(allocator)rows.push({at:t.at,function:fn,creator:t.text,allocator,
      lexicalContext:depth===0?'C_DECLARATION_OR_NONEXECUTABLE_REQUIRES_DISPOSITION':'C_FUNCTION_BODY',
      semanticProducer:fn});
  }return rows;
}
export function jsSites(source,file){
  const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true),rows=[];
  function walk(node,fn='<module>',owner){
    if(ts.isClassDeclaration(node)||ts.isClassExpression(node))owner=node.name?.getText(ast)??'<anonymous-class>';
    if(ts.isFunctionLike(node)){
      // Anonymous callback effects still belong to their nearest named lexical
      // producer. Position-based anonymous names silently orphaned the reviewed
      // CatalogArena site after its cleanup wrapper was introduced. Distinct
      // calls remain distinct by creator ordinal and exact whole-file hash.
      fn=node.name?.getText(ast)??(ts.isVariableDeclaration(node.parent)?node.parent.name.getText(ast):fn);
    }
    let allocator,creator;
    if(ts.isNewExpression(node)){creator=node.expression.getText(ast);allocator='JS_NEW';}
    if(ts.isCallExpression(node)){
      const s=node.expression.getText(ast);
      if(/^(Buffer|ArrayBuffer|SharedArrayBuffer)\.(alloc|allocUnsafe|allocUnsafeSlow|from|concat)$/.test(s)){
        creator=s;allocator='V8_EXTERNAL_BUFFER';
      }else if(/(^|\.)(JSON\.(parse|stringify)|openSync|mkdtempSync|mkdirSync|linkSync|createHash|createReadStream|createWriteStream|fork|spawn|spawnSync|execFile|dlopen|createPrivateKey|serialize|deserialize)$/.test(s)){
        creator=s;allocator='JS_OR_NATIVE_CREATOR';
      }
    }
    if(allocator)rows.push({at:node.getStart(ast),function:fn,creator,allocator,
      lexicalContext:owner?'JS_CLASS_MEMBER_OR_INITIALIZER':'JS_MODULE_OR_FUNCTION',
      semanticProducer:owner?owner+'.'+(fn==='<module>'?'<instance-initializer>':fn):fn});
    ts.forEachChild(node,n=>walk(n,fn,owner));
  }walk(ast);return rows;
}
export function inventory402(){
  const identity=sourceIdentity(),policyPath=prefix+'persistence/sourcePolicyA40.node.h';
  const reachability=allocationReachability(identity.files,file=>fs.readFileSync(file,'utf8'));
  const policy=fs.readFileSync(policyPath,'utf8'),terms=[];
  for(const m of policy.matchAll(/^\s*TERM40\("([^"]+)","([^"]+)","([^"]+)"/gm))
    terms.push({id:m[1],source:m[2],function:m[3]});
  const review=new Map(),duplicates=[];
  for(const row of reviewedSites402){
    if(review.has(row.site))duplicates.push(row.site);else review.set(row.site,row);
  }
  const sites=[],bindings=[],errors=[],seen=new Set();
  for(const [file,sha256] of Object.entries(identity.files)){
    if(!file.startsWith(prefix)||/(\.test\.|Fixture|fixture|fixtures\/)/.test(file)||
      !/\.(ts|mjs|c|h)$/.test(file))continue;
    const source=fs.readFileSync(file,'utf8'),base=path.basename(file),ordinal=new Map();
    const local=/\.(c|h)$/.test(file)?cSites(source):jsSites(source,file);
    for(const row of local){
      const key=`${file}:${row.function}:${row.creator}`,n=(ordinal.get(key)??0)+1;
      ordinal.set(key,n);const site=`${key}:${n}`,approval=review.get(site);
      const candidates=terms.filter(t=>t.source===base&&(t.function===row.function||
        terms.filter(u=>u.source===base).length===1));
      const candidate=candidates.length===1?candidates[0].id:null;
      const approved=!!approval&&approval.sha256===sha256&&approval.allocator===row.allocator&&
        terms.some(t=>t.id===approval.term)&&approval.term===candidate;
      seen.add(site);
      sites.push({...row,site,file,sha256,candidateTerm:candidate,term:approved?approval.term:null,
        reachability:{classification:reachability.byFile[file].classification,
          roles:reachability.byFile[file].roles,witnessFile:file,
          semanticCostComplete:false,actualApplicationAdmission:false},
        reviewed:approved,reason:approved?'FIXED_ALLOWLIST_MATCH':!approval?'UNREVIEWED_SITE':
          approval.sha256!==sha256?'CHANGED_SOURCE_HASH':'CLASSIFICATION_MISMATCH',
        line:source.slice(0,row.at).split('\n').length});
    }
  }
  for(const t of terms){
    const matches=Object.entries(identity.files).filter(([f])=>f.startsWith(prefix)&&path.basename(f)===t.source);
    if(matches.length!==1){errors.push(`SOURCE_AMBIGUOUS_OR_MISSING:${t.id}`);continue;}
    bindings.push({...t,path:matches[0][0],sha256:matches[0][1]});
  }
  const missing=[...review.keys()].filter(k=>!seen.has(k));
  const localReviewed=sites.length>0&&!duplicates.length&&!missing.length&&
    sites.every(s=>s.reviewed)&&!errors.length;
  const limitations=['Implicit JS object/string/array/backing allocations are not exhaustively captured',
    'Indirect native allocators and Node/V8/libc/SQLite internal allocation graphs are not closed',
    'Kernel objects, page tables, stacks and process bootstrap baseline are not fully bounded',
    'Every-site preallocation interception and actor overlap are not proven'];
  return {version:1,sourceSHA256:identity.sha256,files:identity.files,sites,bindings,reachability,
    duplicates,missing,errors,localReviewed,limitations,inventoryComplete:false,
    wholeEngineMaximum:null,admission:'REFUSED'};
}
export function bindingHeader402(report){
  const rows=report.bindings.map(b=>`{${JSON.stringify(b.id)},${JSON.stringify(b.path)},${JSON.stringify(b.sha256)}}`);
  const sourceRoot=fs.realpathSync('artifacts/rahal/lib/rawEvidence');
  const rootStat=fs.statSync(sourceRoot,{bigint:true});
  return `/* Generated from exact source; NOT a finite resource policy. */\n`+
    `#define R402_BUILD_SOURCE_SHA ${JSON.stringify(report.sourceSHA256)}\n`+
    `#define R402_LOCAL_INVENTORY_REVIEWED ${report.localReviewed?1:0}\n`+
    `static const struct {const char *id,*path,*sha;} r402_source_bindings[]={\n${rows.join(',\n')}\n};\n`+
    `#define R403_SOURCE_CATALOG_BUILT 1\n`+
    `#define R403_SOURCE_ROOT_DEV UINT64_C(${rootStat.dev})\n`+
    `#define R403_SOURCE_ROOT_INO UINT64_C(${rootStat.ino})\n`+
    `#define R403_SOURCE_ROOT_PATH ${JSON.stringify(sourceRoot)}\n`+
    `static const struct {const char *path,*sha;} r403_all_sources[]={\n`+
    Object.entries(report.files).map(([p,s])=>`{${JSON.stringify(p)},${JSON.stringify(s)}}`).join(',\n')+
    `\n};\n`;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const out=process.argv[2];
  if(!out||!out.startsWith('generated-artifacts/p212-a402/'))throw Error('A402_ISOLATED_OUTPUT_REQUIRED');
  fs.mkdirSync(out,{recursive:true});const report=inventory402();
  fs.writeFileSync(path.join(out,'inventory.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  fs.writeFileSync(path.join(out,'source-bindings.h'),bindingHeader402(report),{flag:'wx'});
  const digest=hash(JSON.stringify(report.sites));
  console.log(JSON.stringify({sourceSHA256:report.sourceSHA256,sites:report.sites.length,
    reviewed:report.sites.filter(s=>s.reviewed).length,bindings:report.bindings.length,
    siteDigest:digest,inventoryComplete:report.inventoryComplete}));
}

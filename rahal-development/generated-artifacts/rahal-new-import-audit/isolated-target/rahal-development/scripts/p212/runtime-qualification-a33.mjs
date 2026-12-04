// Isolated compatibility receipt, not an Owner or materialization launcher.
import {readFileSync,realpathSync,lstatSync,statSync,existsSync,readlinkSync,openSync,fstatSync,closeSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {join,isAbsolute} from 'node:path';
const NODE='0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b';
const SUPPORT='39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621';
const SOURCE='2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3';
const [support,addon]=process.argv.slice(2),root=process.env.RAHAL_P212_TEST_ROOT;
const receipt={scope:'ISOLATED_RUNTIME_SQLITE_EXPORTS_AND_NAPI_LOAD_ONLY',status:'REFUSED',
  runtime:{version:process.version,execPath:process.execPath,arch:process.arch,platform:process.platform,napi:process.versions.napi},
  checks:[],errors:[],U1:'CLOSED',U2:'OPEN',U3:'NOT_ACTIVATED',U4:'NOT_ACTIVATED',
  applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',accounting:{complete:false}};
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const check=(condition,label)=>{if(!condition)throw Error(label);receipt.checks.push(label);};
const snapshot=()=>({node:{path:realpathSync('/proc/self/exe'),sha256:hash('/proc/self/exe')},
  support:{path:realpathSync(support),sha256:hash(support)}});
function loadedSupport(stage){
  const resolved=realpathSync(support),st=statSync(resolved,{bigint:true});
  const major=((st.dev>>8n)&0xfffn)|((st.dev>>32n)&~0xfffn),minor=(st.dev&0xffn)|((st.dev>>12n)&~0xffn);
  const rows=readFileSync('/proc/self/maps','utf8').split('\n').flatMap(line=>{
    const m=line.match(/^([0-9a-f]+)-([0-9a-f]+)\s+(\S+)\s+([0-9a-f]+)\s+([0-9a-f]+):([0-9a-f]+)\s+(\d+)\s+(.+)$/);
    if(!m||!m[8].includes('libatomic.so'))return [];
    return [{start:m[1],end:m[2],permissions:m[3],offset:m[4],device:m[5]+':'+m[6],
      inode:m[7],loadedPath:m[8],resolvedPath:realpathSync(m[8]),
      sameDevice:BigInt('0x'+m[5])===major&&BigInt('0x'+m[6])===minor,sameInode:BigInt(m[7])===st.ino}];
  });
  const evidence={path:resolved,fileDevice:st.dev.toString(),fileInode:st.ino.toString(),
    fileSHA256:hash(resolved),mappings:rows,backingFile:null};
  // Retain the raw evidence even on refusal. A pathname/hash alone is not
  // substituted for a map backing identity when /proc and file IDs differ.
  receipt['loadedSupportEvidence'+stage]=evidence;
  const pathMatches=rows.length>0&&rows.every(r=>r.resolvedPath===resolved);
  let directlyBound=false;
  if(pathMatches&&stage==='Before'){
    const mapFile='/proc/self/map_files/'+rows[0].start+'-'+rows[0].end;
    let fd;
    try{
      const link=readlinkSync(mapFile);fd=openSync(mapFile,'r');
      const physical=fstatSync(fd,{bigint:true}),digest=hash(fd);
      evidence.backingFile={mapFile,link,device:physical.dev.toString(),inode:physical.ino.toString(),sha256:digest,
        sameCanonicalObject:physical.dev===st.dev&&physical.ino===st.ino&&digest===SUPPORT};
      directlyBound=evidence.backingFile.sameCanonicalObject;
    }catch(error){evidence.backingFile={mapFile,errorCode:error.code,message:error.message};}
    finally{if(fd!==undefined)closeSync(fd);}
  }
  const idsMatch=rows.length>0&&rows.every(r=>r.sameDevice&&r.sameInode);
  if(pathMatches&&(idsMatch||directlyBound)){
    receipt.checks.push('ACTUAL_LOADED_CANONICAL_SUPPORT_IDENTITY_'+stage);
  }else{
    receipt.errors.push({stage:'LOADED_SUPPORT_'+stage,
      message:'LOADED_SUPPORT_BACKING_IDENTITY_UNPROVED',
      detail:'Loaded pathname and approved file hash recorded separately; map/file identity mismatch is not waived'});
  }
  return rows;
}
try{
  check(!('DATABASE_URL'in process.env)&&!('MIGRATION_DATABASE_URL'in process.env),'NO_DATABASE_CREDENTIAL_ENVIRONMENT');
  check(root&&isAbsolute(root)&&root.startsWith('/tmp/rahal-p212-')&&realpathSync(root)===root&&
    lstatSync(root).isDirectory()&&!lstatSync(root).isSymbolicLink(),'PRIVATE_FIXTURE_ROOT');
  receipt.before=snapshot();
  check(receipt.before.node.sha256===NODE&&receipt.before.support.sha256===SUPPORT,'APPROVED_EXECUTABLE_AND_SUPPORT_HASHES');
  check(process.version==='v26.13.0'&&process.arch==='x64'&&process.platform==='linux','APPROVED_NODE_VERSION_ARCH_PLATFORM');
  receipt.loadedSupportBefore=loadedSupport('Before');
  let db,statement;
  try{
    const sqlite=await import('node:sqlite');
    receipt.sqliteExports=Object.fromEntries(Object.getOwnPropertyNames(sqlite).map(k=>[k,typeof sqlite[k]]));
    check(typeof sqlite.Database==='function'&&typeof sqlite.Statement==='function','DATABASE_AND_STATEMENT_EXPORTS');
    const path=join(root,'runtime-identity.sqlite');
    check(!existsSync(path)&&realpathSync(root)===root,'FIXTURE_PATH_AUTHORIZED_BEFORE_OPEN');
    receipt.sqliteFixture={path,parent:root,targetProvenBeforeOpen:true,retained:true};
    db=new sqlite.Database(path);
    statement=db.prepare('SELECT sqlite_version() AS version, sqlite_source_id() AS sourceID');
    check(db instanceof sqlite.Database&&statement instanceof sqlite.Statement,'DATABASE_AND_STATEMENT_INSTANCE_IDENTITIES');
    receipt.sqlite=statement.get();
    check(receipt.sqlite.version==='3.54.0'&&receipt.sqlite.sourceID===SOURCE,'EXACT_SQLITE_VERSION_AND_SOURCE_ID');
  }catch(error){receipt.errors.push({stage:'SQLITE',message:error.message});}
  finally{
    try{if(statement){statement.close();receipt.statementClosed=true;}}catch(error){receipt.errors.push({stage:'STATEMENT_CLOSE',message:error.message});}
    try{if(db){db.close();receipt.databaseClosed=true;}}catch(error){receipt.errors.push({stage:'DATABASE_CLOSE',message:error.message});}
  }
  try{
    const native=createRequire(import.meta.url)(realpathSync(addon));
    const names=Object.getOwnPropertyNames(native);
    check(['install','probe','seal','reserve','sealed','prepareOomFixture','touchOomFixture'].every(k=>typeof native[k]==='function'),'NAPI_ADDON_LOAD_AND_EXPORTS');
    receipt.napi={path:realpathSync(addon),sha256:hash(addon),exports:names,loaded:true,
      nativeMaterializationAttempted:false,functionsInvoked:false};
  }catch(error){receipt.errors.push({stage:'NAPI',message:error.message});}
  receipt.loadedSupportAfter=loadedSupport('After');
  receipt.after=snapshot();
  check(receipt.after.node.sha256===NODE&&receipt.after.support.sha256===SUPPORT,'POST_QUALIFICATION_HASHES_UNCHANGED');
  if(!receipt.errors.length)receipt.status='VERIFIED_RUNTIME_COMPATIBILITY_ONLY';
}catch(error){receipt.errors.push({stage:'QUALIFICATION',message:error.message});}
console.log(JSON.stringify(receipt,null,2));
process.exitCode=receipt.status==='VERIFIED_RUNTIME_COMPATIBILITY_ONLY'?0:1;

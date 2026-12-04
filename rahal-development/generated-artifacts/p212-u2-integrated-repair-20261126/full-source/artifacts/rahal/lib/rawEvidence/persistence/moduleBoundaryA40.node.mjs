/* Public synchronous Node v26 API. Source-byte binding component, not a claim
 * of adversarial loader-hook tamper resistance or all-worker admission.
 * The caller must be the trusted preload; no automatic application activation. */
import {registerHooks,builtinModules} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {isAbsolute,relative,resolve} from 'node:path';
import {isMainThread,threadId} from 'node:worker_threads';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const formats=new Set(['module','module-typescript','commonjs','commonjs-typescript','json']);
const dangerous=new Set(['module','vm','worker_threads','child_process','inspector','inspector/promises']);
export function installModuleBoundary40({root,rootFd,entries,builtins,native,emit,preloadURL}){
  if(process.version!=='v26.13.0'||typeof registerHooks!=='function'||
    !isAbsolute(root)||!Number.isInteger(rootFd)||rootFd<0||
    typeof native?.readTrustedSource403!=='function'||typeof native?.bindTrustedSourceRoot403!=='function'||
    typeof native?.trustedSourceInfo403!=='function'||
    typeof emit!=='function'||
    !Array.isArray(entries)||entries.length>256||!Array.isArray(builtins)||
    !preloadURL||!process.execArgv.some(a=>a===preloadURL||a===fileURLToPath(preloadURL)))
    throw Error('A40_LOADER_BOOTSTRAP_UNBOUND');
  const rootPin=native.bindTrustedSourceRoot403(rootFd);
  if(!rootPin?.capability||rootPin.canonicalRoot!==resolve(root)||rootPin.sourceAuthority!=='NATIVE_BUILD_SOURCE_CATALOG')
    throw Error('A402_LOADER_ROOT_PATH_FD_MISMATCH');
  const sources=new Map(),allowed=new Set();
  for(const name of builtins){
    const plain=name.replace(/^node:/,'');
    if(!builtinModules.includes(plain)||dangerous.has(plain))throw Error('A40_BUILTIN_ROUTE_REFUSED');
    allowed.add('node:'+plain);
  }
  for(const row of entries){
    if(!row||typeof row.relative!=='string'||!formats.has(row.format)||
      !/^[a-f0-9]{64}$/.test(row.sha256))throw Error('A40_MANIFEST_SHAPE');
    const path=resolve(root,row.relative),rel=relative(root,path);
    if(!rel||rel.startsWith('../')||isAbsolute(rel)||rel!==row.relative||
      row.relative.split('/').some(p=>p==='.'||p==='..'||!p))throw Error('A40_MANIFEST_PATH');
    const url=pathToFileURL(path).href;
    if(sources.has(url))throw Error('A40_MANIFEST_DUPLICATE');
    /* Caller entries select a subset; they cannot choose the file's digest
     * or interpretation. The genuine native bridge derives both from the
     * exact build. This does NOT establish that the preload itself is trusted
     * or that the selected subset is a complete approved execution graph. */
    const identity=native.trustedSourceInfo403(rootPin.capability,row.relative);
    if(identity.sha256!==row.sha256||identity.format!==row.format)
      throw Error('A403_MANIFEST_DIFFERS_FROM_NATIVE_SOURCE');
    sources.set(url,Object.freeze({relative:row.relative,sha256:identity.sha256,format:identity.format}));
  }
  let count=0,failed=false;
  const record=row=>{
    if(failed||++count>4096){failed=true;throw Error('A40_LOADER_EVENT_BOUND');}
    emit(Object.freeze({version:1,threadId,...row}));
  };
  /* The hook handle is deliberately not returned. Public Node currently also
   * exposes registerHooks through process.getBuiltinModule('module'); denying
   * node:module imports alone CANNOT prove that route unreachable. Keep this
   * explicit gap in runtime closure until the full trusted-source policy is
   * reviewed. No monkey-patching process or private V8 access is used. */
  registerHooks({
    resolve(specifier,context,next){
      if(failed)throw Error('A40_LOADER_QUARANTINED');
      const result=next(specifier,context);
      if(result.url.startsWith('node:')){
        if(!allowed.has(result.url))throw Error('A40_BUILTIN_UNMANIFESTED');
      }else if(!sources.has(result.url))throw Error('A40_SOURCE_UNMANIFESTED');
      record({event:'a40-module-resolve',url:result.url,parent:context.parentURL??null});
      return result;
    },
    load(url,context,next){
      if(failed)throw Error('A40_LOADER_QUARANTINED');
      if(url.startsWith('node:')){
        if(!allowed.has(url))throw Error('A40_BUILTIN_UNMANIFESTED');
        return next(url,context);
      }
      const row=sources.get(url);if(!row)throw Error('A40_SOURCE_UNMANIFESTED');
      const pinned=native.readTrustedSource403(rootPin.capability,row.relative);
      if(!Buffer.isBuffer(pinned.bytes)||pinned.bytes.length>1048576||sha(pinned.bytes)!==row.sha256||
        ['generation','dev','inode','mount','size'].some(k=>typeof pinned[k]!=='bigint')||
        pinned.size!==BigInt(pinned.bytes.length))throw Error('A40_PINNED_SOURCE_INVALID');
      record({event:'a40-module-load',url,format:row.format,sha256:row.sha256,
        generation:String(pinned.generation),dev:String(pinned.dev),inode:String(pinned.inode),
        mount:String(pinned.mount),size:String(pinned.size)});
      return {format:row.format,source:pinned.bytes,shortCircuit:true};
    }
  });
  record({event:'a40-loader-ready',preloadURL,mainThread:isMainThread,
    sourceByteBinding:true,manifestAuthority:'NATIVE_SOURCE_HASHES_WITH_CALLER_SELECTION',
    trustedPreloadAuthority:'UNBOUND',approvedExecutionGraph:'UNPROVED',tamperResistance:'UNPROVED',
    workerAdmission:'REFUSED_UNTIL_INDEPENDENT_PRELOAD_RECEIPT',runtimeClosureComplete:false});
}

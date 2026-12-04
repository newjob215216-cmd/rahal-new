/** Conservative source reachability, NOT execution or dead-code proof.
 * Roles come from explicit reviewed entrypoints; imports/includes are edges.
 * Unknown dynamic loading and unrooted files are never called unreachable. */
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),ts=require('typescript');
const P='artifacts/rahal/lib/rawEvidence/persistence/';
// Individually read callsites, not a rule that approves arbitrary imports.
// These exact expressions load the build tool only, not a .node runtime image.
// Package/runtime trust is still a separate unproved input.
const buildImport="import(pathToFileURL(resolve('node_modules/.pnpm/esbuild@0.27.3/node_modules/esbuild/lib/main.js')).href)";
const REVIEWED_DYNAMIC_BUILD_EDGES=Object.freeze({
 [P+'buildA28.node.mjs']:buildImport,
 [P+'buildA29.node.mjs']:buildImport,
 [P+'inspectionBuildA24.node.mjs']:buildImport,
 [P+'inspectionMappingA25.node.ts']:buildImport,
});
export const ALLOCATION_ROOTS=Object.freeze({
  OWNER_SOURCE:[P+'privateConnectionA29.node.ts',P+'productionInspectionSession.node.ts',P+'sqlite.node.ts'],
  GUARDIAN_NATIVE:[P+'inspectionGuardianA27.node.c'],
  BROKER_NATIVE:[P+'inspectionLeaseA27.node.c'],
  WORKER_NATIVE:[P+'catalogReaderA28.node.c'],
  NATIVE_HOST:[P+'connectionHostA29.node.c'],
  TRACER_NATIVE:[P+'runtimeTraceA28.node.c'],
  POST_TRACE_EVIDENCE:[P+'runtimeReceiptA29.node.ts'],
  QUALIFICATION_ENTRY:[P+'inspectionSupervisor.node.ts',P+'inspectionActualA27.node.ts',
    P+'inspectionFocused.node.ts',P+'storeOwnership.node.ts'],
  BUILD_TOOL:[P+'inspectionBuildA27.node.mjs',P+'typecheckA29.node.mjs',
    P+'workerTransformA28.node.mjs',P+'workerTransformA29.node.mjs'],
  DOMAIN_LIBRARY:[P+'repository.ts',P+'recovery.ts',P+'lifecycle.ts'],
});
export function allocationReachability(files,read){
  const names=new Set(Object.keys(files)),edges=[],unresolved=[];
  for(const file of names){
    if(!/\.(ts|mjs|c|h)$/.test(file))continue;
    const source=read(file);
    const edge=(specifier,offset,kind)=>{
      const resolved=path.posix.normalize(path.posix.join(path.posix.dirname(file),specifier));
      if(names.has(resolved))edges.push({from:file,to:resolved,offset,kind,sha256:files[file]});
      else if(specifier.startsWith('.'))unresolved.push({file,offset,kind,specifier,reason:'SOURCE_NOT_IN_BOUND_MANIFEST'});
    };
    if(/\.(c|h)$/.test(file)){
      for(const m of source.matchAll(/^\s*#\s*include\s*"([^"]+)"/gm))edge(m[1],m.index,'NATIVE_INCLUDE');
    }else{
      const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);
      const walk=n=>{
        if((ts.isImportDeclaration(n)||ts.isExportDeclaration(n))&&n.moduleSpecifier&&ts.isStringLiteral(n.moduleSpecifier))
          edge(n.moduleSpecifier.text,n.getStart(ast),(n.isTypeOnly||n.importClause?.isTypeOnly)?'TYPE_ONLY':'MODULE_IMPORT');
        if(ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword){
          if(n.arguments.length===1&&ts.isStringLiteral(n.arguments[0]))edge(n.arguments[0].text,n.getStart(ast),'LITERAL_DYNAMIC_IMPORT');
          else{
            const expression=n.getText(ast),review=REVIEWED_DYNAMIC_BUILD_EDGES[file];
            unresolved.push({file,offset:n.getStart(ast),kind:'DYNAMIC_IMPORT',reason:'NON_LITERAL_TARGET',
              sha256:files[file],expression,
              semanticReview:review===expression?{
                disposition:'REVIEWED_FIXED_BUILD_DEPENDENCY_NOT_RUNTIME_ADMISSION',
                producer:ts.isCallExpression(n)?'build tool import':'UNKNOWN',
                target:'node_modules/.pnpm/esbuild@0.27.3/node_modules/esbuild/lib/main.js',
                payloadMaximum:null,multiplicityMaximum:null,admissible:false,
                requiredEvidence:'Exact dependency bytes/tool process and generated source bindings; no native/runtime authority inferred',
              }:null});
          }
        }
        ts.forEachChild(n,walk);
      };walk(ast);
    }
  }
  const byFrom=new Map();
  for(const e of edges){if(e.kind==='TYPE_ONLY')continue;const v=byFrom.get(e.from)??[];v.push(e);byFrom.set(e.from,v);}
  const roles=new Map(),witnesses=new Map();
  for(const [role,roots]of Object.entries(ALLOCATION_ROOTS)){
    const queue=roots.filter(n=>names.has(n)).map(n=>[n,[]]),seen=new Set();
    while(queue.length){
      const [file,chain]=queue.shift();if(seen.has(file))continue;seen.add(file);
      const found=roles.get(file)??[];found.push(role);roles.set(file,found);
      const records=witnesses.get(file)??{};records[role]=chain;witnesses.set(file,records);
      for(const e of byFrom.get(file)??[])queue.push([e.to,[...chain,e]]);
    }
  }
  return {
    roots:ALLOCATION_ROOTS,edges,unresolved,
    byFile:Object.fromEntries([...names].map(file=>{
      const matched=roles.get(file)??[];
      return [file,{path:file,sha256:files[file],roles:matched,witnesses:witnesses.get(file)??{},
        classification:/\.test\.|Fixture|fixture/.test(file)?'TEST_OR_FIXTURE_SOURCE':
          matched.length?'SOURCE_REACHABLE_FROM_EXPLICIT_ROLE':'UNRESOLVED_REACHABILITY_NOT_PROVEN_DEAD',
        actualApplicationAdmission:false,executionObserved:false,semanticCostComplete:false,
        limitation:'Import/include reachability is conservative; function reachability, generated code, dlopen/exec and actual application wiring still require exact call evidence'}];
    })),
    complete:false,unreachableOrObsoleteProved:[],applicationAdmission:'CLOSED',
  };
}

/** Reads source text and runs pure accounting functions only. */
import fs from 'node:fs';
import ts from 'typescript';
import crypto from 'node:crypto';
import {resourceProof34} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
import {CATALOG_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.ts';
import {CATALOG_PAYLOAD_SOURCES34,PROCESS_PAYLOAD_SOURCES34,READINESS_PAYLOAD_SOURCES34,COMPARATOR_PAYLOAD_SOURCES34} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceCatalogProofA34.node.ts';
import {RUNTIME_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts';
const out='generated-artifacts/p212-u2-l1-runtime-20261129/',prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const load=obj=>Object.fromEntries(Object.keys(obj).map(n=>[n,fs.readFileSync(prefix+n,'utf8')]));
const catalog=load({...CATALOG_PAYLOAD_SOURCES34,...PROCESS_PAYLOAD_SOURCES34,...READINESS_PAYLOAD_SOURCES34,...COMPARATOR_PAYLOAD_SOURCES34});
const proof=resourceProof34(catalog,load(CATALOG_ALLOCATION_BINDINGS),load(RUNTIME_ALLOCATION_BINDINGS));
fs.writeFileSync(out+'source-bound-resource-ledger.json',JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
const file=prefix+'mappingEvidenceA33.node.ts',before=fs.readFileSync(out+'before-images/'+file,'utf8'),current=fs.readFileSync(file,'utf8');
const method=text=>{
 const ast=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true);
 return ast.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='MappingEvidence33')
  .members.find(n=>n.name?.getText(ast)==='observe').getText(ast);
};
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
if(method(before)!==method(current))throw Error('EXPECTED_UNCHANGED_MAPPING_OBSERVE');
const triage={
 classification:'CONFIRMED_PRE_EXISTING_MAINTAINED_FIXTURE_CONTRACT_MISMATCH',
 originalReceipt:'focused-current.stdout',observed:'25 of 26 original A30 cases failed with missing native lineage fields before intended scope assertions',
 baselineSHA256:hash(before),currentSHA256:hash(current),unchangedObserveSHA256:hash(method(before)),
 nativeSource:prefix+'runtimeTraceA28.node.c',nativeSHA256:hash(fs.readFileSync(prefix+'runtimeTraceA28.node.c')),
 exactNativeEmitter:'mmspace-lineage emits parentMM, parentTable and flags; shared MM requires CLONE_VM and shared descriptor table requires CLONE_FILES',
 originalFixture:'Child lineage omitted parentMM/parentTable/flags',
 correction:'Updated maintained synthetic rows to actual native event shapes; preserved scope assertions and added malformed/contradictory lineage refusal checks',
 productionMappingPredicateWeakened:false,patchedNativeTracer:false,realTracingExecuted:false,
 finalReceipt:'lineage-repair.stdout',finalCases:27,finalFailed:0,
};
fs.writeFileSync(out+'lineage-failure-triage.json',JSON.stringify(triage,null,2)+'\n',{flag:'wx'});
const paths=[...Object.keys(JSON.parse(fs.readFileSync(out+'before-source-manifest.json','utf8')).files)
 .filter(n=>n.startsWith('artifacts/rahal/lib/rawEvidence/persistence/')&&/\.(?:ts|mjs)$/.test(n)),
 'scripts/p212/source-check-a34.ts','scripts/p212/runtime-allocation-effects.test.mjs',
 'scripts/p212/runtime-semantic-inventory.mjs','scripts/p212/runtime-semantic-inventory.test.mjs',
 prefix+'runtimeAllocationProof.node.ts'];
const changed=new Set(['mappingEvidenceA33.node.ts','runtimeClosureA28.node.ts','resourceProofA34.node.ts',
 'runtimeReceiptA29.node.ts','runtimeClosureA30.node.test.ts','runtimeAllocationProof.node.ts'].map(n=>prefix+n));
for(const n of paths)if(n.startsWith('scripts/'))changed.add(n);
const parsed=[...changed].sort().map(n=>{
 const source=fs.readFileSync(n,'utf8'),r=ts.transpileModule(source,{
  fileName:n,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});
 return {path:n,sha256:hash(source),diagnostics:(r.diagnostics??[]).map(d=>({code:d.code,message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}))};
});
fs.writeFileSync(out+'changed-source-syntax.json',JSON.stringify({kind:'IN_MEMORY_PARSE_TRANSPILE_NO_EXECUTION_OR_EMIT_FILES',parsed},null,2)+'\n',{flag:'wx'});
if(parsed.some(r=>r.diagnostics.length))throw Error('CHANGED_SOURCE_SYNTAX_DIAGNOSTIC');
console.log(JSON.stringify({memoryTerms:proof.memory.terms.length,maximumEngineBytes:proof.maximumEngineBytes,
 runtimeSites:proof.runtimeSemanticAllocation.sites.length,catalogSites:proof.catalogSemanticAllocation.sites.length,
 syntaxFiles:parsed.length,syntaxDiagnostics:0,unchangedMappingObserve:triage.unchangedObserveSHA256}));

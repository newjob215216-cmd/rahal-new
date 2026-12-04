import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
const out='generated-artifacts/p212-u2-full-campaign-20261129/';
const P='artifacts/rahal/lib/rawEvidence/persistence/';
const old=path.resolve(P+'resourceCatalogProofA34.node.ts');
const text=fs.readFileSync(out+'before-images/'+P+'resourceCatalogProofA34.node.ts','utf8')
 .replace(/^(import [^\n]+ from )(['"])(\.\.?\/[^'"]+)\2/gm,
   (_,start,q,s)=>start+q+new URL(s,pathToFileURL(old)).href+q);
const js=ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const m=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const sources=Object.fromEntries(Object.keys({...m.CATALOG_PAYLOAD_SOURCES34,...m.PROCESS_PAYLOAD_SOURCES34,
 ...m.READINESS_PAYLOAD_SOURCES34,...m.COMPARATOR_PAYLOAD_SOURCES34})
 .map(n=>[n,fs.readFileSync(out+'before-images/'+P+n,'utf8')]));
let proof;
try{proof=m.catalogReaderPayloadProof34(sources);}
catch(error){console.error('BEFORE_MODEL_EVALUATION:',error.message);process.exit(1);}
const prior=JSON.parse(JSON.stringify(proof));
delete prior.processWorker.readinessEvidence;
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const digest=sha(JSON.stringify(prior));
if(digest!=='e52ade4d96b6b0d8a9ca40046b0dda58156809e1b0dd91840025da0e585efbda')
 throw Error('PREEDIT_PAYLOAD_NOT_REPRODUCED:'+digest);
const current=JSON.parse(fs.readFileSync(out+'model/source-bound-resource-ledger.json','utf8')).catalogReaderPayload;
delete current.processWorker.readinessEvidence;
const pins=[...current.bindings,...current.processWorker.bindings].filter(b=>b.file==='sourcePolicyA40.node.h');
if(pins.length!==2)throw Error('POLICY_PIN_CARDINALITY');
for(const pin of pins)pin.sha256=m.CATALOG_PAYLOAD_SOURCES34['sourcePolicyA40.node.h'];
current.nativePolicy.sourceHash=m.CATALOG_PAYLOAD_SOURCES34['sourcePolicyA40.node.h'];
if(JSON.stringify(prior)!==JSON.stringify(current))throw Error('UNEXPECTED_NONIDENTITY_PAYLOAD_CHANGE');
const result={beforeModelSHA256:digest,exactBeforeModuleEvaluated:true,
 beforeModuleSHA256:sha(fs.readFileSync(out+'before-images/'+P+'resourceCatalogProofA34.node.ts')),
 historicalUnmatchedTestPin:'d635d132c77b0cd28146e3757f947dbb146060aec0cb4983031ba3db93450c4a',
 classification:'Historical test pin already stale at the Owner-recorded live baseline; no source rollback',
 normalizedChanges:['bindings[sourcePolicy].sha256','processWorker.bindings[sourcePolicy].sha256','nativePolicy.sourceHash'],
 allOtherPreservedFieldsExact:true,readinessChangesSeparatelyTested:true};
fs.writeFileSync(out+'baseline-payload-comparison.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result));

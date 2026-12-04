/* Data generation only. Parse selected pure draft declarations; NEVER import
 * application modules, open SQLite, install SQL or evaluate U3 enforcement. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const root=process.cwd(),out=path.resolve(process.argv[2]);
if(path.dirname(out)!==path.join(root,'generated-artifacts/p212-a422'))throw Error('A422_OUTPUT');
const ts=createRequire(path.join(root,'package.json'))('typescript');
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const hash=s=>createHash('sha256').update(s).digest('hex');
const modelText=fs.readFileSync(prefix+'model.ts','utf8');
const model=ts.createSourceFile('model.ts',modelText,ts.ScriptTarget.Latest,true);
const declarations=new Map();
for(const statement of model.statements)if(ts.isVariableStatement(statement))
 for(const d of statement.declarationList.declarations)
  if(ts.isIdentifier(d.name)&&d.initializer)declarations.set(d.name.text,d.initializer);
const selected=new Map(),pending=new Set();
function need(name){
 if(selected.has(name)||pending.has(name))return;
 const init=declarations.get(name);if(!init)throw Error('MISSING_PURE_MODEL_DATA '+name);
 pending.add(name);
 function visit(n){if(ts.isIdentifier(n)&&declarations.has(n.text)&&n.text!==name)need(n.text);ts.forEachChild(n,visit);}
 visit(init);selected.set(name,init.getText(model));pending.delete(name);
}
for(const name of ['INVOCATION_FIELDS','JOURNAL_FIELDS','INVOCATION_BALANCES'])need(name);
const file=prefix+'guardCatalog.node.ts',text=fs.readFileSync(file,'utf8');
const parsed=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true);
const statements=[];
for(const s of parsed.statements){
 if(ts.isImportDeclaration(s))continue;
 if(ts.isVariableStatement(s)&&s.declarationList.declarations.some(d=>
   ts.isIdentifier(d.name)&&d.name.text==='RETAINED_NON_TRIGGER_COVERAGE'))break;
 statements.push(s.getText(parsed));
}
const code=[...selected].map(([n,v])=>`const ${n}=${v};`).join('\n')+'\n'+
 statements.join('\n').replace(/\bexport\s+/g,'')+
 '\nglobalThis.result=GUARD_DRAFTS;';
const javascript=ts.transpileModule(code,{compilerOptions:{
 target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
const context=vm.createContext({freezeData:value=>value,createHash},
 {codeGeneration:{strings:false,wasm:false}});
new vm.Script(javascript,{filename:'selected-pure-guard-data.js'}).runInContext(context,{timeout:2000});
const candidates=JSON.parse(JSON.stringify(context.result));
if(candidates.length!==21)throw Error('DRAFT_COUNT_CHANGED_REVIEW_REQUIRED');
for(const d of candidates){
 if(hash(d.sql)!==d.sha256)throw Error('DRAFT_SQL_HASH '+d.name);
 for(const field of ['name','table','timing','event','body','invariant','source'])
  if(typeof d[field]!=='string'||!d[field])throw Error('INCOMPLETE_DRAFT '+d.name+' '+field);
 d.operationallyApproved=false;d.installed=false;
 d.candidateStatus='EXACT_EXISTING_SOURCE_DRAFT_NOT_OPERATIONAL_APPROVAL';
 d.sourceBinding={path:file,sha256:hash(text)};
}
// Preserve the 28 historical proposals as HISTORY, not 28 new trigger grants.
// These exact names/formula are restated in the retained reconciliation source.
const historyFile=prefix+'operationalGuards.node.ts';
const historyText=fs.readFileSync(historyFile,'utf8');
const historyParsed=ts.createSourceFile(historyFile,historyText,ts.ScriptTarget.Latest,true);
let proposalRows;
for(const s of historyParsed.statements)if(ts.isVariableStatement(s))
 for(const d of s.declarationList.declarations)if(d.name.getText(historyParsed)==='proposalRows'){
  let v=d.initializer;while(ts.isAsExpression(v))v=v.expression;
  if(!ts.isArrayLiteralExpression(v))throw Error('HISTORICAL_NAMES_NOT_LITERAL');
  proposalRows=v.elements.map(e=>e.elements.map(x=>x.text));
 }
if(!proposalRows||proposalRows.length!==9)throw Error('HISTORICAL_TABLE_COUNT');
const historical=proposalRows.flatMap(([table,prefix])=>['INSERT','UPDATE','DELETE'].map(event=>({
 name:`${prefix}_${event.toLowerCase()}_guard`,table,event,
 classification:'HISTORICAL_PROPOSAL_NOT_AUTOMATIC_TRIGGER',
 sourceDisposition:table==='permits'&&event!=='DELETE'?'replace':'retain',
 sourceCoverage:(table==='invocation_evidence'&&event==='INSERT')||
   (table==='invocations'&&event==='UPDATE')?'OPERATION_SPECIFIC_CONDITIONAL':
   event==='DELETE'||(table==='invocation_evidence'&&event==='UPDATE')?
   'PERMANENT_DENIAL':'UNRESOLVED_SURFACE_DENIAL',
 disposition:table==='permits'&&event!=='DELETE'?'REPLACE_OBSOLETE_BODY':'RETAIN_HISTORICAL_IDENTITY_ONLY',
 operationalApproval:false,source:{path:historyFile,sha256:hash(historyText)},
})));
historical.push({name:'v2_invocation_evidence_apply_projection',table:'invocation_evidence',
 event:'INSERT',classification:'HISTORICAL_PROPOSAL_NOT_AUTOMATIC_TRIGGER',
 disposition:'RETAIN_HISTORICAL_IDENTITY_ONLY',operationalApproval:false,
 sourceDisposition:'retain',sourceCoverage:'OPERATION_SPECIFIC_CONDITIONAL',
 source:{path:historyFile,sha256:hash(historyText)}});
const responsibilitiesFile=prefix+'guardResponsibilities.node.ts';
const requirements=fs.readFileSync(responsibilitiesFile,'utf8');
const packet={kind:'U2_SOURCE_DRAFT_CANDIDATE_PACKET',installed:false,operationallyApproved:false,
 candidateSQLCompleteForExisting21Drafts:true,G1G10OperationalCandidateSetComplete:false,
 candidates,historical,requirements:{path:responsibilitiesFile,sha256:hash(requirements),source:requirements},
 missing:'Complete operational G1-G10 semantics/approval; existing draft coverage is not that authority.',
 DDL:{path:prefix+'sqlite.node.ts',sha256:hash(fs.readFileSync(prefix+'sqlite.node.ts'))}};
fs.writeFileSync(path.join(out,'R3-guard-candidate-packet.json'),JSON.stringify(packet,null,2)+'\n');
fs.writeFileSync(path.join(out,'R3-guard-candidates.NOT-INSTALLABLE.sql'),
 '-- SOURCE DRAFTS ONLY. NOT OPERATIONALLY APPROVED. DO NOT INSTALL.\n'+
 candidates.map(d=>`-- ${d.requirement} ${d.name} ${d.sha256}\n${d.sql};`).join('\n\n')+'\n');
console.log(JSON.stringify({exactSourceDrafts:candidates.length,historicalClassifications:historical.length,
 productionSQLExecuted:false,operationalApproval:false}));

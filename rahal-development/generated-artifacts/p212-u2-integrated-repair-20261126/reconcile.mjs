// Static source discovery only. Does not import maintained production modules.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {inventory402,bindingHeader402} from '../../scripts/p212/allocation-inventory-a402.mjs';
const out=path.dirname(fileURLToPath(import.meta.url)),root=process.cwd();
const ts=createRequire(path.join(root,'package.json'))('typescript');
const hash=s=>createHash('sha256').update(s).digest('hex');
function bytes(n,text){
  const file=path.join(out,n);
  if(fs.existsSync(file)){
    if(fs.readFileSync(file,'utf8')!==text)throw Error('REFUSING_EVIDENCE_OVERWRITE:'+n);
    return;
  }
  fs.writeFileSync(file,text,{flag:'wx'});
}
const save=(n,v)=>bytes(n,JSON.stringify(v,null,2)+'\n');
const p='artifacts/rahal/lib/rawEvidence/persistence/';
const report=inventory402();
save('current-allocation-inventory.json',report);
bytes('source-bindings.h',bindingHeader402(report)
  .replace('r402_source_bindings[]=', 'r402_source_bindings[] __attribute__((unused))=')
  .replace('r403_all_sources[]=', 'r403_all_sources[] __attribute__((unused))='));
const source=fs.readFileSync(p+'sqlite.node.ts','utf8');
const tree=ts.createSourceFile('sqlite.node.ts',source,ts.ScriptTarget.Latest,true);
function decl(name){
  const ds=tree.statements.filter(ts.isVariableStatement).flatMap(n=>[...n.declarationList.declarations])
    .filter(d=>ts.isIdentifier(d.name)&&d.name.text===name);
  if(ds.length!==1)throw Error('AMBIGUOUS_DECLARATION:'+name);return ds[0];
}
function freezeArg(name){
  const d=decl(name);
  if(!d.initializer||!ts.isCallExpression(d.initializer)||
    d.initializer.expression.getText(tree)!=='freezeData')throw Error('NOT_RECOGNIZED:'+name);
  return d.initializer.arguments[0];
}
const tables=freezeArg('V2_COLUMNS');
if(!ts.isObjectLiteralExpression(tables))throw Error('TABLE_SHAPE');
const modelText=fs.readFileSync(p+'model.ts','utf8');
const model=ts.createSourceFile('model.ts',modelText,ts.ScriptTarget.Latest,true);
function strings(node){
  while(ts.isAsExpression(node)||ts.isParenthesizedExpression(node))node=node.expression;
  if(ts.isCallExpression(node)&&node.expression.getText()==='Object.freeze'&&node.arguments.length===1)
    return strings(node.arguments[0]);
  if(!ts.isArrayLiteralExpression(node))throw Error('NOT_LITERAL_ARRAY');
  return node.elements.flatMap(e=>{
    if(ts.isStringLiteral(e))return [e.text];
    if(ts.isSpreadElement(e)&&ts.isIdentifier(e.expression)){
      const matches=model.statements.filter(ts.isVariableStatement).flatMap(n=>[...n.declarationList.declarations])
        .filter(d=>ts.isIdentifier(d.name)&&d.name.text===e.expression.text);
      if(matches.length!==1||!matches[0].initializer)throw Error('SPREAD_NOT_BOUND');
      return strings(matches[0].initializer);
    }
    throw Error('COLUMN_LITERAL');
  });
}
const columns=tables.properties.map(n=>{
  if(!ts.isPropertyAssignment(n)||!ts.isArrayLiteralExpression(n.initializer))throw Error('COLUMN_SHAPE');
  return {table:n.name.getText(tree),columns:strings(n.initializer)};
});
function calls(name,fn){
  const node=freezeArg(name);
  if(!ts.isArrayLiteralExpression(node))throw Error('ARRAY_SHAPE');
  return node.elements.map(e=>{
    if(!ts.isCallExpression(e)||e.expression.getText(tree)!==fn)throw Error('CALL_SHAPE');
    return {args:e.arguments.map(a=>{
      if(ts.isStringLiteral(a)||ts.isNoSubstitutionTemplateLiteral(a))return a.text;
      if(a.kind===ts.SyntaxKind.TrueKeyword)return true;
      if(a.kind===ts.SyntaxKind.FalseKeyword)return false;
      throw Error('UNRECOGNIZED_LITERAL');
    }),source:e.getText(tree)};
  });
}
const indexes=calls('V2_INDEXES','index'),fks=calls('V2_FOREIGN_KEYS','fk');
const auto=decl('V2_AUTOINDEXES').getText(tree);
if(!auto.includes(".filter(t => t !== 'meta')")||
  !auto.includes('sqlite_autoindex_${t}_1'))throw Error('AUTOINDEX_RULE_CHANGED');
const currentCatalog={source:p+'sqlite.node.ts',sha256:hash(source),
  field_source:p+'model.ts',field_sha256:hash(modelText),staticOnly:true,
  columns,indexes,fks,autoindexes:columns.filter(c=>c.table!=='meta').map(c=>'sqlite_autoindex_'+c.table+'_1'),
  counts:{tables:columns.length,indexes:indexes.length,autoindexes:columns.length-1,
    foreignKeys:fks.length,deferredForeignKeys:fks.filter(f=>f.args[5]===true).length},
  declarations:Object.fromEntries(['V2_COLUMNS','V2_DECLARATIONS','V2_TABLE_SQL','V2_INDEXES','V2_AUTOINDEXES',
    'V2_FOREIGN_KEYS','V2_INHERITED_CHECKS'].map(n=>{
      try{const text=decl(n).getText(tree);return [n,{sha256:hash(text),text}];}catch{return [n,null];}
    })),
  physicalAcceptance:'NOT RUN',guardOracle:'NOT APPROVED'};
save('current-physical-catalog-source.json',currentCatalog);
const historical=JSON.parse(fs.readFileSync('generated-artifacts/p212-readiness-audit-20261126/remaining-blockers.json'));
const progress={
  'LOCAL-META':'Namespace reinitialization now refuses without erasing retained state; full producer/recovery/release authority remains incomplete.',
  'LOCAL-RESOURCE':'Current inventory recomputed; two new connected lifetimes explicitly inventoried as unproved. No false finite bounds.',
  'LOCAL-TEN':'Canonical native namespace cannot be reset while live; read-only extent-hint ticket refused. Ten-category lifecycle still incomplete.',
  'LOCAL-INSPECTOR':'Connected existing trusted native Scratch capability to retained caller; async backup, copy, FD drain and remote failure chain repaired. This remains a fixture-qualified caller, not production admission.',
  'LOCAL-BACKUP':'Retained staging-source backup now awaits completion before close and preserves both errors. Actual READONLY original to separately authorized Scratch dual-handle production Backup is NOT COMPLETE.',
  'LOCAL-OWNER':'Actual factory now retires a wrapper after native-create failure, quarantines authorizer setup failures, preserves read/close errors; original before-open guard remains.',
  'RUNTIME':'No pin rotation. Current Owner explicit executable pin conflicts with active A422 source. Retained candidate identity must be treated separately from active pins.',
};
const refs=[];
for(const b of historical){
  const text=fs.readFileSync(b.source,'utf8');
  const line=text.split('\n').findIndex(l=>l.includes(b.needle))+1;
  refs.push({...b,historical_source_sha256:b.SHA256,current_source_sha256:hash(text),
    current_line:line||null,current_scope_progress:progress[b.id]??'No implementation claim in this wave; remains open.',
    status:'OPEN',closureBlocked:true,anchorMissing:!line});
}
save('current-blockers.json',refs);
save('resource-review-summary.json',{sourceSHA256:report.sourceSHA256,
  discoveredSites:report.sites.length,terms:report.bindings.length,
  allowlistReviewed:report.sites.filter(s=>s.reviewed).length,
  completeSemanticReview:false,wholeEngineMaximum:null,limitations:report.limitations,
  newDiagnosticLimits:'64 nodes/16384 text bytes are transport ceilings, NOT a whole-engine allocation certificate'});
console.log(JSON.stringify({sourceSHA256:report.sourceSHA256,sites:report.sites.length,terms:report.bindings.length,
  catalog:currentCatalog.counts,sourceComplete:false,unitClosed:false},null,2));

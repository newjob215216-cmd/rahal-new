const ts=require('typescript'), fs=require('node:fs');
const file='artifacts/rahal/lib/rawEvidence/persistence/inspectionBuildA24.node.mjs';
const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.ESNext,true,ts.ScriptKind.JS);
const result={file,toolingRuntime:process.version,applicationModulesExecuted:false,
 parseDiagnostics:source.parseDiagnostics.map(d=>({code:d.code,message:ts.flattenDiagnosticMessageText(d.messageText,' ')}))};
fs.writeFileSync(__dirname+'/final-javascript-parse.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result));
if(result.parseDiagnostics.length)process.exitCode=1;

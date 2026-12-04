/* Actual Node syntax-detected ES module strategy; no global config changes.
 * Node strips .ts without rewriting ES imports/import.meta. TypeScript's
 * NodeNext mode treated these untyped-package .ts roots as CommonJS, unlike
 * frozen Node's syntax detection. Preserve ES modules for this source check. */
const ts=require('typescript'),fs=require('node:fs'),path=require('node:path');
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const files=['pinnedImageA415.node.ts','guardianAnchorA413.node.ts',
 'privateConnectionA29.node.ts','inspectionActualA27.node.ts'].map(x=>prefix+x);
const options={noEmit:true,allowImportingTsExtensions:true,target:ts.ScriptTarget.ESNext,
 module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
 strict:true,skipLibCheck:true,types:['node'],
 typeRoots:['node_modules/.pnpm/@types+node@25.9.5/node_modules/@types']};
const p=ts.createProgram(files,options),diagnostics=[];
for(const file of files){
 const f=p.getSourceFile(file);
 for(const d of [...p.getSyntacticDiagnostics(f),...p.getSemanticDiagnostics(f)]){
  diagnostics.push({file,line:f.getLineAndCharacterOfPosition(d.start??0).line+1,
   code:d.code,message:ts.flattenDiagnosticMessageText(d.messageText,' ')});
 }
}
console.log(JSON.stringify({files,compiler:ts.version,toolingRuntime:process.version,
 toolingExecutable:fs.realpathSync(process.execPath),module:'ESNext preserved; Node syntax detection',
 fullApiTypecheck:false,scope:'FOUR_FILE_SEMANTIC_CHECK',diagnostics,pass:!diagnostics.length}));
if(diagnostics.length)process.exitCode=1;

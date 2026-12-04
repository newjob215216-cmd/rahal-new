/* Source-restricted semantic diagnostics; NOT a full API typecheck. */
const ts=require('typescript'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const entry=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const files=['pinnedImageA415.node.ts','guardianAnchorA413.node.ts',
 'privateConnectionA29.node.ts','inspectionActualA27.node.ts'].map(x=>prefix+x);
const git=['--no-optional-locks','-c','core.fsmonitor=false','-c','core.untrackedCache=false',
 '-c','diff.autoRefreshIndex=false'];
const old=new Map(),reads=[];
for(const file of files.filter(x=>entry.files[x])){
 const args=[...git,'show',entry.head+':'+file];reads.push(['git',...args]);
 old.set(path.resolve(file),execFileSync('git',args,{encoding:'utf8',maxBuffer:1024*1024}));
}
const options={noEmit:true,allowImportingTsExtensions:true,target:ts.ScriptTarget.ESNext,
 module:ts.ModuleKind.NodeNext,moduleResolution:ts.ModuleResolutionKind.NodeNext,strict:true,
 skipLibCheck:true,types:['node'],typeRoots:['node_modules/.pnpm/@types+node@25.9.5/node_modules/@types']};
function check(baseline){
 const host=ts.createCompilerHost(options),read=host.readFile;
 if(baseline)host.readFile=name=>old.get(path.resolve(name))??read(name);
 const roots=baseline?files.filter(f=>entry.files[f]):files;
 const p=ts.createProgram(roots,options,host),diagnostics=[];
 for(const file of roots){
  const f=p.getSourceFile(file);
  for(const d of [...p.getSyntacticDiagnostics(f),...p.getSemanticDiagnostics(f)]){
   const pos=f.getLineAndCharacterOfPosition(d.start??0);
   diagnostics.push({file,line:pos.line+1,code:d.code,
    message:ts.flattenDiagnosticMessageText(d.messageText,' ')});
  }
 }
 return diagnostics;
}
const baseline=check(true),current=check(false);
const signature=d=>JSON.stringify([d.file,d.code,d.message]);
const known=new Set(baseline.map(signature));
const introduced=current.filter(d=>!known.has(signature(d)));
console.log(JSON.stringify({scope:'FOUR_CHANGED_FILES_ONLY',compiler:ts.version,
 toolingRuntime:process.version,toolingExecutable:fs.realpathSync(process.execPath),
 retainedDefinitions:'@types/node 25.9.5',gitReads:reads,
 baselineDiagnostics:baseline,currentDiagnostics:current,introducedDiagnostics:introduced,
 fullSemanticPass:current.length===0,fullApiTypecheck:false}));
if(introduced.length)process.exitCode=1;

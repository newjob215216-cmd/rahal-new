// Compiler and byte-boundary checks only; no application imports or execution.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root=process.cwd(),out=path.dirname(fileURLToPath(import.meta.url));
const ts=createRequire(path.join(root,'package.json'))('typescript');
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const original=fs.readFileSync(path.join(out,'before-images',prefix,'sqlite.node.ts'),'utf8');
const current=fs.readFileSync(path.join(root,prefix,'sqlite.node.ts'),'utf8');
let expected=original;
const replace=(before,after)=>{
  if(expected.split(before).length!==2)throw Error('SOURCE_BOUNDARY_DRIFT');
  expected=expected.replace(before,after);
};
replace("import type {CompiledOperation29} from './operationBoundaryA29.node.ts';",
  "import type {CompiledOperation29} from './operationBoundaryA29.node.ts';\n"+
  "import { withInspectionCleanup } from './inspectionCleanup.node.ts';");
replace(`    try {
      const row = stmt.get();
      const field = key === 'busy_timeout' ? 'timeout' : key;
      insist(row && Object.hasOwn(row, field) && scratchPragmaNumber(row[field]) === value, \`V2_SCRATCH_PROFILE_MISMATCH:\${key}\`);
    } finally { stmt.close(); }`,
`    withInspectionCleanup(() => {
      const row = stmt.get();
      const field = key === 'busy_timeout' ? 'timeout' : key;
      insist(row && Object.hasOwn(row, field) && scratchPragmaNumber(row[field]) === value, \`V2_SCRATCH_PROFILE_MISMATCH:\${key}\`);
    }, () => stmt.close());`);
replace("    try { return stmt.get(); } finally { stmt.close(); }",
  "    return withInspectionCleanup(() => stmt.get(), () => stmt.close());");
if(expected!==current)throw Error('UNAUTHORIZED_SOURCE_BOUNDARY_DIFFERENCE');
const options={strict:true,noEmit:true,skipLibCheck:true,allowJs:true,
  target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
  allowImportingTsExtensions:true,types:['node'],typeRoots:[path.join(root,'artifacts/api-server/node_modules/@types')]};
function check(before){
  const host=ts.createCompilerHost(options),read=host.readFile.bind(host);
  host.readFile=f=>before&&path.resolve(f)===path.join(root,prefix,'sqlite.node.ts')?original:read(f);
  const names=[path.join(root,prefix,'sqlite.node.ts')];
  if(!before)names.push(path.join(root,prefix,'scratchPreparationCleanup.node.test.ts'));
  return ts.getPreEmitDiagnostics(ts.createProgram(names,options,host)).map(d=>({
    path:d.file?path.relative(root,d.file.fileName):null,
    line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
    code:d.code,message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
}
const before=check(true),after=check(false);
const result={compiler:ts.version,toolingRuntime:{path:process.execPath,version:process.version},
  options,before,after,sourceBoundary:'Exact helper import and two statement lifetime replacements only',
  publicExportsAdded:false,applicationExecuted:false,sqliteLoaded:false,nativeQualification:false};
fs.writeFileSync(path.join(out,'scoped-types-and-boundary.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({compiler:ts.version,before:before.length,after:after.length,diagnostics:after,
  sourceBoundary:result.sourceBoundary},null,2));
if(after.length)process.exitCode=1;

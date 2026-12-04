// Static/semantic analysis only; never import the maintained module.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root=process.cwd(),out=path.dirname(fileURLToPath(import.meta.url));
const suffix=process.argv[2]?'.'+process.argv[2]:'';
const ts=createRequire(path.join(root,'package.json'))('typescript');
const p='artifacts/rahal/lib/rawEvidence/persistence/';
const file=p+'storeOwnership.node.ts';
const original=fs.readFileSync(path.join(out,'before-images',file),'utf8');
const live=fs.readFileSync(path.join(root,file),'utf8');
function declaration(source){
  const parsed=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);
  const nodes=parsed.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='catalogChild');
  if(nodes.length!==1)throw Error('CATALOG_CHILD_DECLARATION_IDENTITY');
  return nodes[0].getText(parsed);
}
let expectedBody=declaration(original);
function change(before,after){
  if(expectedBody.split(before).length!==2)throw Error('CATALOG_CHILD_SOURCE_DRIFT');
  expectedBody=expectedBody.replace(before,after);
}
change("  try {\n    verifyRuntime(db);","  return withInspectionCleanup(() => {\n    verifyRuntime(db);");
change("    try {\n      const measured","    return withInspectionCleanup(() => {\n      const measured");
change("    } finally { db.exec('ROLLBACK'); }\n  } finally { db.close(); }",
  "    }, () => db.exec('ROLLBACK'));\n  }, () => db.close());");
const anchor="import { runA24SupervisedFixture,a24CleanupProved,type A24RunConfig } from './inspectionSupervisorA24.node.ts';";
const expected=original.replace(declaration(original),expectedBody)
  .replace(anchor,anchor+"\nimport { withInspectionCleanup } from './inspectionCleanup.node.ts';");
if(live!==expected)throw Error('UNAUTHORIZED_SOURCE_BOUNDARY_CHANGE');
const options={strict:true,noEmit:true,skipLibCheck:true,allowJs:true,
  target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
  allowImportingTsExtensions:true,types:['node'],typeRoots:[path.join(root,'artifacts/api-server/node_modules/@types')]};
function check(before){
  const host=ts.createCompilerHost(options),read=host.readFile.bind(host);
  host.readFile=f=>before&&path.resolve(f)===path.join(root,file)?original:read(f);
  const roots=[path.join(root,file)];
  if(!before)roots.push(path.join(root,p,'catalogChildCleanup.node.test.ts'));
  return ts.getPreEmitDiagnostics(ts.createProgram(roots,options,host)).map(d=>({
    path:d.file?path.relative(root,d.file.fileName):null,
    line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
    code:d.code,message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
}
const before=check(true),after=check(false);
const result={compiler:ts.version,toolingRuntime:{path:process.execPath,version:process.version},
  options,before,after,sourceBoundary:'Only helper import and catalogChild outer/transaction cleanup wrappers',
  maintainedDeclarationSha256:createHash('sha256').update(declaration(live)).digest('hex'),
  statementSmokeBlockChanged:false,sqlOrOptionsChanged:false,publicExportsAdded:false,
  moduleImported:false,sqliteLoaded:false,nativeQualification:false};
fs.writeFileSync(path.join(out,'scoped-types-and-boundary'+suffix+'.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
if(after.length)process.exitCode=1;

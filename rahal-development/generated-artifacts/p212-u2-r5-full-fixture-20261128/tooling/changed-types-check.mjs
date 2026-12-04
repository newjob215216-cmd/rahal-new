import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import assert from 'node:assert/strict';
const base='artifacts/rahal/lib/rawEvidence/persistence/';
const roots=(process.argv.length>2?process.argv.slice(2):[
 'catalogAllocationProof.node.ts','catalogAllocationProof.node.test.ts','resourceProofA34.node.ts',
 'resourceCatalogProofA34.node.ts','resourceCatalogProofA34.node.test.ts']).map(p=>base+p);
const options={strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2022,
 module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
 allowImportingTsExtensions:true,types:['node'],typeRoots:[path.join(process.cwd(),'artifacts/api-server/node_modules/@types')]};
const program=ts.createProgram(roots,options);
const diagnostics=ts.getPreEmitDiagnostics(program).map(d=>({file:d.file?.fileName,code:d.code,
 message:ts.flattenDiagnosticMessageText(d.messageText,'\n')}));
console.log(JSON.stringify({compiler:ts.version,runtime:process.version,roots,diagnostics},null,2));
assert.equal(diagnostics.length,0);

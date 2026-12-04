import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const old=path.resolve('generated-artifacts/p212-u2-production-continuation-20261129/export-evidence.mjs');
const text=fs.readFileSync(old,'utf8').replace(/from\s+(['"])(\.\.?\/[^'"]+)\1/g,
 (_,q,s)=>'from '+q+new URL(s,pathToFileURL(old)).href+q);
process.argv[2]=process.argv[2]?
 path.relative(process.cwd(),path.resolve(process.argv[2]))+'/':
 'generated-artifacts/p212-u2-full-campaign-20261129/model/';
try{await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'));}
catch(error){console.error('SOURCE_MODEL_EXPORT:',error.message);process.exitCode=1;}

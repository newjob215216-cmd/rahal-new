// One disposable identity file, exclusively through the existing test guard.
import fs from 'node:fs';
import path from 'node:path';
import {Database} from 'node:sqlite';
import {createHash} from 'node:crypto';
const root=process.env.RAHAL_P212_TEST_ROOT;
const target=path.join(root,'runtime-identity.sqlite');
const db=new Database(target);
let identity;
try{
 const statement=db.prepare('SELECT sqlite_version() AS version, sqlite_source_id() AS source');
 try{identity=statement.get();}finally{statement.close();}
 if(identity.version!=='3.54.0'||identity.source!==
  '2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3')
  throw Error('R5_SQLITE_RUNTIME_IDENTITY');
}finally{db.close();}
const support=[...new Set(fs.readFileSync('/proc/self/maps','utf8').split('\n')
 .filter(s=>s.includes('libatomic.so')).map(s=>s.trim().split(/\s+/).slice(5).join(' ')))];
if(process.version!=='v26.13.0'||support.length!==1)throw Error('R5_NODE_SUPPORT_IDENTITY');
const expected='/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1';
const loaded=support.map(p=>({path:p,resolved:fs.realpathSync(p),
 sha256:createHash('sha256').update(fs.readFileSync(p)).digest('hex')}));
if(loaded[0].resolved!==fs.realpathSync(expected)||loaded[0].sha256!==
 '39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621')throw Error('R5_SUPPORT_IDENTITY');
console.log(JSON.stringify({node:process.version,executable:fs.realpathSync(process.execPath),
 sqlite:identity,support:loaded,scope:'DISPOSABLE_GUARDED_FIXTURE_ONLY',productionAdmission:false}));
const s=fs.lstatSync(target);
if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1)throw Error('R5_IDENTITY_CLEANUP_OWNERSHIP');
fs.unlinkSync(target);

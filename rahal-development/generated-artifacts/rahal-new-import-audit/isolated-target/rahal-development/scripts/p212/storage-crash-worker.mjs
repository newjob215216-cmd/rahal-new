/** Isolated DEVELOPMENT WAL actor. Never application Owner/Guardian.
 * No inherited credentials; no production opener, provider or network calls. */
import {DatabaseSync} from 'node:sqlite';
import {lstatSync,realpathSync,statSync} from 'node:fs';
import {resolve,dirname,sep} from 'node:path';
const file=process.argv[2],base=process.env.RAHAL_P212_EVIDENCE_DIR?
 resolve(process.env.RAHAL_P212_EVIDENCE_DIR,'r5-owned-file-fixtures'):
 resolve('generated-artifacts/p212-u2-resource-holders-20261129/file-fixtures');
if(!base.startsWith(resolve('generated-artifacts')+sep))throw Error('IGNORED_FIXTURE_BOUNDARY_REQUIRED');
if(!file||!file.startsWith(base+sep+'death-')||realpathSync(dirname(file))!==dirname(file))
 throw Error('PRIVATE_DEVELOPMENT_PATH_REQUIRED');
const st=lstatSync(file);
if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1)throw Error('OWNED_REGULAR_FIXTURE_REQUIRED');
const db=new DatabaseSync(file);
db.exec('PRAGMA foreign_keys=ON;PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;PRAGMA cache_size=1;PRAGMA cache_spill=1;BEGIN IMMEDIATE');
const insert=db.prepare('INSERT INTO scopes VALUES(?,?,?,1,0)');
for(let i=0;i<512;i++)insert.run('death-scope-'+i,'account-'+i,'ride-'+i);
const bytes=statSync(file+'-wal').size;
if(bytes<=32)throw Error('ACTUAL_UNCOMMITTED_WAL_FRAMES_REQUIRED');
process.send?.({state:'UNCOMMITTED_WAL',pid:process.pid,walBytes:bytes});
process.on('message',()=>{}); // Parent owns termination; never commit/close.

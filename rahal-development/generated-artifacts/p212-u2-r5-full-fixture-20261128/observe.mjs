// Evidence-only preload layered ABOVE the unchanged isolation helper.
// All opens/execs/prepares delegate to IsolatedDatabase. No SQL is injected,
// retried, replaced or suppressed, and no admission/production actor is used.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire,syncBuiltinESMExports} from 'node:module';
const out=process.env.RAHAL_R5_AUDIT_DIR,root=process.env.RAHAL_P212_TEST_ROOT;
if(!out||!path.isAbsolute(out)||fs.realpathSync(out)!==out||
 !root||fs.realpathSync(root)!==root)throw Error('R5_AUDIT_DIRECTORY');
const log=path.join(out,`sql-${process.pid}.jsonl`);
const encode=(_,v)=>typeof v==='bigint'?{bigint:v.toString()}:
 v instanceof Uint8Array?{bytes:v.byteLength,hex:Buffer.from(v).toString('hex')}:v;
let sequence=0,connections=0,statements=0;
const event=(kind,data={})=>fs.appendFileSync(log,JSON.stringify({pid:process.pid,sequence:++sequence,kind,...data},encode)+'\n');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function files(){
 const rows=[];
 function visit(dir){
  for(const name of fs.readdirSync(dir)){
   const p=path.join(dir,name),s=fs.lstatSync(p,{bigint:true});
   if(s.isDirectory()&&!s.isSymbolicLink()){visit(p);continue;}
   const row={path:p,device:s.dev.toString(),inode:s.ino.toString(),mode:s.mode.toString(),
    uid:s.uid.toString(),gid:s.gid.toString(),links:s.nlink.toString(),bytes:s.size.toString(),
    mtimeNs:s.mtimeNs.toString(),ctimeNs:s.ctimeNs.toString(),regular:s.isFile(),symlink:s.isSymbolicLink()};
   if(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1n&&s.size<=67108864n&&
    /(?:original|scratch|runtime-identity)\.sqlite(?:-(?:wal|shm))?$/.test(name))
    row.sha256=hash(fs.readFileSync(p));
   rows.push(row);
  }
 }
 visit(root);return rows;
}
const sqlite=createRequire(import.meta.url)('node:sqlite');
const definitions=new Set();
const sqlId=sql=>{
 const id=hash(Buffer.from(sql));
 if(!definitions.has(id)){definitions.add(id);event('SQL_DEFINITION',{sqlId:id,sql});}
 return id;
};
const err=e=>({name:e?.name,message:e?.message,code:e?.code,errcode:e?.errcode,errstr:e?.errstr});
for(const key of ['Database','DatabaseSync']){
 const Guarded=sqlite[key];
 if(typeof Guarded!=='function')continue;
 if(Guarded.name!=='IsolatedDatabase')throw Error('R5_ISOLATION_HELPER_NOT_ACTIVE:'+key);
 sqlite[key]=class ObservedFixtureDatabase extends Guarded{
  constructor(p,...options){
   // The original constructor performs the actual authorization.
   super(p,...options);
   this.r5Evidence={connection:`${process.pid}:${++connections}`,path:p,options};
   event('OPEN',{...this.r5Evidence,files:files()});
  }
  exec(sql){
   const data={...this.r5Evidence,sqlId:sqlId(sql)};
   event('EXEC_ATTEMPT',data);
   try{const result=super.exec(sql);event('EXEC_OK',data);return result;}
   catch(error){event('EXEC_ERROR',{...data,error:err(error)});throw error;}
  }
  prepare(sql){
   const data={...this.r5Evidence,sqlId:sqlId(sql),statement:`${process.pid}:s${++statements}`};
   let statement;
   try{statement=super.prepare(sql);event('PREPARE_OK',data);}
   catch(error){event('PREPARE_ERROR',{...data,error:err(error)});throw error;}
   const iterate=statement.iterate.bind(statement),run=statement.run.bind(statement),close=statement.close.bind(statement);
   statement.iterate=function*(...args){
    event('ITERATE_ATTEMPT',{...data,args});
    try{for(const row of iterate(...args)){event('ROW',{...data,row});yield row;}event('ITERATE_OK',data);}
    catch(error){event('ITERATE_ERROR',{...data,error:err(error)});throw error;}
   };
   statement.run=(...args)=>{
    event('RUN_ATTEMPT',{...data,args});
    try{const result=run(...args);event('RUN_OK',{...data,result});return result;}
    catch(error){event('RUN_ERROR',{...data,error:err(error)});throw error;}
   };
   statement.close=()=>{
    try{const result=close();event('STATEMENT_CLOSE_OK',data);return result;}
    catch(error){event('STATEMENT_CLOSE_ERROR',{...data,error:err(error)});throw error;}
   };
   return statement;
  }
  close(){
   event('CLOSE_BEFORE',{...this.r5Evidence,files:files()});
   try{const result=super.close();event('CLOSE_OK',{...this.r5Evidence,files:files()});return result;}
   catch(error){event('CLOSE_ERROR',{...this.r5Evidence,error:err(error),files:files()});throw error;}
  }
 };
}
syncBuiltinESMExports();
event('AUDIT_ACTIVE',{node:process.version,executable:process.execPath,
 isolationHelperSHA256:hash(fs.readFileSync('scripts/p212/sqlite-isolation.mjs')),
 databaseEnvironmentAbsent:!('DATABASE_URL'in process.env)&&!('MIGRATION_DATABASE_URL'in process.env),
 openAndSqlBoundary:'delegated unchanged IsolatedDatabase; ATTACH/VACUUM guard retained'});
process.on('exit',code=>event('PROCESS_EXIT',{code,files:files()}));

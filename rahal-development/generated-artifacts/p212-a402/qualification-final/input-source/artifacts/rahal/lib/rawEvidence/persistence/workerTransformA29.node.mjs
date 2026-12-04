import {rowWorkerSource28} from './workerTransformA28.node.mjs';
export function integratedWorkerSource29(root,version='a29'){
  let source=rowWorkerSource28(root);
  const change=(before,after)=>{if(source.split(before).length!==2)throw new Error('A29_WORKER_SOURCE_DRIFT');source=source.replace(before,after);};
  if(version==='a30')change("    db.loadExtension('/proc/self/fd/6','sqlite3_catalog28_init');",
    "    db.loadExtension('/proc/self/fd/6','sqlite3_catalog28_init');\n"+
    "    insist(scalar(db,'SELECT a30_scratch_close_policy() AS n')?.n===1,'A30_CLOSE_POLICY_READBACK');");
  source="import {readInspectionAdmission29} from './inspectionAdmissionA29.node.ts';\n"+source;
  change("  const db=new Database(':memory:',{allowExtension:true,defensive:true});",
    "  const inspectionAdmission29=readInspectionAdmission29();\n  const db=new Database(':memory:',{allowExtension:true,defensive:true});");
  change("if(c.fault==='timeout'){n.waitByte(0);process.exit(72);}",
    "if(c.fault==='hold-worker'){n.waitByte(0);process.exit(72);}"+
    "if(c.fault==='timeout'){n.waitByte(0);process.exit(72);}");
  change("const stmt=db.prepare('ATTACH DATABASE ? AS scratch');try{stmt.run(c.scratch);}finally{stmt.close();}",
    "try{const stmt=db.prepare('ATTACH DATABASE ? AS scratch');try{stmt.run(c.scratch);}finally{stmt.close();}}"+
    "catch(error){throw new Error('A30_SCRATCH_ATTACH_REFUSED:'+String(error));}");
  change('json({workerBootstrap,sqliteIdentity,shm,closedStatementsAndDatabase:true,probes,boundary})',
    "json({workerBootstrap,sqliteIdentity,shm,closedStatementsAndDatabase:true,probes,boundary,inspectionAdmission29,nativeRowReader29:'A29_INTEGRATED_ROW_READER'})");
  change("    try{const stmt=db.prepare('ATTACH DATABASE ? AS scratch');try{stmt.run(c.scratch);}finally{stmt.close();}}",
    "    let sourceWalAbsent=false;\n"+
    "    try{const wal=openSync(c.scratch+'-wal',constants.O_RDONLY|constants.O_NOFOLLOW);closeSync(wal);}"+
    "catch(error){if((error as {code?:string}).code!=='ENOENT')throw error;sourceWalAbsent=true;}\n"+
    "    try{const stmt=db.prepare('ATTACH DATABASE ? AS scratch');try{stmt.run(c.scratch);}finally{stmt.close();}}");
  change("      insist(s.isFile()&&s.size===32768&&readSync(fd,header,0,header.length,0)===96\n"+
    "        &&header.readUInt32LE(0)===3007000&&header[12]===1&&header.readUInt32LE(16)>0,'A24_SHM_RECONSTRUCTION');",
    "      insist(s.isFile()&&s.size===32768&&readSync(fd,header,0,header.length,0)===96,'A30_SHM_FILE_SHAPE');\n"+
    "      if(sourceWalAbsent){\n"+
    "        insist(header.every(byte=>byte===0)||(header.readUInt32LE(0)===3007000&&header[12]===1&&header.readUInt32LE(16)===0),"+
    "'A30_NO_WAL_SHM_STATE');\n"+
    "      }else insist(header.readUInt32LE(0)===3007000&&header[12]===1&&header.readUInt32LE(16)>0,'A24_SHM_RECONSTRUCTION');");
  change("shm={bytes:s.size,device:s.dev,inode:s.ino,header:header.toString('hex'),walFrames:header.readUInt32LE(16)};",
    "shm={bytes:s.size,device:s.dev,inode:s.ino,header:header.toString('hex'),walFrames:header.readUInt32LE(16),"+
    "mode:sourceWalAbsent?'NO_SOURCE_WAL':'RECONSTRUCTED_FROM_WAL'};");
  return source;
}

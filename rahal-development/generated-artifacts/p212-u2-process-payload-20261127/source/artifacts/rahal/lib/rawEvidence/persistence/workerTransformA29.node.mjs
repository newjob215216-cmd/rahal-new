/* Deterministic construction of the actual private Worker source. No worker,
 * SQLite, Guardian or application is launched by this source transformer.
 * Historical A24/A28 inputs and receipts are retained, not overwritten. */
import {rowWorkerSource28} from './workerTransformA28.node.mjs';
export function integratedWorkerSource29(root,version='a29',extensionSha256){
  if(!['a29','a30'].includes(version))throw new Error('A421_WORKER_VERSION');
  if(extensionSha256!==undefined&&!/^[a-f0-9]{64}$/.test(extensionSha256))
    throw new Error('A421_WORKER_EXTENSION_BINDING');
  let source=rowWorkerSource28(root);
  const change=(before,after)=>{
    if(source.split(before).length!==2)throw new Error('A421_WORKER_SOURCE_DRIFT');
    source=source.replace(before,after);
  };
  source="import {readInspectionAdmission29} from './inspectionAdmissionA29.node.ts';\n"+
    "import {registerGuardianAnchor413} from './guardianAnchorA413.node.ts';\n"+
    "import {guardianSqliteUri413} from './guardianSqliteUriA413.node.ts';\n"+source;
  change("  const db=new Database(':memory:',{allowExtension:true,defensive:true});",
    "  const inspectionAdmission29=readInspectionAdmission29();\n"+
    "  const extensionSha256="+JSON.stringify(extensionSha256??null)+";\n"+
    // Missing input is a refused build artifact, not a guessed digest. The
    // type checker can inspect this branch without a native artifact. The
    // real builder below always embeds the hash of its just-built image.
    "  insist(typeof extensionSha256==='string','A421_CURRENT_EXTENSION_PIN_REQUIRED');\n"+
    "  registerGuardianAnchor413('/proc/self/fd/22',extensionSha256);\n"+
    "  const db=new Database(guardianSqliteUri413(c.scratch,'ro'),{\n"+
    "    allowExtension:true,defensive:true,enableDoubleQuotedStringLiterals:false,\n"+
    "    limits:{attach:0,length:65536,sqlLength:65536,column:64,exprDepth:64,\n"+
    "      compoundSelect:8,vdbeOp:250000,functionArg:128,variableNumber:16,triggerDepth:0},\n"+
    "  });");
  change("if(c.fault==='timeout'){n.waitByte(0);process.exit(72);}",
    "if(c.fault==='hold-worker'){n.waitByte(0);process.exit(72);}"+
    "if(c.fault==='timeout'){n.waitByte(0);process.exit(72);}");
  // Native profile/authorizer installation precedes the first SQL prepare.
  // The sole memory-only registration anchor has already been disabled/closed.
  change("  withInspectionCleanup(()=>{\n    const identity=scalar(db,'SELECT sqlite_version() AS version,sqlite_source_id() AS sourceId');",
    "  withInspectionCleanup(()=>{\n"+
    "    db.loadExtension('/proc/self/fd/22','sqlite3_catalog28_init');\n"+
    "    insist(scalar(db,'SELECT a421_catalog_profile() AS n')?.n===1,'A421_INSPECTOR_PROFILE_READBACK');\n"+
    "    const identity=scalar(db,'SELECT sqlite_version() AS version,sqlite_source_id() AS sourceId');");
  change("    db.loadExtension('/proc/self/fd/6','sqlite3_catalog28_init');","");
  change("    insist(scalar(db,'SELECT a22_configure(64,?,?,?,?) AS n',262144,Number(A24_U2_ENVELOPE.maximumPayload),656,4226)?.n===64,'A24_CAPTURE_CONFIGURATION');\n"+
    "    for(const [id,value]of A24_SQL_LIMITS.entries()){\n"+
    "      insist(scalar(db,'SELECT a23_limit(?,?) AS n',id,value)?.n===value,'A24_LIMIT_SET');\n"+
    "      insist(scalar(db,'SELECT a23_limit(?,-1) AS n',id)?.n===value,'A24_LIMIT_READBACK');\n"+
    "    }","");
  change("    const stmt=db.prepare('ATTACH DATABASE ? AS scratch');try{stmt.run(c.scratch);}finally{stmt.close();}",
    "    // MAIN is the actual read-only Scratch connection. No ATTACH or alias.\n"+
    "    insist(scalar(db,'PRAGMA page_size')?.page_size===4096,'A421_SCRATCH_PAGE_SIZE');");
  change("    db.exec('PRAGMA scratch.mmap_size=0;PRAGMA scratch.cache_size=-32');\n"+
    "    insist(scalar(db,'PRAGMA scratch.mmap_size')?.mmap_size===0,'A24_MMAP');",
    "    insist(scalar(db,'PRAGMA main.mmap_size')?.mmap_size===0,'A421_MMAP_READBACK');");
  const start=source.indexOf("    const fd=openSync(c.scratch+'-shm',");
  const end=source.indexOf("    db.exec('ROLLBACK');",start);
  if(start<0||end<0)throw new Error('A421_WORKER_SHARED_OBSERVATION_DRIFT');
  source=source.slice(0,start)+
    "    const shared=scalar(db,'SELECT a421_catalog_shared() AS n')?.n;\n"+
    "    insist(typeof shared==='string'&&shared.length<=512,'A421_SHARED_OBSERVATION_BOUND');\n"+
    "    shm=JSON.parse(shared);\n"+source.slice(end);
  change('json({workerBootstrap,sqliteIdentity,shm,closedStatementsAndDatabase:true,probes,boundary})',
    "json({workerBootstrap,sqliteIdentity,shm,closedStatementsAndDatabase:true,probes,boundary,"+
    "inspectionAdmission29,nativeRowReader29:'A29_INTEGRATED_ROW_READER',"+
    "connectionProfile:'READONLY_MAIN_ATTACH_ZERO',extensionSha256})");
  // A transformed production path must never retain the old attachment,
  // ordinary SHM-path inspection or limit-relaxation calls.
  if(['ATTACH DATABASE','PRAGMA scratch.','a22_configure(','a23_limit(',
    "c.scratch+'-shm'"].some(needle=>source.includes(needle)))
    throw new Error('A421_WORKER_LEGACY_ROUTE_RETAINED');
  return source;
}

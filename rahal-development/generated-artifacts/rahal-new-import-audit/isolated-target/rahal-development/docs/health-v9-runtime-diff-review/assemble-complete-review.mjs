// Document packaging only; no candidate import, SQL, test runner, or protected-path write.
(async () => {
  const fs=await import('node:fs/promises');
  const path=await import('node:path');
  const cp=await import('node:child_process');
  const crypto=await import('node:crypto');
  const root='/home/runner/workspace', review=root+'/docs/health-v9-runtime-diff-review', out=review+'/complete-review';
  const git=cp.execFileSync('git',['ls-files','-z'],{cwd:root}).toString().split('\0').filter(Boolean).filter(f=>!f.startsWith('docs/')&&!f.startsWith('attached_assets/')&&!f.startsWith('.agents/'));
  const hash=async f=>crypto.createHash('sha256').update(await fs.readFile(root+'/'+f)).digest('hex');
  const before={};
  for(const f of git){try{before[f]=await hash(f);}catch{}}
  const files=new Map();
  const read=async f=>fs.readFile(root+'/'+f,'utf8');
  const replace=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Ambiguous/missing anchor '+a.slice(0,90));return s.replace(a,()=>b);};
  const stageRead=async f=>fs.readFile(review+'/.staging/b/'+f,'utf8');
  const schemaPath='artifacts/api-server/src/lib/canonicalHealthIdentitySchema.ts';
  let schema=await stageRead(schemaPath);
  const insertion='const jsonTimestamp = object({ kind: z.literal("postgres-json-text"), path: z.literal("maintenance_records.completed_at"), branch: z.enum(["numeric-anchor","legacy-anchor"]), value: capturedDate });\nconst syntheticTimestamp = object({ kind: z.literal("synthetic-iso"), path: z.literal("maintenance_records.completed_at"), branch: z.literal("no-anchor"), value: z.literal("1970-01-01T00:00:00.000Z") });\nexport function isSourceTimestampCell(v: unknown, kind: string, path: string): boolean {\n return typeof v === "object" && v !== null && (v as any).kind === kind && (v as any).path === path;\n}\n';
  schema=replace(schema,'const ownershipQueryTimestamp = postgresQueryTimestamp(',insertion+'const ownershipQueryTimestamp = postgresQueryTimestamp(');
  schema=schema.replace('z.union([capturedDate, completionQueryTimestamp])','z.union([capturedDate, completionQueryTimestamp, jsonTimestamp, syntheticTimestamp])').replace('z.union([decodedDate, capturedDate, completionQueryTimestamp])','z.union([capturedDate, decodedDate, completionQueryTimestamp, jsonTimestamp, syntheticTimestamp])');
  schema=schema.replaceAll('"postgres-query-text", "json-string"','"postgres-query-text", "postgres-json-text", "synthetic-iso", "json-string"').replace('"json-string", "postgres-query-text", "absent"','"json-string", "postgres-query-text", "postgres-json-text", "synthetic-iso", "absent"');
  const rawProof=schema.indexOf('const rawQueryCaptureProofSchema');
  schema=schema.slice(0,rawProof)+schema.slice(rawProof).replace('execution: z.literal("complete")',
    'execution: z.enum(["complete","numerical-input-detached"])');
  files.set(schemaPath,schema);
  const identityPath='artifacts/api-server/src/lib/canonicalHealthIdentity.ts';
  let identity=await stageRead(identityPath);
  identity=identity.replace('isPostgresQueryTimestamp, type','isPostgresQueryTimestamp, isSourceTimestampCell, type');
  identity=identity.replace('source === "postgres-query-text"\n        ? !isPostgresQueryTimestamp(completion.completedAt, "maintenance_records.completed_at")','["postgres-query-text","postgres-json-text","synthetic-iso"].includes(source)\n        ? !isSourceTimestampCell(completion.completedAt, source, "maintenance_records.completed_at")');
  identity=identity.replace('source === "postgres-query-text"\n          ? !rawQuery || !isPostgresQueryTimestamp(e.recordedAt, "maintenance_records.completed_at")','["postgres-query-text","postgres-json-text","synthetic-iso"].includes(source)\n          ? !rawQuery || !isSourceTimestampCell(e.recordedAt, source, "maintenance_records.completed_at")');
  files.set(identityPath,identity);
  files.set('lib/db/src/schema/rahal.ts',await stageRead('lib/db/src/schema/rahal.ts'));
  for(const name of ['0064_health_identity_format_additive.sql','0065_health_identity_format_cutover.sql'])files.set('lib/db/migrations/'+name,await stageRead('lib/db/migrations/'+name));
  let maintenance=await read('artifacts/api-server/src/routes/maintenance.ts');
  maintenance=replace(maintenance,'  let calculationHistory: MaintenanceCompletion[] = [];','  let calculationHistory: MaintenanceCompletion[] = [];\n  const completionOrigins = new Map<string,{kind: "postgres-json-text" | "synthetic-iso";branch: "numeric-anchor" | "legacy-anchor" | "no-anchor"}>();');
  maintenance=replace(maintenance,'      calculationHistory.push({','      completionOrigins.set(row.id, anchor\n        ? {kind: "postgres-json-text", branch: summary.numeric_anchor ? "numeric-anchor" : "legacy-anchor"}\n        : {kind: "synthetic-iso", branch: "no-anchor"});\n      calculationHistory.push({');
  maintenance=replace(maintenance,'return { bike, context, facts, conflicts: conflictRows, history, calculationHistory, requestedSevereUseConditions };','return { bike, context, facts, conflicts: conflictRows, history, calculationHistory, requestedSevereUseConditions, completionOrigins };');
  files.set('artifacts/api-server/src/routes/maintenance.ts',maintenance);
  let health=await read('artifacts/api-server/src/routes/healthIntelligence.ts');
  health='import { assertOwnedHealthDb } from "../lib/healthPhaseExecutor";\nimport { registerLiveFrame } from "../lib/healthLiveAdmission";\nimport { calculateOwnedHealth, readOwnedHealthHistory } from "../lib/healthRuntime";\n'+health;
  health=replace(health,'async function loadCalculation(','export async function loadHealthSourceFrame(');
  health=replace(health,'  // Phase 7 resolves the saved configuration;',
    '  assertOwnedHealthDb(db);\n  // Phase 7 resolves the saved configuration;');
  health=replace(health,'function dto(','export function healthSnapshotDto(').replaceAll('dto(', 'healthSnapshotDto(');
  health=replace(health,'function categoryDto(','export function healthCategoryDto(').replaceAll('categoryDto(', 'healthCategoryDto(');
  const addLine=health.split('\n').find(l=>l.includes('const add ='));
  health=replace(health,addLine,'  const evidenceOrigins: any[] = [];\n  const add = (item: HealthEvidence, origin: any = "absent") => { evidence.push(item); evidenceOrigins.push(origin); };');
  health=health.split('\n').map(l=>l.includes('add({')&&l.includes('recordedAt: completed.completedAt')?l.replace(/\}\);$/,'}, loaded.completionOrigins.get(completed.id));'):l.includes('add({')&&l.includes('recordedAt: record.completed_at')?l.replace(/\}\);$/,'}, {kind:"postgres-query-text"});'):l).join('\n');
  const start=health.indexOf('  const snapshotBucket ='), end=health.indexOf('\nasync function persisted(',start);
  if(start<0||end<0)throw Error('Health frame anchors missing');
  const calculatorStart=health.indexOf('  const result = calculateHealth({',start), calculatorEnd=health.indexOf('\n  });',calculatorStart);
  const numerical=health.slice(calculatorStart,calculatorEnd+6).replace('const result = calculateHealth({','const input = {').replace(/\}\);$/,'};');
  health=health.slice(0,start)+numerical+'\n  return registerLiveFrame(db, {bike:loaded.bike,ownership,context:loaded.context,\n    requestedSevereUseConditions:loaded.requestedSevereUseConditions,maintenance,facts:loaded.facts,\n    input,safeHistory:history.map((e:any)=>e.event_type),completionOrigins:loaded.completionOrigins,evidenceOrigins});\n}\n'+health.slice(end);
  const oldStart=health.indexOf('async function persisted('), oldEnd=health.indexOf('\n}',health.indexOf('async function calculateAndPersistUnshared(',oldStart))+2;
  if(oldStart<0||oldEnd<2)throw Error('Persist anchors missing');
  health=health.slice(0,oldStart)+'async function calculateAndPersistUnshared(_db:any,motorcycleId:string,ownerId:string,request:Request) {\n  const {pool}=await import("@workspace/db");\n  return calculateOwnedHealth(pool,motorcycleId,ownerId,request);\n}'+health.slice(oldEnd);
  const historyStart=health.indexOf('    const t = await import("@workspace/db");',health.indexOf('router.get("/motorcycles/:motorcycleId/health/history"'));
  const historyEnd=health.indexOf('    res.json({ motorcycleId: bike.id, snapshots });',historyStart);
  if(historyStart<0||historyEnd<0)throw Error('History anchors missing');
  health=health.replaceAll('categoryDto','healthCategoryDto');
  const beforeHistory=health;
  health=health.slice(0,historyStart)+'    const {pool}=await import("@workspace/db");\n    const history=await readOwnedHealthHistory(pool,motorcycleId,ownerId);\n    if (!history) {res.status(404).json({error:"Not found",code:"MOTORCYCLE_NOT_FOUND"});return;}\n    res.json(history);'+health.slice(historyEnd+'    res.json({ motorcycleId: bike.id, snapshots });'.length);
  health=health.replaceAll('categoryDto','healthCategoryDto');
  files.set('artifacts/api-server/src/routes/healthIntelligence.ts',health);
  let app=await read('artifacts/api-server/src/app.ts');
  app='import {healthIngress} from "./middlewares/healthIngress";\nimport {isHealthPath} from "./lib/healthRuntime";\n'+app;
  app=replace(app,'app.use("/api", provisionDevelopmentMockAccount);','app.use("/api", (req,res,next)=>isHealthPath(req.path)?next():provisionDevelopmentMockAccount(req,res,next));\napp.use("/api",healthIngress);');
  app=replace(app,'app.use("/api", sensitiveEndpointRateLimit);','app.use("/api",(req,res,next)=>isHealthPath(req.path)?next():sensitiveEndpointRateLimit(req,res,next));');
  files.set('artifacts/api-server/src/app.ts',app);
  let garage=await read('artifacts/api-server/src/middlewares/garageAccess.ts');
  garage='import {isHealthPath} from "../lib/healthRuntime";\n'+garage;
  garage=replace(garage,'  if (/^\\/motorcycles\\/[^/]+\\/health\\/recalculate(?:\\/|$)/.test(req.path)) { next(); return; }','  if (isHealthPath(req.path)) {next();return;}');
  files.set('artifacts/api-server/src/middlewares/garageAccess.ts',garage);
  for(const f of await fs.readdir(review+'/complete-candidate')) {const dir=f==='healthIngress.ts'?'middlewares':'lib'; files.set('artifacts/api-server/src/'+dir+'/'+f,await fs.readFile(review+'/complete-candidate/'+f,'utf8'));}
  await fs.mkdir(out,{recursive:true});
  for(const [file,value] of files){ for(const side of ['a','b']){
    const p=out+'/'+side+'/'+file;await fs.mkdir(path.dirname(p),{recursive:true});
    if(side==='a'&&!before[file]) {await fs.rm(p,{force:true});continue;}
    await fs.writeFile(p,side==='b'?value:await read(file));
  } }
  const diff=cp.spawnSync('git',['diff','--no-index','--no-ext-diff','--',out+'/a',out+'/b'],{encoding:'utf8',maxBuffer:10000000});
  if(![0,1].includes(diff.status))throw Error(diff.stderr);
  let text=diff.stdout.replaceAll('a'+out+'/a/', 'a/').replaceAll('a'+out+'/b/', 'a/').replaceAll('b'+out+'/b/', 'b/');
  await fs.writeFile(out+'/complete-implementation.patch',text);
  const changed=[],after={};
  for(const f of Object.keys(before)){after[f]=await hash(f);if(after[f]!==before[f])changed.push(f);}
  const historyOld=out+'/history-a.ts',historyNew=out+'/history-b.ts';
  await fs.writeFile(historyOld,beforeHistory);
  await fs.writeFile(historyNew,health);
  const hd=cp.spawnSync('git',['diff','--no-index','--',historyOld,historyNew],{encoding:'utf8',maxBuffer:1000000});
  await fs.writeFile(out+'/health-history-subdiff.patch',hd.stdout
    .replaceAll('a'+historyOld,'a/artifacts/api-server/src/routes/healthIntelligence.ts')
    .replaceAll('b'+historyNew,'b/artifacts/api-server/src/routes/healthIntelligence.ts'));
  const result={classification:'NOT READY FOR IMPLEMENTATION AUTHORIZATION',changedFileList:[...files.keys()].sort(),testFileList:[...files.keys()].filter(f=>f.endsWith('.test.ts')),migrationFileList:[...files.keys()].filter(f=>f.endsWith('.sql')),protectedFileCount:Object.keys(before).length,modifiedProtectedFiles:changed,hashBefore:before,hashAfter:after,proposedCodeExecuted:false,testsExecuted:false,migrationsExecuted:false};
  await fs.writeFile(out+'/manifest.json',JSON.stringify(result,null,2));
  return {files:result.changedFileList,tests:result.testFileList,migrations:result.migrationFileList,protected:result.protectedFileCount,changed};
})().then(r=>console.log(JSON.stringify(r,null,2)));
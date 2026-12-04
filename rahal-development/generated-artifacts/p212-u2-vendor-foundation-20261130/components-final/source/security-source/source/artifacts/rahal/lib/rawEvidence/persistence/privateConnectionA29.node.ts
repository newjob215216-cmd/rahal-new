/** The only Store connection factory. No raw DB/Statement is returned.
 * Wrapper identity is native-ref-backed, NOT a claim about sqlite3* identity. */
import * as sqlite from 'node:sqlite';
import {createHash} from 'node:crypto';
import {executeOwnedStatement} from './ownedStatementLifecycle.node.ts';
import {pinImage415,verifyPin415} from './pinnedImageA415.node.ts';
import {registerGuardianAnchor413} from './guardianAnchorA413.node.ts';
import {guardianSqliteUri413} from './guardianSqliteUriA413.node.ts';
import {requireWholeInspectionMaterialization29} from './inspectionAdmissionA29.node.ts';
import {withInspectionCleanup} from './inspectionCleanup.node.ts';
import {executeOwnedRead29,type NativeReadBoundary29} from './ownedReadStatement.node.ts';
import {insist,AmbiguousCommitError,INVOCATION_FIELDS,JOURNAL_FIELDS,parseInvocationImage,
  invocationProjectionImage,journalImage,validateJournalShape,type InvocationProjection,type InvocationEvent} from './model.ts';
import type {Binding,Row} from './store.ts';
import {operationForPrivateHost29,type CompiledOperation29} from './operationRegistryA29.node.ts';
type Statement={get(...v:Binding[]):Row|undefined;all(...v:Binding[]):Row[];run(...v:Binding[]):{changes:number|bigint};close():void};
type Database={setAuthorizer(cb:(a:number,b:string|null,c:string|null,d:string|null,e:string|null)=>number):void;
  readonly limits:{readonly attach:number};
  exec(s:string):void;prepare(s:string):Statement;close():void};
export interface NativeObjectHost29 extends NativeReadBoundary29 {
  create(db:object):object;begin(h:object,db:object):number;control(h:object,tx:number,s:string):void;
  controlDone(h:object,success:boolean):void;authorize(h:object,...action:(number|string|null)[]):number;
  prepare(h:object,tx:number,cap:object|undefined,plan:string,sql:string,bindings:string,resource:string,actions:unknown):void;
  seal(h:object):void;bindStatement(h:object,s:object,sql:string,bindings:string):void;consume(h:object,s:object):void;
  postRead(h:object,tx:number):void;
  invalidate(h:object):boolean;
  quarantine(h:object):void;
}
export interface PrivateConnection29 {
  begin(sql:'BEGIN'|'BEGIN IMMEDIATE'):number;commit():void;rollback():void;
  get(sql:string,...values:Binding[]):Row|undefined;all(sql:string,...values:Binding[]):Row[];
  run(sql:string,...values:Binding[]):never;execute(plan:CompiledOperation29):never;close():void;
}
const hash=(text:string)=>createHash('sha256').update(text).digest('hex');
let installedNative29:Readonly<{path:string;digest:string;host:NativeObjectHost29}>|undefined;
let guardianExtension413:Readonly<{path:string;digest:string}>|undefined;
let nativeLoadPhase29:'unused'|'loading'|'loaded'|'quarantined'='unused';
/** Native artifact loader does not open a database. */
export function loadNativeHost29(path:string,digest:string,
  extension?:Readonly<{path:string;digest:string}>):NativeObjectHost29{
  // dlopen can have effects before throwing or publishing exports. Never
  // retry a partially initialized DSO or re-enter through a module initializer.
  insist(nativeLoadPhase29==='unused'||nativeLoadPhase29==='loaded','A29_NATIVE_LOAD_UNCERTAIN_RETAINED');
  const image=pinImage415('/proc/self/fd/21',digest);
  if(extension){
    if(guardianExtension413)insist(guardianExtension413.path===extension.path&&
      guardianExtension413.digest===extension.digest,'A413_EXTENSION_REPLACEMENT_DENIED');
    else guardianExtension413=Object.freeze({path:extension.path,digest:extension.digest});
  }
  if(installedNative29){
    insist(installedNative29.path===path&&installedNative29.digest===digest,'A29_NATIVE_HOST_REPLACEMENT_DENIED');
    return installedNative29.host;
  }
  // require() resolves /proc/self/fd/N back to a pathname in its CJS resolver.
  // Use the documented process.dlopen boundary so the pinned path reaches
  // the native loader without that path replacement window.
  const module={exports:{}} as NodeJS.Module;
  nativeLoadPhase29='loading';
  try{
    process.dlopen(module,image.loaderPath);
    verifyPin415(image);
    const host=module.exports as NativeObjectHost29;
    // A single quarantine method is not the private host contract. Validate
    // every actual caller before installation, without invoking export getters.
    for(const key of ['create','begin','control','controlDone','authorize','prepare',
       'seal','bindStatement','consume','postRead','invalidate','quarantine',
       'readPrepare','readBind','readDone','readClosed','step'] as const){
      const descriptor=Object.getOwnPropertyDescriptor(host,key);
      insist(descriptor&&'value'in descriptor&&typeof descriptor.value==='function',
        'A29_NATIVE_HOST_EXPORT:'+key);
    }
    installedNative29=Object.freeze({path,digest,host});
    nativeLoadPhase29='loaded';return host;
  }catch(error){
    nativeLoadPhase29='quarantined';throw error;
  }
}
/** Called by the actual Store before its still-required trusted inspection
 * handoff. The anchor authenticates/registers natively or fails; it cannot
 * make the later catalog, source ownership or application gate true. */
export function prepareGuardianRegistration413():void{
  insist(installedNative29&&guardianExtension413,'A413_NATIVE_RUNTIME_NOT_BOUND');
  registerGuardianAnchor413(guardianExtension413.path,guardianExtension413.digest);
}
/** Private source owner. No database/statement, arbitrary SQL or numeric
 * source capability escapes. MAIN selection is authenticated by the native
 * original role of the SAME registered VFS, never by the URI alone. */
export function inspectOriginalMain436(path:string,memoryBudget:number){
  requireWholeInspectionMaterialization29(memoryBudget);
  insist(installedNative29&&guardianExtension413,'A436_PINNED_RUNTIME_NOT_INSTALLED');
  // sqlite.node.ts itself uses this connection boundary. Import its catalog
  // consumer only after module initialization and preventive admission, not
  // through a schema -> connection -> observation -> schema startup cycle.
  return import('./catalogAcquireA28.node.ts').then(({acquirePrivateRowBody28})=>{
  requireWholeInspectionMaterialization29(memoryBudget);
  prepareGuardianRegistration413();
  const extension=guardianExtension413!;
  const image=pinImage415('/proc/self/fd/22',extension.digest);
  const api=sqlite as unknown as {DatabaseSync:new(p:string,o:object)=>{
    exec(s:string):void;prepare(s:string):Statement;loadExtension(p:string,e:string):void;
    enableLoadExtension(v:boolean):void;close():void;
  }};
  const db=new api.DatabaseSync(guardianSqliteUri413(path,'ro'),{
    readOnly:true,allowExtension:true,defensive:true,enableDoubleQuotedStringLiterals:false,
    limits:{attach:0,column:64,exprDepth:32,sqlLength:16384,vdbeOp:4096},
  });
  // A partial load/open may own native wrappers. Each cleanup is attempted
  // once and retains the original error; no lease/provider release is inferred.
  return withInspectionCleanup(()=>{
    db.exec('PRAGMA trusted_schema=OFF;PRAGMA temp_store=MEMORY;PRAGMA cache_size=-32;PRAGMA mmap_size=0');
    db.loadExtension(image.loaderPath,'sqlite3_catalogreader28_init');
    verifyPin415(image);db.enableLoadExtension(false);db.exec('BEGIN');
    return withInspectionCleanup(()=>acquirePrivateRowBody28(db),()=>db.exec('ROLLBACK'));
  },()=>withInspectionCleanup(()=>db.enableLoadExtension(false),()=>db.close()));
  });
}
/** Internal only. Store invokes this only after its unchanged before-open gate.
 * All application opening remains refused. No public fixture opener bypasses it. */
export function openStoreConnection29(path:string):PrivateConnection29{
  // Cannot call this factory directly to bypass Store's before-open gate.
  throwBeforeOpening29();
  insist(installedNative29,'A29_NATIVE_BOOTSTRAP_NOT_BOUND');
  const native=installedNative29.host;
  const api=sqlite as unknown as {Database:new(path:string,opts:object)=>Database};
  const db=new api.Database(guardianSqliteUri413(path,'rw'),{
    defensive:true,allowExtension:false,enableDoubleQuotedStringLiterals:false,
    // Frozen Node applies constructor limits to the real connection, before
    // application SQL. Backup uses independent handles, never ATTACH.
    limits:{attach:0},
  });
  // Database construction and native binding are distinct acquisitions.
  // If native binding fails there is no handle to invalidate/quarantine, but
  // the already-created SQLite wrapper still requires one close attempt.
  let handle:object;
  try{handle=native.create(db);}
  catch(error){return withInspectionCleanup(()=>{throw error;},()=>db.close());}
  let transaction=0,closed=false,active=false,releaseUncertain=false;
  const retirementErrors:unknown[]=[];
  const retirementFailure=()=>{
    const error=new AmbiguousCommitError();
    if(retirementErrors.length)Object.defineProperty(error,'cause',{
      value:new AggregateError([...retirementErrors],'A29_CONNECTION_RETIREMENT_FAILED'),
    });
    return error;
  };
  const check=()=>insist(!closed&&active&&transaction>0,'A29_TRANSACTION_EXPIRED');
  // FIRST connection operation after construction; no app statement precedes it.
  try{
    db.setAuthorizer((...action)=>native.authorize(handle,...action));
    insist(db.limits.attach===0,'A420_SINGLE_DATABASE_LIMIT_NOT_APPLIED');
  }
  catch(error){
    // This does not authorize a replacement/open retry. A close whose
    // outcome is uncertain leaves the native identity quarantined.
    return withInspectionCleanup(()=>{throw error;},
      ()=>withInspectionCleanup(()=>db.close(),()=>native.quarantine(handle)));
  }
  // Closing the JS wrapper is not proof that its native references or SQLite
  // connection were released. Attempt both cleanups even if either fails.
  // An uncertain result is sticky: repeated close() cannot report success
  // merely because the wrapper was already marked unusable.
  const retire=():boolean=>{
    if(closed)return !releaseUncertain;
    closed=true;active=false;
    let nativeReleased=false,databaseReleased=false;
    try{db.close();databaseReleased=true;}catch(error){retirementErrors.push(error);}
    if(databaseReleased){
      try{
        nativeReleased=native.invalidate(handle);
        if(!nativeReleased)retirementErrors.push(new Error('A29_NATIVE_REFERENCE_RELEASE_UNPROVEN'));
      }catch(error){retirementErrors.push(error);}
    }
    if(!databaseReleased||!nativeReleased){
      // Keep the database reference, native slot and module charge pinned
      // when SQLite's close outcome is uncertain. Do not first delete the
      // reference and then depend on the JS caller keeping this wrapper alive.
      try{native.quarantine(handle);}catch(error){retirementErrors.push(error);}
    }
    releaseUncertain=!(nativeReleased&&databaseReleased);
    return !releaseUncertain;
  };
  const unknown=():never=>{retire();throw new AmbiguousCommitError();};
  const control=(sql:'BEGIN'|'BEGIN IMMEDIATE'|'COMMIT'|'ROLLBACK')=>{
    const begin=sql.startsWith('BEGIN');
    if(begin)insist(!active&&!closed,'A29_NESTED_TRANSACTION');else check();
    try{
      if(begin){transaction=native.begin(handle,db);active=true;}
      native.control(handle,transaction,begin?'BEGIN':sql);
      db.exec(sql);native.controlDone(handle,true);if(!begin)active=false;
    }catch(error){
      // Native begin/control can acquire authority before a return failure.
      // Parent retirement covers those calls too; preserve the original cause.
      return withInspectionCleanup(()=>{throw error;},()=>{
        if(!retire())throw retirementFailure();
      });
    }
  };
  const read=(sql:string,values:Binding[],all:boolean)=>{
    check();
    try{return executeOwnedRead29(native,handle,transaction,sql,values,all,s=>db.prepare(s));}
    catch(error){return withInspectionCleanup(()=>{throw error;},()=>{
      if(!retire())throw retirementFailure();
    });}
  };
  const execute=(token:CompiledOperation29):never=>{
    const plan=operationForPrivateHost29(token);
    check();insist(plan.transaction===transaction,'A29_TRANSACTION_SUBSTITUTION');
    // Only internally compiled, WeakMap-issued envelopes can reach preparation.
    // DML remains disabled because the actual Core issuer/accounting are absent.
    for(const step of plan.statements){
      const sqlDigest=hash(step.sql),bindingsDigest=hash(JSON.stringify(step.bindings));
      try{
         native.prepare(handle,transaction,undefined,plan.digest,sqlDigest,bindingsDigest,plan.resourceDigest,step.actions);
         executeOwnedStatement(()=>db.prepare(step.sql),statement=>{
           native.seal(handle);native.bindStatement(handle,statement,sqlDigest,bindingsDigest);
           native.step(handle,statement);
           const result=statement.run(...step.bindings);
           insist(BigInt(result.changes)===BigInt(step.expectedChanges),'A29_UNEXPECTED_AFFECTED_ROWS');
         },statement=>native.consume(handle,statement));
       }catch(error){
         // The statement's one close attempt preceded database retirement.
         // Preserve BOTH the operation/close failure and parent uncertainty.
         return withInspectionCleanup(()=>{throw error;},()=>{
           if(!retire())throw retirementFailure();
         });
       }
    }
    try{
    native.postRead(handle,transaction);
    const expected=parseInvocationImage(plan.postState.invocation),event=JSON.parse(plan.postState.event) as InvocationEvent;
    validateJournalShape(event);
    const ledger=read(`SELECT ${INVOCATION_FIELDS.join(',')} FROM invocations WHERE id=?`,[String(expected.id)],false);
    const journal=read(`SELECT ${JOURNAL_FIELDS.join(',')} FROM invocation_evidence WHERE event_id=?`,[String(event.event_id)],false);
    insist(ledger&&journal&&!Array.isArray(ledger)&&!Array.isArray(journal),'A29_POST_STATE_MISSING');
    insist(invocationProjectionImage(ledger as InvocationProjection)===plan.postState.invocation&&
      journalImage(journal as InvocationEvent)===plan.postState.event,'A29_EXACT_POST_STATE_MISMATCH');
    // Even verified rows are not admission or permission to COMMIT/release.
    throw new Error('A29_APPLICATION_ADMISSION_CLOSED_AFTER_POST_VERIFICATION');
    }catch(error){return withInspectionCleanup(()=>{throw error;},()=>{
      if(!retire())throw retirementFailure();
    });}
  };
  return Object.freeze({
    begin:(sql:'BEGIN'|'BEGIN IMMEDIATE')=>{control(sql);return transaction;},commit:()=>control('COMMIT'),rollback:()=>control('ROLLBACK'),
    get:(sql:string,...v:Binding[])=>read(sql,v,false) as Row|undefined,
    all:(sql:string,...v:Binding[])=>read(sql,v,true) as Row[],
    run:():never=>{throw new Error('A29_DIRECT_SQL_MUTATION_DENIED');},execute,
    close:()=>{if(!retire())throw retirementFailure();},
  });
}
function throwBeforeOpening29():void{
  // Deliberately not a boolean/config argument. No accepted production provider
  // exists for the retained V2 ownership and maximum-live handoff.
  throw new Error('V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED');
}

/** Actual inspection-only factory entry, separate from the still-refused
 * writable Store factory. Lazy loading leaves fixture imports unchanged.
 * It cannot accept a FixtureBinding, native host or fabricated lease. */
export async function prepareProductionStoreInspection29(root:string,waitMs:number,memoryBudget:number){
  // Deterministic canonical refusal precedes even loading the session entry.
  requireWholeInspectionMaterialization29(memoryBudget);
  const {beginProductionInspectionSession,prepareProductionInspection}=
    await import('./productionInspectionSession.node.ts');
  const session=beginProductionInspectionSession(root,waitMs,memoryBudget);
  return prepareProductionInspection(session,memoryBudget);
}

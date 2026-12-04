/** The only Store connection factory. No raw DB/Statement is returned.
 * Wrapper identity is native-ref-backed, NOT a claim about sqlite3* identity. */
import * as sqlite from 'node:sqlite';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {insist,AmbiguousCommitError,INVOCATION_FIELDS,JOURNAL_FIELDS,parseInvocationImage,
  invocationProjectionImage,journalImage,validateJournalShape,type InvocationProjection,type InvocationEvent} from './model.ts';
import type {Binding,Row} from './store.ts';
import {operationForPrivateHost29,type CompiledOperation29} from './operationRegistryA29.node.ts';
type Statement={get(...v:Binding[]):Row|undefined;all(...v:Binding[]):Row[];run(...v:Binding[]):{changes:number|bigint};close():void};
type Database={setAuthorizer(cb:(a:number,b:string|null,c:string|null,d:string|null,e:string|null)=>number):void;
  exec(s:string):void;prepare(s:string):Statement;close():void};
export interface NativeObjectHost29 {
  create(db:object):object;begin(h:object,db:object):number;control(h:object,tx:number,s:string):void;
  controlDone(h:object,success:boolean):void;authorize(h:object,...action:(number|string|null)[]):number;
  prepare(h:object,tx:number,cap:object|undefined,plan:string,sql:string,bindings:string,resource:string,actions:unknown):void;
  seal(h:object):void;bindStatement(h:object,s:object,sql:string,bindings:string):void;consume(h:object,s:object):void;
  postRead(h:object,tx:number):void;
  invalidate(h:object):boolean;
}
export interface PrivateConnection29 {
  begin(sql:'BEGIN'|'BEGIN IMMEDIATE'):number;commit():void;rollback():void;
  get(sql:string,...values:Binding[]):Row|undefined;all(sql:string,...values:Binding[]):Row[];
  run(sql:string,...values:Binding[]):never;execute(plan:CompiledOperation29):never;close():void;
}
const hash=(text:string)=>createHash('sha256').update(text).digest('hex');
let installedNative29:Readonly<{path:string;digest:string;host:NativeObjectHost29}>|undefined;
/** Native artifact loader does not open a database. */
export function loadNativeHost29(path:string,digest:string):NativeObjectHost29{
  insist(createHash('sha256').update(readFileSync(path)).digest('hex')===digest,'A29_NATIVE_HOST_ARTIFACT');
  if(installedNative29){
    insist(installedNative29.path===path&&installedNative29.digest===digest,'A29_NATIVE_HOST_REPLACEMENT_DENIED');
    return installedNative29.host;
  }
  const host=createRequire(path)(path) as NativeObjectHost29;
  installedNative29=Object.freeze({path,digest,host});return host;
}
/** Internal only. Store invokes this only after its unchanged before-open gate.
 * All application opening remains refused. No public fixture opener bypasses it. */
export function openStoreConnection29(path:string):PrivateConnection29{
  // Cannot call this factory directly to bypass Store's before-open gate.
  throwBeforeOpening29();
  insist(installedNative29,'A29_NATIVE_BOOTSTRAP_NOT_BOUND');
  const native=installedNative29.host;
  const api=sqlite as unknown as {Database:new(path:string,opts:object)=>Database};
  const db=new api.Database(path,{defensive:true,allowExtension:false}),handle=native.create(db);
  let transaction=0,closed=false,active=false;
  const check=()=>insist(!closed&&active&&transaction>0,'A29_TRANSACTION_EXPIRED');
  // FIRST connection operation after construction; no app statement precedes it.
  db.setAuthorizer((...action)=>native.authorize(handle,...action));
  const unknown=():never=>{closed=true;active=false;native.invalidate(handle);try{db.close();}catch{/* obligations remain */}
    throw new AmbiguousCommitError();};
  const control=(sql:'BEGIN'|'BEGIN IMMEDIATE'|'COMMIT'|'ROLLBACK')=>{
    const begin=sql.startsWith('BEGIN');
    if(begin){insist(!active&&!closed,'A29_NESTED_TRANSACTION');transaction=native.begin(handle,db);active=true;}else check();
    native.control(handle,transaction,begin?'BEGIN':sql);
    try{db.exec(sql);native.controlDone(handle,true);if(!begin)active=false;}
    catch{try{native.controlDone(handle,false);}catch{/* invalidate below */}return unknown();}
  };
  const read=(sql:string,values:Binding[],all:boolean)=>{
    check();const stmt=db.prepare(sql);try{return all?stmt.all(...values):stmt.get(...values);}finally{stmt.close();}
  };
  const execute=(token:CompiledOperation29):never=>{
    const plan=operationForPrivateHost29(token);
    check();insist(plan.transaction===transaction,'A29_TRANSACTION_SUBSTITUTION');
    // Only internally compiled, WeakMap-issued envelopes can reach preparation.
    // DML remains disabled because the actual Core issuer/accounting are absent.
    for(const step of plan.statements){
      const sqlDigest=hash(step.sql),bindingsDigest=hash(JSON.stringify(step.bindings));
      native.prepare(handle,transaction,undefined,plan.digest,sqlDigest,bindingsDigest,plan.resourceDigest,step.actions);
      let statement:Statement|undefined;
      try{
        statement=db.prepare(step.sql);native.seal(handle);native.bindStatement(handle,statement,sqlDigest,bindingsDigest);
        const result=statement.run(...step.bindings);
        insist(BigInt(result.changes)===BigInt(step.expectedChanges),'A29_UNEXPECTED_AFFECTED_ROWS');
        native.consume(handle,statement);
      }catch(error){native.invalidate(handle);closed=true;try{db.close();}catch{/* quarantine */}throw error;}
      finally{statement?.close();}
    }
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
  };
  return Object.freeze({
    begin:(sql:'BEGIN'|'BEGIN IMMEDIATE')=>{control(sql);return transaction;},commit:()=>control('COMMIT'),rollback:()=>control('ROLLBACK'),
    get:(sql:string,...v:Binding[])=>read(sql,v,false) as Row|undefined,
    all:(sql:string,...v:Binding[])=>read(sql,v,true) as Row[],
    run:():never=>{throw new Error('A29_DIRECT_SQL_MUTATION_DENIED');},execute,
    close:()=>{if(!closed){native.invalidate(handle);closed=true;active=false;db.close();}},
  });
}
function throwBeforeOpening29():void{
  // Deliberately not a boolean/config argument. No accepted production provider
  // exists for the retained V2 ownership and maximum-live handoff.
  throw new Error('V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED');
}

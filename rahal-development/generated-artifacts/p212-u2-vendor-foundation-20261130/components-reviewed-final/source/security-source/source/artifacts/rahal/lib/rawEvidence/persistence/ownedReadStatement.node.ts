/** Actual private Owner read adapter. No opener, SQL issuer or capacity grant.
 * Native identity is admitted before prepare and retained THROUGH close. */
import {createHash} from 'node:crypto';
import {withInspectionCleanup} from './inspectionCleanup.node.ts';
import type {Binding,Row} from './store.ts';
export type OwnedReadStatement29={
  get(...values:Binding[]):Row|undefined;all(...values:Binding[]):Row[];close():void;
};
export interface NativeReadBoundary29{
  readPrepare(h:object,transaction:number,sql:string):void;
  readBind(h:object,statement:object,sql:string):void;
  step(h:object,statement:object):void;
  readDone(h:object,statement:object,success:boolean):void;
  readClosed(h:object,statement:object,success:boolean):void;
  quarantine(h:object):void;
}
export function executeOwnedRead29(native:NativeReadBoundary29,handle:object,
  transaction:number,sql:string,values:Binding[],all:boolean,
  prepare:(sql:string)=>OwnedReadStatement29):Row|Row[]|undefined{
  const digest=createHash('sha256').update(sql).digest('hex');
  let statement:OwnedReadStatement29|undefined,bound=false,done=false;
  return withInspectionCleanup(()=>{
    // A native prepare can acquire its phase/reference and THEN fail while
    // returning to JS. The same cleanup scope must cover that boundary too.
    native.readPrepare(handle,transaction,digest);
    statement=prepare(sql);
    native.readBind(handle,statement,digest);bound=true;
    return withInspectionCleanup(()=>{
      native.step(handle,statement!);
      const value=all?statement!.all(...values):statement!.get(...values);
      native.readDone(handle,statement!,true);done=true;return value;
    },()=>{if(!done)native.readDone(handle,statement!,false);});
  },()=>{
    if(!statement){native.quarantine(handle);return;}
    let closed=false;
    return withInspectionCleanup(()=>{
      statement!.close();closed=true;
    },()=>{
      if(bound){
        try{native.readClosed(handle,statement!,closed);}
        catch(error){return withInspectionCleanup(()=>{throw error;},()=>native.quarantine(handle));}
      }
      else native.quarantine(handle);
    });
  });
}

/** Scope of the actual prepared statement, not a second issuer/opener.
 * Caller must already possess its native preparation authority. Completion
 * (which can consume the native strong reference) follows acknowledged close.
 * On prepare/execute/close failure the caller retains/quarantines its parent. */
import {withInspectionCleanup} from './inspectionCleanup.node.ts';
export function executeOwnedStatement<S extends {close():void}>(
  prepare:()=>S,execute:(statement:S)=>void,complete:(statement:S)=>void):void{
  let statement:S|undefined;
  withInspectionCleanup(()=>{
    statement=prepare();execute(statement);
  },()=>{statement?.close();});
  complete(statement!);
}

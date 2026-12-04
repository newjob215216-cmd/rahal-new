// Test-process-only boundary. Never initialize node:sqlite or a native addon.
import { registerHooks } from 'node:module';
if(process.version!=='v22.23.5')throw Error('USE_VERIFIED_TOOLING_RUNTIME_ONLY');
const state={sqliteImports:0,nativeAttempts:0};
Object.defineProperty(globalThis,Symbol.for('rahal.p212.scratch.mock-only'),{value:state});
const refused=()=>{state.nativeAttempts++;throw Error('SQLITE_OR_NATIVE_EXECUTION_PROHIBITED');};
process.dlopen=refused;
const mock=`const refused=()=>{const s=globalThis[Symbol.for('rahal.p212.scratch.mock-only')];s.nativeAttempts++;throw Error('SQLITE_EXECUTION_PROHIBITED');};
export {refused as Database,refused as DatabaseSync,refused as Statement,refused as StatementSync,refused as backup};
export const constants=Object.freeze({});`;
registerHooks({resolve(specifier,context,next){
  if(specifier==='node:sqlite'){
    state.sqliteImports++;
    return {url:'data:text/javascript,'+encodeURIComponent(mock),shortCircuit:true};
  }
  if(specifier.endsWith('.node'))refused();
  return next(specifier,context);
}});

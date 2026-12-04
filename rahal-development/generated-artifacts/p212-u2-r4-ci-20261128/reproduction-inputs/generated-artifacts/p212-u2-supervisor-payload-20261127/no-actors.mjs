// Tool-process-only strengthening of the existing mock-only environment.
import '../p212-u2-scratch-preparation-cleanup-20261126/mock-only-loader.mjs';
import child from 'node:child_process';
import {syncBuiltinESMExports} from 'node:module';
let childAttempts=0;
for(const name of ['spawn','spawnSync','fork','exec','execSync','execFile','execFileSync']){
  child[name]=()=>{childAttempts++;throw Error('CHILD_ACTOR_EXECUTION_PROHIBITED');};
}
syncBuiltinESMExports();
process.on('exit',()=>{
  const native=globalThis[Symbol.for('rahal.p212.scratch.mock-only')];
  console.error(JSON.stringify({kind:'TOOL_BOUNDARY',childAttempts,...native}));
  if(childAttempts||native.nativeAttempts)process.exitCode=1;
});

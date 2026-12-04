/* One distinct, explicitly authorized A40.7 route. Never invokes the old
 * device method. Negotiation is not fork/COW/mapping/provider qualification. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {realpathSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const addon=realpathSync(process.argv[2]),root=realpathSync(process.argv[3]);
assert(root.startsWith(resolve('generated-artifacts/p212-a407/focused-')));
assert.equal(process.version,'v26.13.0');
const actor=createRequire(import.meta.url)(addon);
assert.equal(typeof actor.prepareUserModeCowObserver407,'function');
const receipt=actor.prepareUserModeCowObserver407();
assert.equal(receipt.creationRoute,'userfaultfd:UFFD_USER_MODE_ONLY');
assert(['UNSUPPORTED','SELF_MM_FDS_READY'].includes(receipt.status));
assert.throws(()=>actor.prepareUserModeCowObserver407(),/ACTOR_OR_RETRY_REFUSED/);
const output={event:'a407-distinct-usermode-only-route',...receipt,
  attempts:1,retryRejectedBeforeSyscall:true,deviceInvoked:false,
  kernelOriginFaultCoverage:false,forkCOW:'UNKNOWN',mappingIdentity:'UNKNOWN',provider:'UNKNOWN',
  libatomicMappings:readFileSync('/proc/self/maps','utf8').split('\n').filter(s=>s.includes('libatomic'))};
writeFileSync(root+'/user-mode-result.json',JSON.stringify(output,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(output));

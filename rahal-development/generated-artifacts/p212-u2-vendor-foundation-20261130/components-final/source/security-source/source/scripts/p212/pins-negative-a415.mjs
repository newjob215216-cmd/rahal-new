import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {openSync,closeSync,ftruncateSync,symlinkSync,unlinkSync,readdirSync,writeSync} from 'node:fs';
import {pinImage415,IMAGE_MAX415} from '../../artifacts/rahal/lib/rawEvidence/persistence/pinnedImageA415.node.ts';
const [out,binary]=process.argv.slice(2);
assert(out.startsWith(resolve('generated-artifacts/p212-a415/')+'/'));
const large=out+'/negative-large-image415',small=out+'/negative-short-image415',link=out+'/negative-link415';
const a=openSync(large,'wx',0o600),b=openSync(small,'wx',0o600);
ftruncateSync(a,IMAGE_MAX415+1);writeSync(b,Buffer.from([0]));closeSync(a);closeSync(b);
symlinkSync(binary,link);
try{
 const before=readdirSync('/proc/self/fd').length;
 assert.throws(()=>pinImage415(large,'0'.repeat(64)),/TYPE_SIZE_OWNER/);
 assert.throws(()=>pinImage415(small,'0'.repeat(64)),/TYPE_SIZE_OWNER/);
 assert.throws(()=>pinImage415(link,'0'.repeat(64)),/CANONICAL_PATH/);
 assert.throws(()=>pinImage415(binary,'bad'),/IMAGE_ARGUMENTS/);
 assert.throws(()=>pinImage415(binary,'0'.repeat(64)),/DIGEST_OR_METADATA/);
 assert.equal(readdirSync('/proc/self/fd').length,before);
 console.log(JSON.stringify({cases:6,scope:'BOUNDED_PIN_NEGATIVES_AND_FD_BALANCE',authorityIssued:false}));
}finally{unlinkSync(link);unlinkSync(small);unlinkSync(large);}

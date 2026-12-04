import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,fstatSync,openSync,closeSync,ftruncateSync,symlinkSync,unlinkSync} from 'node:fs';
import {resolve} from 'node:path';
import {loadNativeHost29} from '../../artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts';
import {registerGuardianAnchor413} from '../../artifacts/rahal/lib/rawEvidence/persistence/guardianAnchorA413.node.ts';
import {pinImage415,IMAGE_MAX415} from '../../artifacts/rahal/lib/rawEvidence/persistence/pinnedImageA415.node.ts';
const [host,hostHash,extension,extensionHash,out,nonce]=process.argv.slice(2);
assert.equal(process.version,'v26.13.0');
assert(!('DATABASE_URL' in process.env)&&!('MIGRATION_DATABASE_URL' in process.env));
assert(out.startsWith(resolve('generated-artifacts/p212-a415/')+'/'));
assert(/^[a-f0-9]{16}$/.test(nonce));
const result={scope:'SEALED_IMAGES_AND_REAL_UNBOUND_CHANNEL_REFUSAL_ONLY',fileDatabasesOpened:0,
 guardianImpersonated:false,actualOwnerOpened:false,integratedAcceptance:false,cases:0};
try{
 const image=pinImage415('/proc/self/fd/21',hostHash);
 assert.equal(image.fd,21);assert.equal(image.bytes,Number(fstatSync(21).size));result.cases++;
 const native=loadNativeHost29(host,hostHash,{path:extension,digest:extensionHash});
 assert.equal(typeof native.create,'function');assert.equal(typeof native.quarantine,'function');
 result.hostLoadedWithExactBackingProof=true;result.cases++;
 assert.throws(()=>registerGuardianAnchor413(extension,extensionHash),
   /A413_AUTHENTICATED_GUARDIAN_TRANSPORT_NOT_INSTALLED:23/);
 result.readerPassedLoadedBackingAndEngineChecks=true;result.cases++;
 assert.throws(()=>registerGuardianAnchor413(extension,extensionHash),/SINGLE_REGISTRATION_ANCHOR/);
 result.cases++;
 result.loadedMaps=readFileSync('/proc/self/maps','utf8').split('\n').filter(s=>s.includes('rahal-native-image415'));
 result.supportMaps=readFileSync('/proc/self/maps','utf8').split('\n').filter(s=>s.includes('libatomic.so'));
 result.pins=[21,22].map(fd=>{
  const s=fstatSync(fd,{bigint:true});
  return {fd,device:s.dev.toString(),inode:s.ino.toString(),bytes:s.size.toString(),links:s.nlink.toString()};
 });
 result.supportBackingIdentity='NOT_QUALIFIED_BY_THIS_TEST';
 result.result='VERIFIED_CHANGED_IMAGE_PATH';
}catch(error){
 result.result='FAILED_OR_UNPROVED';result.error=String(error);
 result.maps=readFileSync('/proc/self/maps','utf8').split('\n').filter(s=>s.includes('rahal-native-image415'));
 process.exitCode=1;
}
console.log(JSON.stringify(result));

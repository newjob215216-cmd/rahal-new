import assert from 'node:assert/strict';
import {fstatSync,readFileSync} from 'node:fs';
import {pinImage415,verifyPin415} from '../../artifacts/rahal/lib/rawEvidence/persistence/pinnedImageA415.node.ts';
assert.equal(process.version,'v26.13.0');
assert(!('DATABASE_URL' in process.env)&&!('MIGRATION_DATABASE_URL' in process.env));
const image=pinImage415('/proc/self/fd/23',process.argv[2]);
const module={exports:{}};
process.dlopen(module,image.loaderPath);
verifyPin415(image);
assert.equal(typeof module.exports.bound,'function');
assert.equal(typeof module.exports.exactAS,'function');
// Deliberately DO NOT call bound/exactAS: those functions change cgroups/AS.
const stat=fstatSync(23,{bigint:true});
console.log(JSON.stringify({scope:'OWNER_SUPPORT_IMMUTABLE_BACKING_ONLY',pass:true,
  callbackInvocations:0,capacityAuthorityIssued:false,fileDatabasesOpened:0,
  fd:23,device:String(stat.dev),inode:String(stat.ino),bytes:String(stat.size),
  maps:readFileSync('/proc/self/maps','utf8').split('\n').filter(s=>s.includes('rahal-native-image415')),
  supportMaps:readFileSync('/proc/self/maps','utf8').split('\n').filter(s=>s.includes('libatomic.so'))}));

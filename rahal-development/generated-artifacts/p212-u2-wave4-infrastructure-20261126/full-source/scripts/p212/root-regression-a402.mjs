/* Targeted NEW root-capability regression under the frozen Node executable.
 * No UFFD attempt, SQLite load, live data, worker launch or app admission. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {installModuleBoundary40} from '../../artifacts/rahal/lib/rawEvidence/persistence/moduleBoundaryA40.node.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(process.version,'v26.13.0');
const base=process.env.RAHAL_A402_FIXTURE,addon=process.env.RAHAL_A402_ADDON;
assert.ok(base&&addon);
assert.equal(sha(fs.readFileSync(addon)),process.env.RAHAL_A402_ADDON_SHA256);
const native=createRequire(import.meta.url)(resolve(addon));
const root=join(base,'root'),alternate=join(base,'alternate');
fs.mkdirSync(root,{mode:0o700});fs.mkdirSync(alternate,{mode:0o700});
const bytes=Buffer.from('export const value=71;\n'),other=Buffer.from('export const value=99;\n');
fs.writeFileSync(join(root,'entry.mjs'),bytes,{mode:0o600,flag:'wx'});
fs.writeFileSync(join(alternate,'entry.mjs'),other,{mode:0o600,flag:'wx'});
const original=fs.openSync(root,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY);
const pinned=native.bindSourceRoot402(original);
assert.equal(pinned.canonicalRoot,root);
fs.closeSync(original);
const reused=fs.openSync(alternate,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY);
assert.equal(reused,original,'Targeted fixture must actually reuse the original numeric FD');
const first=native.readPinnedSource40(pinned.capability,'entry.mjs',sha(bytes));
assert.deepEqual(first.bytes,bytes);
assert.throws(()=>native.readPinnedSource40(reused,'entry.mjs',sha(other)),/A40_SOURCE_ARGUMENT/);
assert.throws(()=>native.readPinnedSource40({},'entry.mjs',sha(bytes)),/A40_SOURCE_ARGUMENT/);
assert.throws(()=>native.bindSourceRoot402(reused),/A402_ROOT_IDENTITY_OR_ENV/);
fs.symlinkSync(join(alternate,'entry.mjs'),join(root,'alias.mjs'));
assert.throws(()=>native.readPinnedSource40(pinned.capability,'alias.mjs',sha(other)),/A40_SOURCE_PIN_OR_BOUND/);
assert.throws(()=>native.readPinnedSource40(pinned.capability,'entry.mjs',sha(other)),/A40_SOURCE_PIN_OR_BOUND/);
fs.closeSync(reused);
const real=fs.openSync(root,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY),events=[];
installModuleBoundary40({root,rootFd:real,entries:[{relative:'entry.mjs',format:'module',sha256:sha(bytes)}],
  builtins:[],native,emit:r=>events.push(r),preloadURL:import.meta.url});
const imported=await import(pathToFileURL(join(root,'entry.mjs')).href);
assert.equal(imported.value,71);
fs.closeSync(real);
const loadedSupport=fs.readFileSync('/proc/self/maps','utf8').split('\n').filter(l=>l.includes('libatomic.so'));
assert.ok(loadedSupport.length>0);
console.log(JSON.stringify({event:'a402-root-regression',reusedNumericFd:original,
  originalBytesPreserved:true,forgedCapabilityRefused:true,rootReplacementRefused:true,
  symlinkRefused:true,hashMismatchRefused:true,actualModuleHookRead:true,
  rootIdentity:{dev:String(first.dev),inode:String(first.inode),mount:String(first.mount)},
  loaderEvents:events,loadedSupport,manifestAuthority:'UNBOUND',loaderTamperResistance:'UNPROVED',
  allWorkerCoverage:false,productionAcceptance:false}));

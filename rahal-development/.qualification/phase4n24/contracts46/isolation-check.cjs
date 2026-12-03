'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),seen=new Set();
function resolve(name,parent){if(name.startsWith('node:')){assert(['node:assert/strict','node:crypto'].includes(name));return null;}assert(name.startsWith('.'));const file=path.resolve(path.dirname(parent),name);assert(file.startsWith(root+'/')&&file.endsWith('.cjs'));return file;}
function scan(file){if(seen.has(file))return;seen.add(file);const s=fs.readFileSync(file,'utf8');assert(!/\b(?:eval|import)\s*\(|Module\._load|require\((?!['"])/.test(s));for(const m of s.matchAll(/require\(['"]([^'"]+)['"]\)/g)){const child=resolve(m[1],file);if(child)scan(child);}}
scan(path.join(__dirname,'gate.cjs'));const g=require('./gate.cjs').gate();assert(g.closed);
assert.deepEqual(Object.keys(require.cache).filter(p=>p!==__filename).sort(),[...seen].sort());
for(const name of ['node:http','node:net','node:child_process','pg','@clerk/express'])assert.throws(()=>resolve(name,__filename));
console.log(`COMPLETE: 8 top-level isolation assertions; ${g.assertions} nested manifest assertions; no runtime hooks`);

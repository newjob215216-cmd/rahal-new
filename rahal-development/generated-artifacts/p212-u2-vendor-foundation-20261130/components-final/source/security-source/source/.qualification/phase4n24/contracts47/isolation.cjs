'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),seen=new Set();
function resolve(name,parent){if(name.startsWith('node:')){assert(['node:assert/strict','node:crypto'].includes(name));return null;}assert(name.startsWith('.'));const p=path.resolve(path.dirname(parent),name);assert(p.startsWith(root+'/')&&p.endsWith('.cjs'));return p;}
function scan(p){if(seen.has(p))return;seen.add(p);const s=fs.readFileSync(p,'utf8');assert(!/\b(?:eval|import)\s*\(|Module\._load|require\((?!['"])/.test(s));for(const m of s.matchAll(/require\(['"]([^'"]+)['"]\)/g)){const child=resolve(m[1],p);if(child)scan(child);}}
scan(path.join(__dirname,'gate.cjs'));const g=require('./gate.cjs').gate();assert(g.closed);assert.deepEqual(Object.keys(require.cache).filter(p=>p!==__filename).sort(),[...seen].sort());
for(const name of ['node:http','node:net','node:child_process','pg','@clerk/express'])assert.throws(()=>resolve(name,__filename));
console.log(`COMPLETE: 8 isolation assertions; ${g.assertions} nested assertions; no hooks`);

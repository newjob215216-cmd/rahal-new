'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
async function run(){
 await require('./continuation-run.cjs').run();
 for(const path of Object.keys(require.cache))assert(path.includes('/.qualification/phase4n24/')||path.includes('/typescript/'),'UNEXPECTED_HOST_IMPORT '+path);
 for(const name of ['source-identity','source-profile','source-maintenance']){
  const code=fs.readFileSync(__dirname+'/'+name+'.cjs','utf8');
  assert(code.includes('vm.createContext'));
  assert(!/\b(fetch|listen|connect|setTimeout|setInterval)\s*\(/.test(code));
  assert(!code.includes('process.env'));
 }
 console.log('PASS: source sandbox loader; only qualification modules and TypeScript imported by host; no application modules imported; scripted IO only.');
}
run().catch(e=>{console.error(e);process.exitCode=1;});

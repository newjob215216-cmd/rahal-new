/** Source-extracted negative tests. The real process.dlopen is NEVER called.
 * No SQLite module is imported, no DSO is loaded and no admission is simulated. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const file='artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts';
const source=fs.readFileSync(file,'utf8');
const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);
const declaration=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='loadNativeHost29');
assert.ok(declaration);
const code=ts.transpileModule(declaration.getText(ast).replace(/^export /,''),{
 compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext},
}).outputText;
function loader(effect){
 const calls=[];let api;
 const context=vm.createContext({
  pinImage415(){calls.push('pin');return {loaderPath:'/never-loaded/fixture.node'};},
  verifyPin415(){calls.push('verify');},
  insist(value,message){if(!value)throw Error(message);},
  process:{dlopen(module){calls.push('dlopen');return effect(module,()=>api);}},
 });
 api=vm.runInContext(`let installedNative29,guardianExtension413,nativeLoadPhase29='unused';
  ${code}
  ({load:loadNativeHost29,state:()=>({installed:installedNative29,phase:nativeLoadPhase29})})`,context);
 return {...api,calls};
}
test('actual loader function retains a failed DSO attempt and forbids a second pin/load',()=>{
 const failure=Error('initializer failed'),l=loader(()=>{throw failure;});
 assert.throws(()=>l.load('/label','digest'),e=>e===failure);
 assert.equal(l.state().phase,'quarantined');assert.equal(l.state().installed,undefined);
 assert.throws(()=>l.load('/label','digest'),/LOAD_UNCERTAIN_RETAINED/);
 assert.deepEqual(l.calls,['pin','dlopen']);
});
test('initializer reentry cannot begin another native installation',()=>{
 const l=loader((module,api)=>api().load('/other','other'));
 assert.throws(()=>l.load('/label','digest'),/LOAD_UNCERTAIN_RETAINED/);
 assert.equal(l.state().phase,'quarantined');
 assert.deepEqual(l.calls,['pin','dlopen']);
});
test('quarantine-only exports do not satisfy the actual private host contract',()=>{
 const l=loader(module=>{module.exports={quarantine(){}};});
 assert.throws(()=>l.load('/label','digest'),/NATIVE_HOST_EXPORT:create/);
 assert.equal(l.state().phase,'quarantined');assert.equal(l.state().installed,undefined);
 assert.deepEqual(l.calls,['pin','dlopen','verify']);
});
test('export validation never invokes an accessor and still retains failed installation',()=>{
 let getters=0;
 const l=loader(module=>{Object.defineProperty(module.exports,'create',{get(){getters++;throw Error('must not run');}});});
 assert.throws(()=>l.load('/label','digest'),/NATIVE_HOST_EXPORT:create/);
 assert.equal(getters,0);assert.equal(l.state().phase,'quarantined');
});
test('cached Guardian registration revalidates its retained pin without opening SQLite',()=>{
 const name='artifacts/rahal/lib/rawEvidence/persistence/guardianAnchorA413.node.ts';
 const text=fs.readFileSync(name,'utf8'),tree=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true);
 const fn=tree.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='registerGuardianAnchor413');
 const printed=ts.transpileModule(fn.getText(tree).replace(/^export /,''),{
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext},
 }).outputText;
 let opened=0,pins=0;const fault=Error('pin changed');
 const context=vm.createContext({
  pinImage415(){pins++;throw fault;},verifyPin415(){throw Error('not reached');},
  Database:class {constructor(){opened++;throw Error('no SQLite allowed');}},
 });
 const api=vm.runInContext(`let state='closed',installed={path:'/extension',digest:'digest'},retained;
 ${printed}
 ({register:registerGuardianAnchor413,state:()=>state})`,context);
 assert.throws(()=>api.register('/extension','digest'),e=>e===fault);
 assert.equal(api.state(),'quarantined');assert.equal(pins,1);assert.equal(opened,0);
 assert.throws(()=>api.register('/extension','digest'),/SINGLE_REGISTRATION_ANCHOR/);
 assert.equal(opened,0);assert.equal(pins,1);
});

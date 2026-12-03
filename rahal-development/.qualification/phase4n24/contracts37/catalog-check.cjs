const assert=require('node:assert/strict');
const {validateCatalogCreate:v}=require('./catalog.cjs');
const r={configurationId:'catalog-A',manufacturer:'Example',model:'Tour',modelYear:2025,variant:null,market:null,language:null};
const catalog=[{id:'catalog-A',supported:true,manufacturer:'Example',model:'Tour',modelYear:2025,engineSize:'650',variant:'standard',market:'global',language:'en'}];
const p={configurationId:'catalog-A',identityType:'CATALOG',manufacturer:'Example',model:'Tour',modelYear:2025,engineSize:'650'};
let n=0;function check(name,f){f();n++;console.log('PASS',name);}
check('supported canonical catalog projection',()=>assert.deepEqual(v(r,catalog,p),{dataClass:'EXPECTED',nativeProofVerified:false}));
check('missing configuration',()=>assert.throws(()=>v({...r,configurationId:null},catalog,p),/CONFIGURATION_REQUIRED/));
check('fabricated configuration',()=>assert.throws(()=>v({...r,configurationId:'fake'},catalog,p),/UNSUPPORTED_CONFIGURATION/));
check('unsupported configuration',()=>assert.throws(()=>v(r,[{...catalog[0],supported:false}],p),/UNSUPPORTED_CONFIGURATION/));
for(const key of ['manufacturer','model','modelYear','variant','market','language'])
  check(`wrong-${key}`,()=>assert.throws(()=>v({...r,[key]:'wrong'},catalog,p),/CATALOG_RELATIONSHIP/));
for(const key of ['configurationId','identityType','manufacturer','model','modelYear','engineSize'])
  check(`wrong-physical-${key}`,()=>assert.throws(()=>v(r,catalog,{...p,[key]:'wrong'}),/CATALOG_PHYSICAL/));
check('unknown physical field',()=>assert.throws(()=>v(r,catalog,{...p,history:[]})));
console.log(`COMPLETE: ${n} catalog relationship checks; selected create projection only`);

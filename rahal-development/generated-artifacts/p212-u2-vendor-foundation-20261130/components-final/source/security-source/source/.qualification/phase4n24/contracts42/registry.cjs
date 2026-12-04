'use strict';
function registry(){
 const out={};
 for(const file of ['./field-registry.cjs','./request-registry.cjs','./numeric-registry.cjs','./identifier-registry.cjs','./late-registry.cjs','./attachment-registry.cjs','./control-registry.cjs','./claim-registry.cjs']){
  for(const [key,run]of Object.entries(require(file).registry())){
   if(Object.hasOwn(out,key))throw Error('DUPLICATE_TEST_REFERENCE:'+key);
   out[key]=run;
  }
 }
 for(const [key,run]of Object.entries(require('./request-registry.cjs').registry('update'))){
  if(Object.hasOwn(out,key))throw Error('DUPLICATE_TEST_REFERENCE:'+key);
  out[key]=run;
 }
 return out;
}
module.exports={registry};

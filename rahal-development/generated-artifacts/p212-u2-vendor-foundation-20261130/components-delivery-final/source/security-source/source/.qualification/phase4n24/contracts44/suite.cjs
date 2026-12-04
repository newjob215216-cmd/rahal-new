'use strict';
const {required}=require('./requirements.cjs'),{evaluate}=require('./gate.cjs'),{registry}=require('./registry.cjs');
const name=process.argv[2],r=registry();
const filters={
 manifest:k=>!k.includes('/field/')&&!k.includes('/attack/')&&!k.includes('/independence/'),
 field:k=>k.includes('/field/')||k.endsWith('/complete-field-and-identifier-matrix'),
 authority:k=>/\/attack\/(?:owner|callback|operation|epoch|motorcycle)$/.test(k)||k.includes('authority-'),
 separation:k=>/\/attack\/(?:missing|duplicate|substitution|extra-)/.test(k),
 tombstone:k=>k.startsWith('21/'),
 clear:k=>/^(17|18|19)\//.test(k),
 independence:k=>k.includes('/independence/'),
};
if(!filters[name])throw Error('Unknown suite');
const m={};
for(const [id,cells]of Object.entries(required())){
 const selected=cells.filter(c=>Object.hasOwn(r,c.testReference)&&filters[name](c.testReference));
 if(selected.length)m[id]=selected;
}
const result=evaluate(r,m);
console.log(JSON.stringify(result));
console.log(`COMPLETE: ${name}; ${Object.values(result.ids).reduce((n,x)=>n+x.executed.length,0)} checks; ${result.assertions} assertions; registered subset only, not ID closure`);
if(Object.values(result.ids).some(x=>x.failed.length||x.invalid.length))process.exitCode=1;

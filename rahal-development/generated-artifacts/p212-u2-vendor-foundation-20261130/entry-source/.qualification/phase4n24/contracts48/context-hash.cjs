'use strict';
const {createHash}=require('node:crypto');
function canonical(v){if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';}
module.exports={bodyHash:v=>createHash('sha256').update(canonical(v)).digest('hex')};

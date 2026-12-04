'use strict';
const keys=['startedAt','endedAt','distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh','route','startLocation','endLocation','syncStatus','clientRequestId'];
function bad(field){throw Error(`Invalid ${field}`);}
function instant(value){
 const text=value instanceof Date?value.toISOString():value;
 const m=/^(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d:\d\d)(?:\.(\d{1,6}))?(Z|[+-]\d\d(?::?\d\d)?)$/.exec(text);
 if(!m)throw Error('Manifest time requires an explicit timezone and at most microsecond precision');
 const zone=m[4]==='Z'?'Z':m[4].length===3?m[4]+':00':m[4].length===5?m[4].slice(0,3)+':'+m[4].slice(3):m[4];
 const [h,min,s]=m[2].split(':').map(Number);if(h>23||min>59||s>59)throw Error('Invalid manifest clock time');
 const date=new Date(m[1]+'T'+m[2]+zone);if(!Number.isFinite(date.getTime()))throw Error('Invalid manifest time');
 const y=Number(text.slice(0,4)),month=Number(text.slice(5,7)),d=Number(text.slice(8,10));if(month<1||month>12||d<1||d>new Date(Date.UTC(y,month,0)).getUTCDate())throw Error('Invalid manifest calendar date');
 return date.toISOString().replace('.000Z','.'+(m[3]??'').padEnd(6,'0')+'Z');
}
function number(v,f,{nonnegative=false,integer=false,max=Infinity}={}){
 if(typeof v==='string'&&!v.trim())bad(f);
 const n=['number','string'].includes(typeof v)?Number(v):NaN;
 if(!Number.isFinite(n)||(nonnegative&&n<0)||(integer&&!Number.isInteger(n))||n>max)bad(f);return n;
}
function timestamp(v,f){if(!(v instanceof Date)&&typeof v!=='number'&&!(typeof v==='string'&&v.trim()))bad(f);const n=new Date(v).getTime();if(!Number.isFinite(n))bad(f);return n;}
function point(p,f,required){
 if(p===undefined||p===null)return;
 if(typeof p!=='object'||Array.isArray(p))bad(f);
 const lat=p.latitude??p.lat,lon=p.longitude??p.lng??p.lon;
 if(required&&(lat===undefined||lon===undefined))bad(f);
 for(const[k,v,max]of [['latitude',lat,90],['longitude',lon,180]])if(v!==undefined){if(typeof v!=='number'||Math.abs(number(v,f+'.'+k))>max)bad(f+'.'+k);}
 for(const k of ['accuracy','altitude','speed','heading'])if(p[k]!=null)number(p[k],f+'.'+k,{nonnegative:k!=='altitude',max:k==='heading'?360:Infinity});
 if(p.timestamp!==undefined)timestamp(p.timestamp,f+'.timestamp');
}
function execute(i){
 const b=i.body&&typeof i.body==='object'?i.body:{},r={id:typeof b.id==='string'?b.id:i.generatedId,motorcycleId:i.motorcycleId};
 for(const k of keys)if(b[k]!==undefined)r[k]=structuredClone(b[k]);
 for(const k of ['startedAt','endedAt']){
  const v=r[k];if(v==null||v instanceof Date)continue;
  if(!['string','number'].includes(typeof v))bad(k);
  if(typeof v==='string'&&/\.\d{4,}(?:Z|[+-]\d\d(?::?\d\d)?)$/.test(v)){const precise=instant(v);if(!precise.endsWith('000Z')){r[k]=precise;continue;}}
  r[k]=new Date(v);if(!Number.isFinite(r[k].getTime()))bad(k);
 }
 if(!r.startedAt||!r.clientRequestId)throw Error('startedAt and clientRequestId are required');
 const start=timestamp(r.startedAt,'startedAt');
 if(r.endedAt!=null){const end=timestamp(r.endedAt,'endedAt');if(end<start||instant(r.endedAt)<instant(r.startedAt))throw Error('endedAt must not be before startedAt');}
 for(const k of ['distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh'])if(r[k]!=null)number(r[k],k,{nonnegative:true,integer:k==='durationSeconds',max:k==='durationSeconds'?604800:1000000});
 if(typeof r.clientRequestId!=='string'||r.clientRequestId.length>256)throw Error('Invalid clientRequestId');
 point(r.startLocation,'startLocation',false);point(r.endLocation,'endLocation',false);
 if(r.route!==undefined&&!Array.isArray(r.route))throw Error('Route must be an array');
 if(r.route?.length>21600)throw Error('Route may contain at most 21600 points');
 let prev;
 for(const[pIndex,p]of (r.route??[]).entries()){point(p,`route[${pIndex}]`,true);if(p?.timestamp!==undefined){const n=timestamp(p.timestamp,`route[${pIndex}].timestamp`);if(prev!==undefined&&n<prev)throw Error('Route timestamps must be non-decreasing');prev=n;}}
 const op=typeof b.operationId==='string'&&b.operationId?b.operationId:null;if(op&&op.length>256)throw Error('Invalid operationId');
 return {id:'42',dataClass:'EXPECTED',nativeProofVerified:false,prepared:r,operationId:op};
}
module.exports={execute};

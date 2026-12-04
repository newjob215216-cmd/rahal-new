const c=require('../rows/core.cjs');
const numeric=['distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh'];
const fields=['id','motorcycleId','startedAt','endedAt',...numeric,'route','startLocation','endLocation','syncStatus','clientRequestId'];
function finite(v,negative=false,max=Infinity,integer=false){
  c.assert(['number','string'].includes(typeof v)&&String(v).trim()!=='','NUMERIC_TYPE');
  const n=Number(v);c.assert(Number.isFinite(n)&&(negative||n>=0)&&n<=max&&(!integer||Number.isInteger(n)),'NUMERIC_BOUND');return n;
}
function timestamp(v){
  c.assert(typeof v==='number'||typeof v==='string','TIMESTAMP_TYPE');
  if(typeof v==='number')c.assert(Number.isFinite(v),'TIMESTAMP_NUMBER');
  else c.assert(v.trim()!=='','TIMESTAMP_EMPTY');
  const n=new Date(v).getTime();c.assert(Number.isFinite(n),'TIMESTAMP_VALUE');return n;
}
function precise(v){
  const n=timestamp(v),match=typeof v==='string'?v.match(/\.(\d{1,6})(?:Z|[+-]\d\d(?::?\d\d)?)$/):null;
  return BigInt(n)*1000n+BigInt(match?match[1].padEnd(6,'0').slice(3):0);
}
function point(p,coordinates){
  if(p===null)return;
  c.assert(typeof p==='object'&&!Array.isArray(p),'POINT_OBJECT');c.json(p);
  const lat=p.latitude??p.lat,lon=p.longitude??p.lng??p.lon;
  if(coordinates)c.assert(lat!==undefined&&lon!==undefined,'COORDINATES_REQUIRED');
  for(const [value,limit] of [[lat,90],[lon,180]])if(value!==undefined)c.assert(typeof value==='number'&&Number.isFinite(value)&&Math.abs(value)<=limit,'COORDINATE_BOUND');
  for(const k of ['accuracy','altitude','speed','heading'])if(p[k]!==undefined&&p[k]!==null)finite(p[k],k==='altitude',k==='heading'?360:Infinity);
  if(p.timestamp!==undefined)timestamp(p.timestamp);
}
function validateLegacyPayload(value,motorcycleId){
  c.exact(value,Object.keys(value));c.json(value);
  for(const k of Object.keys(value))c.assert(fields.includes(k),'UNKNOWN_PREPARED_FIELD');
  c.text(value.id);c.assert.equal(value.motorcycleId,motorcycleId,'MOTORCYCLE_RELATION');
  c.assert(value.startedAt,'START_REQUIRED');timestamp(value.startedAt);
  if(value.endedAt!==undefined&&value.endedAt!==null)c.assert(precise(value.endedAt)>=precise(value.startedAt),'DATE_ORDER');
  for(const k of numeric)if(value[k]!==undefined&&value[k]!==null)finite(value[k],false,k==='durationSeconds'?604800:1000000,k==='durationSeconds');
  if(value.clientRequestId!==undefined&&value.clientRequestId!==null)c.assert(typeof value.clientRequestId==='string'&&value.clientRequestId.length>0&&value.clientRequestId.length<=256,'CLIENT_KEY');
  for(const k of ['startLocation','endLocation'])if(value[k]!==undefined)point(value[k],false);
  if(value.route!==undefined){
    c.assert(Array.isArray(value.route)&&value.route.length<=21600,'ROUTE_LIMIT');
    let previous=-Infinity;
    for(const p of value.route){point(p,true);if(p!==null&&p.timestamp!==undefined){const t=timestamp(p.timestamp);c.assert(t>=previous,'ROUTE_ORDER');previous=t;}}
  }
  return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={validateLegacyPayload};

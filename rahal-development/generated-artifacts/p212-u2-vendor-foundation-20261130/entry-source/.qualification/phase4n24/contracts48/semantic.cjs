'use strict';
// Mirror only the candidate's source transformation. Expected strings live separately.
function semantic(value){
 function normalize(x){if(x instanceof Date)return x.toISOString();if(Array.isArray(x))return x.map(normalize);if(!x||typeof x!=='object')return x;return Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,normalize(v)]));}
 const nums=['distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh'];
 return JSON.stringify(Object.fromEntries(['startedAt','endedAt',...nums,'route','startLocation','endLocation','syncStatus','clientRequestId'].map(k=>{
  const v=value[k]===undefined?(k==='syncStatus'?'synced':null):value[k];
  return [k,v!==null&&nums.includes(k)?(k==='durationSeconds'?String(Number(v)):Number(v).toFixed(1)):normalize(v)];
 })));
}
module.exports={semantic};

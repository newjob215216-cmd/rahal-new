'use strict';
const c=require('../rows/core.cjs');
// Physical selected columns, not client-controlled resource definitions.
const definitions={
 'maintenance-schedule':{table:'maintenance_schedules',required:['name','reminderThresholds','createdAt'],fields:{
  name:'text',mileageInterval:'int',timeIntervalDays:'int',lastCompletedMileage:'int',lastCompletedAt:'date',
  nextMileage:'int',nextAt:'date',sourceId:'text',reminderThresholds:'json',createdAt:'date'},
  defaults:{reminderThresholds:[500,250,125,50]}},
 'maintenance-record':{table:'maintenance_records',required:['completedMileage','completedAt','verification','evidenceTier','provenance','createdAt'],fields:{
  scheduleId:'text',completedMileage:'int',completedAt:'date',providerName:'text',verification:'text',partsUsed:'json',
  oilType:'text',cost:'money',notes:'text',receiptUrl:'text',evidenceTier:'text',receiptDate:'date',invoiceFingerprint:'text',
  ocrEvidence:'json',maintenanceRuleId:'text',maintenanceRuleKey:'text',maintenanceEventKey:'text',performedWork:'text',
  completionOperationId:'text',calculationMetadata:'json',workshopId:'text',provenance:'text',createdAt:'date'},
  defaults:{verification:'owner_recorded',evidenceTier:'SELF_REPORTED',provenance:'UNKNOWN'},
  writable:['scheduleId','completedMileage','completedAt','providerName','verification','partsUsed','oilType','cost','notes','receiptUrl']},
 'fuel-log':{table:'fuel_logs',required:['liters','price','mileage','fuelType','recordedAt'],fields:{
  liters:'liters',price:'money',mileage:'int',fuelType:'text',recordedAt:'date'},defaults:{}},
 expense:{table:'expenses',required:['category','amount','occurredAt'],fields:{
  category:'text',amount:'money',mileage:'int',description:'text',occurredAt:'date'},defaults:{}},
 part:{table:'parts',required:['name'],fields:{
  name:'text',brand:'text',partNumber:'text',installedAt:'date',installedMileage:'int',price:'money',photoUrl:'text',notes:'text'},defaults:{}},
 document:{table:'motorcycle_documents',required:['documentType','name','storageKey','isPrivate','createdAt'],fields:{
  documentType:'text',name:'text',storageKey:'text',mimeType:'text',isPrivate:'boolean',createdAt:'date'},defaults:{isPrivate:true}},
};
function decimal2(value,precision){
 c.assert(['string','number'].includes(typeof value),'NUMERIC_TYPE');
 const text=String(value).trim();
 // SQL numeric NaN can be persisted; it must not become a JS non-finite number.
 if(/^nan$/i.test(text))return 'NaN';
 const m=/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:e([+-]?\d+))?$/i.exec(text);
 c.assert(m,'NUMERIC_SYNTAX');
 const digits=(m[2]??'')+(m[3]??m[4]??''),fraction=(m[3]??m[4]??'').length;
 const exponent=Number(m[5]??0);c.assert(Number.isSafeInteger(exponent),'NUMERIC_EXPONENT_BOUNDARY');
 const shift=exponent-fraction+2;
 let integer=BigInt(digits);
 if(integer===0n||shift < -digits.length-1)return '0.00';
 if(shift>=0)c.assert(integer.toString().length+shift<=precision,'NUMERIC_OVERFLOW');
 if(shift>=0)integer*=10n**BigInt(shift);
 else {const divisor=10n**BigInt(-shift);integer=integer/divisor+(integer%divisor*2n>=divisor?1n:0n);}
 c.assert(integer<10n**BigInt(precision),'NUMERIC_OVERFLOW');
 const s=integer.toString().padStart(3,'0');
 return (m[1]==='-'&&integer!==0n?'-':'')+s.slice(0,-2)+'.'+s.slice(-2);
}
function parameterText(value){
 if(value===null)return null;
 if(Array.isArray(value))return '{'+value.map(item=>{
  if(item===null)return 'NULL';
  if(Array.isArray(item))return parameterText(item);
  return '"'+parameterText(item).replace(/\\/g,'\\\\').replace(/"/g,'\\"')+'"';
 }).join(',')+'}';
 return typeof value==='object'?JSON.stringify(value):String(value);
}
function valueOf(type,value){
 if(value===null)return null;
 if(type==='json'){c.json(value);return structuredClone(value);}
 if(type==='date'){
  c.assert(typeof value==='string'||typeof value==='number','DATE_TYPE');
  const date=new Date(value);c.assert(Number.isFinite(date.getTime()),'DATE_VALUE');return date.toISOString();
 }
 if(type==='int'){
  c.assert((typeof value==='number'&&Number.isInteger(value))||(typeof value==='string'&&/^[+-]?\d+$/.test(value.trim())),'INTEGER_SYNTAX');
  const n=Number(value);c.assert(Number.isInteger(n)&&n>=-2147483648&&n<=2147483647,'INTEGER_RANGE');return n;
 }
 if(type==='money'||type==='liters')return decimal2(value,type==='money'?10:8);
 if(type==='boolean'){
  const text=parameterText(value).trim().toLowerCase();
  if(['t','tr','tru','true','y','ye','yes','on','1'].includes(text))return true;
  if(['f','fa','fal','fals','false','n','no','of','off','0'].includes(text))return false;
  c.assert.fail('BOOLEAN_TYPE');
 }
 return parameterText(value);
}
function definition(type){c.assert(Object.hasOwn(definitions,type),'CHILD_TYPE');return definitions[type];}
function validateRow(type,row){
 const d=definition(type);c.exact(row,['id','motorcycleId',...Object.keys(d.fields)]);c.json(row);
 c.text(row.id);c.text(row.motorcycleId);
 for(const [key,t]of Object.entries(d.fields)){
  if(d.required.includes(key))c.assert(row[key]!==null,'NOT_NULL:'+key);
  c.assert.deepEqual(row[key],valueOf(t,row[key]),'PHYSICAL_CODEC:'+key);
 }
}
function projection(type,before,data,id,motorcycleId,sqlNow){
 const d=definition(type),writable=d.writable??Object.keys(d.fields).filter(k=>k!=='createdAt');
 if(before!==null)validateRow(type,before);
 c.exact(data,Object.keys(data));c.json(data);
 const result=before===null?{id,motorcycleId}:structuredClone(before);
 for(const [key,t]of Object.entries(d.fields)){
  const present=writable.includes(key)&&Object.hasOwn(data,key);
  if(present)result[key]=valueOf(t,data[key]);
  else if(before===null)result[key]=key==='createdAt'?sqlNow:Object.hasOwn(d.defaults,key)?structuredClone(d.defaults[key]):null;
 }
 validateRow(type,result);return result;
}
module.exports={definition,validateRow,projection,decimal2,parameterText};

'use strict';
const c=require('../rows/core.cjs');
const {parameterText}=require('../contracts40/child-rows.cjs');
function decimal(value,precision,scale){
 const m=/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:e([+-]?\d+))?$/i.exec(String(value).trim());
 c.assert(m,'NUMERIC_SYNTAX');
 const digits=(m[2]??'')+(m[3]??m[4]??''),fraction=(m[3]??m[4]??'').length;
 const shift=Number(m[5]??0)-fraction+scale;
 c.assert(Number.isSafeInteger(shift),'NUMERIC_EXPONENT');
 let n=BigInt(digits);
 if(n===0n||shift < -digits.length-1)n=0n;
 else if(shift>=0){c.assert(n.toString().length+shift<=precision,'NUMERIC_OVERFLOW');n*=10n**BigInt(shift);}
 else {const d=10n**BigInt(-shift);n=n/d+(n%d*2n>=d?1n:0n);}
 c.assert(n<10n**BigInt(precision),'NUMERIC_OVERFLOW');
 const s=n.toString().padStart(scale+1,'0');
 return (m[1]==='-'&&n!==0n?'-':'')+s.slice(0,-scale)+'.'+s.slice(-scale);
}
function text(value){const result=parameterText(value);c.assert(result===null||!result.includes('\0'),'TEXT_NUL');return result;}
function date(value){
 c.assert(['string','number'].includes(typeof value),'DATE_TYPE');
 const n=new Date(value);c.assert(Number.isFinite(n.getTime()),'DATE_VALUE');
 const iso=n.toISOString(),fraction=typeof value==='string'?value.match(/\.(\d{4,6})(?:Z|[+-]\d\d(?::?\d\d)?)$/):null;
 const remainder=fraction?.[1].padEnd(6,'0').slice(3);
 return remainder&&remainder!=='000'?iso.replace(/Z$/,remainder+'Z'):iso;
}
module.exports={decimal,text,date};

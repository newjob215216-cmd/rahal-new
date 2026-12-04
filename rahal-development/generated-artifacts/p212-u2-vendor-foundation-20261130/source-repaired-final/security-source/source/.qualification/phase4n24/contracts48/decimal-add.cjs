'use strict';
const assert=require('node:assert/strict'),{decimal}=require('../contracts43/codecs.cjs');
function parse(x){
 const m=/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:e([+-]?\d+))?$/i.exec(String(x).trim());assert(m,'NUMERIC_SYNTAX');
 const frac=m[3]??m[4]??'',n=BigInt((m[2]??'')+frac)*(m[1]==='-'?-1n:1n),scale=frac.length-Number(m[5]??0);
 return {n,scale};
}
function add(a,b){const x=parse(a),y=parse(b),scale=Math.max(0,x.scale,y.scale),n=x.n*10n**BigInt(scale-x.scale)+y.n*10n**BigInt(scale-y.scale),s=(n<0n?-n:n).toString().padStart(scale+1,'0');return decimal((n<0n?'-':'')+(scale?s.slice(0,-scale)+'.'+s.slice(-scale):s),10,3);}
module.exports={add};

'use strict';
function classify(i,bikes,at){
 const rows=structuredClone(bikes.filter(b=>b.ownerId===i.ownerId&&b.deletedAt===null)),writes=[];
 const purchased=i.entitlements.filter(e=>e.userId===i.ownerId&&e.kind==='purchased_garage_slots'&&e.status==='ACTIVE').reduce((n,e)=>n+Number(e.quantity),0),limit=1+purchased;
 const plus=i.subscriptions.some(s=>s.userId===i.ownerId&&['ACTIVE','GRACE_PERIOD','PAST_DUE','CANCELED'].includes(s.status)&&s.currentPeriodEndsAt&&new Date(s.currentPeriodEndsAt)>new Date(at));
 let owned=0;
 function assign(b,type){b.garageAccessType=type;b.updatedAt=at;writes.push({id:b.id,garageAccessType:type,updatedAt:at});}
 for(const b of rows){if(!b.garageAccessType)assign(b,owned<limit?'OWNED':'SUBSCRIPTION_ONLY');if(b.garageAccessType==='OWNED')owned++;}
 for(const b of rows)if(owned<limit&&b.garageAccessType==='SUBSCRIPTION_ONLY'){assign(b,'OWNED');owned++;}
 return {rows,writes,plus,capacity:Math.max(limit,plus?5:limit)};
}
function accessible(c,id){const n=c.rows.findIndex(b=>b.id===id);return n>=0&&n<c.capacity&&(c.rows[n].garageAccessType==='OWNED'||c.plus);}
module.exports={classify,accessible};

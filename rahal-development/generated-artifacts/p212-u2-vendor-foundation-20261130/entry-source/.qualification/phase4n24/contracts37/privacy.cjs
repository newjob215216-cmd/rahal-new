const c=require('../rows/core.cjs');
function privacy(before,ids,now,unlink){
  c.exact(before,['passport','sale','transfer','evidence']);c.time(now);
  const result={passport:[],sale:[],transfer:[],evidence:[]};
  for(const kind of Object.keys(result)){
    c.assert(Array.isArray(before[kind]));const seen=new Set();
    for(const row of before[kind]){
      const keys=kind==='passport'?['id','motorcycleId','revokedAt','updatedAt']:
        kind==='sale'?['id','motorcycleId','status','updatedAt']:
        kind==='transfer'?['id','motorcycleId','status','revokedAt','updatedAt']:['id','motorcycleId'];
      c.exact(row,keys);c.json(row);c.text(row.id);c.text(row.motorcycleId);
      c.assert(!seen.has(row.id),'DUPLICATE_PRIVACY_ROW');seen.add(row.id);
      if(!ids.has(row.motorcycleId))continue;
      let after=null;
      if(kind==='evidence'){if(!unlink)continue;}
      else if(kind==='passport')after={...row,revokedAt:row.revokedAt??now,updatedAt:now};
      else{
        if(row.status!=='ACTIVE')continue;
        after={...row,status:kind==='sale'?'ARCHIVED':'REVOKED',updatedAt:now};
        if(kind==='transfer')after.revokedAt=row.revokedAt??now;
      }
      result[kind].push({before:row,after});
    }
  }
  return result;
}
module.exports={privacy};

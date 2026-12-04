'use strict';
const v=require('./vectors.cjs'),create=require('./create-vectors.cjs');
const {independentHash}=require('../contracts40/harness.cjs');
function register(r){
 function add(id,name,factory,category='positive'){r[`${id}/branch/${name}`]={category,run(api){const p=factory();api.accept(p.i,p.a,p.a.branch);}};}
 function attack(id,name,factory,edit){r[`${id}/branch/${name}`]={category:'false-evidence',run(api){const p=factory();edit(p.i,p.a);api.reject(p.i,p.a);}};}
 for(const name of ['private-existing','private-foreign','post-reservation-private'])add('11',name,()=>{
  const p=create.pair(),row=JSON.parse(v.bikeJSON);
  if(name==='private-foreign')row.ownerId='foreign';
  if(name==='post-reservation-private'){
   p.i.baseline.attempts[0].insert='CONFLICT';p.i.baseline.attempts[0].existing=JSON.parse(v.bikeJSON);
   p.a.effects.domain.splice(1,2);p.a.effects.generated.splice(1,1);
  }else{
   p.i.baseline.existingPrivate=row;p.i.baseline.attempts=[];
   p.a.effects.domain.splice(0,3);p.a.effects.generated.splice(0,2);
  }
  if(name==='private-foreign'){p.a=v.reject('NOT_FOUND');return p;}
  for(const y of p.a.effects.Y){y.after.payload=JSON.parse(v.bikeJSON);y.after.revision=10;}
  for(const publication of p.a.effects.publication){publication.payload=JSON.parse(v.bikeJSON);publication.revision=10;}
  p.a.response={operationId:'op',entity:JSON.parse(v.bikeJSON),revision:10};
  p.a.effects.receipt[0].response={operationId:'op',entity:JSON.parse(v.bikeJSON),revision:10};
  return p;
 },name==='private-foreign'?'negative':'positive');
 add('11','public-insert-collision',()=>{
  const p=create.pair();
  p.i.baseline.attempts.unshift({publicId:'RAHAL-MC-CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',origin:'EXPECTED_SERVER_GENERATION',operationId:'op',reservation:'INSERTED',insert:'CONFLICT',existing:null,ownershipInserted:false});
  p.a.effects.generated[0].key='public:1';p.a.effects.generated.unshift({key:'public:0',value:'RAHAL-MC-CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC'});
  p.a.effects.domain.unshift({table:'motorcycle_identity_reservations',operation:'INSERT',before:null,after:{rahalMotorcycleId:'RAHAL-MC-CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',createdAt:v.S}});
  return p;
 });
 add('12','revision-divergence',()=>{
  const p=v.profileCase('change'),cmd=v.command('motorcycle');cmd.expectedRevision=20;
  p.i.prior=v.prior?.('motorcycle',20)??{ownerId:'owner',entityType:'motorcycle',entityId:'bike',revision:20,clearEpoch:2,deletedAt:null,payload:{old:true},updatedAt:v.O};
  p.i.command.expectedRevision=20;
  p.a.effects.Y[0].before={ownerId:'owner',entityType:'motorcycle',entityId:'bike',revision:20,clearEpoch:2,deletedAt:null,payload:{old:true},updatedAt:v.O};
  p.a.effects.Y[0].after.revision=21;p.a.effects.Y[0].after.clearEpoch=2;p.a.effects.publication[0].revision=21;
  p.a.response.revision=21;p.a.effects.receipt[0].response.revision=21;p.a.effects.receipt[0].requestHash=independentHash(cmd);return p;
 });
 add('12','null-change',()=>{
  const p=v.profileCase('change'),cmd=v.command('motorcycle');cmd.expectedRevision=10;cmd.data={nickname:null};
  p.i.bike.nickname='Tourer';p.i.command.data={nickname:null};
  p.a.effects.domain[0].before.nickname='Tourer';p.a.effects.domain[0].after.nickname=null;
  p.a.effects.audit[0].beforeValue='Tourer';p.a.effects.audit[0].afterValue=null;
  p.a.effects.Y[0].after.payload.nickname=null;p.a.effects.publication[0].payload.nickname=null;
  p.a.response.entity.nickname=null;p.a.effects.receipt[0].response.entity.nickname=null;p.a.effects.receipt[0].requestHash=independentHash(cmd);return p;
 });
 for(const [field,value]of [['nickname','Tourer'],['color','blue'],['description','Description'],['plateNumber','ABC-123'],['vin','JH2RC5309XM000001']]){
  r[`12/audit/${field}`]={category:'positive',run(api){
   const p=v.profileCase('change'),cmd=v.command('motorcycle');cmd.expectedRevision=10;cmd.data={[field]:value};
   p.i.command.data={[field]:value};p.i.captures.ids={[field]:{value:'11111111-1111-4111-8111-111111111111',operationId:'op',origin:'EXPECTED_SERVER_GENERATION'}};
   for(const row of [p.a.effects.domain[0].after,p.a.effects.Y[0].after.payload,p.a.effects.publication[0].payload,p.a.response.entity,p.a.effects.receipt[0].response.entity]){row.nickname=null;row[field]=value;}
   p.a.effects.generated[0].key=field;p.a.effects.audit[0].fieldName=field;p.a.effects.audit[0].afterValue=value;p.a.effects.receipt[0].requestHash=independentHash(cmd);
   api.accept(p.i,p.a,'PROFILE');
   const corrupted=v.copy(p.a);corrupted.effects.audit[0].fieldName='photoAsset';api.reject(p.i,corrupted);
  }};
 }
 attack('13','no-cascade',()=>v.deleteCase('privacy'),(i,a)=>a.effects.domain.push({table:'rides',operation:'DELETE',before:{id:'ride'},after:null}));
 attack('13','no-unlink',()=>v.deleteCase('privacy'),(i,a)=>a.effects.privacy.push({table:'evidence',before:{id:'e',motorcycleId:'bike'},after:null}));
 add('13','foreign-privacy',()=>{const p=v.deleteCase('present');p.i.baseline.privacy.passport=[{id:'other',motorcycleId:'other',revokedAt:null,updatedAt:v.O}];return p;});
 add('13','inactive-transfer',()=>{const p=v.deleteCase('present');p.i.baseline.privacy.transfer=[{id:'old',motorcycleId:'bike',status:'REVOKED',revokedAt:v.O,updatedAt:v.O}];return p;});
 add('13','absent-privacy',()=>{const p=v.deleteCase('absent');p.i.baseline.privacy.passport=[{id:'p',motorcycleId:'bike',revokedAt:null,updatedAt:v.O}];return p;});
 attack('13','clock-separation',()=>v.deleteCase('privacy'),(i,a)=>a.effects.privacy[0].after.revokedAt=v.T);
 for(const [name,factory]of [['child',()=>v.rideCase('active')],['profile',()=>v.profileCase('change')],['delete',()=>v.deleteCase('present')],['create',()=>create.pair()],['existing-entitlement',()=>create.pair('entitlement-exists')]])add('14',name,factory);
 add('14','classify-null',()=>{
  const p=v.rideCase('active');p.i.garage.bikes[0].garageAccessType=null;p.i.bike.garageAccessType=null;
  p.a.effects.classification=[{id:'bike',before:null,after:'OWNED',updatedAt:v.T}];return p;
 });
 const first=()=>({id:'a',ownerId:'owner',deletedAt:null,createdAt:'2025-01-01T00:00:00.000Z',updatedAt:v.O,garageAccessType:'OWNED'});
 const secondary=()=>{const p=v.rideCase('active');p.i.garage.bikes.unshift(first());p.i.garage.bikes[1].garageAccessType='SUBSCRIPTION_ONLY';p.i.bike.garageAccessType='SUBSCRIPTION_ONLY';return p;};
 add('14','promote',()=>{
  const p=secondary();p.i.garage.entitlements=[{userId:'owner',kind:'purchased_garage_slots',status:'ACTIVE',quantity:1}];
  p.a.effects.classification=[{id:'bike',before:'SUBSCRIPTION_ONLY',after:'OWNED',updatedAt:v.T}];return p;
 });
 add('14','retain-owned',()=>{const p=v.rideCase('active');p.i.garage.bikes.push({...first(),id:'z',createdAt:'2027-01-01T00:00:00.000Z'});return p;});
 for(const name of ['foreign-entitlement','inactive-entitlement'])add('14',name,()=>{
  const p=secondary();p.i.garage.entitlements=[{userId:name==='foreign-entitlement'?'other':'owner',kind:'purchased_garage_slots',status:name==='inactive-entitlement'?'INACTIVE':'ACTIVE',quantity:5}];p.a=v.reject('GARAGE_MOTORCYCLE_LOCKED');return p;
 },'negative');
 add('14','expired-subscription',()=>{const p=secondary();p.i.garage.subscriptions=[{userId:'owner',status:'ACTIVE',currentPeriodEndsAt:v.T}];p.a=v.reject('GARAGE_MOTORCYCLE_LOCKED');return p;},'negative');
 add('14','canceled-valid',()=>{const p=secondary();p.i.garage.subscriptions=[{userId:'owner',status:'CANCELED',currentPeriodEndsAt:'2026-11-01T00:00:00.000Z'}];return p;});
 add('14','capacity-full',()=>{const p=create.pair();p.i.garage.bikes=[first()];p.a=v.reject('GARAGE_CAPACITY_EXCEEDED');return p;},'negative');
 add('14','locked',()=>{const p=secondary();p.a=v.reject('GARAGE_MOTORCYCLE_LOCKED');return p;},'negative');
 attack('14','create-only-entitlement',()=>v.profileCase('change'),(i,a)=>a.effects.entitlement=[{id:'billing-entitlement:owner:included_garage'}]);
}
module.exports={register};

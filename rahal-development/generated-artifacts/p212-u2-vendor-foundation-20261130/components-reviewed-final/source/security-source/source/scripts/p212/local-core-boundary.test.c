/* Pure component calls into the actual native adapter. No module loading,
 * sqlite3* bridge, supplier installation, SQLite, actor or production grant. */
#include "../../artifacts/rahal/lib/rawEvidence/persistence/connectionHostA29.node.c"
#include <assert.h>
static unsigned calls442,quarantines442,recursive442,operations442;
static unsigned refusedEffect442,mutateEffect442,retireMode442,arguments442=8;
static uint64_t quarantinedReservation442;
static int authenticate442(const R29Capability *c){
 (void)c;calls442++;
 if(recursive442){recursive442=0;assert(!supplier_auth29(&host_arena29[0],c));}
 return 0;
}
static int effect442(const R29Capability *c,unsigned kind,uint64_t payload,unsigned unknown){
 assert(c&&kind&&unknown==1);(void)payload;calls442++;
 if(mutateEffect442)((R29Capability *)c)->identity.reservation++;
 return refusedEffect442?-1:0;
}
static int connection442(const R29Request *q,R29Capability *c){(void)q;(void)c;return -1;}
static int operation442(const R29Capability *c,const R29Request *q,R29Capability *o,
 R29Action *actions,unsigned cap,unsigned *count){
 (void)c;(void)q;(void)o;(void)actions;(void)cap;(void)count;operations442++;return -1;
}
static int retired442(const R29Capability *c){
 if(retireMode442)((R29Capability *)c)->identity.reservation++;
 return 0;
}
static void quarantine442(const R29Capability *c){
 quarantinedReservation442=c->identity.reservation;quarantines442++;
}
static const R29Supplier component442={R29_SUPPLIER_ABI,1,0,connection442,authenticate442,
 operation442,effect442,retired442,retired442,quarantine442};
static unsigned jsCapability442;
static const char *refusal442;
napi_status napi_get_cb_info(napi_env e,napi_callback_info i,size_t *n,napi_value *a,napi_value *t,void **d){
 (void)e;(void)i;(void)t;(void)d;
 assert(*n>=arguments442);*n=arguments442;
 for(unsigned k=0;k<*n;k++)a[k]=(napi_value)(uintptr_t)(k+1);
 return napi_ok;
}
napi_status napi_get_instance_data(napi_env e,void **out){(void)e;*out=&module_arena29;return napi_ok;}
napi_status napi_get_value_external(napi_env e,napi_value v,void **out){
 (void)e;assert(v==(napi_value)(uintptr_t)1);*out=&host_arena29[0];return napi_ok;
}
napi_status napi_get_value_double(napi_env e,napi_value v,double *out){
 (void)e;(void)v;*out=1;return napi_ok;
}
napi_status napi_typeof(napi_env e,napi_value v,napi_valuetype *out){
 (void)e;*out=v==(napi_value)(uintptr_t)3?(jsCapability442?napi_object:napi_undefined):napi_string;
 return napi_ok;
}
napi_status napi_get_value_string_utf8(napi_env e,napi_value v,char *out,size_t cap,size_t *n){
 (void)e;*n=64;
 if(out){assert(cap==65);memset(out,(int)('a'+(uintptr_t)v-4),64);out[64]=0;}
 return napi_ok;
}
napi_status napi_get_undefined(napi_env e,napi_value *out){(void)e;*out=(napi_value)(uintptr_t)99;return napi_ok;}
napi_status napi_delete_reference(napi_env e,napi_ref ref){(void)e;assert(ref);return napi_ok;}
napi_status napi_get_reference_value(napi_env e,napi_ref ref,napi_value *out){
 (void)e;assert(ref);*out=(napi_value)(uintptr_t)2;return napi_ok;
}
napi_status napi_get_value_int32(napi_env e,napi_value value,int32_t *out){
 (void)e;(void)value;(void)out;assert(!"invalid argument path must not decode");return napi_invalid_arg;
}
napi_status napi_create_int32(napi_env e,int32_t value,napi_value *out){
 (void)e;(void)value;(void)out;assert(!"refused authorization must not allocate");return napi_invalid_arg;
}
napi_status napi_strict_equals(napi_env e,napi_value a,napi_value b,bool *out){
 (void)e;*out=a==b;return napi_ok;
}
napi_status napi_throw_error(napi_env e,const char *code,const char *why){
 (void)e;(void)code;refusal442=why;return napi_ok;
}
static R29Identity identity442(void){
 R29Identity i={.actor=1,.actorStart=2,.guardian=3,.guardianStart=4,.session=5,.epoch=6,
  .namespaceId=7,.generation=8,.reservation=9,.object=10,.sourceToken=11,
  .sourceInode=12,.sourceMount=13,.role=1,.category=0,.nativeOnly=1,.accountingComplete=1};
 memset(i.sourceHash,1,32);memset(i.engineHash,2,32);
 memset(i.runtimeHash,3,32);memset(i.supplierHash,4,32);return i;
}
int main(void){
 assert(!r29_supplier_valid(NULL)&&!rahal29_governed_supplier);
 R29Supplier bad=component442;
 bad.testOnly=1;assert(!r29_supplier_valid(&bad));bad=component442;
 bad.nativeOnly=0;assert(!r29_supplier_valid(&bad));bad=component442;
 bad.effect=NULL;assert(!r29_supplier_valid(&bad));
 R29Request q={.environment=1,.context=2,.databaseObject=3,.transaction=3};
 memset(q.plan,'a',64);memset(q.sql,'b',64);memset(q.bindings,'c',64);memset(q.resource,'d',64);
 R29Capability c={.identity=identity442(),.request=q,.custody=14};
 assert(r29_capability_valid(&c,&q,NULL)); /* shape, NOT authentication */
 R29Capability changed=c;
 changed.identity.testOnly=1;assert(!r29_capability_valid(&changed,&q,NULL));
 changed=c;changed.identity.sourceMount=0;assert(!r29_capability_valid(&changed,&q,NULL));
 changed=c;changed.identity.role=3;assert(!r29_capability_valid(&changed,&q,NULL));
 changed=c;changed.identity.session++;assert(!r29_capability_valid(&changed,&q,&c.identity));
 changed=c;changed.request.environment++;assert(!r29_capability_valid(&changed,&q,NULL));
 changed=c;changed.request.context++;assert(!r29_capability_valid(&changed,&q,NULL));
 changed=c;changed.request.sql[0]='0';assert(!r29_capability_valid(&changed,&q,NULL));
 changed=c;memset(changed.identity.engineHash,0,32);assert(!r29_capability_valid(&changed,&q,NULL));
 R29Action action={.code=20,.nulls=14};strcpy(action.fields[0],"example");
 c.plan.transaction=3;c.plan.writer_epoch=6;c.plan.one_use_grant=1;
 c.plan.accounting_complete=c.plan.final_catalog_bound=1;c.plan.transitions=1;
 c.plan.rows[0]=(Rahal28Transition){"fixture-only","example","update","before","after"};
 strcpy(c.plan.namespace_id,"fixture");strcpy(c.plan.operation,"shape-only");
 strcpy(c.plan.event_id,"not-authority");strcpy(c.plan.invocation_id,"not-production");
 memset(c.plan.plan_digest,0xaa,32);memset(c.plan.resource_digest,0xdd,32);
 assert(r29_operation_valid(&c,&q,&c.identity,&action,1));
 changed=c;changed.plan.transaction++;assert(!r29_operation_valid(&changed,&q,&c.identity,&action,1));
 changed=c;changed.plan.resource_digest[0]=0;assert(!r29_operation_valid(&changed,&q,&c.identity,&action,1));
 action.code=24;assert(!r29_operation_valid(&c,&q,&c.identity,&action,1));
 action.code=20;assert(!r29_operation_valid(&c,&q,&c.identity,&action,257));
 Host29 *h=&host_arena29[0];memset(h,0,sizeof(*h));
 Module29 m={0};assert(supplier_bind29(&m,&component442));h->module=&m;h->custody=h->custodyContract=c;
 assert(!effect29(NULL,R29_READ_PREPARE,0)&&!calls442);
 recursive442=1;assert(!effect29(h,R29_READ_PREPARE,0)&&calls442==1&&h->referenceUncertain);
 h->supplierBusy=1;assert(!effect29(h,R29_READ_STEP,0)&&calls442==1);
 h->supplierBusy=0;h->referenceUncertain=1;assert(!effect29(h,R29_READ_STEP,0));
 supplier_quarantine29(h);assert(quarantines442==1);
 h->referenceUncertain=0;h->phase=IDLE29;refusedEffect442=1;
 assert(!effect29(h,R29_READ_STEP,0)&&h->phase==UNKNOWN29&&h->referenceUncertain&&quarantines442==2);
 refusedEffect442=0;
 h->phase=IDLE29;h->referenceUncertain=0;mutateEffect442=1;
 assert(!effect29(h,R29_READ_STEP,0)&&h->referenceUncertain&&
  h->custodyContract.identity.reservation!=h->custody.identity.reservation);
 assert(quarantinedReservation442==c.identity.reservation);
 mutateEffect442=0;h->custody=h->custodyContract=c;
 R29Supplier movable=component442;Module29 altered={0};
 assert(supplier_bind29(&altered,&movable));h->module=&altered;
 h->referenceUncertain=0;h->phase=IDLE29;movable.retire_connection=NULL;
 assert(!effect29(h,R29_READ_STEP,0)&&h->referenceUncertain);
 module_arena29=(Module29){.env=(napi_env)(uintptr_t)1,.hosts=h};
 assert(supplier_bind29(&module_arena29,&component442));
 h->module=&module_arena29;h->env=module_arena29.env;h->magic=MAGIC29;
 h->phase=READ29;h->transaction=1;h->referenceUncertain=0;
 jsCapability442=1;
 assert(!prepare(h->env,NULL)&&!strcmp(refusal442,"TRUSTED_CORE_NATIVE_ONLY_REQUEST")&&!operations442);
 jsCapability442=0;module_arena29.supplier=NULL;
 assert(!prepare(h->env,NULL)&&!strcmp(refusal442,"TRUSTED_CORE_NATIVE_SUPPLIER_UNAVAILABLE"));
 module_arena29.supplier=&component442;h->phase=READ29;h->referenceUncertain=0;
 assert(!prepare(h->env,NULL)&&!strcmp(refusal442,"TRUSTED_CORE_OPERATION_AUTHORITY_REFUSED"));
 assert(h->operationLive&&h->phase==UNKNOWN29&&h->operation.request.transaction==1);
 // A retirement callback cannot replace the immutable original and then
 // turn a still-live operation into an empty/reusable native slot.
 h->phase=BOUND29;h->referenceUncertain=0;h->stepIssued=1;h->statement=(napi_ref)(uintptr_t)4;
 h->operation=h->operationContract=c;arguments442=2;retireMode442=1;
 assert(!consume(h->env,NULL)&&h->operationLive&&h->referenceUncertain);
 assert(h->operationContract.identity.reservation==c.identity.reservation&&
  h->operation.identity.reservation!=h->operationContract.identity.reservation);
 assert(quarantinedReservation442==c.identity.reservation);
 arguments442=0;assert(!authorize(h->env,NULL)&&!strcmp(refusal442,"AUTHORIZATION_RESOURCE_REFUSED"));
 puts("{\"suite\":\"native-core-boundary\",\"passed\":true,\"nativeIssuerInstalled\":false,\"sqliteOpened\":false,\"physicalAdmission\":false}");
 return 0;
}

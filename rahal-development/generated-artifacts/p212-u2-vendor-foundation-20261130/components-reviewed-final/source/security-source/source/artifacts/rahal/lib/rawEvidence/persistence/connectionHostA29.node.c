/* Supported N-API object-identity host. NEVER unwraps Node's Database, guesses
 * V8 offsets, calls hidden SQLite symbols or opens another SQLite connection.
 * A28 plan ABI is reused; identity here is an exact JS object, NOT sqlite3*. */
#define _GNU_SOURCE
#include <node_api.h>
#include "loadedImageA415.node.h"
#include <stdatomic.h>
#include <string.h>
#include "authorityA28.node.h"
#include "trustedCoreSupplier.node.h"
#include "guardianWireA415.node.h"
#define MAGIC29 0x524148414c323900ULL
enum Phase29 {IDLE29,READ29,CONTROL29,PREPARE29,SEALED29,BOUND29,EXECUTED29,UNKNOWN29,CLOSED29,
 READ_PREPARING29,READ_BOUND29,READ_DONE29,READ_FAILED29};
typedef R29Action Action29;
typedef struct Module29 Module29;
typedef struct Host29 {
  uint64_t magic,transaction,serial;enum Phase29 phase;
  napi_env env;napi_ref database,statement;struct Host29 *next;
  Rahal28BoundPlan plan;char sql[65],bindings[65],control[16];
  Action29 expected[256],observed[256];unsigned count,seen,referenceUncertain;
  Module29 *module;
  /* Native const callbacks only see the live views. Retain immutable original
   * custody alongside a callback-corrupted view; neither is another issuer. */
  R29Capability custody,operation,custodyContract,operationContract;
  unsigned supplierBusy,operationLive,stepIssued,connectionRetired;
} Host29;
struct Module29 {Host29 *hosts;uint64_t serial;unsigned refs,count,closing;napi_env env;
 const R29Supplier *supplier;R29Supplier supplierContract;unsigned supplierBound;};
/* RESOURCE-U2-R3: the existing sixteen-context ceiling now precedes native
 * payload allocation. One Owner environment per loaded image, with retained
 * invalidated handles charged until their N-API External is finalized.
 * These fixed payloads do NOT bound N-API references/External overhead,
 * Node/V8, duplicate loaded images, SQLite or the full actor graph. */
#define HOST_CONTEXTS29 16
static Module29 module_arena29;
static Host29 host_arena29[HOST_CONTEXTS29];
static atomic_flag module_claim29=ATOMIC_FLAG_INIT;
static void module_release29(Module29 *m){
  if(--m->refs)return;
  memset(m,0,sizeof(*m));
  atomic_flag_clear_explicit(&module_claim29,memory_order_release);
}
static napi_value refusal(napi_env env,const char *why){napi_throw_error(env,"A29_NATIVE_HOST_REFUSED",why);return NULL;}
static napi_value nothing(napi_env env){
  napi_value v=NULL;
  return napi_get_undefined(env,&v)==napi_ok&&v?v:refusal(env,"UNDEFINED_RESULT_UNAVAILABLE");
}
static napi_value boolean(napi_env env,int yes){
  napi_value v=NULL;
  return napi_get_boolean(env,yes!=0,&v)==napi_ok&&v?v:refusal(env,"BOOLEAN_RESULT_UNAVAILABLE");
}
/* Copy the typed contract once. Invoke only that copy; a callback must not
 * replace the next callback, even when it returns a superficially valid cap.
 * The supplier owns a stable image-resident table for the module lifetime. */
static int supplier_same29(const Module29 *m){
 if(!m||!m->supplierBound||!r29_supplier_valid(m->supplier))return 0;
 const R29Supplier *a=m->supplier,*b=&m->supplierContract;
 return a->abi==b->abi&&a->nativeOnly==b->nativeOnly&&a->testOnly==b->testOnly&&
  a->connection==b->connection&&a->authenticate==b->authenticate&&
  a->operation==b->operation&&a->effect==b->effect&&
  a->retire_operation==b->retire_operation&&a->retire_connection==b->retire_connection&&
  a->quarantine==b->quarantine;
}
static int supplier_bind29(Module29 *m,const R29Supplier *s){
 if(!m||m->supplierBound||!r29_supplier_valid(s))return 0;
 m->supplier=s;m->supplierContract=*s;m->supplierBound=1;return 1;
}
/* Every actual producer below enters the SAME authenticated native hold.
 * No JS capability or object is unwrapped to sqlite3*. A local retirement is
 * merely a supplier input, never r39_destroyed or a provider release. */
static int supplier_auth29(Host29 *h,const R29Capability *c){
 if(!h||!c)return 0;
 if(h->supplierBusy){h->referenceUncertain=1;h->phase=UNKNOWN29;return 0;}
 if(h->referenceUncertain)return 0;
 if(!supplier_same29(h->module)){h->referenceUncertain=1;h->phase=UNKNOWN29;return 0;}
 const R29Capability *canonical=c==&h->custody?&h->custodyContract:
   c==&h->operation&&h->operationLive?&h->operationContract:NULL;
 if(!canonical||memcmp(canonical,c,sizeof(*c))){
  h->referenceUncertain=1;h->phase=UNKNOWN29;return 0;
 }
 R29Capability before=*c;
 enum Phase29 phase=h->phase;uint64_t transaction=h->transaction;
 napi_ref statement=h->statement;
 h->supplierBusy=1;int ok=h->module->supplierContract.authenticate(c)==0;h->supplierBusy=0;
 ok=ok&&!h->referenceUncertain&&supplier_same29(h->module)&&
  h->phase==phase&&h->transaction==transaction&&h->statement==statement&&
  !memcmp(&before,c,sizeof(before));
 if(!ok){h->referenceUncertain=1;h->phase=UNKNOWN29;}
 return ok;
}
static void supplier_quarantine29(Host29 *h);
static int effect29(Host29 *h,unsigned kind,uint64_t knownBytes){
 if(!h||kind<R29_CONNECTION||kind>R29_MUTATION_STEP)return 0;
 const R29Capability *c=h->operationLive?&h->operation:&h->custody;
 if(!supplier_auth29(h,c))return 0;
 R29Capability before=*c,custody=h->custody;
 enum Phase29 phase=h->phase;uint64_t transaction=h->transaction;
 napi_ref statement=h->statement;
 h->supplierBusy=1;
 int ok=h->module->supplierContract.effect(c,kind,knownBytes,1)==0;
 h->supplierBusy=0;
 if(!ok||memcmp(&before,c,sizeof(before))||memcmp(&custody,&h->custody,sizeof(custody))||
   h->phase!=phase||h->transaction!=transaction||h->statement!=statement||
   !supplier_auth29(h,c)){
  h->referenceUncertain=1;h->phase=UNKNOWN29;supplier_quarantine29(h);return 0;
 }
 return 1;
}
static void supplier_quarantine29(Host29 *h){
 if(!h)return;
 h->referenceUncertain=1;h->phase=UNKNOWN29;
 if(h->supplierBusy||!h->module||!h->module->supplierBound)return;
  /* Authenticated original custody survives a callback's retargeting. For an
   * incompletely acquired capability, retain exactly the supplier's reported
   * partial state instead; it is uncertainty, never newly issued authority. */
  const R29Capability *original=h->operationLive?
   (h->operationContract.custody?&h->operationContract:&h->operation):
   (h->custodyContract.custody?&h->custodyContract:&h->custody);
  R29Capability retained=*original;
 h->supplierBusy=1;
  h->module->supplierContract.quarantine(&retained);
 h->supplierBusy=0;
}
/* A failed N-API deletion is not proof that the reference was released.
 * Keep the exact handle, quarantine the context permanently and retain its
 * arena/module charge. Do not retry an uncertain deletion during teardown. */
static int delete_reference29(Host29 *h,napi_ref *reference){
  if(h->referenceUncertain){h->phase=UNKNOWN29;return 0;}
  if(!*reference)return 1;
  if(napi_delete_reference(h->env,*reference)!=napi_ok){
    h->referenceUncertain=1;h->phase=UNKNOWN29;return 0;
  }
  *reference=NULL;return 1;
}
static int expire(Host29 *h,enum Phase29 p){
  /* GC, rollback, invalidation and database-close are not statement-close
   * acknowledgements. This applies to mutation preparation/binding as well
   * as reads, including a partial bind whose native reference is present
   * under an unexpected phase. Only the owned close -> consume path may
   * release a bound mutation reference. Preserve parent/module custody. */
  if(h->statement||h->phase==PREPARE29||h->phase==SEALED29||h->phase==BOUND29||
    h->phase==READ_PREPARING29||h->phase==READ_BOUND29||
    h->phase==READ_DONE29||h->phase==READ_FAILED29){
    h->referenceUncertain=1;h->phase=UNKNOWN29;return 0;
  }
  h->phase=p;h->transaction=0;h->count=h->seen=0;memset(&h->plan,0,sizeof(h->plan));
  return delete_reference29(h,&h->statement);
}
static void finalize(napi_env env,void *data,void *hint){
  (void)hint;Host29 *h=data;Module29 *m=h->module;
  if(env!=h->env){h->referenceUncertain=1;h->phase=UNKNOWN29;return;}
  if(!h->connectionRetired||h->operationLive){
    h->referenceUncertain=1;h->phase=UNKNOWN29;supplier_quarantine29(h);return;
  }
  if(h->phase==READ_PREPARING29||h->phase==READ_BOUND29||
    h->phase==READ_DONE29||h->phase==READ_FAILED29)
    h->referenceUncertain=1; /* GC is not a statement-close acknowledgement. */
  if(!expire(h,CLOSED29)||!delete_reference29(h,&h->database))return;
  /* An uncertain native reference is not a recycled slot. Retain its module
   * claim/payload until process exit rather than report successful release. */
  if(h->referenceUncertain)return;
  if(m){Host29 **p=&m->hosts;while(*p&&*p!=h)p=&(*p)->next;if(*p)*p=h->next;}
  memset(h,0,sizeof(*h));if(m){m->count--;module_release29(m);}
}
static Host29 *context_any(napi_env env,napi_value value){
  void *ptr=NULL;Module29 *m=NULL;
  if(napi_get_value_external(env,value,&ptr)!=napi_ok||napi_get_instance_data(env,(void**)&m)!=napi_ok||!m)return NULL;
  if(m!=&module_arena29||m->env!=env||m->closing)return NULL;
  for(Host29 *h=m->hosts;h;h=h->next)if(h==ptr&&h->magic==MAGIC29&&h->env==env)return h;
  return NULL;
}
static Host29 *context(napi_env env,napi_value value){
  Host29 *h=context_any(env,value);
  if(h&&h->supplierBusy){h->referenceUncertain=1;h->phase=UNKNOWN29;return NULL;}
  return h&&!h->supplierBusy&&!h->referenceUncertain&&h->phase!=CLOSED29&&h->phase!=UNKNOWN29?h:NULL;
}
static int text(napi_env env,napi_value v,char *out,size_t size){
  size_t n=0;napi_valuetype type;
  return napi_typeof(env,v,&type)==napi_ok&&type==napi_string&&
    napi_get_value_string_utf8(env,v,NULL,0,&n)==napi_ok&&n<size&&
    napi_get_value_string_utf8(env,v,out,size,&n)==napi_ok&&strlen(out)==n;
}
static int same(napi_env env,napi_ref ref,napi_value object){
  napi_value original;bool equal=false;return ref&&napi_get_reference_value(env,ref,&original)==napi_ok&&
    napi_strict_equals(env,original,object,&equal)==napi_ok&&equal;
}
static napi_value create(napi_env env,napi_callback_info info){
  size_t n=1;napi_value a[1];napi_valuetype type;
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"CALLBACK_ARGUMENTS");
  if(n!=1||napi_typeof(env,a[0],&type)!=napi_ok||type!=napi_object)return refusal(env,"DATABASE_OBJECT_REQUIRED");
  Module29 *m=NULL;
  if(napi_get_instance_data(env,(void**)&m)!=napi_ok||m!=&module_arena29||m->env!=env||m->closing)
    return refusal(env,"PRIVATE_MODULE_IDENTITY");
  if(m->count>=HOST_CONTEXTS29)return refusal(env,"PRIVATE_CONTEXT_COUNT_BOUND");
  Host29 *h=NULL;
  for(unsigned k=0;k<HOST_CONTEXTS29;k++)if(!host_arena29[k].magic){h=&host_arena29[k];break;}
  if(!h)return refusal(env,"PRIVATE_CONTEXT_COUNT_BOUND");
  memset(h,0,sizeof(*h));
  h->magic=MAGIC29;h->env=env;h->phase=IDLE29;
  /* Charge before requesting any reference. A failed acquisition does not
   * authorize clearing an ambiguous output or recycling the native slot. */
  h->next=m->hosts;m->hosts=h;h->module=m;m->refs++;m->count++;
  R29Request request={.environment=(uintptr_t)env,.context=(uintptr_t)h,.databaseObject=(uintptr_t)a[0]};
  h->custody.request=request;
  h->custodyContract.request=request;
  if(!supplier_same29(m)){
    h->referenceUncertain=1;h->phase=UNKNOWN29;
    return refusal(env,"TRUSTED_CORE_NATIVE_SUPPLIER_UNAVAILABLE");
  }
  const R29Request expected=request;
  h->supplierBusy=1;int supplied=m->supplierContract.connection(&request,&h->custody);h->supplierBusy=0;
  if(supplied||memcmp(&expected,&request,sizeof(expected))||!supplier_same29(m)||
    !r29_capability_valid(&h->custody,&expected,NULL)||
    h->custody.identity.actor!=(uint64_t)getpid()||
    h->custody.identity.actorStart!=r415_start(getpid())||
    h->custody.identity.guardian!=(uint64_t)getppid()||
    h->custody.identity.guardianStart!=r415_start(getppid())){
    h->referenceUncertain=1;h->phase=UNKNOWN29;supplier_quarantine29(h);
    return refusal(env,"TRUSTED_CORE_CONNECTION_AUTHORITY_REFUSED");
  }
  h->custodyContract=h->custody;
  if(!effect29(h,R29_CONNECTION,sizeof(*h))||
    !effect29(h,R29_REFERENCE,0)){
    h->referenceUncertain=1;h->phase=UNKNOWN29;supplier_quarantine29(h);
    return refusal(env,"TRUSTED_CORE_CONNECTION_AUTHORITY_REFUSED");
  }
  if(napi_create_reference(env,a[0],1,&h->database)!=napi_ok){
    h->referenceUncertain=1;h->phase=UNKNOWN29;
    return refusal(env,"DATABASE_REFERENCE_UNCERTAIN_RETAINED");
  }
  napi_value value;
  if(!effect29(h,R29_EXTERNAL,0)){
    h->referenceUncertain=1;h->phase=UNKNOWN29;supplier_quarantine29(h);
    return refusal(env,"TRUSTED_CORE_EXTERNAL_RESOURCE_REFUSED");
  }
  if(napi_create_external(env,h,finalize,NULL,&value)!=napi_ok){
    /* Do not manually finalize a possibly published External on an
     * unsuccessful N-API call. Retain both the reference and slot. */
    h->referenceUncertain=1;h->phase=UNKNOWN29;
    return refusal(env,"DATABASE_EXTERNAL_UNCERTAIN_RETAINED");
  }
  return value;
}
static napi_value begin(napi_env env,napi_callback_info info){
  size_t n=2;napi_value a[2];
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"CALLBACK_ARGUMENTS");
  Host29 *h=n?context(env,a[0]):NULL;
  if(n!=2||!h||h->phase!=IDLE29||!same(env,h->database,a[1]))return refusal(env,"EXACT_CONNECTION_OR_TRANSACTION_STATE");
  Module29 *m=h->module;
  if(m->serial>=9007199254740991ULL)return refusal(env,"TRANSACTION_ID_OVERFLOW");
  if(!effect29(h,R29_SCALAR,0))return refusal(env,"TRANSACTION_RESOURCE_REFUSED");
  m->serial++;
  h->transaction=h->serial=m->serial;h->phase=READ29;
  napi_value v;
  if(napi_create_double(env,(double)h->transaction,&v)!=napi_ok){
    (void)expire(h,UNKNOWN29);return refusal(env,"TRANSACTION_RESULT_UNCERTAIN");
  }
  return v;
}
static napi_value control(napi_env env,napi_callback_info info){
  size_t n=3;napi_value a[3];
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"CALLBACK_ARGUMENTS");
  Host29 *h=n?context(env,a[0]):NULL;
  double tx=0;char command[16];
  if(n!=3||!h||napi_get_value_double(env,a[1],&tx)!=napi_ok||tx!=(double)h->transaction||
    !text(env,a[2],command,sizeof(command))||h->phase!=READ29||
    (strcmp(command,"BEGIN")&&strcmp(command,"COMMIT")&&strcmp(command,"ROLLBACK")))return refusal(env,"CONTROL_CONTEXT");
  if(!effect29(h,R29_CONTROL,0))return refusal(env,"CONTROL_RESOURCE_REFUSED");
  strcpy(h->control,command);h->phase=CONTROL29;return nothing(env);
}
static napi_value control_done(napi_env env,napi_callback_info info){
  size_t n=2;napi_value a[2];bool success=false;
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"CALLBACK_ARGUMENTS");
  Host29 *h=n?context(env,a[0]):NULL;
  if(n!=2||!h||h->phase!=CONTROL29||napi_get_value_bool(env,a[1],&success)!=napi_ok)return refusal(env,"CONTROL_RESULT");
  if(!success){
    if(!expire(h,UNKNOWN29))return refusal(env,"CONTROL_REFERENCE_RELEASE_UNCERTAIN");
    return nothing(env);
  }
  if(!strcmp(h->control,"BEGIN"))h->phase=READ29;
  else if(!expire(h,IDLE29))return refusal(env,"CONTROL_REFERENCE_RELEASE_UNCERTAIN");
  return nothing(env);
}
static int nullable_text(napi_env env,napi_value value,char out[256],int *isnull){
  napi_valuetype t;if(napi_typeof(env,value,&t)!=napi_ok)return 0;
  *isnull=t==napi_null;if(*isnull){out[0]=0;return 1;}return text(env,value,out,256);
}
static napi_value authorize(napi_env env,napi_callback_info info){
  size_t n=6;napi_value a[6];
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"CALLBACK_ARGUMENTS");
  Host29 *h=n?context(env,a[0]):NULL;
  int32_t code=0;char f[4][256];unsigned nulls=0;int ok=n==6&&h&&napi_get_value_int32(env,a[1],&code)==napi_ok;
  for(unsigned i=0;i<4&&ok;i++){int isnull=0;ok=nullable_text(env,a[i+2],f[i],&isnull);if(isnull)nulls|=1u<<i;}
  /* Single-database Owner contract: neither a phase, an expected action
   * schedule nor an automatic reprepare can authorize ATTACH or DETACH.
   * Deliberately use the frozen SQLite authorizer action numbers; this NAPI
   * image does not obtain a second sqlite3 engine or unwrap a JS sqlite3*. */
  if(code==24||code==25)ok=0;
  int yes=0;
  if(ok&&h->phase==CONTROL29)yes=code==22&&!strcmp(f[0],h->control)&&nulls==14;
  else if(ok&&(h->phase==READ29||h->phase==READ_PREPARING29||h->phase==READ_BOUND29)){
    /* Compilation only. Never SQL/reentry from this callback. */
    yes=code==21||(code==20&&!strcmp(f[2],"main")&&(nulls&8))||
      (code==31&&(nulls&8)&&(!strcmp(f[1],"length")||!strcmp(f[1],"typeof")||
       !strcmp(f[1],"count")||!strcmp(f[1],"max")||!strcmp(f[1],"json_valid")||!strcmp(f[1],"json_extract")||
       !strcmp(f[1],"sqlite_version")||!strcmp(f[1],"sqlite_source_id")));
  }else if(ok&&(h->phase==PREPARE29||h->phase==SEALED29||h->phase==BOUND29)){
    /* Reprepare is checked against the same fixed action set too. */
    for(unsigned i=0;i<h->count;i++){
      Action29 *x=&h->expected[i];int match=x->code==code&&x->nulls==nulls;
      for(unsigned j=0;j<4&&match;j++)match=!strcmp(x->fields[j],f[j]);
      if(match){yes=1;break;}
    }
    if(yes&&h->phase==PREPARE29&&h->seen<256){Action29 *x=&h->observed[h->seen++];x->code=code;x->nulls=nulls;memcpy(x->fields,f,sizeof(f));}
    else if(yes&&h->phase==PREPARE29)yes=0;
  }
  napi_value result;
  if(!effect29(h,R29_SCALAR,0))return refusal(env,"AUTHORIZATION_RESOURCE_REFUSED");
  if(napi_create_int32(env,yes?0:1,&result)!=napi_ok)
    return refusal(env,"AUTHORIZATION_RESULT_UNCERTAIN");
  return result; /* no SQLITE_IGNORE, never an uninitialized N-API value */
}
/* One retained read slot in the EXISTING native context, not a parallel
 * ledger. Whole-engine R39 admission remains the caller's closed gate.
 * This binds actual prepare/evaluation/finalization to its exact transaction,
 * digest and N-API statement identity; no hidden sqlite3* is inferred. */
static napi_value read_prepare29(napi_env env,napi_callback_info info){
  size_t n=3;napi_value a[3];double tx=0;char digest[65];
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"READ_ARGUMENTS");
  Host29 *h=n?context(env,a[0]):NULL;
  if(n!=3||!h||h->phase!=READ29||h->statement||
    napi_get_value_double(env,a[1],&tx)!=napi_ok||tx!=(double)h->transaction||
    !text(env,a[2],digest,sizeof(digest))||strlen(digest)!=64||
    strspn(digest,"0123456789abcdef")!=64)return refusal(env,"READ_PREPARE_IDENTITY");
  if(!effect29(h,R29_READ_PREPARE,0))return refusal(env,"READ_PREPARE_RESOURCE_REFUSED");
  memcpy(h->sql,digest,sizeof(digest));h->stepIssued=0;h->phase=READ_PREPARING29;return nothing(env);
}
static napi_value read_bind29(napi_env env,napi_callback_info info){
  size_t n=3;napi_value a[3];char digest[65];napi_valuetype type;
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"READ_ARGUMENTS");
  Host29 *h=n?context(env,a[0]):NULL;
  if(n!=3||!h||h->phase!=READ_PREPARING29||h->statement||
    napi_typeof(env,a[1],&type)!=napi_ok||type!=napi_object||
    !text(env,a[2],digest,sizeof(digest))||strcmp(digest,h->sql))
    return refusal(env,"READ_STATEMENT_OR_DIGEST");
  if(!effect29(h,R29_REFERENCE,0))return refusal(env,"READ_REFERENCE_RESOURCE_REFUSED");
  if(napi_create_reference(env,a[1],1,&h->statement)!=napi_ok){
    h->referenceUncertain=1;h->phase=UNKNOWN29;return refusal(env,"READ_REFERENCE_UNCERTAIN");
  }
  h->phase=READ_BOUND29;return nothing(env);
}
static napi_value step29(napi_env env,napi_callback_info info){
 size_t n=2;napi_value a[2];
 if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"STEP_ARGUMENTS");
 Host29 *h=n?context(env,a[0]):NULL;
 if(n!=2||!h||(h->phase!=READ_BOUND29&&h->phase!=BOUND29)||
   h->stepIssued||!same(env,h->statement,a[1]))return refusal(env,"STEP_STATEMENT_IDENTITY");
 if(!effect29(h,h->phase==BOUND29?R29_MUTATION_STEP:R29_READ_STEP,0))
   return refusal(env,"STEP_RESOURCE_REFUSED");
 h->stepIssued=1;return nothing(env);
}
static napi_value read_done29(napi_env env,napi_callback_info info){
  size_t n=3;napi_value a[3];bool success=false;
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"READ_ARGUMENTS");
  Host29 *h=n?context(env,a[0]):NULL;
  if(n!=3||!h||h->phase!=READ_BOUND29||!same(env,h->statement,a[1])||
    napi_get_value_bool(env,a[2],&success)!=napi_ok||(success&&!h->stepIssued))
    return refusal(env,"READ_RESULT_IDENTITY");
  h->phase=success?READ_DONE29:READ_FAILED29;return nothing(env);
}
static napi_value read_closed29(napi_env env,napi_callback_info info){
  size_t n=3;napi_value a[3];bool success=false;
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"READ_ARGUMENTS");
  Host29 *h=n?context(env,a[0]):NULL;
  if(n!=3||!h||(h->phase!=READ_DONE29&&h->phase!=READ_FAILED29)||
    !same(env,h->statement,a[1])||napi_get_value_bool(env,a[2],&success)!=napi_ok)
    return refusal(env,"READ_CLOSE_IDENTITY");
  if(!success){h->referenceUncertain=1;h->phase=UNKNOWN29;return nothing(env);}
  int failed=h->phase==READ_FAILED29;
  if(!delete_reference29(h,&h->statement))return refusal(env,"READ_REFERENCE_RELEASE_UNCERTAIN");
  h->phase=failed?UNKNOWN29:READ29;return nothing(env);
}
static napi_value prepare(napi_env env,napi_callback_info info){
  size_t n=8;napi_value a[8];
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"CALLBACK_ARGUMENTS");
  Host29 *h=n?context(env,a[0]):NULL;
  if(!h||h->phase!=READ29)return refusal(env,"NO_PRIVATE_TRANSACTION");
  R29Request q={.environment=(uintptr_t)env,.context=(uintptr_t)h,
    .databaseObject=h->custody.request.databaseObject};double tx=0;
  napi_valuetype capabilityType;
  if(n!=8||h->operationLive||h->statement||
    napi_typeof(env,a[2],&capabilityType)!=napi_ok||capabilityType!=napi_undefined||
    napi_get_value_double(env,a[1],&tx)!=napi_ok||tx!=(double)h->transaction||
    !text(env,a[3],q.plan,65)||!text(env,a[4],q.sql,65)||
    !text(env,a[5],q.bindings,65)||!text(env,a[6],q.resource,65)||
    !r29_hash(q.plan)||!r29_hash(q.sql)||!r29_hash(q.bindings)||!r29_hash(q.resource))
    return refusal(env,"TRUSTED_CORE_NATIVE_ONLY_REQUEST");
  q.transaction=h->transaction;
  if(!supplier_auth29(h,&h->custody))return refusal(env,"TRUSTED_CORE_NATIVE_SUPPLIER_UNAVAILABLE");
  /* Acquire and retain before calling the supplier: a callback may acquire
   * authority and then return failure. Its uncertainty is never discarded. */
  h->operationLive=1;h->supplierBusy=1;h->count=h->seen=0;
  h->operation.request=q;
  h->operationContract.request=q;
  const R29Request requested=q;const R29Capability custody=h->custody;
  int rc=h->module->supplierContract.operation(&h->custody,&q,&h->operation,
    h->expected,256,&h->count);
  h->supplierBusy=0;
  if(rc||memcmp(&requested,&q,sizeof(requested))||memcmp(&custody,&h->custody,sizeof(custody))||
    !supplier_same29(h->module)||
    !r29_operation_valid(&h->operation,&requested,&custody.identity,h->expected,h->count)){
    h->referenceUncertain=1;h->phase=UNKNOWN29;supplier_quarantine29(h);
    return refusal(env,"TRUSTED_CORE_OPERATION_AUTHORITY_REFUSED");
  }
  h->operationContract=h->operation;
  if(!effect29(h,R29_MUTATION_PREPARE,0)){
    h->referenceUncertain=1;h->phase=UNKNOWN29;supplier_quarantine29(h);
    return refusal(env,"TRUSTED_CORE_OPERATION_AUTHORITY_REFUSED");
  }
  h->plan=h->operation.plan;memcpy(h->sql,q.sql,65);memcpy(h->bindings,q.bindings,65);
  h->stepIssued=0;h->phase=PREPARE29;return nothing(env);
}
static napi_value seal(napi_env env,napi_callback_info info){
  size_t n=1;napi_value a[1];
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"CALLBACK_ARGUMENTS");
  Host29 *h=n?context(env,a[0]):NULL;
  if(!h||h->phase!=PREPARE29||!h->seen||h->seen!=h->count)
    return refusal(env,"PREPARATION_NOT_AUTHORIZED");
  for(unsigned i=0;i<h->count;i++){
    if(h->observed[i].code!=h->expected[i].code||h->observed[i].nulls!=h->expected[i].nulls)
      return refusal(env,"PREPARATION_ACTION_SEQUENCE");
    for(unsigned f=0;f<4;f++)if(strcmp(h->observed[i].fields[f],h->expected[i].fields[f]))
      return refusal(env,"PREPARATION_ACTION_SEQUENCE");
  }
  h->phase=SEALED29;return nothing(env);
}
static napi_value bind_statement(napi_env env,napi_callback_info info){
  size_t n=4;napi_value a[4];char sql[65],bindings[65];
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"CALLBACK_ARGUMENTS");
  Host29 *h=n?context(env,a[0]):NULL;
  if(n!=4||!h||h->phase!=SEALED29||h->statement||!text(env,a[2],sql,65)||!text(env,a[3],bindings,65)||
    strcmp(sql,h->sql)||strcmp(bindings,h->bindings))return refusal(env,"STATEMENT_OR_DIGEST_SUBSTITUTION");
  if(!effect29(h,R29_REFERENCE,0))return refusal(env,"STATEMENT_REFERENCE_RESOURCE_REFUSED");
  if(napi_create_reference(env,a[1],1,&h->statement)!=napi_ok){
    h->referenceUncertain=1;h->phase=UNKNOWN29;
    return refusal(env,"STATEMENT_REFERENCE_UNCERTAIN_RETAINED");
  }
  h->phase=BOUND29;return nothing(env);
}
static napi_value consume(napi_env env,napi_callback_info info){
  size_t n=2;napi_value a[2];
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"CALLBACK_ARGUMENTS");
  Host29 *h=n?context(env,a[0]):NULL;
  if(n!=2||!h||h->phase!=BOUND29||!h->stepIssued||!same(env,h->statement,a[1]))
    return refusal(env,"STATEMENT_REUSE_OR_SUBSTITUTION");
  if(!delete_reference29(h,&h->statement))
    return refusal(env,"STATEMENT_REFERENCE_RELEASE_UNCERTAIN");
  if(!h->operationLive||!supplier_auth29(h,&h->operation))
    return refusal(env,"STATEMENT_CAPABILITY_RETAINED");
  const R29Capability operation=h->operation,custody=h->custody;
  h->supplierBusy=1;int rc=h->module->supplierContract.retire_operation(&h->operation);h->supplierBusy=0;
  if(rc||h->referenceUncertain||h->phase!=BOUND29||!supplier_same29(h->module)||
    memcmp(&operation,&h->operation,sizeof(operation))||memcmp(&custody,&h->custody,sizeof(custody))){
    h->referenceUncertain=1;h->phase=UNKNOWN29;supplier_quarantine29(h);
    return refusal(env,"STATEMENT_RETIREMENT_UNCERTAIN");}
  h->operationLive=0;memset(&h->operation,0,sizeof(h->operation));
  memset(&h->operationContract,0,sizeof(h->operationContract));
  h->phase=EXECUTED29;return nothing(env);
}
static napi_value post_read(napi_env env,napi_callback_info info){
  size_t n=2;napi_value a[2];double tx=0;
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"CALLBACK_ARGUMENTS");
  Host29 *h=n?context(env,a[0]):NULL;
  if(n!=2||!h||h->phase!=EXECUTED29||h->statement||napi_get_value_double(env,a[1],&tx)!=napi_ok||
    tx!=(double)h->transaction)return refusal(env,"POST_STATE_CONTEXT");
  h->phase=READ29;return nothing(env);
}
static napi_value invalidate(napi_env env,napi_callback_info info){
  size_t n=1;napi_value a[1];
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"CALLBACK_ARGUMENTS");
  Host29 *h=n==1?context_any(env,a[0]):NULL;
  if(h){
    if(h->phase==READ_PREPARING29||h->phase==READ_BOUND29||
      h->phase==READ_DONE29||h->phase==READ_FAILED29){
      h->referenceUncertain=1;h->phase=UNKNOWN29;return boolean(env,0);
    }
    if(h->operationLive||!supplier_auth29(h,&h->custody))return boolean(env,0);
    const R29Capability custody=h->custody;const enum Phase29 phase=h->phase;
    h->supplierBusy=1;int rc=h->module->supplierContract.retire_connection(&h->custody);h->supplierBusy=0;
    if(rc||h->referenceUncertain||h->phase!=phase||!supplier_same29(h->module)||
      memcmp(&custody,&h->custody,sizeof(custody))){
      h->referenceUncertain=1;h->phase=UNKNOWN29;supplier_quarantine29(h);return boolean(env,0);}
    h->connectionRetired=1;
    if(!expire(h,CLOSED29)||!delete_reference29(h,&h->database))return boolean(env,0);
  }
  return boolean(env,h&&!h->referenceUncertain);
}
/* Revocation only. An uncertain SQLite close must retain the native database
 * reference, External slot and module charge even if reference deletion
 * itself has not failed. This cannot grant a transaction or storage access. */
static napi_value quarantine(napi_env env,napi_callback_info info){
  size_t n=1;napi_value a[1];
  if(napi_get_cb_info(env,info,&n,a,NULL,NULL)!=napi_ok)return refusal(env,"CALLBACK_ARGUMENTS");
  Host29 *h=n==1?context_any(env,a[0]):NULL;
  if(!h)return refusal(env,"QUARANTINE_CONTEXT");
  h->referenceUncertain=1;
  supplier_quarantine29(h);
  (void)expire(h,UNKNOWN29);
  return nothing(env);
}
static void module_done(napi_env env,void *data,void *hint){
  (void)hint;Module29 *m=data;
  if(m!=&module_arena29||m->env!=env||m->closing)return;
  m->closing=1;
  /* Stop all use before dropping the environment's own charge. Live or
   * uncertain Externals still retain their native slots and module claim. */
  for(Host29 *h=m->hosts;h;h=h->next){h->phase=UNKNOWN29;supplier_quarantine29(h);}
  module_release29(m);
}
static napi_value init(napi_env env,napi_value exports){
  if(!r415_loaded_image((const void *)init))
    return refusal(env,"A415_PINNED_LOADED_IMAGE_BACKING_UNPROVED");
  if(atomic_flag_test_and_set_explicit(&module_claim29,memory_order_acquire))
    return refusal(env,"PRIVATE_OWNER_ENVIRONMENT_ALREADY_BOUND");
  Module29 *m=&module_arena29;memset(m,0,sizeof(*m));
  m->refs=1;m->env=env;
  /* Link-time native embedding only. There is deliberately no JS export,
   * environment switch, dlopen supplier or public authority installer.
   * Existing image/backing checks still precede this boundary. */
  const R29Supplier *supplier=rahal29_governed_supplier?rahal29_governed_supplier():NULL;
  if(!supplier_bind29(m,supplier)){
    m->closing=1;
    return refusal(env,"TRUSTED_CORE_NATIVE_SUPPLIER_UNAVAILABLE");
  }
  if(napi_set_instance_data(env,m,module_done,NULL)!=napi_ok){
    /* No established environment-finalizer ownership on this failure.
     * Keep the image claim rather than allowing an ambiguous second init. */
    m->closing=1;return refusal(env,"PRIVATE_MODULE_REGISTRATION_UNCERTAIN_RETAINED");
  }
  napi_property_descriptor properties[]={
    {"create",0,create,0,0,0,napi_default,0},{"begin",0,begin,0,0,0,napi_default,0},
    {"control",0,control,0,0,0,napi_default,0},{"controlDone",0,control_done,0,0,0,napi_default,0},
    {"authorize",0,authorize,0,0,0,napi_default,0},{"prepare",0,prepare,0,0,0,napi_default,0},
    {"readPrepare",0,read_prepare29,0,0,0,napi_default,0},{"readBind",0,read_bind29,0,0,0,napi_default,0},
    {"step",0,step29,0,0,0,napi_default,0},
    {"readDone",0,read_done29,0,0,0,napi_default,0},{"readClosed",0,read_closed29,0,0,0,napi_default,0},
    {"seal",0,seal,0,0,0,napi_default,0},{"bindStatement",0,bind_statement,0,0,0,napi_default,0},
    {"consume",0,consume,0,0,0,napi_default,0},{"invalidate",0,invalidate,0,0,0,napi_default,0},
    {"quarantine",0,quarantine,0,0,0,napi_default,0}};
  napi_property_descriptor post={"postRead",0,post_read,0,0,0,napi_default,0};
  if(napi_define_properties(env,exports,1,&post)!=napi_ok||
    napi_define_properties(env,exports,sizeof(properties)/sizeof(properties[0]),properties)!=napi_ok)
    return refusal(env,"PRIVATE_MODULE_EXPORTS");
  return exports;
}
NAPI_MODULE(NODE_GYP_MODULE_NAME,init)

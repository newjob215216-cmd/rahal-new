/* Supported N-API object-identity host. NEVER unwraps Node's Database, guesses
 * V8 offsets, calls hidden SQLite symbols or opens another SQLite connection.
 * A28 plan ABI is reused; identity here is an exact JS object, NOT sqlite3*. */
#include <node_api.h>
#include <stdlib.h>
#include <string.h>
#include "authorityA28.node.h"
#define MAGIC29 0x524148414c323900ULL
enum Phase29 {IDLE29,READ29,CONTROL29,PREPARE29,SEALED29,BOUND29,EXECUTED29,UNKNOWN29,CLOSED29};
typedef struct {int code;char fields[4][256];unsigned nulls;} Action29;
typedef struct Module29 Module29;
typedef struct Host29 {
  uint64_t magic,transaction,serial;enum Phase29 phase;
  napi_env env;napi_ref database,statement;struct Host29 *next;
  Rahal28BoundPlan plan;char sql[65],bindings[65],control[16];
  Action29 expected[256],observed[256];unsigned count,seen;
  Module29 *module;
} Host29;
struct Module29 {Host29 *hosts;uint64_t serial;unsigned refs,count;};
static napi_value refusal(napi_env env,const char *why){napi_throw_error(env,"A29_NATIVE_HOST_REFUSED",why);return NULL;}
static napi_value nothing(napi_env env){napi_value v;napi_get_undefined(env,&v);return v;}
static napi_value boolean(napi_env env,int yes){napi_value v;napi_get_boolean(env,yes!=0,&v);return v;}
static void expire(Host29 *h,enum Phase29 p){
  h->phase=p;h->transaction=0;h->count=h->seen=0;memset(&h->plan,0,sizeof(h->plan));
  if(h->statement){napi_delete_reference(h->env,h->statement);h->statement=NULL;}
}
static void finalize(napi_env env,void *data,void *hint){
  (void)hint;Host29 *h=data;Module29 *m=h->module;
  if(m){Host29 **p=&m->hosts;while(*p&&*p!=h)p=&(*p)->next;if(*p)*p=h->next;}
  expire(h,CLOSED29);if(h->database)napi_delete_reference(env,h->database);
  memset(h,0,sizeof(*h));free(h);if(m){m->count--;if(!--m->refs)free(m);}
}
static Host29 *context_any(napi_env env,napi_value value){
  void *ptr=NULL;Module29 *m=NULL;
  if(napi_get_value_external(env,value,&ptr)!=napi_ok||napi_get_instance_data(env,(void**)&m)!=napi_ok||!m)return NULL;
  for(Host29 *h=m->hosts;h;h=h->next)if(h==ptr&&h->magic==MAGIC29)return h;
  return NULL;
}
static Host29 *context(napi_env env,napi_value value){
  Host29 *h=context_any(env,value);return h&&h->phase!=CLOSED29&&h->phase!=UNKNOWN29?h:NULL;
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
  size_t n=1;napi_value a[1];napi_get_cb_info(env,info,&n,a,NULL,NULL);napi_valuetype type;
  if(n!=1||napi_typeof(env,a[0],&type)!=napi_ok||type!=napi_object)return refusal(env,"DATABASE_OBJECT_REQUIRED");
  Module29 *m=NULL;napi_get_instance_data(env,(void**)&m);
  if(m->count>=16)return refusal(env,"PRIVATE_CONTEXT_COUNT_BOUND");
  Host29 *h=calloc(1,sizeof(*h));if(!h)return refusal(env,"NATIVE_ALLOCATION");
  h->magic=MAGIC29;h->env=env;h->phase=IDLE29;
  if(napi_create_reference(env,a[0],1,&h->database)!=napi_ok){free(h);return refusal(env,"DATABASE_REFERENCE");}
  h->next=m->hosts;m->hosts=h;h->module=m;m->refs++;m->count++;
  napi_value value;napi_create_external(env,h,finalize,NULL,&value);return value;
}
static napi_value begin(napi_env env,napi_callback_info info){
  size_t n=2;napi_value a[2];napi_get_cb_info(env,info,&n,a,NULL,NULL);Host29 *h=n?context(env,a[0]):NULL;
  if(n!=2||!h||h->phase!=IDLE29||!same(env,h->database,a[1]))return refusal(env,"EXACT_CONNECTION_OR_TRANSACTION_STATE");
  Module29 *m=NULL;napi_get_instance_data(env,(void**)&m);
  if(++m->serial>9007199254740991ULL)return refusal(env,"TRANSACTION_ID_OVERFLOW");
  h->transaction=h->serial=m->serial;h->phase=READ29;
  napi_value v;napi_create_double(env,(double)h->transaction,&v);return v;
}
static napi_value control(napi_env env,napi_callback_info info){
  size_t n=3;napi_value a[3];napi_get_cb_info(env,info,&n,a,NULL,NULL);Host29 *h=n?context(env,a[0]):NULL;
  double tx=0;char command[16];
  if(n!=3||!h||napi_get_value_double(env,a[1],&tx)!=napi_ok||tx!=(double)h->transaction||
    !text(env,a[2],command,sizeof(command))||h->phase!=READ29||
    (strcmp(command,"BEGIN")&&strcmp(command,"COMMIT")&&strcmp(command,"ROLLBACK")))return refusal(env,"CONTROL_CONTEXT");
  strcpy(h->control,command);h->phase=CONTROL29;return nothing(env);
}
static napi_value control_done(napi_env env,napi_callback_info info){
  size_t n=2;napi_value a[2];napi_get_cb_info(env,info,&n,a,NULL,NULL);Host29 *h=n?context(env,a[0]):NULL;bool success=false;
  if(n!=2||!h||h->phase!=CONTROL29||napi_get_value_bool(env,a[1],&success)!=napi_ok)return refusal(env,"CONTROL_RESULT");
  if(!success){expire(h,UNKNOWN29);return nothing(env);}
  if(!strcmp(h->control,"BEGIN"))h->phase=READ29;else expire(h,IDLE29);
  return nothing(env);
}
static int nullable_text(napi_env env,napi_value value,char out[256],int *isnull){
  napi_valuetype t;if(napi_typeof(env,value,&t)!=napi_ok)return 0;
  *isnull=t==napi_null;if(*isnull){out[0]=0;return 1;}return text(env,value,out,256);
}
static napi_value authorize(napi_env env,napi_callback_info info){
  size_t n=6;napi_value a[6];napi_get_cb_info(env,info,&n,a,NULL,NULL);Host29 *h=n?context(env,a[0]):NULL;
  int32_t code=0;char f[4][256];unsigned nulls=0;int ok=n==6&&h&&napi_get_value_int32(env,a[1],&code)==napi_ok;
  for(unsigned i=0;i<4&&ok;i++){int isnull=0;ok=nullable_text(env,a[i+2],f[i],&isnull);if(isnull)nulls|=1u<<i;}
  int yes=0;
  if(ok&&h->phase==CONTROL29)yes=code==22&&!strcmp(f[0],h->control)&&nulls==14;
  else if(ok&&h->phase==READ29){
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
  napi_value result;napi_create_int32(env,yes?0:1,&result);return result; /* no SQLITE_IGNORE */
}
static napi_value prepare(napi_env env,napi_callback_info info){
  size_t n=8;napi_value a[8];napi_get_cb_info(env,info,&n,a,NULL,NULL);Host29 *h=n?context(env,a[0]):NULL;
  if(!h||h->phase!=READ29)return refusal(env,"NO_PRIVATE_TRANSACTION");
  /* No production Native Access/Writer/Recovery issuer exists in the retained
   * fixture Authority. There is intentionally no public issueGrant export.
   * In particular a loader snapshot, JS boolean or arbitrary External cannot
   * arm this state. Continue independent source work without fabricating one. */
  return refusal(env,"TRUSTED_CORE_CAPABILITY_ISSUER_DISABLED");
}
static napi_value seal(napi_env env,napi_callback_info info){
  size_t n=1;napi_value a[1];napi_get_cb_info(env,info,&n,a,NULL,NULL);Host29 *h=n?context(env,a[0]):NULL;
  if(!h||h->phase!=PREPARE29||!h->seen)return refusal(env,"PREPARATION_NOT_AUTHORIZED");
  h->phase=SEALED29;return nothing(env);
}
static napi_value bind_statement(napi_env env,napi_callback_info info){
  size_t n=4;napi_value a[4];napi_get_cb_info(env,info,&n,a,NULL,NULL);Host29 *h=n?context(env,a[0]):NULL;char sql[65],bindings[65];
  if(n!=4||!h||h->phase!=SEALED29||h->statement||!text(env,a[2],sql,65)||!text(env,a[3],bindings,65)||
    strcmp(sql,h->sql)||strcmp(bindings,h->bindings)||napi_create_reference(env,a[1],1,&h->statement)!=napi_ok)return refusal(env,"STATEMENT_OR_DIGEST_SUBSTITUTION");
  h->phase=BOUND29;return nothing(env);
}
static napi_value consume(napi_env env,napi_callback_info info){
  size_t n=2;napi_value a[2];napi_get_cb_info(env,info,&n,a,NULL,NULL);Host29 *h=n?context(env,a[0]):NULL;
  if(n!=2||!h||h->phase!=BOUND29||!same(env,h->statement,a[1]))return refusal(env,"STATEMENT_REUSE_OR_SUBSTITUTION");
  napi_delete_reference(env,h->statement);h->statement=NULL;h->phase=EXECUTED29;return nothing(env);
}
static napi_value post_read(napi_env env,napi_callback_info info){
  size_t n=2;napi_value a[2];napi_get_cb_info(env,info,&n,a,NULL,NULL);Host29 *h=n?context(env,a[0]):NULL;double tx=0;
  if(n!=2||!h||h->phase!=EXECUTED29||h->statement||napi_get_value_double(env,a[1],&tx)!=napi_ok||
    tx!=(double)h->transaction)return refusal(env,"POST_STATE_CONTEXT");
  h->phase=READ29;return nothing(env);
}
static napi_value invalidate(napi_env env,napi_callback_info info){
  size_t n=1;napi_value a[1];napi_get_cb_info(env,info,&n,a,NULL,NULL);Host29 *h=n?context_any(env,a[0]):NULL;
  if(h){expire(h,CLOSED29);if(h->database){napi_delete_reference(env,h->database);h->database=NULL;}}return boolean(env,h!=NULL);
}
static void module_done(napi_env env,void *data,void *hint){
  (void)env;(void)hint;Module29 *m=data;if(!--m->refs)free(m);
}
static napi_value init(napi_env env,napi_value exports){
  Module29 *m=calloc(1,sizeof(*m));if(!m)return refusal(env,"MODULE_ALLOCATION");
  m->refs=1;
  napi_set_instance_data(env,m,module_done,NULL);
  napi_property_descriptor properties[]={
    {"create",0,create,0,0,0,napi_default,0},{"begin",0,begin,0,0,0,napi_default,0},
    {"control",0,control,0,0,0,napi_default,0},{"controlDone",0,control_done,0,0,0,napi_default,0},
    {"authorize",0,authorize,0,0,0,napi_default,0},{"prepare",0,prepare,0,0,0,napi_default,0},
    {"seal",0,seal,0,0,0,napi_default,0},{"bindStatement",0,bind_statement,0,0,0,napi_default,0},
    {"consume",0,consume,0,0,0,napi_default,0},{"invalidate",0,invalidate,0,0,0,napi_default,0}};
  napi_property_descriptor post={"postRead",0,post_read,0,0,0,napi_default,0};
  napi_define_properties(env,exports,1,&post);
  napi_define_properties(env,exports,sizeof(properties)/sizeof(properties[0]),properties);return exports;
}
NAPI_MODULE(NODE_GYP_MODULE_NAME,init)

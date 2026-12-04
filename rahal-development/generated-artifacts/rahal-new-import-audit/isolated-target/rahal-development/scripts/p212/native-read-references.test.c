/* Native state-machine unit witnesses; N-API handles below are controlled
 * component inputs, NOT loaded-image/Owner/provider authority. */
#include "../../artifacts/rahal/lib/rawEvidence/persistence/connectionHostA29.node.c"
#include <assert.h>
#include <stdio.h>
typedef struct {napi_valuetype type;const char *text;double number;void *ptr;bool boolean;} Value438;
typedef struct {size_t n;napi_value args[3];} Call438;
static Value438 undef438,answer438,external438,transaction438,digest438,db438,statement438,success438;
static const char *error438;static unsigned created438,deleted438;static int delete_error438;
napi_status napi_get_cb_info(napi_env e,napi_callback_info i,size_t *n,napi_value *a,napi_value *t,void **d){
 (void)e;(void)t;(void)d;Call438 *c=(void*)i;size_t k=*n<c->n?*n:c->n;
 memcpy(a,c->args,k*sizeof(*a));*n=c->n;return napi_ok;
}
napi_status napi_get_instance_data(napi_env e,void **p){(void)e;*p=&module_arena29;return napi_ok;}
napi_status napi_get_value_external(napi_env e,napi_value v,void **p){(void)e;*p=((Value438*)v)->ptr;return napi_ok;}
napi_status napi_typeof(napi_env e,napi_value v,napi_valuetype *t){(void)e;*t=((Value438*)v)->type;return napi_ok;}
napi_status napi_get_value_double(napi_env e,napi_value v,double *d){(void)e;*d=((Value438*)v)->number;return napi_ok;}
napi_status napi_get_value_bool(napi_env e,napi_value v,bool *b){(void)e;*b=((Value438*)v)->boolean;return napi_ok;}
napi_status napi_get_value_string_utf8(napi_env e,napi_value v,char *b,size_t size,size_t *n){
 (void)e;const char *s=((Value438*)v)->text;*n=strlen(s);
 if(b&&size){size_t k=*n<size-1?*n:size-1;memcpy(b,s,k);b[k]=0;}return napi_ok;
}
napi_status napi_create_reference(napi_env e,napi_value v,uint32_t count,napi_ref *r){
 (void)e;(void)count;created438++;*r=(napi_ref)v;return napi_ok;
}
napi_status napi_delete_reference(napi_env e,napi_ref r){
 (void)e;(void)r;if(delete_error438)return napi_generic_failure;deleted438++;return napi_ok;
}
napi_status napi_get_reference_value(napi_env e,napi_ref r,napi_value *v){(void)e;*v=(napi_value)r;return napi_ok;}
napi_status napi_strict_equals(napi_env e,napi_value a,napi_value b,bool *same){(void)e;*same=a==b;return napi_ok;}
napi_status napi_get_undefined(napi_env e,napi_value *v){(void)e;*v=(napi_value)&undef438;return napi_ok;}
napi_status napi_get_boolean(napi_env e,bool b,napi_value *v){(void)e;answer438.boolean=b;*v=(napi_value)&answer438;return napi_ok;}
napi_status napi_throw_error(napi_env e,const char *code,const char *why){(void)e;(void)code;error438=why;return napi_ok;}
static Host29 *setup438(void){
 memset(&module_arena29,0,sizeof(module_arena29));memset(host_arena29,0,sizeof(host_arena29));
 Host29 *h=&host_arena29[0];napi_env env=(napi_env)(uintptr_t)1;
 *h=(Host29){.magic=MAGIC29,.transaction=7,.phase=READ29,.env=env,.database=(napi_ref)&db438,.module=&module_arena29};
 module_arena29.hosts=h;module_arena29.env=env;
 external438.ptr=h;transaction438.number=7;digest438.type=napi_string;
 digest438.text="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
 statement438.type=napi_object;success438.boolean=true;
 error438=NULL;delete_error438=0;created438=deleted438=0;return h;
}
static napi_value call438(Host29 *h,napi_value (*fn)(napi_env,napi_callback_info),Value438 *a,Value438 *b,unsigned count){
 Call438 c={.n=count,.args={(napi_value)&external438,(napi_value)a,(napi_value)b}};
 error438=NULL;return fn(h->env,(napi_callback_info)&c);
}
static void bind438(Host29 *h){
 assert(call438(h,read_prepare29,&transaction438,&digest438,3)&&h->phase==READ_PREPARING29);
 assert(call438(h,read_bind29,&statement438,&digest438,3)&&h->phase==READ_BOUND29&&created438==1);
}
int main(void){
 Host29 *h=setup438();bind438(h);
 assert(!call438(h,read_prepare29,&transaction438,&digest438,3)&&error438&&created438==1);
 assert(call438(h,read_done29,&statement438,&success438,3)&&h->phase==READ_DONE29&&deleted438==0);
 assert(call438(h,read_closed29,&statement438,&success438,3)&&h->phase==READ29&&!h->statement&&deleted438==1);
 h=setup438();bind438(h);success438.boolean=false;
 assert(call438(h,read_done29,&statement438,&success438,3)&&h->phase==READ_FAILED29);
 success438.boolean=true;assert(call438(h,read_closed29,&statement438,&success438,3)&&h->phase==UNKNOWN29&&!h->statement);
 h=setup438();bind438(h);assert(call438(h,read_done29,&statement438,&success438,3));
 success438.boolean=false;assert(call438(h,read_closed29,&statement438,&success438,3)&&h->referenceUncertain&&h->statement&&deleted438==0);
 h=setup438();bind438(h);assert(call438(h,read_done29,&statement438,&success438,3));
 delete_error438=1;assert(!call438(h,read_closed29,&statement438,&success438,3)&&h->referenceUncertain&&h->statement&&deleted438==0);
 h=setup438();bind438(h);assert(call438(h,invalidate,NULL,NULL,1));
 assert(!answer438.boolean&&h->referenceUncertain&&h->database&&h->statement&&deleted438==0);
 printf("{\"nativeReadLifecycleCases\":5,\"hostPayloadBytes\":%zu,\"hostSlots\":%d,"
  "\"modulePayloadBytes\":%zu,\"qualification\":false,\"authority\":\"NONE_COMPONENT_INPUTS\"}\n",
  sizeof(Host29),HOST_CONTEXTS29,sizeof(Module29));
}

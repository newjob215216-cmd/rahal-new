/* Actual result helpers, with controlled N-API failures. No module load,
 * role grant, SQLite open or accepted lifecycle test invocation. */
#include "../../artifacts/rahal/lib/rawEvidence/persistence/connectionHostA29.node.c"
#include <assert.h>
#include <stdio.h>
static unsigned fail441,empty441,throws441;
static unsigned char result441;
static const char *last441;
napi_status napi_get_undefined(napi_env env,napi_value *out){
 (void)env;if(fail441)return napi_generic_failure;
 *out=empty441?NULL:(napi_value)&result441;return napi_ok;
}
napi_status napi_get_boolean(napi_env env,bool b,napi_value *out){
 (void)b;return napi_get_undefined(env,out);
}
napi_status napi_throw_error(napi_env env,const char *code,const char *why){
 (void)env;(void)code;throws441++;last441=why;return napi_ok;
}
int main(void){
 napi_env env=(napi_env)(uintptr_t)1;
 assert(nothing(env)==(napi_value)&result441);
 assert(boolean(env,1)==(napi_value)&result441);
 fail441=1;
 assert(!nothing(env)&&!strcmp(last441,"UNDEFINED_RESULT_UNAVAILABLE"));
 assert(!boolean(env,0)&&!strcmp(last441,"BOOLEAN_RESULT_UNAVAILABLE"));
 fail441=0;empty441=1;
 assert(!nothing(env)&&!boolean(env,1)&&throws441==4);
 puts("{\"newNapiResultControls\":6,\"productionHostLoaded\":false,\"authorityIssued\":false}");
 return 0;
}

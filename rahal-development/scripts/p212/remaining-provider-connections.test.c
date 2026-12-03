/* Only NEW post-callback pin checks; historical provider cases are not run.
 * Reuse explicit fixture authentication, never install it in production. */
#define R435_FILE_ENTRY accepted_provider_cases_not_run441
#include "provider-file-journal.test.c"
static unsigned unpin_during_bind441;
static R40Provider *verifying441;
static unsigned verificationCalls441;
static int verify_reentry441(const unsigned char *p,size_t n,const char tag[65]){
 int rc=fixture_auth(p,n,tag);
 if(!verificationCalls441++)MUST(!r432_authenticate(&provider_store432.record,&verifying441->configuration));
 return rc;
}
static int after_unpins441(const R432StoreContract *c,uint64_t seq,unsigned slot,unsigned phase,int done){
 int rc=acknowledge_write(c,seq,slot,phase,done);
 if(phase!=R427_IDLE||unpin_during_bind441)MUST(!fcntl(c->fd[0],F_SETFD,0));
 return rc;
}
static int verify_unpins441(const unsigned char *p,size_t n,const char tag[65]){
 int rc=fixture_auth(p,n,tag);
 MUST(!fcntl(provider_store432.authority.fd[1],F_SETFD,0));return rc;
}
static void cleanup_pair441(void){
 detach();for(unsigned i=0;i<2;i++)MUST(!unlink(names432[i]));
}
int main(int argc,char **argv){
 if(argc!=2)return 2;
 int n=snprintf(fixtureRoot,sizeof(fixtureRoot),"%s/provider-new.XXXXXX",argv[1]);
 MUST(n>0&&(size_t)n<sizeof(fixtureRoot)&&mkdtemp(fixtureRoot));
 pair(901);cap432.after=after_unpins441;
 R40Provider p=file_provider();active=&p;
 MUST(r432_provider_store_bind(&p,&cap432));
 MUST(!r427_request_begin(&p,&p.request,0x3ff));
 MUST(provider_store432.uncertain&&provider_store432.sequence==0);
 MUST(!submits&&!externalCalls);cleanup_pair441();
 pair(902);p=file_provider();active=&p;
 MUST(r432_provider_store_bind(&p,&cap432));
 MUST(r427_request_begin(&p,&p.request,0x3ff));
 MUST(provider_store432.sequence==1&&!provider_store432.uncertain);
 detach();reopen();cap432.verify=verify_unpins441;
 p=file_provider();active=&p;
 MUST(!r432_provider_store_bind(&p,&cap432));
 MUST(provider_store432.uncertain&&!submits&&!externalCalls);
 cleanup_pair441();
 pair(903);unpin_during_bind441=1;cap432.after=after_unpins441;
 p=file_provider();active=&p;
 MUST(!r432_provider_store_bind(&p,&cap432));
 MUST(provider_store432.uncertain&&!submits&&!externalCalls);
 cleanup_pair441();
 pair(904);cap432.verify=verify_reentry441;
 p=file_provider();active=verifying441=&p;
 MUST(r432_provider_store_bind(&p,&cap432));
 MUST(r427_request_begin(&p,&p.request,0x3ff));
 MUST(r432_authenticate(&provider_store432.record,&p.configuration));
 MUST(verificationCalls441==1&&!submits&&!externalCalls);
 cleanup_pair441();MUST(!rmdir(fixtureRoot));
 printf("{\"newProviderPinCases\":5,\"checks\":%u,\"historicalCasesRun\":false,"
  "\"liveProviderCalls\":0,\"fixtureAuthenticationOnly\":true}\n",file_checks);
 return 0;
}

/* Build supplies the byte-exact controlled N-API stub prefix from the accepted
 * read fixture, ending BEFORE call438/bind438/main. No accepted test is run. */
#include RAHAL_REFERENCE_FIXTURE
int main(void){
 unsigned cases=0;
 enum Phase29 pending[]={PREPARE29,SEALED29,BOUND29};
 for(unsigned i=0;i<sizeof(pending)/sizeof(pending[0]);i++){
  Host29 *h=setup438();h->phase=pending[i];
  napi_ref db=h->database;
  assert(!expire(h,CLOSED29)&&h->referenceUncertain&&h->phase==UNKNOWN29);
  assert(h->database==db);cases++;
 }
 Host29 *h=setup438();h->phase=IDLE29;h->statement=h->database;
 napi_ref ref=h->statement;assert(!expire(h,IDLE29));
 assert(h->statement==ref&&h->database==ref);cases++;
 h=setup438();h->phase=BOUND29;h->statement=h->database;
 Module29 *module=h->module;module->count=1;unsigned count=module->count;
 finalize(h->env,h,NULL);
 assert(h->referenceUncertain&&h->statement&&h->database&&module->count==count);cases++;
 h=setup438();h->phase=EXECUTED29;h->statement=NULL;
 assert(expire(h,IDLE29)&&h->phase==IDLE29&&!h->referenceUncertain);cases++;
 printf("{\"newMutationExpiryControls\":%u,\"acceptedReadCasesRun\":0,\"productionAuthority\":false}\n",cases);
 return 0;
}

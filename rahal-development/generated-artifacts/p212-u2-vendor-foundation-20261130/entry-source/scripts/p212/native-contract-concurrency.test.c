/* Actual immutable contract validator, independent thread-local R39 ledgers.
 * No shared mutable Guardian, actor launch, provider or production authority. */
#include "../../artifacts/rahal/lib/rawEvidence/persistence/trustedCoreSupplier.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/resourceAdmissionA39.node.h"
#include <pthread.h>
#include <assert.h>
#include <stdio.h>
static void *check(void *arg){
 (void)arg;
 for(unsigned i=0;i<1000;i++){
  R39Ledger ledger;R39Policy policy={0};
  r39_init(&ledger,&policy);
  assert(!r29_supplier_valid(NULL));
  assert(ledger.charged[R39_MEMORY]==0&&ledger.charged[R39_STORAGE]==0);
 }
 return NULL;
}
int main(void){
 pthread_t threads[4];
 for(unsigned i=0;i<4;i++)assert(!pthread_create(&threads[i],NULL,check,NULL));
 for(unsigned i=0;i<4;i++)assert(!pthread_join(threads[i],NULL));
 puts("{\"threads\":4,\"independentLedgerValidators\":true,\"sharedGuardianConcurrencyQualified\":false,\"authorityIssued\":false}");
 return 0;
}

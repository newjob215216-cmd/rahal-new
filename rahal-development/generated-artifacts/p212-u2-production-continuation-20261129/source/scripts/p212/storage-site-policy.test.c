/* Pure canonical-site predicate fixture. No Guardian/Owner/provider launch,
 * reservation, filesystem mutation, SQLite open or release claim.
 * Build catalog input is generated from actual current source hashes. */
#include <stdint.h>
#include <stddef.h>
#include <stdio.h>
#include <string.h>
#include <inttypes.h>
enum {R39_MAIN=0,R39_WAL,R39_SHM,R39_SQLITE_TEMP,R39_WORKER_FILES,R39_SCRATCH,
 R39_REGISTRY,R39_CLEANUP_JOURNAL,R39_RECOVERY,R39_OTHER};
#define A27_MARKER ".a27-inspection.quarantine"
static inline int r40_hash(const char *s){
 if(!s)return 0;
 unsigned nonzero=0;
 for(unsigned k=0;k<64;k++){
  char c=s[k];
  if(!c||!((c>='0'&&c<='9')||(c>='a'&&c<='f')))return 0;
  nonzero|=(unsigned)(c!='0');
 }return s[64]==0&&nonzero;
}
#include "../../artifacts/rahal/lib/rawEvidence/persistence/storageSitesA403.node.h"
static unsigned checks,failures;
#define CHECK(test) do{checks++;if(!(test)){failures++;fprintf(stderr,"FAILED:%u:%s\n",__LINE__,#test);}}while(0)
int main(void){
 const R403StorageSite *main=&r403_sites[R39_MAIN],*shm=&r403_sites[R39_SHM];
 const char leaf[]="catalog.sqlite";
 CHECK(r403_site_request(R39_MAIN,main->token,leaf,sizeof(leaf),R403_SCOPE_SCRATCH,R403_CREATE,1)==main);
 CHECK(!r403_site_request(R39_MAIN,main->token,leaf,sizeof(leaf),R403_SCOPE_SCRATCH,R403_CREATE|R403_CLEAN,1));
 CHECK(!r403_site_request(R39_MAIN,main->token,leaf,sizeof(leaf),R403_SCOPE_SCRATCH,0,1));
 CHECK(!r403_site_request(R39_WAL,main->token,leaf,sizeof(leaf),R403_SCOPE_SCRATCH,R403_CREATE,1));
 CHECK(!r403_site_request(R39_MAIN,main->token,"../catalog.sqlite",sizeof("../catalog.sqlite"),R403_SCOPE_SCRATCH,R403_CREATE,1));
 CHECK(!r403_site_request(R39_MAIN,main->token,leaf,sizeof(leaf)-1,R403_SCOPE_SCRATCH,R403_CREATE,1));
 CHECK(!r403_site_request(R39_MAIN,main->token,leaf,sizeof(leaf),R403_SCOPE_BOOTSTRAP,R403_CREATE,1));
 CHECK(r408_dynamic_site(R39_SHM,shm->token,R403_SCOPE_SCRATCH,R403_CREATE)==shm);
 CHECK(!r408_dynamic_site(R39_SHM,shm->token,R403_SCOPE_SCRATCH,R403_CREATE|R403_COPY));
 CHECK(!r408_dynamic_site(R39_WORKER_FILES,r403_sites[R39_WORKER_FILES].token,R403_SCOPE_SCRATCH,R403_CREATE));
 CHECK(!r408_dynamic_site(R39_OTHER,r403_sites[R39_OTHER].token,R403_SCOPE_SCRATCH,R403_CREATE));
 char name[80];
 CHECK(r408_dynamic_leaf(name,sizeof(name),shm,1,1,0,64));
 CHECK(!r408_dynamic_leaf(name,sizeof(name),&r403_sites[R39_WORKER_FILES],1,1,0,64));
 CHECK(!r408_dynamic_leaf(name,sizeof(name),&r403_sites[R39_OTHER],1,1,0,64));
 CHECK(!r408_dynamic_leaf(name,sizeof(name),shm,0,1,0,64));
 CHECK(!r408_dynamic_leaf(name,sizeof(name),shm,1,1,64,64));
 printf("{\"kind\":\"PURE_SITE_PREDICATE_FIXTURE\",\"checks\":%u,\"failures\":%u,"
  "\"productionAdmission\":false,\"providerAuthority\":false}\n",checks,failures);
 return failures?1:0;
}

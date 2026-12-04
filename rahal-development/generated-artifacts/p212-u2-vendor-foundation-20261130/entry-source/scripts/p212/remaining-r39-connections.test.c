/* Pure canonical issuer transitions, fixture maxima NOT production policy. */
#include "../../artifacts/rahal/lib/rawEvidence/persistence/resourceAdmissionA39.node.h"
#include <assert.h>
#include <stdio.h>
static unsigned callbacks,refusals;
static uint64_t request441[R39_DOMAINS][R39_CATEGORIES],existing441;
static void reenter441(R39Ledger *l){
 uint64_t sequence=l->sequence,charged=l->charged[0];
 r39_init(l,&l->policy);
 assert(l->sequence==sequence&&l->charged[0]==charged);
 uint64_t id=0;
 assert(r39_reserve(l,999,1,request441,&id)==R39_BAD_STATE);refusals++;
 assert(!id);
 if(existing441){
  assert(r39_destroyed(l,existing441)==R39_BAD_STATE);refusals++;
  assert(r39_quarantine(l,existing441)==R39_BAD_STATE);refusals++;
  assert(r39_authorize_effect(l,existing441,1,1,0,1,0)==R39_BAD_STATE);refusals++;
 }
}
static int reserve441(R39Ledger *l,unsigned index,const R39Obligation *o){
 (void)index;(void)o;callbacks++;reenter441(l);return R39_OK;
}
static int terminal441(R39Ledger *l,const R39Obligation *o){
 (void)o;callbacks++;reenter441(l);return R39_OK;
}
static void quarantine441(R39Ledger *l,const R39Obligation *o){
 (void)o;callbacks++;reenter441(l);
}
int main(void){
 R39Policy p={0};R39Ledger l;
 for(unsigned d=0;d<R39_DOMAINS;d++){
  p.aggregate[d]=(R39Maximum){4096,64,R39_FINITE};
  for(unsigned c=0;c<R39_CATEGORIES;c++)p.category[d][c]=(R39Maximum){4096,64,R39_FINITE};
 }
 request441[0][0]=17;r39_init(&l,&p);
 const R39Lifecycle hooks={reserve441,quarantine441,terminal441};
 assert(r39_bind_lifecycle(&l,&hooks)==R39_OK);
 assert(r39_reserve(&l,1,1,request441,&existing441)==R39_OK);
 assert(l.charged[0]==17&&l.live[0]==1&&l.sequence==1);
 assert(r39_destroyed(&l,existing441)==R39_OK);
 assert(!l.charged[0]&&!l.live[0]);
 assert(r39_reserve(&l,1,1,request441,&existing441)==R39_OK);
 assert(r39_quarantine(&l,existing441)==R39_OK);
 assert(l.charged[0]==17&&l.live[0]==1&&l.sequence==2);
 assert(r39_destroyed(&l,existing441)==R39_BAD_STATE);
 assert(!r39_owner(NULL));
 assert(r39_reserve(&l,2,1,NULL,&existing441)==R39_BAD_STATE);
 assert(callbacks==4&&refusals==13);
 printf("{\"nativeCallbacks\":%u,\"recursiveMutationsRefused\":%u,\"productionPolicyIssued\":false}\n",callbacks,refusals);
 return 0;
}

/* Deterministic ADAPTER contract fixtures, never external authority.
 * Uses the actual production adapter, no sockets, SQLite, actors or provider.
 * The verifier below is private to this executable and is never installed
 * in Guardian. It does not model or assert an existing Replit wire contract. */
#define _GNU_SOURCE
#include "../../artifacts/rahal/lib/rawEvidence/persistence/providerReservationA40.node.h"
#include <assert.h>
static unsigned checks,submits,lookups,checkpoints;
static int persist=1,transport=1,signatureValid=1,reenter;
static R40Provider *active;
static R427ProviderRequest submitted;
static const char hashA[]="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
static const char hashB[]="bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
static const char hashC[]="cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc";
#define CHECK(x) do{checks++;if(!(x)){fprintf(stderr,"line %d: %s\n",__LINE__,#x);return 1;}}while(0)
static int checkpoint(const R427ProviderRequest *q,unsigned phase,const char *digest){
 (void)q;(void)phase;(void)digest;checkpoints++;
 if(reenter&&active)assert(!r427_request_send(active));
 return persist;
}
static int submit(const R427ProviderRequest *q){submits++;submitted=*q;return transport;}
static int lookup(const R427ProviderRequest *q){
 lookups++;assert(r427_request_same(q,&submitted));return transport;
}
static int verify(R40SignedBytes canonical,R40SignedBytes signature,const char *key,
 const R40ProviderBody *b,char out[65]){
 assert(canonical.length==1&&signature.length==1&&!strcmp(key,"PIN"));
 if(reenter&&active)assert(!r427_request_send(active));
 if(!signatureValid||signature.bytes[0]!=9||canonical.bytes[0]!=7)return 0;
 memcpy(out,b->kind==1?hashB:hashC,65);return 1;
}
static R40Provider configured(void){
 return (R40Provider){.provider="CONTRACT_FIXTURE",.workspace="FIXTURE_ONLY",.volume="VOL",
  .lease="LEASE",.pinnedKey="PIN",.verify=verify,.phase=R427_IDLE,
  .transport={checkpoint,submit,lookup}};
}
static R427ProviderRequest request(void){
 R427ProviderRequest q={.kind=R427_RESERVE,.epoch=1,.namespaceId=2,.generation=3,.object=4,
  .cow=1,.replication=1};
 for(unsigned i=0;i<10;i++)q.categories[i]=(R40ProviderQuantity){4096+i,20+i,1+i,2+i};
 memcpy(q.idempotency,hashA,65);return q;
}
static R40ProviderBody body(const R427ProviderRequest *q){
 R40ProviderBody b={.version=1,.kind=q->kind,.provider="CONTRACT_FIXTURE",.workspace="FIXTURE_ONLY",
  .volume="VOL",.reservation="REMOTE_FIXTURE",.lease="LEASE",.key="PIN",
  .issued=10,.expires=100,.cowSnapshot=q->cow,.replicationSnapshot=q->replication,
  .epoch=q->epoch,.namespaceId=q->namespaceId,.generation=q->generation,.object=q->object};
 memcpy(b.categories,q->categories,sizeof(b.categories));
 memcpy(b.requestHash,q->idempotency,65);memcpy(b.reservationHash,q->reservationHash,65);return b;
}
int main(void){
 const unsigned char raw=7,sig=9;R40SignedBytes canonical={&raw,1},signature={&sig,1};
 R40Provider p={0};R427ProviderRequest q=request();R40ProviderBody b=body(&q);
 CHECK(!r427_request_begin(&p,&q,0x3ff)&&!submits&&!checkpoints);
 p=configured();active=&p;
 CHECK(!r427_request_begin(&p,&q,0x1ff)&&!checkpoints);
 CHECK(r427_request_begin(&p,&q,0x3ff)&&checkpoints==1&&!submits);
 CHECK(!r40_provider_reserved(&p,20));
 reenter=1;transport=0;
 CHECK(!r427_request_send(&p)&&p.phase==R427_UNCERTAIN&&submits==1);
 CHECK(p.state==R40_PROVIDER_UNKNOWN&&!r424_provider_released(&p));
 CHECK(!r427_request_begin(&p,&q,0x3ff));
 R427ProviderRequest altered=q;altered.object++;
 CHECK(!r427_request_retry(&p,&altered)&&submits==1);
 CHECK(!r427_request_reconcile(&p,&altered)&&!lookups);
 transport=1;
 CHECK(r427_request_reconcile(&p,&q)&&lookups==1);
 CHECK(r427_request_retry(&p,&q)&&submits==2&&r427_request_same(&q,&submitted));
 signatureValid=0;
 CHECK(!r40_provider_reserve(&p,&b,q.categories,1,1,20,canonical,signature));
 signatureValid=1;
 for(unsigned i=0;i<10;i++){
  R40ProviderBody changed=b;changed.categories[i].inodes++;
  CHECK(!r40_provider_reserve(&p,&changed,q.categories,1,1,20,canonical,signature));
  changed=b;changed.categories[i].metadata--;
  CHECK(!r40_provider_reserve(&p,&changed,q.categories,1,1,20,canonical,signature));
 }
 R40ProviderBody changed=b;changed.object++;
 CHECK(!r40_provider_reserve(&p,&changed,q.categories,1,1,20,canonical,signature));
 changed=b;changed.requestHash[0]='d';
 CHECK(!r40_provider_reserve(&p,&changed,q.categories,1,1,20,canonical,signature));
 CHECK(r40_provider_reserve(&p,&b,q.categories,1,1,20,canonical,signature));
 CHECK(r40_provider_reserved(&p,20)&&!r40_provider_reserved(&p,100));
 CHECK(!r40_provider_reserve(&p,&b,q.categories,1,1,20,canonical,signature)); /* duplicate */
 p.reservation.categories[4].entries++;
 CHECK(!r40_provider_reserved(&p,20));
 p.reservation.categories[4].entries--;
 CHECK(r40_provider_reserved(&p,20));
 p.pinnedKey="SUBSTITUTED";
 CHECK(!r40_provider_reserved(&p,20));
 p.pinnedKey="PIN";
 CHECK(!r427_release_begin(&p,hashA,20)); /* distinct operation id */
 CHECK(r427_release_begin(&p,hashC,101)); /* expiry is not amnesty */
 CHECK(!r40_provider_reserved(&p,20)&&p.state==R40_PROVIDER_RESERVED);
 b=body(&p.request);b.issued=101;b.expires=200;
 CHECK(r427_request_send(&p)&&p.phase==R427_RELEASE_UNCERTAIN);
 altered=p.request;
 CHECK(r427_request_reconcile(&p,&altered));
 changed=b;changed.reservationHash[0]='f';
 CHECK(!r40_provider_release(&p,&changed,110,canonical,signature));
 changed=b;changed.categories[7].bytes++;
 CHECK(!r40_provider_release(&p,&changed,110,canonical,signature));
 CHECK(r40_provider_release(&p,&b,110,canonical,signature)&&r424_provider_released(&p));
 CHECK(!r40_provider_release(&p,&b,110,canonical,signature)); /* stale/duplicate */
 p.request.generation++;
 CHECK(!r424_provider_released(&p));
 /* Lost checkpoint AFTER authenticated grant does not publish capacity. */
 p=configured();active=&p;q=request();b=body(&q);
 CHECK(r427_request_begin(&p,&q,0x3ff));
 persist=0;
 CHECK(!r40_provider_reserve(&p,&b,q.categories,1,1,20,canonical,signature));
 CHECK(p.phase==R427_QUARANTINED&&p.state==R40_PROVIDER_UNKNOWN&&
  !r40_provider_reserved(&p,20)&&!strcmp(p.signedHash,hashB));
 /* Restart is disabled without an authenticated retained request checkpoint.
  * A zeroed process cannot guess a replacement operation or forget a grant. */
 p=(R40Provider){0};CHECK(!r427_request_send(&p)&&!r427_request_retry(&p,&q));
 CHECK(!r424_provider_released(&p));
 printf("{\"checks\":%u,\"failed\":0,\"scope\":\"LOCAL_PROVIDER_ADAPTER_CONTRACT_ONLY\","
  "\"providerCalls\":0,\"capacityReserved\":false}\n",checks);return 0;
}

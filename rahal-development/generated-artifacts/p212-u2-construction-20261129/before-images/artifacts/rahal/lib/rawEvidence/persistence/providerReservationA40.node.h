/* Native outer-provider request and receipt lifecycle. No network, signing key,
 * credential lookup or fixture verifier in production. The control plane must
 * supply an approved pinned verifier and exact expected workspace/volume/lease. */
#ifndef RAHAL_PROVIDER_RESERVATION40
#define RAHAL_PROVIDER_RESERVATION40
#include "resourceEnvelopeA40.node.h"
#include <stdint.h>
#include <stdio.h>
#include <string.h>
enum {R40_PROVIDER_UNKNOWN,R40_PROVIDER_RESERVED,R40_PROVIDER_RELEASED};
enum {R427_DISABLED,R427_IDLE,R427_PENDING,R427_UNCERTAIN,R427_CONFIRMED,
 R427_RELEASE_PENDING,R427_RELEASE_UNCERTAIN,R427_DONE,R427_QUARANTINED};
enum {R427_RESERVE=1,R427_RELEASE=2,R427_LOOKUP=3};
typedef struct {uint64_t bytes,metadata,inodes,entries;} R40ProviderQuantity;
typedef struct {
  uint32_t version,kind; /* kind 1 reserve, 2 release */
  char provider[96],workspace[96],volume[96],reservation[96],lease[96],key[96];
  char reservationHash[65];
  uint64_t issued,expires,cowSnapshot,replicationSnapshot;
  R40ProviderQuantity categories[10];
  /* Volatile adapter contract, not an alteration of A403/A402/A418. The
   * approved external decoder must authenticate these bindings in ORIGINAL
   * signed bytes. Their presence in this C value alone is not evidence. */
  char requestHash[65];
  uint64_t epoch,namespaceId,generation,object;
} R40ProviderBody;
typedef struct {const unsigned char *bytes;size_t length;} R40SignedBytes;
/* Verifier MUST authenticate the original canonical provider bytes AND bind
 * their parsed fields to body; signing a C structure's padding is forbidden. */
typedef int (*R40ProviderVerify)(R40SignedBytes canonical,R40SignedBytes signature,
  const char *pinnedKey,const R40ProviderBody *body,char signedHash[65]);
typedef struct {
 unsigned kind;
 uint64_t epoch,namespaceId,generation,object,cow,replication;
 R40ProviderQuantity categories[10];
 char idempotency[65],reservationHash[65];
} R427ProviderRequest;
/* No URL/credential/environment lookup. The future authenticated control
 * plane supplies these private native functions, including its own canonical
 * encoding. A request is durably checkpointed BEFORE submit, and the SAME
 * immutable request is used for lookup/retry after an uncertain response.
 * checkpoint must distinguish intent from verified outcome and fail closed
 * on ambiguous persistence. No new local persistent registry is introduced. */
typedef struct {
 int (*checkpoint)(const R427ProviderRequest *,unsigned,const char *);
 int (*submit)(const R427ProviderRequest *);
 int (*lookup)(const R427ProviderRequest *);
} R427ProviderTransport;
typedef struct {
 R40ProviderVerify verify;R427ProviderTransport transport;
 char provider[96],workspace[96],volume[96],lease[96],key[96];
} R427ProviderConfiguration;
typedef struct {
  R40ProviderVerify verify;const char *provider,*workspace,*volume,*lease,*pinnedKey;
  R40ProviderBody reservation;char signedHash[65];unsigned state;
  R427ProviderTransport transport;
  R427ProviderRequest request;
  R427ProviderRequest intent;
  R427ProviderConfiguration configuration;
  R40ProviderBody authenticated;
  char authenticatedHash[65];
  unsigned phase,attempts,busy;
} R40Provider;
/* Volatile provenance, published ONLY by the authenticated release boundary.
 * Merely assigning RELEASED (or installing a verifier) cannot mint this.
 * No provider bytes, keys or new persisted journal fields are introduced. */
typedef struct {
 const R40Provider *owner;R40ProviderVerify verifier;
 R40ProviderBody reservation,release;
 char reservationHash[65],releaseHash[65];
} R424ProviderRelease;
static R424ProviderRelease provider_release424;
static inline int r40_provider_string(const char *s,size_t n){
  const char *end=memchr(s,0,n);return end&&end!=s;
}
static inline int r40_provider_shape(const R40ProviderBody *b){
  return b&&b->version==1&&r40_provider_string(b->provider,sizeof(b->provider))&&
    r40_provider_string(b->workspace,sizeof(b->workspace))&&r40_provider_string(b->volume,sizeof(b->volume))&&
    r40_provider_string(b->reservation,sizeof(b->reservation))&&r40_provider_string(b->lease,sizeof(b->lease))&&
    r40_provider_string(b->key,sizeof(b->key));
}
static inline int r427_quantity_same(const R40ProviderQuantity *a,
 const R40ProviderQuantity *b){
 return a->bytes==b->bytes&&a->metadata==b->metadata&&
  a->inodes==b->inodes&&a->entries==b->entries;
}
static inline int r427_request_same(const R427ProviderRequest *a,
 const R427ProviderRequest *b){
 if(a->kind!=b->kind||a->epoch!=b->epoch||a->namespaceId!=b->namespaceId||
   a->generation!=b->generation||a->object!=b->object||a->cow!=b->cow||
   a->replication!=b->replication||memcmp(a->idempotency,b->idempotency,65)||
   memcmp(a->reservationHash,b->reservationHash,65))return 0;
 for(unsigned i=0;i<10;i++)if(!r427_quantity_same(&a->categories[i],&b->categories[i]))return 0;
 return 1;
}
static inline int r427_config_same(const R40Provider *p){
 const R427ProviderConfiguration *c=&p->configuration;
 return !p->busy&&p->verify==c->verify&&c->verify&&
  p->transport.checkpoint==c->transport.checkpoint&&
  p->transport.submit==c->transport.submit&&p->transport.lookup==c->transport.lookup&&
  p->provider&&p->workspace&&p->volume&&p->lease&&p->pinnedKey&&
  strnlen(p->provider,96)<96&&strnlen(p->workspace,96)<96&&strnlen(p->volume,96)<96&&
  strnlen(p->lease,96)<96&&strnlen(p->pinnedKey,96)<96&&
  !strcmp(p->provider,c->provider)&&!strcmp(p->workspace,c->workspace)&&
  !strcmp(p->volume,c->volume)&&!strcmp(p->lease,c->lease)&&!strcmp(p->pinnedKey,c->key)&&
  r427_request_same(&p->request,&p->intent);
}
static inline int r427_checkpoint(R40Provider *p,unsigned phase,const char *digest){
 if(!r427_config_same(p)||!p->transport.checkpoint)return 0;
 unsigned before=p->phase,state=p->state;
 p->busy=1;
 int rc=p->transport.checkpoint(&p->intent,phase,digest);
 p->busy=0;
 if(rc!=1||p->phase!=before||p->state!=state||!r427_config_same(p)){
  p->phase=R427_QUARANTINED;return 0;
 }
 return 1;
}
static inline int r427_verify(R40Provider *p,R40SignedBytes canonical,
 R40SignedBytes signature,const R40ProviderBody *b,char digest[65]){
 if(!r427_config_same(p)||!p->verify)return 0;
 unsigned before=p->phase,state=p->state;
 p->busy=1;int rc=p->verify(canonical,signature,p->pinnedKey,b,digest);p->busy=0;
 if(p->phase!=before||p->state!=state||!r427_config_same(p)){
  p->phase=R427_QUARANTINED;return 0;
 }
 return rc==1&&r40_hash(digest);
}
static inline int r427_body_request(const R40ProviderBody *b,
 const R427ProviderRequest *q){
 if(!b||!q||!r40_hash(q->idempotency)||!r40_hash(b->requestHash)||
   memcmp(b->requestHash,q->idempotency,65)||b->kind!=q->kind||
   b->epoch!=q->epoch||b->namespaceId!=q->namespaceId||
   b->generation!=q->generation||b->object!=q->object||
   b->cowSnapshot!=q->cow||b->replicationSnapshot!=q->replication)return 0;
 if(q->kind==R427_RELEASE&&memcmp(b->reservationHash,q->reservationHash,65))return 0;
 /* An externally overprovisioned quantity is not silently adopted as a
  * different object grant. Requests and returned grants bind exactly. */
 for(unsigned i=0;i<10;i++)if(!r427_quantity_same(&b->categories[i],&q->categories[i]))return 0;
 return 1;
}
static inline int r427_body_same(const R40ProviderBody *a,const R40ProviderBody *b){
 if(!r40_provider_shape(a)||!r40_provider_shape(b)||a->version!=b->version||
  a->kind!=b->kind||strcmp(a->provider,b->provider)||strcmp(a->workspace,b->workspace)||
  strcmp(a->volume,b->volume)||strcmp(a->reservation,b->reservation)||
  strcmp(a->lease,b->lease)||strcmp(a->key,b->key)||
  memcmp(a->reservationHash,b->reservationHash,65)||memcmp(a->requestHash,b->requestHash,65)||
  a->epoch!=b->epoch||a->namespaceId!=b->namespaceId||a->generation!=b->generation||
  a->object!=b->object||a->issued!=b->issued||a->expires!=b->expires||
  a->cowSnapshot!=b->cowSnapshot||a->replicationSnapshot!=b->replicationSnapshot)return 0;
 for(unsigned i=0;i<10;i++)if(!r427_quantity_same(&a->categories[i],&b->categories[i]))return 0;
 return 1;
}
static inline int r40_provider_reserved(const R40Provider *p,uint64_t now){
 return p&&now&&r427_config_same(p)&&p->state==R40_PROVIDER_RESERVED&&p->phase==R427_CONFIRMED&&
  p->verify&&p->transport.checkpoint&&p->transport.submit&&p->transport.lookup&&
  p->provider&&p->workspace&&p->volume&&p->lease&&p->pinnedKey&&
  p->reservation.issued<=now&&p->reservation.expires>now&&
  r40_hash(p->signedHash)&&!memcmp(p->signedHash,p->authenticatedHash,65)&&
  r427_body_same(&p->reservation,&p->authenticated)&&
  r427_body_request(&p->reservation,&p->request)&&
  !strcmp(p->provider,p->reservation.provider)&&!strcmp(p->workspace,p->reservation.workspace)&&
  !strcmp(p->volume,p->reservation.volume)&&!strcmp(p->lease,p->reservation.lease)&&
  !strcmp(p->pinnedKey,p->reservation.key);
}
/* Starts only with complete source-derived dimensions. `known` is the
 * caller's derivative evidence mask, NOT authority to invent dimensions:
 * production must still pass canonical R39/A22 and authenticated callbacks.
 * An explicit zero quantity is different from an UNKNOWN dimension. */
static inline int r427_request_begin(R40Provider *p,const R427ProviderRequest *q,
 unsigned known){
 if(!p||!q||p->phase!=R427_IDLE||p->state!=R40_PROVIDER_UNKNOWN||
  !p->verify||!p->provider||!p->workspace||!p->volume||!p->lease||!p->pinnedKey||
  !p->transport.checkpoint||!p->transport.submit||!p->transport.lookup||
  q->kind!=R427_RESERVE||known!=0x3ff||!q->epoch||!q->namespaceId||
  !q->generation||!q->object||!q->cow||!q->replication||!r40_hash(q->idempotency)||
  q->reservationHash[0]||p->busy||
  !p->provider[0]||!p->workspace[0]||!p->volume[0]||!p->lease[0]||!p->pinnedKey[0]||
  strnlen(p->provider,96)>=96||strnlen(p->workspace,96)>=96||strnlen(p->volume,96)>=96||
  strnlen(p->lease,96)>=96||strnlen(p->pinnedKey,96)>=96)return 0;
 p->configuration=(R427ProviderConfiguration){.verify=p->verify,.transport=p->transport};
 snprintf(p->configuration.provider,96,"%s",p->provider);
 snprintf(p->configuration.workspace,96,"%s",p->workspace);
 snprintf(p->configuration.volume,96,"%s",p->volume);
 snprintf(p->configuration.lease,96,"%s",p->lease);
 snprintf(p->configuration.key,96,"%s",p->pinnedKey);
 p->request=p->intent=*q;p->attempts=0;p->phase=R427_PENDING;
 if(!r427_checkpoint(p,p->phase,NULL)){
  p->phase=R427_QUARANTINED;return 0;
 }
 return 1;
}
/* Submission does not reserve capacity. All non-confirmed outcomes retain
 * UNKNOWN (or the existing reservation during release) until signed evidence
 * is verified. No automatic new key or fresh request follows a lost reply. */
static inline int r427_request_send(R40Provider *p){
 if(!p||!r427_config_same(p)||!p->transport.submit||!p->transport.checkpoint||p->attempts==UINT32_MAX||
  (p->phase!=R427_PENDING&&p->phase!=R427_RELEASE_PENDING))return 0;
 unsigned uncertain=p->phase==R427_PENDING?R427_UNCERTAIN:R427_RELEASE_UNCERTAIN;
 p->phase=uncertain;p->attempts++;
 if(!r427_checkpoint(p,uncertain,NULL)){
  p->phase=R427_QUARANTINED;return 0;
 }
 /* Even definitive HTTP/transport rejection is not signed absence. The
  * adapter must reconcile through lookup; return value is transport-only. */
 unsigned state=p->state;
 p->busy=1;int rc=p->transport.submit(&p->intent);p->busy=0;
 if(p->phase!=uncertain||p->state!=state||!r427_config_same(p)){
  p->phase=R427_QUARANTINED;return 0;
 }
 return rc==1;
}
static inline int r427_request_reconcile(R40Provider *p,
 const R427ProviderRequest *expected){
 if(!p||!expected||!r427_config_same(p)||!p->transport.lookup||
  (p->phase!=R427_UNCERTAIN&&p->phase!=R427_RELEASE_UNCERTAIN)||
  !r427_request_same(expected,&p->request))return 0;
 unsigned phase=p->phase,state=p->state;
 p->busy=1;int rc=p->transport.lookup(&p->intent);p->busy=0;
 if(p->phase!=phase||p->state!=state||!r427_config_same(p)){
  p->phase=R427_QUARANTINED;return 0;
 }
 return rc==1;
}
static inline int r427_request_retry(R40Provider *p,const R427ProviderRequest *expected){
 if(!p||!expected||!r427_config_same(p)||!p->transport.submit||!p->transport.checkpoint||
  (p->phase!=R427_UNCERTAIN&&p->phase!=R427_RELEASE_UNCERTAIN)||
  !r427_request_same(expected,&p->request))return 0;
 /* Exactly the same provider idempotency key, object, quantities and lease.
  * Retry never asserts absence or creates another local R39 hold. */
 p->phase=p->phase==R427_UNCERTAIN?R427_PENDING:R427_RELEASE_PENDING;
 return r427_request_send(p);
}
static inline int r40_provider_reserve(R40Provider *p,const R40ProviderBody *b,
  const R40ProviderQuantity required[10],uint64_t cow,uint64_t replication,uint64_t now,
  R40SignedBytes canonical,R40SignedBytes signature){
  if(!p||!required||!r427_config_same(p)||p->state!=R40_PROVIDER_UNKNOWN||
    (p->phase!=R427_PENDING&&p->phase!=R427_UNCERTAIN)||
    !p->transport.checkpoint||!r427_body_request(b,&p->request)||!p->verify||!p->provider||!p->workspace||!p->volume||
    !p->lease||!p->pinnedKey||!r40_provider_shape(b)||b->kind!=1||b->issued>now||b->expires<=now||
    b->issued>=b->expires||strcmp(b->provider,p->provider)||strcmp(b->workspace,p->workspace)||
    strcmp(b->volume,p->volume)||strcmp(b->lease,p->lease)||strcmp(b->key,p->pinnedKey)||
    b->cowSnapshot<cow||b->replicationSnapshot<replication)return 0;
  for(unsigned i=0;i<10;i++)if(b->categories[i].bytes<required[i].bytes||
    b->categories[i].metadata<required[i].metadata||b->categories[i].inodes<required[i].inodes||
    b->categories[i].entries<required[i].entries)return 0;
  char digest[65]={0};
  if(!canonical.bytes||!canonical.length||canonical.length>65536||!signature.bytes||!signature.length||
    signature.length>8192||!r427_verify(p,canonical,signature,b,digest))return 0;
  /* No capacity may escape before the verified result is durably recorded.
   * If checkpointing fails after a remote grant, retain its identity for
   * recovery, but do not expose RESERVED to creation/admission callers. */
  p->reservation=*b;p->authenticated=*b;
  memcpy(p->signedHash,digest,65);memcpy(p->authenticatedHash,digest,65);
  if(!r427_checkpoint(p,R427_CONFIRMED,digest)){
   p->phase=R427_QUARANTINED;return 0;
  }
  p->phase=R427_CONFIRMED;p->state=R40_PROVIDER_RESERVED;return 1;
}
static inline int r427_release_begin(R40Provider *p,const char requestHash[65],uint64_t now){
 /* Expiration blocks NEW effects, not reconciliation of an old authentic
  * grant. Otherwise a reservation could become permanently unreleasable. */
 if(!p||!now||!r40_provider_reserved(p,p->reservation.issued)||!r40_hash(requestHash)||
  !memcmp(requestHash,p->request.idempotency,65))return 0;
 R427ProviderRequest q=p->request;q.kind=R427_RELEASE;
 memcpy(q.reservationHash,p->signedHash,65);memcpy(q.idempotency,requestHash,65);
 p->request=p->intent=q;p->attempts=0;p->phase=R427_RELEASE_PENDING;
 if(!r427_checkpoint(p,p->phase,NULL)){
  p->phase=R427_QUARANTINED;return 0;
 }
 return 1;
}
static inline int r40_provider_release(R40Provider *p,const R40ProviderBody *b,uint64_t now,
  R40SignedBytes canonical,R40SignedBytes signature){
  if(!p||!r427_config_same(p)||p->state!=R40_PROVIDER_RESERVED||!p->verify||
    (p->phase!=R427_RELEASE_PENDING&&p->phase!=R427_RELEASE_UNCERTAIN)||
    !p->transport.checkpoint||!r427_body_request(b,&p->request)||
    !r40_provider_shape(b)||b->kind!=2||
    b->issued>now||b->issued<p->reservation.issued||b->expires<=now||
    strcmp(b->provider,p->reservation.provider)||strcmp(b->workspace,p->reservation.workspace)||
    strcmp(b->volume,p->reservation.volume)||strcmp(b->reservation,p->reservation.reservation)||
    strcmp(b->lease,p->reservation.lease)||strcmp(b->key,p->pinnedKey)||
    memcmp(b->reservationHash,p->signedHash,65)||
    b->cowSnapshot!=p->reservation.cowSnapshot||b->replicationSnapshot!=p->reservation.replicationSnapshot)return 0;
  for(unsigned i=0;i<10;i++)if(b->categories[i].bytes!=p->reservation.categories[i].bytes||
    b->categories[i].metadata!=p->reservation.categories[i].metadata||
    b->categories[i].inodes!=p->reservation.categories[i].inodes||
    b->categories[i].entries!=p->reservation.categories[i].entries)return 0;
  char digest[65]={0};
  if(!canonical.bytes||!canonical.length||canonical.length>65536||!signature.bytes||!signature.length||
    signature.length>8192||!r427_verify(p,canonical,signature,b,digest))return 0;
  if(!r427_checkpoint(p,R427_DONE,digest)){
    p->phase=R427_QUARANTINED;return 0;
  }
  provider_release424=(R424ProviderRelease){.owner=p,.verifier=p->verify,
    .reservation=p->reservation,.release=*b};
  memcpy(provider_release424.reservationHash,p->signedHash,65);
  memcpy(provider_release424.releaseHash,digest,65);
  p->phase=R427_DONE;p->state=R40_PROVIDER_RELEASED;return 1;
}
static inline int r424_provider_released(const R40Provider *p){
 const R424ProviderRelease *w=&provider_release424;
 return p&&r427_config_same(p)&&w->owner==p&&p->state==R40_PROVIDER_RELEASED&&p->phase==R427_DONE&&p->verify&&
  p->verify==w->verifier&&p->pinnedKey&&p->provider&&p->workspace&&p->volume&&p->lease&&
  r40_hash(w->releaseHash)&&r40_hash(w->reservationHash)&&
  r427_body_same(&w->reservation,&p->reservation)&&
  r427_body_request(&w->release,&p->request)&&
  !memcmp(w->reservationHash,p->signedHash,65)&&
  !strcmp(p->pinnedKey,w->release.key)&&!strcmp(p->provider,w->release.provider)&&
  !strcmp(p->workspace,w->release.workspace)&&!strcmp(p->volume,w->release.volume)&&
  !strcmp(p->lease,w->release.lease);
}
#endif

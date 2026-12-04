/* Native outer-provider request and receipt lifecycle. No network, signing key,
 * credential lookup or fixture verifier in production. The control plane must
 * supply an approved pinned verifier and exact expected workspace/volume/lease. */
#ifndef RAHAL_PROVIDER_RESERVATION40
#define RAHAL_PROVIDER_RESERVATION40
#include "resourceEnvelopeA40.node.h"
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <stdatomic.h>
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
/* External replies are bounded data, NOT authority. Original bytes still
 * pass the pinned provider verifier and the exact immutable request checks. */
typedef struct {
 R40ProviderBody body;
 size_t canonicalBytes,signatureBytes;
 unsigned char canonical[65536],signature[8192];
} R433ProviderReply;
typedef int (*R433ProviderReceive)(const R427ProviderRequest *,R433ProviderReply *);
typedef int (*R432ProviderRetain)(const R40ProviderBody *,R40SignedBytes,
 R40SignedBytes,const char *);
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
 R433ProviderReceive receive;
 R432ProviderRetain retain;
 unsigned recoveryOnly;
 char provider[96],workspace[96],volume[96],lease[96],key[96];
} R427ProviderConfiguration;
/* Bounded decoded view of the EXISTING control-plane journal. Not an on-disk
 * format, new registry, wire receipt, or serialization of C padding. load
 * must read the approved journal; authenticate must verify its exact original
 * intent/provenance, not merely a CRC or a caller's "known" boolean. The
 * original provider receipt bytes are independently verified again below.
 * No production loader/authority for this journal is installed by this file. */
typedef struct {
 R427ProviderRequest intent;
 unsigned phase,known;
 uint64_t sequence;
 char priorReservationHash[65],outcomeHash[65];
 R40ProviderBody reservation,release;
 size_t reservationBytes,reservationSignatureBytes,releaseBytes,releaseSignatureBytes;
 unsigned char reservationCanonical[65536],reservationSignature[8192];
 unsigned char releaseCanonical[65536],releaseSignature[8192];
} R429ProviderRecovery;
typedef struct {
 int (*load)(R429ProviderRecovery *);
 int (*authenticate)(const R429ProviderRecovery *,const R427ProviderConfiguration *);
} R429ProviderJournal;
typedef struct {
  R40ProviderVerify verify;const char *provider,*workspace,*volume,*lease,*pinnedKey;
  R40ProviderBody reservation;char signedHash[65];unsigned state;
  R427ProviderTransport transport;
  R427ProviderRequest request;
  R427ProviderRequest intent;
  R427ProviderConfiguration configuration;
  R40ProviderBody authenticated;
  char authenticatedHash[65];
  unsigned phase,attempts,busy,recoveryOnly,recoveryAttempted;
  uint64_t recoverySequence;
  R429ProviderJournal journal;
  R433ProviderReceive receive;
  R432ProviderRetain retain;
  unsigned recoveryReplaying;
} R40Provider;
static R429ProviderRecovery provider_recovery429;
static atomic_flag provider_recovery_busy429=ATOMIC_FLAG_INIT;
static R433ProviderReply provider_reply433;
static atomic_flag provider_reply_busy433=ATOMIC_FLAG_INIT;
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
  p->receive==c->receive&&p->retain==c->retain&&
  p->recoveryOnly==c->recoveryOnly&&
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
 /* Replay must never replace an old pending RELEASE with an intermediate
  * RESERVE checkpoint. Only its final, fully checked original intent writes.
  * Old signed-result replay cannot submit or admit new resource effects. */
 if(p->recoveryOnly&&p->recoveryReplaying)return 1;
 unsigned before=p->phase,state=p->state,replay=p->recoveryReplaying;
 p->busy=1;
 int rc=p->transport.checkpoint(&p->intent,phase,digest);
 p->busy=0;
 if(rc!=1||p->phase!=before||p->state!=state||p->recoveryReplaying!=replay||!r427_config_same(p)){
  p->phase=R427_QUARANTINED;return 0;
 }
 return 1;
}
static inline int r432_retain_verified(R40Provider *p,const R40ProviderBody *body,
 R40SignedBytes bytes,R40SignedBytes signature,const char *digest){
 if(!r427_config_same(p))return 0;
 if(p->recoveryOnly&&p->recoveryReplaying)return 1;
 if(!p->retain)return 1; /* existing external durable transport contract */
 unsigned phase=p->phase,state=p->state,replay=p->recoveryReplaying;
 p->busy=1;int rc=p->retain(body,bytes,signature,digest);p->busy=0;
 if(rc!=1||phase!=p->phase||state!=p->state||p->recoveryReplaying!=replay||!r427_config_same(p)){
  p->phase=R427_QUARANTINED;return 0;
 }
 return 1;
}
static inline int r427_verify(R40Provider *p,R40SignedBytes canonical,
 R40SignedBytes signature,const R40ProviderBody *b,char digest[65]){
 if(!r427_config_same(p)||!p->verify)return 0;
 unsigned before=p->phase,state=p->state,replay=p->recoveryReplaying;
 p->busy=1;int rc=p->verify(canonical,signature,p->pinnedKey,b,digest);p->busy=0;
 if(p->phase!=before||p->state!=state||p->recoveryReplaying!=replay||!r427_config_same(p)){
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
static inline int r429_authenticated_reservation(const R40Provider *p,uint64_t now){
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
static inline int r40_provider_reserved(const R40Provider *p,uint64_t now){
 /* A cold process may reconcile or release an old authenticated reservation;
  * it may NOT reuse its resources or resurrect the previous actor's admission. */
 return p&&!p->recoveryOnly&&r429_authenticated_reservation(p,now);
}
/* Starts only with complete source-derived dimensions. `known` is the
 * caller's derivative evidence mask, NOT authority to invent dimensions:
 * production must still pass canonical R39/A22 and authenticated callbacks.
 * An explicit zero quantity is different from an UNKNOWN dimension. */
static inline int r427_request_begin(R40Provider *p,const R427ProviderRequest *q,
 unsigned known){
 if(!p||!q||p->phase!=R427_IDLE||p->state!=R40_PROVIDER_UNKNOWN||p->recoveryOnly||p->recoveryReplaying||
  !p->verify||!p->provider||!p->workspace||!p->volume||!p->lease||!p->pinnedKey||
  !p->transport.checkpoint||!p->transport.submit||!p->transport.lookup||
  q->kind!=R427_RESERVE||known!=0x3ff||!q->epoch||!q->namespaceId||
  !q->generation||!q->object||!q->cow||!q->replication||!r40_hash(q->idempotency)||
  q->reservationHash[0]||p->busy||
  !p->provider[0]||!p->workspace[0]||!p->volume[0]||!p->lease[0]||!p->pinnedKey[0]||
  strnlen(p->provider,96)>=96||strnlen(p->workspace,96)>=96||strnlen(p->volume,96)>=96||
  strnlen(p->lease,96)>=96||strnlen(p->pinnedKey,96)>=96)return 0;
 p->configuration=(R427ProviderConfiguration){.verify=p->verify,.transport=p->transport,
  .receive=p->receive,.retain=p->retain,.recoveryOnly=p->recoveryOnly};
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
 unsigned state=p->state,replay=p->recoveryReplaying;
 p->busy=1;int rc=p->transport.submit(&p->intent);p->busy=0;
 if(p->phase!=uncertain||p->state!=state||p->recoveryReplaying!=replay||!r427_config_same(p)){
  p->phase=R427_QUARANTINED;return 0;
 }
 return rc==1;
}
static inline int r427_request_reconcile(R40Provider *p,
 const R427ProviderRequest *expected){
 if(!p||!expected||!r427_config_same(p)||!p->transport.lookup||
  (p->phase!=R427_UNCERTAIN&&p->phase!=R427_RELEASE_UNCERTAIN)||
  !r427_request_same(expected,&p->request))return 0;
 unsigned phase=p->phase,state=p->state,replay=p->recoveryReplaying;
 p->busy=1;int rc=p->transport.lookup(&p->intent);p->busy=0;
 if(p->phase!=phase||p->state!=state||p->recoveryReplaying!=replay||!r427_config_same(p)){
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
    !p->lease||!p->pinnedKey||!r40_provider_shape(b)||b->kind!=1||!now||b->issued>now||
    b->expires<=(p->recoveryOnly?b->issued:now)||
    b->issued>=b->expires||strcmp(b->provider,p->provider)||strcmp(b->workspace,p->workspace)||
    strcmp(b->volume,p->volume)||strcmp(b->lease,p->lease)||strcmp(b->key,p->pinnedKey)||
    b->cowSnapshot<cow||b->replicationSnapshot<replication)return 0;
  for(unsigned i=0;i<10;i++)if(b->categories[i].bytes<required[i].bytes||
    b->categories[i].metadata<required[i].metadata||b->categories[i].inodes<required[i].inodes||
    b->categories[i].entries<required[i].entries)return 0;
  char digest[65]={0};
  if(!canonical.bytes||!canonical.length||canonical.length>65536||!signature.bytes||!signature.length||
    signature.length>8192||!r427_verify(p,canonical,signature,b,digest)||
    !r432_retain_verified(p,b,canonical,signature,digest))return 0;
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
 if(!p||!now||!r429_authenticated_reservation(p,p->reservation.issued)||!r40_hash(requestHash)||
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
    !now||b->issued>now||b->issued<p->reservation.issued||
    b->expires<=(p->recoveryOnly?b->issued:now)||b->issued>=b->expires||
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
    signature.length>8192||!r427_verify(p,canonical,signature,b,digest)||
    !r432_retain_verified(p,b,canonical,signature,digest))return 0;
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
static inline int r429_request_shape(const R427ProviderRequest *q,unsigned known){
 if(!q||known!=0x3ff||!q->epoch||!q->namespaceId||!q->generation||
   !q->object||!q->cow||!q->replication||!r40_hash(q->idempotency))return 0;
 if(q->kind==R427_RELEASE)return r40_hash(q->reservationHash);
 if(q->kind!=R427_RESERVE)return 0;
 for(unsigned i=0;i<sizeof(q->reservationHash);i++)
  if(q->reservationHash[i])return 0;
 return 1;
}
/* One cold reconstruction attempt. No zeroing an uncertain process into IDLE,
 * no new reservation/idempotency key, no restored FD, no implicit resubmit.
 * A positive local journal authentication is distinct from provider signature
 * verification. Both are mandatory; all backend functions remain private. */
static inline int r429_provider_recover_locked(R40Provider *p,uint64_t now){
 if(!p||!now||p->busy||p->recoveryAttempted||
   (p->phase!=R427_DISABLED&&p->phase!=R427_IDLE)||p->state!=R40_PROVIDER_UNKNOWN||
   !p->verify||!p->provider||!p->workspace||!p->volume||!p->lease||!p->pinnedKey||
   !p->transport.checkpoint||!p->transport.submit||!p->transport.lookup||
   !p->journal.load||!p->journal.authenticate)return 0;
 R429ProviderRecovery *r=&provider_recovery429;
 p->recoveryAttempted=p->recoveryOnly=1;
 p->phase=R427_QUARANTINED;
 if(strnlen(p->provider,96)>=96||!p->provider[0]||
   strnlen(p->workspace,96)>=96||!p->workspace[0]||
   strnlen(p->volume,96)>=96||!p->volume[0]||
   strnlen(p->lease,96)>=96||!p->lease[0]||
   strnlen(p->pinnedKey,96)>=96||!p->pinnedKey[0])return 0;
 p->configuration=(R427ProviderConfiguration){.verify=p->verify,.transport=p->transport,
  .receive=p->receive,.retain=p->retain,.recoveryOnly=p->recoveryOnly};
 snprintf(p->configuration.provider,96,"%s",p->provider);
 snprintf(p->configuration.workspace,96,"%s",p->workspace);
 snprintf(p->configuration.volume,96,"%s",p->volume);
 snprintf(p->configuration.lease,96,"%s",p->lease);
 snprintf(p->configuration.key,96,"%s",p->pinnedKey);
 R429ProviderJournal journal=p->journal;
 memset(r,0,sizeof(*r));
 p->busy=1;int loaded=journal.load(r);p->busy=0;
 if(loaded!=1||p->phase!=R427_QUARANTINED||p->state!=R40_PROVIDER_UNKNOWN||
   p->journal.load!=journal.load||p->journal.authenticate!=journal.authenticate||
   !r->sequence||!r429_request_shape(&r->intent,r->known))return 0;
 p->intent=p->request=r->intent;
 if(!r427_config_same(p))return 0;
 p->busy=1;int trusted=journal.authenticate(r,&p->configuration);p->busy=0;
 if(trusted!=1||!r427_config_same(p)||p->phase!=R427_QUARANTINED||
   p->state!=R40_PROVIDER_UNKNOWN||p->journal.load!=journal.load||
   p->journal.authenticate!=journal.authenticate)return 0;
 if(r->phase!=R427_PENDING&&r->phase!=R427_UNCERTAIN&&
   r->phase!=R427_CONFIRMED&&r->phase!=R427_RELEASE_PENDING&&
   r->phase!=R427_RELEASE_UNCERTAIN&&r->phase!=R427_DONE&&
   r->phase!=R427_QUARANTINED)return 0;
 /* Validate every length before passing provider bytes to its verifier. */
 if(r->reservationBytes>sizeof(r->reservationCanonical)||
   r->reservationSignatureBytes>sizeof(r->reservationSignature)||
   r->releaseBytes>sizeof(r->releaseCanonical)||
   r->releaseSignatureBytes>sizeof(r->releaseSignature))return 0;
 if((r->intent.kind==R427_RELEASE&&r->phase!=R427_RELEASE_PENDING&&
     r->phase!=R427_RELEASE_UNCERTAIN&&r->phase!=R427_DONE&&r->phase!=R427_QUARANTINED)||
   (r->intent.kind==R427_RESERVE&&(r->phase==R427_RELEASE_PENDING||
     r->phase==R427_RELEASE_UNCERTAIN||r->phase==R427_DONE)))return 0;
 R427ProviderRequest pending=r->intent;
 p->recoveryReplaying=1;
 if(r->intent.kind==R427_RELEASE){
  if(!r->reservationBytes||!r->reservationSignatureBytes||
    !r40_hash(r->priorReservationHash)||
    memcmp(r->priorReservationHash,pending.reservationHash,65)||
    !r40_hash(r->reservation.requestHash)||
    !memcmp(r->reservation.requestHash,pending.idempotency,65))goto refused;
  p->request.kind=p->intent.kind=R427_RESERVE;
  memcpy(p->request.idempotency,r->reservation.requestHash,65);
  memcpy(p->intent.idempotency,r->reservation.requestHash,65);
  memset(p->request.reservationHash,0,65);memset(p->intent.reservationHash,0,65);
 }
 p->phase=R427_UNCERTAIN;
 if(r->reservationBytes||r->reservationSignatureBytes){
  char signedHash[65]={0};
  const char *expected=pending.kind==R427_RELEASE?r->priorReservationHash:r->outcomeHash;
  if(!r40_hash(expected)||!r->reservationBytes||!r->reservationSignatureBytes||
    !r427_verify(p,(R40SignedBytes){r->reservationCanonical,r->reservationBytes},
      (R40SignedBytes){r->reservationSignature,r->reservationSignatureBytes},
      &r->reservation,signedHash)||memcmp(expected,signedHash,65))goto refused;
  if(!r->reservationBytes||!r->reservationSignatureBytes||
    !r40_provider_reserve(p,&r->reservation,p->intent.categories,p->intent.cow,
      p->intent.replication,now,
      (R40SignedBytes){r->reservationCanonical,r->reservationBytes},
      (R40SignedBytes){r->reservationSignature,r->reservationSignatureBytes}))
   goto refused;
  if(!r40_hash(expected)||memcmp(expected,p->signedHash,65))goto refused;
 }else if(r->phase==R427_CONFIRMED||pending.kind==R427_RELEASE||
   r->outcomeHash[0]||r->priorReservationHash[0])goto refused;
 if(pending.kind==R427_RELEASE){
  if(!r427_release_begin(p,pending.idempotency,now)||
    !r427_request_same(&pending,&p->intent))goto refused;
  p->phase=R427_RELEASE_UNCERTAIN;
  if(r->phase==R427_DONE){
   char signedHash[65]={0};
   if(!r->releaseBytes||!r->releaseSignatureBytes||!r40_hash(r->outcomeHash)||
     !r427_verify(p,(R40SignedBytes){r->releaseCanonical,r->releaseBytes},
       (R40SignedBytes){r->releaseSignature,r->releaseSignatureBytes},
       &r->release,signedHash)||memcmp(signedHash,r->outcomeHash,65))goto refused;
   if(!r->releaseBytes||!r->releaseSignatureBytes||
     !r40_provider_release(p,&r->release,now,
      (R40SignedBytes){r->releaseCanonical,r->releaseBytes},
      (R40SignedBytes){r->releaseSignature,r->releaseSignatureBytes})||
     !r40_hash(r->outcomeHash)||
     memcmp(r->outcomeHash,provider_release424.releaseHash,65))goto refused;
  }else if(r->releaseBytes||r->releaseSignatureBytes)goto refused;
 }
 p->recoverySequence=r->sequence;
 p->recoveryReplaying=0;
 if(!r427_checkpoint(p,p->phase,
   p->phase==R427_DONE?provider_release424.releaseHash:
   p->state==R40_PROVIDER_RESERVED?p->signedHash:NULL))goto refused;
 return 1;
refused:
 p->recoveryReplaying=0;p->phase=R427_QUARANTINED;return 0;
}
static inline int r429_provider_recover(R40Provider *p,uint64_t now){
 /* One static bounded decoding arena across all objects. Cross-object
  * reentrancy cannot overwrite the record whose signature is being checked. */
 if(atomic_flag_test_and_set_explicit(&provider_recovery_busy429,memory_order_acquire))return 0;
 int ok=r429_provider_recover_locked(p,now);
 atomic_flag_clear_explicit(&provider_recovery_busy429,memory_order_release);
 return ok;
}
/* Lost/empty replies retain the SAME uncertain request. Adapter output is
 * checked only after its callback has returned; no reentrant state adoption. */
static inline int r433_provider_poll(R40Provider *p,uint64_t now){
 if(!p||!now||!p->receive||!r427_config_same(p)||p->recoveryReplaying||
  (p->phase!=R427_UNCERTAIN&&p->phase!=R427_RELEASE_UNCERTAIN))return 0;
 if(atomic_flag_test_and_set_explicit(&provider_reply_busy433,memory_order_acquire))return 0;
 R433ProviderReply *r=&provider_reply433;memset(r,0,sizeof(*r));
 unsigned phase=p->phase,state=p->state;
 p->busy=1;int got=p->receive(&p->intent,r);p->busy=0;
 int ok=0;
 if(phase!=p->phase||state!=p->state||p->recoveryReplaying||!r427_config_same(p)){
  p->phase=R427_QUARANTINED;goto done;
 }
 if(got!=1)goto done;
 if(!r->canonicalBytes||r->canonicalBytes>sizeof(r->canonical)||
   !r->signatureBytes||r->signatureBytes>sizeof(r->signature))goto done;
 R40SignedBytes bytes={r->canonical,r->canonicalBytes},sig={r->signature,r->signatureBytes};
 if(phase==R427_UNCERTAIN)
  ok=r40_provider_reserve(p,&r->body,p->intent.categories,p->intent.cow,
   p->intent.replication,now,bytes,sig);
 else ok=r40_provider_release(p,&r->body,now,bytes,sig);
done:
 atomic_flag_clear_explicit(&provider_reply_busy433,memory_order_release);return ok;
}
#endif

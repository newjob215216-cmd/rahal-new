/* Interface-only native outer-provider adapter. No network, signing key,
 * credential lookup or fixture verifier in production. The control plane must
 * supply an approved pinned verifier and exact expected workspace/volume/lease. */
#ifndef RAHAL_PROVIDER_RESERVATION40
#define RAHAL_PROVIDER_RESERVATION40
#include "resourceEnvelopeA40.node.h"
#include <stdint.h>
#include <string.h>
enum {R40_PROVIDER_UNKNOWN,R40_PROVIDER_RESERVED,R40_PROVIDER_RELEASED};
typedef struct {uint64_t bytes,metadata,inodes,entries;} R40ProviderQuantity;
typedef struct {
  uint32_t version,kind; /* kind 1 reserve, 2 release */
  char provider[96],workspace[96],volume[96],reservation[96],lease[96],key[96];
  char reservationHash[65];
  uint64_t issued,expires,cowSnapshot,replicationSnapshot;
  R40ProviderQuantity categories[10];
} R40ProviderBody;
typedef struct {const unsigned char *bytes;size_t length;} R40SignedBytes;
/* Verifier MUST authenticate the original canonical provider bytes AND bind
 * their parsed fields to body; signing a C structure's padding is forbidden. */
typedef int (*R40ProviderVerify)(R40SignedBytes canonical,R40SignedBytes signature,
  const char *pinnedKey,const R40ProviderBody *body,char signedHash[65]);
typedef struct {
  R40ProviderVerify verify;const char *provider,*workspace,*volume,*lease,*pinnedKey;
  R40ProviderBody reservation;char signedHash[65];unsigned state;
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
static inline int r40_provider_reserve(R40Provider *p,const R40ProviderBody *b,
  const R40ProviderQuantity required[10],uint64_t cow,uint64_t replication,uint64_t now,
  R40SignedBytes canonical,R40SignedBytes signature){
  if(!p||!required||p->state!=R40_PROVIDER_UNKNOWN||!p->verify||!p->provider||!p->workspace||!p->volume||
    !p->lease||!p->pinnedKey||!r40_provider_shape(b)||b->kind!=1||b->issued>now||b->expires<=now||
    b->issued>=b->expires||strcmp(b->provider,p->provider)||strcmp(b->workspace,p->workspace)||
    strcmp(b->volume,p->volume)||strcmp(b->lease,p->lease)||strcmp(b->key,p->pinnedKey)||
    b->cowSnapshot<cow||b->replicationSnapshot<replication)return 0;
  for(unsigned i=0;i<10;i++)if(b->categories[i].bytes<required[i].bytes||
    b->categories[i].metadata<required[i].metadata||b->categories[i].inodes<required[i].inodes||
    b->categories[i].entries<required[i].entries)return 0;
  char digest[65]={0};
  if(!canonical.bytes||!canonical.length||canonical.length>65536||!signature.bytes||!signature.length||
    signature.length>8192||!p->verify(canonical,signature,p->pinnedKey,b,digest)||!r40_hash(digest))return 0;
  p->reservation=*b;memcpy(p->signedHash,digest,65);p->state=R40_PROVIDER_RESERVED;return 1;
}
static inline int r40_provider_release(R40Provider *p,const R40ProviderBody *b,uint64_t now,
  R40SignedBytes canonical,R40SignedBytes signature){
  if(!p||p->state!=R40_PROVIDER_RESERVED||!p->verify||!r40_provider_shape(b)||b->kind!=2||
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
    signature.length>8192||!p->verify(canonical,signature,p->pinnedKey,b,digest)||!r40_hash(digest))return 0;
  provider_release424=(R424ProviderRelease){.owner=p,.verifier=p->verify,
    .reservation=p->reservation,.release=*b};
  memcpy(provider_release424.reservationHash,p->signedHash,65);
  memcpy(provider_release424.releaseHash,digest,65);
  p->state=R40_PROVIDER_RELEASED;return 1;
}
static inline int r424_provider_released(const R40Provider *p){
 const R424ProviderRelease *w=&provider_release424;
 return p&&w->owner==p&&p->state==R40_PROVIDER_RELEASED&&p->verify&&
  p->verify==w->verifier&&p->pinnedKey&&p->provider&&p->workspace&&p->volume&&p->lease&&
  r40_hash(w->releaseHash)&&r40_hash(w->reservationHash)&&
  !memcmp(&w->reservation,&p->reservation,sizeof(p->reservation))&&
  !memcmp(w->reservationHash,p->signedHash,65)&&
  !strcmp(p->pinnedKey,w->release.key)&&!strcmp(p->provider,w->release.provider)&&
  !strcmp(p->workspace,w->release.workspace)&&!strcmp(p->volume,w->release.volume)&&
  !strcmp(p->lease,w->release.lease);
}
#endif

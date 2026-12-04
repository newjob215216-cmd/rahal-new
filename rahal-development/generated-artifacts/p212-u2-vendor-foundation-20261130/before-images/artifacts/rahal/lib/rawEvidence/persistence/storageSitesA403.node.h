/* Guardian-owned canonical creation sites. A basename/token supplied by an
 * Owner is a request, not authority. Namespace scope and build-input identity
 * must also agree. Internal journal/registry/recovery sites are NOT RPC sites. */
#ifndef RAHAL_STORAGE_SITES403
#define RAHAL_STORAGE_SITES403
#include "sourceBindingA403.node.h"
enum {R403_SCOPE_SCRATCH=1,R403_SCOPE_BOOTSTRAP=2,R403_SCOPE_SOURCE=3};
enum {R403_CREATE=1,R403_COPY=2,R403_RECOVER=4,R403_CLEAN=8,R403_REPLACE=16};
typedef struct {
  unsigned category,scope,operations,ownerRequest;
  uint64_t token;const char *leaf,*source,*function;
} R403StorageSite;
static const R403StorageSite r403_sites[10]={
  {R39_MAIN,R403_SCOPE_SCRATCH,15,1,UINT64_C(0x4134300000000001),
    "catalog.sqlite","artifacts/rahal/lib/rawEvidence/persistence/inspectionLeaseA27.node.c","create_preflight40"},
  {R39_WAL,R403_SCOPE_SCRATCH,15,1,UINT64_C(0x4134300000000002),
    "catalog.sqlite-wal","artifacts/rahal/lib/rawEvidence/persistence/inspectionLeaseA27.node.c","create_preflight40"},
  {R39_SHM,R403_SCOPE_SCRATCH,15,0,UINT64_C(0x4134300000000003),
    NULL,"artifacts/rahal/lib/rawEvidence/persistence/guardianSharedA420.node.h","r420_shared_create"},
  {R39_SQLITE_TEMP,R403_SCOPE_SCRATCH,15,1,UINT64_C(0x4134300000000004),
    "catalog.sqlite-journal","artifacts/rahal/lib/rawEvidence/persistence/inspectionLeaseA27.node.c","create_preflight40"},
  {R39_WORKER_FILES,R403_SCOPE_SCRATCH,15,0,UINT64_C(0x4134300000000005),
    NULL,"artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptA29.node.ts","<module>"},
  {R39_SCRATCH,R403_SCOPE_BOOTSTRAP,13,0,UINT64_C(0x4134300000000006),
    NULL,"artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c","engine_scratch403"},
  {R39_REGISTRY,R403_SCOPE_BOOTSTRAP,31,0,UINT64_C(0x4134300000000007),
    ".a30-scratch-registry","artifacts/rahal/lib/rawEvidence/persistence/scratchRegistryA30.node.h","registry_save30"},
  {R39_CLEANUP_JOURNAL,R403_SCOPE_BOOTSTRAP,31,0,UINT64_C(0x4134300000000008),
    NULL,"artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h","r403_bootstrap_provision"},
  {R39_RECOVERY,R403_SCOPE_SOURCE,31,0,UINT64_C(0x4134300000000009),
    A27_MARKER,"artifacts/rahal/lib/rawEvidence/persistence/inspectionBrokerA27.node.h","a27_marker"},
  {R39_OTHER,R403_SCOPE_SCRATCH,15,0,UINT64_C(0x413430000000000a),
    NULL,"artifacts/rahal/lib/rawEvidence/persistence/runtimeReceiptA29.node.ts","<module>"},
};
static inline const char *r403_site_hash(const R403StorageSite *site){
#ifdef R403_SOURCE_CATALOG_BUILT
  for(unsigned i=0;i<sizeof(r403_all_sources)/sizeof(r403_all_sources[0]);i++)
    if(!strcmp(site->source,r403_all_sources[i].path))return r403_all_sources[i].sha;
#else
  (void)site;
#endif
  return NULL;
}
static inline const R403StorageSite *r403_site_request(unsigned category,uint64_t token,
  const char *path,size_t capacity,unsigned scope,unsigned operation,int owner){
  if(category>=10||!path||!memchr(path,0,capacity))return NULL;
  const R403StorageSite *s=&r403_sites[category];
  if(s->category!=category||s->token!=token||s->scope!=scope||
    (operation&~s->operations)||!operation||(operation&(operation-1))||
    (owner&&!s->ownerRequest)||!s->leaf||
    !r40_hash(r403_site_hash(s))||strcmp(path,s->leaf)||strchr(path,'/')||
    !strcmp(path,".")||!strcmp(path,".."))return NULL;
  return s;
}
/* Internal dynamic object sites are not Owner RPC sites. No caller-selected
 * path, slot or category upgrade: Guardian's finite native object array and
 * monotone generation determine the name before any journal/create effect. */
static inline const R403StorageSite *r408_dynamic_site(unsigned category,uint64_t token,
  unsigned scope,unsigned operation){
  if(category>=10)return NULL;
  const R403StorageSite *s=&r403_sites[category];
  const char *hash=r403_site_hash(s);
  if(s->category!=category||s->token!=token||s->scope!=scope||
    scope!=R403_SCOPE_SCRATCH||s->ownerRequest||s->leaf||!operation||
    (operation&(operation-1))||!s->function||!strcmp(s->function,"<module>")||
    (operation&~s->operations)||!hash||!r40_hash(hash))return NULL;
  return s;
}
static inline int r408_dynamic_leaf(char *out,size_t cap,const R403StorageSite *s,
  uint64_t epoch,uint64_t generation,unsigned slot,unsigned slots){
  if(!s||s->category>=10||s!=&r403_sites[s->category]||
    s->leaf||s->ownerRequest||s->scope!=R403_SCOPE_SCRATCH||
    r408_dynamic_site(s->category,s->token,s->scope,R403_CREATE)!=s||
    !epoch||!generation||!slots||slot>=slots||slots>64)return 0;
  int n=snprintf(out,cap,".a408-%u-%llu-%llu-%u",s->category,
    (unsigned long long)epoch,(unsigned long long)generation,slot);
  return n>0&&(size_t)n<cap;
}
#endif

/* Early native ancestor/lease broker; no SQLite, copier or observation parser.
 * The retained Owner still performs the actual copy and starts A24/A26 work.
 * Every release is conditional on independent native source/drain evidence. */
#define _GNU_SOURCE
#include "inspectionBrokerA27.node.h"
#include "productionInspectionProtocol.node.h"
#include <linux/kcmp.h>
#include "restrictedProfileA402.node.h"
#include "sealedImageA415.node.h"
#include "actorExecA416.node.h"
extern char **environ;
static A27Marker state;
static int source[3]={-1,-1,-1},root=-1,stage=-1,lock=-1,owner_socket=-1,observer=-1;
static int source_count=0,expected_source_count=0,scratch=-1,saw_work=0,owner_lost=0;
static unsigned source_mask=0;
static int baseline_fd=-1;
static const A27Marker *sealed_baseline=NULL;
static const char *run,*fault;
/* Baseline=1 with an all-zero optional record means observed ENOENT under
 * the exclusive lease, not unknown metadata or a fabricated empty file.
 * The MAIN record must always be present. Existing all-present markers and
 * their immutable binary layout retain their exact interpretation. */
static int source_absent30(unsigned index){
  struct stat st;
  return index>0&&index<3&&fstatat(root,a27_names[index],&st,AT_SYMLINK_NOFOLLOW)<0&&errno==ENOENT;
}
static int source_record30(unsigned index,A27Source *out,int digest){
  if(source[index]>=0)return digest?a27_source(source[index],root,index,out):a27_source_metadata(source[index],root,index,out);
  if(!source_absent30(index))return -1;
  memset(out,0,sizeof(*out));return 0;
}
static void r415_service_quarantine(void);
static void need(int ok,const char *what){if(!ok){
  dprintf(2,"A27_NATIVE_REFUSED:%s:%d\n",what,errno);
  r415_service_quarantine();
  if(root>=0&&lock>=0){a27_log("quarantine",state.owner,"uncertain-native-proof-marker-and-lease-retained");for(;;)pause();}
  if(r418_launch.pid>0&&r418_launch.state!=R418_LAUNCH_REAPED&&
    !r418_launch_abort()){
    /* Failed bootstrap is still the actual parent. Retain custody when the
     * exact pidfd abort/reap cannot be proved; do not orphan the actor. */
    for(;;)pause();
  }
  _exit(91);
}}
static void record_source(unsigned n,const char *event){
  const A27Source *s=&state.sources[n];
  if(!s->ino){
    dprintf(1,"{\"event\":\"%s\",\"broker\":%ld,\"owner\":%ld,\"index\":%u,\"present\":false,\"evidence\":\"ENOENT_UNDER_EXCLUSIVE_LEASE\"}\n",
      event,(long)getpid(),(long)state.owner,n);return;
  }
  dprintf(1,"{\"event\":\"%s\",\"broker\":%ld,\"owner\":%ld,\"index\":%u,\"guardianFd\":%d,\"device\":\"%x:%x\",\"inode\":%llu,\"bytes\":%llu,\"mountId\":%llu,\"mode\":%llu,\"links\":%llu,\"mtime\":%llu,\"mtimeNs\":%llu,\"ctime\":%llu,\"ctimeNs\":%llu,\"sha256\":\"%s\"}\n",
    event,(long)getpid(),(long)state.owner,n,source[n],major(s->dev),minor(s->dev),(unsigned long long)s->ino,(unsigned long long)s->size,
    (unsigned long long)s->mount,(unsigned long long)s->mode,(unsigned long long)s->nlink,
    (unsigned long long)s->mtime,(unsigned long long)s->mtimeNs,(unsigned long long)s->ctime,(unsigned long long)s->ctimeNs,s->sha);
}
static int intact(void){
  if(!a27_journal_absent(root))return 0;
  struct stat s,n;if(fstat(root,&s)||lstat(state.source,&n)||s.st_dev!=n.st_dev||s.st_ino!=n.st_ino||
    !S_ISDIR(s.st_mode)||(s.st_mode&0777)!=0700||s.st_uid!=geteuid())return 0;
  for(unsigned i=0;i<3;i++){A27Source got;
    const A27Source *expected=sealed_baseline?&sealed_baseline->sources[i]:&state.sources[i];
    if(source_record30(i,&got,1)||memcmp(&got,expected,sizeof(got)))return 0;
  }return 1;
}
static int pinned_metadata_intact(void){
  if(!a27_journal_absent(root)||!sealed_baseline)return 0;
  struct stat pinned,named;
  if(fstat(root,&pinned)||lstat(state.source,&named)||pinned.st_dev!=named.st_dev||pinned.st_ino!=named.st_ino||
    !S_ISDIR(pinned.st_mode)||(pinned.st_mode&0777)!=0700||pinned.st_uid!=geteuid())return 0;
  for(unsigned i=0;i<3;i++){
    A27Source current,expected=sealed_baseline->sources[i];
    if(source_record30(i,&current,0))return 0;
    memset(expected.sha,0,sizeof(expected.sha));
    if(memcmp(&current,&expected,sizeof(current)))return 0;
  }return 1;
}
static int work_empty(int kill_work){
  DIR *d=opendir(run);if(!d)return 0;struct dirent *e;int empty=1;
  while((e=readdir(d)))if(!strncmp(e->d_name,"rahal-a24-",10)){
    char path[4096],file[4096],b[256];saw_work=1;
    if(snprintf(path,sizeof(path),"%s/%s",run,e->d_name)>=(int)sizeof(path)){empty=0;continue;}
    if(kill_work)a27_put(path,"cgroup.kill","1");
    for(unsigned n=0;n<2;n++){
      if(snprintf(file,sizeof(file),"%s/%s/cgroup.procs",path,n?"worker":"supervisor")>=(int)sizeof(file)||a27_text(file,b,sizeof(b))||b[0])empty=0;
    }
  }closedir(d);return empty;
}
static int auxiliary_empty(int kill_aux){
  char path[4096],file[4096],b[256];
  if(snprintf(path,sizeof(path),"%s/guardian",run)>=(int)sizeof(path))return 0;
  if(kill_aux)a27_put(path,"cgroup.kill","1");
  if(snprintf(file,sizeof(file),"%s/cgroup.procs",path)>=(int)sizeof(file)||a27_text(file,b,sizeof(b)))return 0;
  return !b[0];
}
static int owner_children_empty(void){
  /* This kernel does not expose task/<tid>/children (ENOENT, including the
   * live leader). Enumerate coherent native stat PPids instead; fail closed
   * on unreadable extant processes or an over-budget process table. This
   * supplements actual empty Work/aux cgroups; death recovery also requires
   * waitpid(-1) == ECHILD after the subreaper drains adopted descendants. */
  DIR *d=opendir("/proc");if(!d)return 0;
  struct dirent *e;int empty=1;unsigned count=0;char file[320],b[4096];
  while((e=readdir(d)))if(e->d_name[0]>='0'&&e->d_name[0]<='9'){
    if(++count>4096){empty=0;break;}
    if(snprintf(file,sizeof(file),"/proc/%s/stat",e->d_name)>=(int)sizeof(file)){empty=0;break;}
    if(a27_text(file,b,sizeof(b))){if(errno==ENOENT||errno==ESRCH)continue;empty=0;break;}
    char *p=strrchr(b,')'),status;long parent;
    if(!p||sscanf(p+2,"%c %ld",&status,&parent)!=2){empty=0;break;}
    if(parent==state.owner){empty=0;break;}
  }closedir(d);
  dprintf(1,"{\"event\":\"native-parent-scan\",\"owner\":%ld,\"processes\":%u,\"empty\":%s,\"budget\":4096}\n",(long)state.owner,count,empty?"true":"false");
  return empty;
}
static void phase_event(const char *name);
static int engine_clear39(void);
static int engine_workspace39(uint64_t);
static int engine_retained_workspace39(uint64_t);
static int engine_journal_io39(int,void *,size_t,int);
static int engine_registry_write403(const void *,size_t);
#define RAHAL_A403_REGISTRY_PERSIST engine_registry_write403
#include "scratchRegistryA30.node.h"
#undef RAHAL_A403_REGISTRY_PERSIST
#include "scratchReservationA39.node.h"
#include "localStorageA40.node.h"
#define r39_io engine_journal_io39
#include "namespaceJournalA402.node.h"
#include "namespaceOperationA403.node.h"
#include "providerReservationA40.node.h"
#define R403_REGISTRY_BYTES sizeof(A30Registry)
#include "bootstrapJournalA403.node.h"
#undef r39_io
#include "localPoolA405.node.h"
#include "storageTransitionA405.node.h"
#define R403_NATIVE_WORKSPACE_BYTES \
 (sizeof(R403Bootstrap)+2*sizeof(R405LocalPool)+sizeof(r420_launches)+sizeof(R422MetadataPool)+sizeof(R40Local)+sizeof(R423Checkpoint))
#include "guardianSessionStateA417.node.h"
static R403Bootstrap bootstrap403;
/* Real journal/Scratch descriptors are retained here after their independently
 * authorized provisioning. This is a finite native physical-object inventory,
 * NOT future filesystem metadata capacity or an external provider receipt. */
static R405LocalPool local_pool405;
/* Separate backing directory/namespace from the bootstrap journal pool.
 * Borrowed descriptors remain Guardian-owned; no local/provider equivalence. */
static R405LocalPool scratch_pool413;
static R39Ledger engine39;
/* No provider control-plane authority has been supplied. Null verifier is an
 * explicit boundary, never a production fixture or locally generated key. */
static R40Provider provider40;
#include "providerJournalA432.node.h"
/* Optional compiled-in AUTHENTICATED control-plane integration. No dlsym,
 * environment, SQL/N-API setter or alternate reservation authority. A real
 * provider implementation links this native contract under the frozen loader
 * rules; absent symbol leaves provider authority unavailable, not simulated. */
extern int rahal_provider_contract433(R40Provider *,R432StoreContract *,unsigned *)
 __attribute__((weak,visibility("hidden")));
static R432StoreContract provider_control432;
static unsigned provider_configuration_attempted433;
static unsigned provider_request_known433;
/* Current recovery actor's admission, never the crashed ledger's identity.
 * Old charges/identities stay in the raw recovery image. No PID rewriting or
 * imported FD resurrection grants this process authority. */
static uint64_t recovery_epoch435;
static unsigned recovery_mode435;
#define R427_PROVIDER_WORKSPACE_BYTES (sizeof(provider40)+sizeof(provider_release424)+sizeof(provider_recovery429)+sizeof(provider_recovery_busy429)+sizeof(provider_reply433)+sizeof(provider_reply_busy433)+sizeof(provider_store432)+sizeof(provider_control432)+sizeof(provider_configuration_attempted433)+sizeof(provider_request_known433))
#include "localMetadataA422.node.h"
static const R403LocalAuthority metadata_authority403={
 .reserve=r422_metadata_reserve,.verify=r422_metadata_verify,
 .consume=r422_metadata_consume,.settle=r422_metadata_settle};
#include "sourcePolicyA40.node.h"
static uint64_t root_reservation39;
static unsigned owner_admitted423;
static R40Local local40;
static R40FilePlan file_plans40[10];
static R40Local source_controls423;
/* Native site inventory, not a basename-derived authority. Every category has
 * a stable source token; incomplete VFS/namespace/metadata proof refuses.
 * Actual MAIN/WAL maxima retain the existing pinned source-size cap. */
static void engine_file_plans40(void){
  for(unsigned i=0;i<10;i++)file_plans40[i]=(R40FilePlan){
    .category=i,.sourceToken=r403_sites[i].token,.sourceHash=r403_site_hash(&r403_sites[i]),
    .leaf=r403_sites[i].scope==R403_SCOPE_SCRATCH?r403_sites[i].leaf:NULL};
  file_plans40[R39_MAIN].maximumBytes=state.sources[0].size;
  file_plans40[R39_WAL].maximumBytes=state.sources[1].size;
  file_plans40[R39_SHM].maximumBytes=4194304;
  for(unsigned i=0;i<3;i++){
    file_plans40[i].leaf=a27_names[i];file_plans40[i].maximumObjects=1;
  }
  file_plans40[R39_REGISTRY].maximumBytes=sizeof(A30Registry);
  file_plans40[R39_CLEANUP_JOURNAL].maximumBytes=sizeof(R39Journal);
  file_plans40[R39_RECOVERY].maximumBytes=sizeof(A27Marker);
  /* Exact source multiplicity: marker + baseline + settlement refusal. This proves
   * neither their metadata/kernel costs nor provider capacity. */
  file_plans40[R39_RECOVERY].maximumObjects=3;
  for(unsigned i=0;i<10;i++)file_plans40[i].evidence=R40_SITE|
    (r40_hash(file_plans40[i].sourceHash)?R40_HASH:0);
}
static int engine_root_held39(void);
static int engine_native_create402(const A27Message *,R40LocalObject **);
static int engine_native_temp420(unsigned,R40LocalObject **);
#include "guardianServiceA415.node.h"
#include "markerLifecycleWave3.node.h"
#include "lifecycleControllerWave4.node.h"
#include "preleaseWave4.node.h"
#include "recoveryHandoffWave4.node.h"
#include "originalSourceCustodyA431.node.h"
#include "guardianHoldersA428.node.h"
#include "guardianTerminalBoundary.node.h"
static int engine_provider_install433(void){
  if(!root_reservation39||!engine_root_held39()||!r39_complete_policy(&engine39))return 0;
  if(!provider_configuration_attempted433){
    provider_configuration_attempted433=1;
    /* The private supplier must select existing cleanup custody in cold mode,
     * not provision a fresh store or derive a new reservation request. */
    provider40.recoveryOnly=recovery_mode435;
    if(!rahal_provider_contract433||
      rahal_provider_contract433(&provider40,&provider_control432,&provider_request_known433)!=1||
      provider40.recoveryOnly!=recovery_mode435||
      (recovery_mode435&&provider_control432.fresh)||
      !r432_provider_store_bind(&provider40,&provider_control432))return 0;
  }
  if(!provider_store432.bound||provider_store432.uncertain||provider_store432.closed)return 0;
  return provider_store432.loaded&&!provider_store432.busy;
}
static int engine_provider_ready427(void){
  if(recovery_mode435||!engine_provider_install433())return 0;
  /* The linked native contract derives this exact request from the complete
   * source model. Neither a provider grant nor a local file supplies missing
   * dimensions. request_begin persists PENDING before send can run. */
  if(!provider_store432.sequence&&provider40.phase==R427_IDLE&&
    !r427_request_begin(&provider40,&provider40.request,provider_request_known433)){
    /* A healthy authenticated EMPTY store can retire without inventing an
     * outer release receipt: no intent was submitted. Any ambiguous metadata
     * effect remains quarantined and fails this close predicate. */
    (void)r432_provider_store_close(&provider40);return 0;
  }
  /* Cold journal authority is separately authenticated. Recovery never
   * resurrects admission or automatically submits a replacement reservation. */
  if((provider40.phase==R427_DISABLED||provider40.phase==R427_IDLE)&&
    !provider40.recoveryAttempted&&provider40.journal.load&&provider_store432.sequence)
    (void)r429_provider_recover(&provider40,(uint64_t)time(NULL));
  if(r40_provider_reserved(&provider40,(uint64_t)time(NULL)))return 1;
  if(provider40.phase==R427_PENDING)(void)r427_request_send(&provider40);
  else if(provider40.phase==R427_UNCERTAIN)
    (void)r427_request_reconcile(&provider40,&provider40.intent);
  if(provider40.phase==R427_UNCERTAIN)
    (void)r433_provider_poll(&provider40,(uint64_t)time(NULL));
  if(r40_provider_reserved(&provider40,(uint64_t)time(NULL)))return 1;
  return 0; /* a submitted request is NOT a reservation */
}
static uint64_t engine_root_payload435(void){
 return sizeof(engine39)+sizeof(bootstrap403)+sizeof(local_pool405)+sizeof(scratch_pool413)+sizeof(local40)+
  sizeof(file_plans40)+sizeof(metadata_pool422)+sizeof(source_controls423)+sizeof(original_custody431)+sizeof(r423_accepted)+sizeof(owner_admitted423)+
  sizeof(lifecycle424)+sizeof(terminal_authority424)+sizeof(terminal_busy439)+sizeof(terminal_unknown439)+
  R427_PROVIDER_WORKSPACE_BYTES+sizeof(recovery424)+sizeof(r403_recovery_observer)+
  2*sizeof(A30Registry)+2*sizeof(A27Message)+R417_SESSION_WORKSPACE_BYTES+
  sizeof(recovery_epoch435)+sizeof(recovery_mode435)+sizeof(r39_lifecycle_callback);
}
static int engine_recovery_admit435(const R40Manifest *manifest,uint64_t epoch){
 if(!manifest||!epoch||engine39.magic||root_reservation39||recovery_mode435)return 0;
 R40Evaluation evaluated;
 uint64_t request[R39_DOMAINS][R39_CATEGORIES]={{0}};
 if(r40_evaluate(manifest,&evaluated)!=R39_OK||
  r40_phase_request(manifest,R40_RECOVER,request)!=R39_OK||
  request[R39_MEMORY][0]<engine_root_payload435())return 0;
 /* One canonical current-actor ledger. The fully source-bound recovery phase
  * includes old retention overlap, not merely the new actor's static payload.
  * Never initialize it by copying/normalizing a dead Guardian's ledger. */
 r39_init(&engine39,&evaluated.policy);
 if(r40_reserve_request(&engine39,manifest,R40_RECOVER,(uint64_t)getpid(),
   epoch,request,&root_reservation39)!=R39_OK)return 0;
 recovery_epoch435=epoch;recovery_mode435=1;return 1;
}
static int engine_provider_recover435(void){
 if(!recovery_mode435||!engine_provider_install433()||
   !provider_store432.sequence||provider40.recoveryAttempted)return 0;
 if(!r429_provider_recover(&provider40,(uint64_t)time(NULL)))return 0;
 if(!provider40.recoveryOnly)return 0;
 /* Lookup the SAME old operation, never request_begin/request_send. A lost
  * answer remains uncertain; a verified pending-release result is recoverable
  * without allowing a new production namespace or reservation. */
 if(provider40.phase==R427_UNCERTAIN||provider40.phase==R427_RELEASE_UNCERTAIN)
  (void)r427_request_reconcile(&provider40,&provider40.intent);
 if(provider40.phase==R427_UNCERTAIN||provider40.phase==R427_RELEASE_UNCERTAIN)
  (void)r433_provider_poll(&provider40,(uint64_t)time(NULL));
 return provider40.recoveryOnly&&!provider_store432.uncertain;
}
static int engine_recovery_overlap435(const R403NamespaceImage *image){
 if(!image||!recovery_mode435||!engine_root_held39())return 0;
 const R39Obligation *current=r39_find(&engine39,root_reservation39);
 const R39Ledger *old=&image->ledger;
 if(old->magic!=engine39.magic||old->version!=engine39.version)return 0;
 for(unsigned d=0;d<R39_DOMAINS;d++){
  uint64_t sum=0;
  for(unsigned c=0;c<R39_CATEGORIES;c++){
   uint64_t available=current->bytes[d][c];
   if(d==R39_MEMORY&&c==0){
    uint64_t currentPayload=engine_root_payload435();
    if(available<currentPayload)return 0;
    available-=currentPayload;
   }
   if(!r40_add(sum,old->byCategory[d][c],&sum)||
    old->byCategory[d][c]>available)return 0;
  }
  if(sum!=old->charged[d])return 0;
 }
 return 1; /* containment only, never an old actor/FD/lease authorization */
}
static int engine_admit39(void){
  if(root_reservation39){
    if(owner_admitted423||!engine_provider_ready427())return 0;
    /* A lost/asynchronous provider answer can leave the existing root hold
     * with no bootstrap effects. Continue that SAME admitted hold after an
     * authenticated answer; never reserve twice, reset, or pretend Source
     * controls already exist. Partial bootstrap phases require recovery. */
    if(bootstrap403.phase==R403_BOOT_EMPTY)goto provision403;
    if(!r423_control_ready())return 0;
    owner_admitted423=1;return 1; /* reuse the early hold ONCE, never reissue */
  }
  if(!engine_clear39())return 0;
  engine_file_plans40();
  /* One policy evaluator, one canonical R39 byte issuer. A partial source
   * inventory is executable refusal evidence, never a synthetic finite policy. */
  R40Manifest manifest40=production_manifest40();R40Evaluation envelope40;
  int policy40=r40_evaluate(&manifest40,&envelope40);
  dprintf(1,"{\"event\":\"a40-source-envelope\",\"version\":1,\"terms\":%u,\"result\":%d,\"firstUnprovedTerm\":%u,\"missingEvidence\":%u,\"inventoryComplete\":false,\"wholeEngineMaximum\":null}\n",
    manifest40.count,policy40,envelope40.badTerm,envelope40.missingEvidence);
  if(!engine39.magic)r39_init(&engine39,&envelope40.policy);
  /* Bootstrap storage is not the Scratch namespace. Do not initialize local40
   * with stage, and do not require an already-bound Scratch before creation. */
  dprintf(1,"{\"event\":\"a40-storage-layers\",\"version\":1,\"categories\":10,\"LOCAL_GUEST_RESERVATION\":\"UNKNOWN\",\"OUTER_PROVIDER_RESERVATION\":\"%s\",\"metadataReserved\":false,\"R5\":\"OPEN\"}\n",
    r40_provider_reserved(&provider40,(uint64_t)time(NULL))?"RESERVED":"UNKNOWN");
  if(policy40!=R39_OK)return 0;
  uint64_t request[R39_DOMAINS][R39_CATEGORIES]={{0}};
  /* Known native root-state payload only, each static instance once. This is
   * not a substitute for the whole source envelope or the missing Node,
   * library, kernel and allocator-site proofs; policy40 must independently
   * pass above. File bytes are issued by their creation operation. */
  request[R39_MEMORY][0]=engine_root_payload435();
  int result=r40_reserve_request(&engine39,&manifest40,R40_BOOTSTRAP,
    state.rootIno,state.ownerStart,request,&root_reservation39);
  dprintf(1,"{\"event\":\"a39-engine-reservation\",\"guardian\":%ld,\"owner\":%ld,\"ownerEpoch\":%llu,\"result\":%d,\"reservation\":%llu,\"memoryCharged\":%llu,\"storageCharged\":%llu,\"wholeEnginePolicy\":\"UNKNOWN\",\"capacityStatus\":\"NOT_RESERVED\",\"accountingComplete\":false}\n",
    (long)getpid(),(long)state.owner,(unsigned long long)state.ownerStart,result,
    (unsigned long long)root_reservation39,(unsigned long long)engine39.charged[R39_MEMORY],
    (unsigned long long)engine39.charged[R39_STORAGE]);
  if(result!=R39_OK)return 0;
provision403:
  /* The provider backend is disabled in the unconfigured production image.
   * Only already-checkpointed native authority can reach send/lookup here,
   * and only AFTER canonical whole-engine admission and the root hold. This
   * never creates a second reservation issuer or sends an unadmitted request.
   * An asynchronous/lost answer retains the same request for reconciliation. */
  if(!engine_provider_ready427())return 0;
  const char *source_hash=NULL;
#ifdef R402_BUILD_SOURCE_SHA
  source_hash=R402_BUILD_SOURCE_SHA;
#endif
  if(!r403_bootstrap_provision(&bootstrap403,&engine39,stage,state.owner,state.ownerStart,
    state.ownerStart,state.ownerStart,source_hash,&metadata_authority403,&provider40,state.rootDev,state.rootIno)){
    (void)r39_quarantine(&engine39,root_reservation39);return 0;
  }
  if(!r405_pool_init(&local_pool405,bootstrap403.storage.fd,bootstrap403.epoch,
    bootstrap403.namespaceId,bootstrap403.generation)||
    !r405_pool_adopt(&local_pool405,bootstrap403.slots[0].fd,R39_CLEANUP_JOURNAL,0,state.owner)||
    !r405_pool_adopt(&local_pool405,bootstrap403.slots[1].fd,R39_CLEANUP_JOURNAL,1,state.owner)){
    (void)r39_quarantine(&engine39,root_reservation39);return r403_quarantine(&bootstrap403);
  }
  return 1;
}
static int engine_registry_write403(const void *bytes,size_t length){
  if(length!=sizeof(A30Registry)||length>sizeof(bootstrap403.registry)||
    (bootstrap403.phase!=R403_BOOT_ROOT&&bootstrap403.phase!=R403_BOOT_REGISTERED&&
      bootstrap403.phase!=R403_BOOT_BOUND))return 0;
  const A30Registry *r=bytes;
  if(r->magic!=0x41333052||r->version!=2||r->owner!=state.owner||r->ownerStart!=bootstrap403.epoch||
    r->sourceDev!=state.rootDev||r->sourceIno!=state.rootIno||
    r->root.dev!=bootstrap403.payload.dev||r->root.ino!=bootstrap403.payload.ino||
    r->root.mount!=bootstrap403.payload.mount)return 0;
  if(!engine_workspace39(length)||
    !r422_metadata_effect(&metadata_pool422.slots[0])||
    !r422_metadata_effect(&metadata_pool422.slots[1]))return 0;
  memcpy(bootstrap403.registry,bytes,length);bootstrap403.registryBytes=(unsigned)length;
  return r403_record_for(&bootstrap403,local40.journalReady?&local40:NULL,
    bootstrap403.phase==R403_BOOT_BOUND?R403_BOOT_BOUND:R403_BOOT_REGISTERED,R39_REGISTRY);
}
/* Guardian creates and pins the actual Scratch. The Owner never mkdirs and
 * transfers a purported namespace identity back as creation authority. */
static int engine_scratch403(const A27Message *m){
  if(m->owner!=state.owner||m->rootIno!=state.ownerStart||scratch>=0||registry30.magic||
    bootstrap403.phase!=R403_BOOT_JOURNALS||!r403_metadata_valid(&bootstrap403)||
    !r403_provider_valid(&bootstrap403)||!r403_directory_same(&bootstrap403.storage))return 0;
  size_t parent_length=strnlen(state.stage,sizeof(state.stage)),leaf_length=strlen(bootstrap403.scratchLeaf);
  if(parent_length>=sizeof(state.stage)||parent_length+1+leaf_length>=sizeof(m->path))return 0;
  if(!r403_record_for(&bootstrap403,NULL,R403_BOOT_DIRECTORY_INTENT,R39_SCRATCH))return 0;
  uint64_t object=0,reservation=0;int fd=-1;
  if(bootstrap403.authority->consume(&bootstrap403.metadata,4,&object,&reservation,&fd)!=1||
    object!=(UINT64_C(0xa403100000000000)^bootstrap403.namespaceId))
    return r403_quarantine(&bootstrap403);
  bootstrap403.directoryReservation=reservation;
  if(fd<0||!r403_directory(fd,&bootstrap403.payload)||fsync(bootstrap403.storage.fd))
    return r403_quarantine(&bootstrap403);
  bootstrap403.phase=R403_BOOT_ROOT;
  if(!r405_pool_adopt(&local_pool405,fd,R39_SCRATCH,0,state.owner))
    return r403_quarantine(&bootstrap403);
  /* No Owner FD number has been observed: never label a Guardian FD as an
   * Owner descriptor or infer shared-OFD proof from matching inode numbers. */
  A27Message event={.owner=state.owner,.originalFd=UINT32_MAX,.index=UINT32_MAX};
  snprintf(event.path,sizeof(event.path),"%s",bootstrap403.scratchLeaf);
  int parent=fcntl(bootstrap403.storage.fd,F_DUPFD_CLOEXEC,3);
  int fds[]={parent,fd};
  if(parent<0||!register_root30(&event,fds,2))return r403_quarantine(&bootstrap403);
  if(r40_local_init(&local40,&engine39,scratch,file_plans40)!=R39_OK||
    !r403_namespace_bind(&local40,&bootstrap403))return r403_quarantine(&bootstrap403);
  if(!r405_pool_init(&scratch_pool413,local40.root,local40.namespaceEpoch,
    local40.namespaceId,local40.namespaceGeneration))return r403_quarantine(&bootstrap403);
  if(r422_bind(&local40)!=R39_OK)return r403_quarantine(&bootstrap403);
  return 1;
}
static int engine_root_held39(void){
  R39Obligation *o=r39_find(&engine39,root_reservation39);
  if(recovery_mode435)return o&&o->state==R39_HELD&&
   o->actorEpoch==recovery_epoch435&&o->object==(uint64_t)getpid();
  return o&&o->state==R39_HELD&&o->actorEpoch==state.ownerStart&&o->object==state.rootIno;
}
/* Consume the existing Guardian runtime envelope, never a new issuer or an
 * Owner-heap claim. The complete hold stays charged across overlapping work. */
static int engine_workspace39(uint64_t bytes){
 const R39Obligation *h=r39_find(&engine39,root_reservation39);
 return engine_root_held39()&&h&&r39_authorize_effect(&engine39,h->id,
  h->object,h->actorEpoch,R39_MAIN,bytes,0)==R39_OK;
}
static int engine_retained_workspace39(uint64_t bytes){
 const R39Obligation *h=r39_find(&engine39,root_reservation39);
 return h&&r39_authorize_retained(&engine39,h->id,h->object,h->actorEpoch,
  R39_MAIN,bytes,0)==R39_OK;
}
/* Calls compiled into the retained namespace/reference journal writers use
 * this boundary; the frozen source and serialized layouts stay byte-exact.
 * Reads preserve their existing validation/recovery path. Writes may update
 * only an already provisioned exact journal FD and its retained reservation.
 * Fixed-size recovery/quarantine writes are NOT fresh allocation permission. */
static int engine_journal_io39(int fd,void *bytes,size_t size,int writing){
 if(!writing)return r39_io(fd,bytes,size,writing);
 R422MetadataPool *p=&metadata_pool422;struct stat st;struct statx sx={0};
 const R39Obligation *rootHold=r39_find(&engine39,root_reservation39);
 if(p->guardian!=getpid()||!rootHold||
   r39_authorize_retained(&engine39,rootHold->id,rootHold->object,rootHold->actorEpoch,
    R39_MAIN,size,0)!=R39_OK)return 0;
 for(unsigned i=0;i<4;i++){
  const R422MetadataSlot *s=&p->slots[i];
  if(s->fd!=fd||fd<0)continue;
  uint64_t registry=i<2?R403_REGISTRY_BYTES:0;
  if(!s->dev||!s->ino||s->category!=R39_CLEANUP_JOURNAL||s->bytes!=size||s->rounded<registry||
   s->epoch!=p->receipt.epoch||s->namespaceId!=p->receipt.namespaceId||
   s->generation!=p->receipt.generation||fstat(fd,&st)||!S_ISREG(st.st_mode)||
   st.st_nlink!=1||(uint64_t)st.st_dev!=s->dev||(uint64_t)st.st_ino!=s->ino||
   st.st_size!=(off_t)s->bytes||
   syscall(SYS_statx,fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&sx)||
   !(sx.stx_mask&STATX_MNT_ID)||sx.stx_mnt_id!=s->mount||
   r39_authorize_retained(&engine39,s->reservation,s->object,s->epoch,
    R39_CLEANUP_JOURNAL,0,s->rounded-registry)!=R39_OK||
   (registry&&r39_authorize_retained(&engine39,s->reservation,s->object,s->epoch,
    R39_REGISTRY,0,registry)!=R39_OK))return 0;
  return r39_io(fd,bytes,size,1);
 }
 return 0;
}
/* Both actual named and temporary SQLite producers complete exactly this
 * physical/custody sequence before a pointer or FD is offered to a caller.
 * A failed checkpoint/adoption is local AND canonical quarantine, never a
 * still-HELD local object pointing at a quarantined ledger obligation. */
static int engine_created402(R40LocalObject *o){
  if(!o)return R39_BAD_STATE;
  if(o->state!=R39_HELD||o->fd<0||!local40.durable||
    !local40.durable(&local40,o,R402_MATERIALIZED)||
    fsync(o->fd)||!r40_local_identity(&local40,o)||
    !local40.durable(&local40,o,R402_SYNC_COMMITTED)||
    !r405_pool_adopt_object413(&scratch_pool413,&local40,o)){
    o->state=R39_QUARANTINED;
    (void)r39_quarantine(&engine39,o->reservation);
    if(local40.durable)(void)local40.durable(&local40,o,R402_QUARANTINED);
    return R39_BAD_STATE;
  }
  return R39_OK;
}
static int engine_native_create402(const A27Message *m,R40LocalObject **out){
  if(!m||!out)return R39_BAD_STATE;
  if(!engine_root_held39()||!r40_provider_reserved(&provider40,(uint64_t)time(NULL))||
    !local40.initialized||!local40.journalReady||local40.journalContext!=&bootstrap403||
    bootstrap403.phase!=R403_BOOT_BOUND||scratch<0||
    m->owner!=state.owner||m->rootIno!=state.ownerStart||m->index>=10||
    m->offset34!=file_plans40[m->index].sourceToken||
    (m->originalFd&(O_ACCMODE|O_CREAT|O_EXCL))!=(O_RDWR|O_CREAT|O_EXCL))
    return R39_CAPACITY_UNKNOWN;
  if(!r403_site_request(m->index,m->offset34,m->path,sizeof(m->path),R403_SCOPE_SCRATCH,
    R403_CREATE,1)||((unsigned)m->originalFd&~(unsigned)(O_RDWR|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC|O_LARGEFILE)))
    return R39_BAD_STATE;
  /* The namespace must be the exact registered Scratch, not merely stage. */
  if(local40.dev!=registry30.root.dev||local40.ino!=registry30.root.ino||
    local40.mount!=registry30.root.mount)return R39_BAD_STATE;
  if(local40.sequence==UINT64_MAX)return R39_EXHAUSTED;
  if(!engine_workspace39(sizeof(R40LocalObject)+sizeof(R403Operation)))
    return R39_CAPACITY_UNKNOWN;
  int rc=r422_plan(&local40,m->index,local40.sequence+1,
    file_plans40[m->index].maximumBytes,0);
  if(rc)return rc;
  R40LocalObject *created=NULL;
  rc=r40_local_create(&local40,m->index,m->offset34,state.ownerStart,&created);
  r422_cancel_unissued();
  if(rc)return rc;
  rc=engine_created402(created);if(rc)return rc;
  *out=created;
  return R39_OK;
}
/* NULL-name SQLite files are issued by Guardian, not named in Owner memory.
 * Uses the same R39 issuer, R40 object slots and A403 durable lifecycle.
 * Existing incomplete resource/metadata/provider plans are NOT upgraded. */
static int engine_native_temp420(unsigned kind,R40LocalObject **out){
 R420FilePolicy p;
 if(!out||!r420_file_policy(kind|SQLITE_OPEN_READWRITE|SQLITE_OPEN_CREATE|
   SQLITE_OPEN_DELETEONCLOSE,&p)||!p.ephemeral||!engine_root_held39()||
   !r40_provider_reserved(&provider40,(uint64_t)time(NULL))||!local40.initialized||
   !local40.journalReady||local40.journalContext!=&bootstrap403||
   bootstrap403.phase!=R403_BOOT_BOUND||scratch<0||
   local40.dev!=registry30.root.dev||local40.ino!=registry30.root.ino||
   local40.mount!=registry30.root.mount)return R39_CAPACITY_UNKNOWN;
 if(local40.sequence==UINT64_MAX)return R39_EXHAUSTED;
 if(!engine_workspace39(sizeof(R40LocalObject)+sizeof(R403Operation)))
  return R39_CAPACITY_UNKNOWN;
 int rc=r422_plan(&local40,R39_SQLITE_TEMP,local40.sequence+1,
  file_plans40[R39_SQLITE_TEMP].maximumBytes,0);
 if(rc)return rc;
 R40LocalObject *created=NULL;
 rc=r420_local_create_kind(&local40,R39_SQLITE_TEMP,
  file_plans40[R39_SQLITE_TEMP].sourceToken,state.ownerStart,&created,kind);
 r422_cancel_unissued();
 if(rc)return rc;
 rc=engine_created402(created);if(rc)return rc;
 *out=created;
 return R39_OK;
}
static R39Extent file_extents39[A30_OBJECTS];
static R40LocalObject *engine_operation402(const A27Message *m){
  R403Operation op;
  if(!engine_root_held39()||m->owner!=state.owner||!r403_operation_read(m,&op)||
    op.epoch!=state.ownerStart||!local40.initialized||!local40.journalReady||
    !local40.metadataReserved)return NULL;
  R40FilePlan *plan=&file_plans40[op.category];
  if(m->index!=op.category||!memchr(m->phase,0,sizeof(m->phase))||
    !r403_site_request(op.category,op.sourceToken,m->path,sizeof(m->path),
      R403_SCOPE_SCRATCH,R403_COPY,1)||!r403_metadata_valid(&bootstrap403)||
    !r403_provider_valid(&bootstrap403))return NULL;
  if(op.namespaceId!=local40.namespaceId||op.namespaceGeneration!=local40.namespaceGeneration||
    op.metadataBytes!=plan->metadataBytes||op.inodes!=plan->inodes||op.entries!=plan->directoryEntries||
    op.providerCow!=plan->providerCow||op.providerSnapshots!=plan->providerSnapshots||
    op.providerReplication!=plan->providerReplication||!plan->sourceHash||
    strcmp(op.sourceHash,plan->sourceHash))return NULL;
  for(unsigned i=0;i<R40_LOCAL_SLOTS;i++){
    R40LocalObject *o=&local40.objects[i];
    if(o->state==R39_HELD&&local40.phases[i]==R402_SYNC_COMMITTED&&
      o->sourceToken==op.sourceToken&&o->generation==op.generation&&o->reservation==op.reservation&&
      o->category==op.category&&o->epoch==op.epoch&&o->dev==op.dev&&o->ino==op.ino&&
      o->mount==op.mount&&o->maximum==op.maximum&&r40_local_identity(&local40,o))return o;
  }return NULL;
}
static int engine_copy_intent402(const A27Message *m){
  if(!m)return 0;
  R40LocalObject *o=engine_operation402(m);if(!o)return 0;
  if(!local40.durable||
    !r405_storage_transition(o,m->phase,m->offset34,m->bytes34,m->error34)||
    !local40.durable(&local40,o,R402_SYNC_COMMITTED)){
    o->state=R39_QUARANTINED;(void)r39_quarantine(&engine39,o->reservation);
    if(local40.durable)(void)local40.durable(&local40,o,R402_QUARANTINED);
    return 0;
  }
  return 1;
}
static int engine_file_reserve39(const A27Message *m){
  if(!engine_root_held39())return 0;
  for(unsigned k=0;k<registry30.count;k++){
    A30Object *o=&registry30.objects[k];
    if(o->openedFd!=m->originalFd)continue;
    if(file_extents39[k].reservation)return 0;
    /* Category comes from the native source-token transaction, never from
     * role30/basename. The range was reserved BEFORE native O_CREAT returned
     * its FD to the Owner. Reusing it must not issue a second byte charge. */
    R40LocalObject *native=NULL;
    for(unsigned i=0;i<R40_LOCAL_SLOTS;i++)if(local40.objects[i].state==R39_HELD&&
      local40.objects[i].dev==o->identity.dev&&local40.objects[i].ino==o->identity.ino&&
      local40.objects[i].mount==o->identity.mount&&local40.objects[i].epoch==state.ownerStart)
      {if(native)return 0;native=&local40.objects[i];}
    if(!native||native->category>=10||native->sourceToken!=file_plans40[native->category].sourceToken||
      m->bytes34>native->maximum||!r40_local_identity(&local40,native))return 0;
    file_extents39[k]=(R39Extent){.reservation=native->reservation,.dev=native->dev,.ino=native->ino,
      .mount=native->mount,.bytes=native->maximum,.rounded=native->rounded,.fd=native->fd,
      .mountValid=1,.rangeAllocated=1};
    if(!local40.durable||!local40.durable(&local40,native,R402_SYNC_COMMITTED)){
      native->state=R39_QUARANTINED;
      (void)r39_quarantine(&engine39,file_extents39[k].reservation);return 0;
    }
    int rc=R39_OK;
    dprintf(1,"{\"event\":\"a39-visible-filesystem-extent\",\"object\":%u,\"result\":%d,\"reservation\":%llu,\"bytes\":%llu,\"roundedBytes\":%llu,\"mount\":%llu,\"rangeAllocated\":%s,\"outerProviderReservation\":\"UNKNOWN\"}\n",
      k,rc,(unsigned long long)file_extents39[k].reservation,(unsigned long long)m->bytes34,
      (unsigned long long)file_extents39[k].rounded,(unsigned long long)file_extents39[k].mount,
      file_extents39[k].rangeAllocated?"true":"false");
    if(rc!=R39_OK)return 0;
    return 1;
  }return 0;
}
static int engine_clear39(void){
  struct stat refusal;
  if(root>=0&&(!fstatat(root,R424_REFUSAL,&refusal,AT_SYMLINK_NOFOLLOW)||errno!=ENOENT))return 0;
  if(bootstrap403.phase)return 0; /* includes imported quarantine with no live ledger */
  /* A retained/torn journal is never "no charge". Confirmed local unlink
   * cannot certify outer-provider release. Keep both journal and lease. */
  struct stat st;
  if(root>=0){
    if(!fstatat(root,".a39-reservations.pending",&st,AT_SYMLINK_NOFOLLOW)||errno!=ENOENT)return 0;
    if(!fstatat(root,".a39-reservations",&st,AT_SYMLINK_NOFOLLOW)){
      if(!engine39.magic)(void)r39_restore(root,&engine39);
      return 0;
    }else if(errno!=ENOENT)return 0;
  }
  for(unsigned i=0;i<R39_SLOTS;i++)
    if(engine39.obligations[i].state==R39_HELD||engine39.obligations[i].state==R39_QUARANTINED)return 0;
  return 1;
}
/* The same native cleanup path serves normal and lost-Owner lifecycles.
 * No callback is installed for the still-unproved all-FD/OFD/VMA/SQLite/
 * subprocess/recovery reference closure. NULL means UNKNOWN, not NONE. */
static R40ReferenceAuthority cleanup_authority402;
static int engine_cleanup402(void){
  if(!registry30.count)return 1;
  if(!local40.initialized||!local40.journalReady)
    return refuse30("A402_CLEANUP_NATIVE_NAMESPACE_AUTHORITY_UNKNOWN");
  for(unsigned i=0;i<R40_LOCAL_SLOTS;i++){
    R40LocalObject *o=&local40.objects[i];
    /* Exact SOURCE-control mirrors are not Scratch children. Their actual
     * parent/FD lifecycle remains with r423_control_retire; no charge freed. */
    if(r423_source_mirror(&local40,o))continue;
    if(o->state==R39_HELD&&r40_local_release(&local40,o,cleanup_authority402)!=R39_OK)
      return refuse30("A402_CLEANUP_REFERENCES_UNPROVED_CHARGE_RETAINED");
    if(o->state==R39_HELD&&local40.phases[i]==R402_LOCAL_RELEASED&&
      !r422_retired(&local40,o))return refuse30("WAVE2_METADATA_RETIREMENT_UNPROVEN");
    if(o->state==R39_QUARANTINED)return refuse30("A402_NAMESPACE_QUARANTINED");
  }
  /* Provider release is a distinct unavailable authority. Even locally
   * released objects keep R39 HELD, so legacy deletion cannot free the lease. */
  return 0;
}
static int clean_stage(void){
  if(registry30.magic&&(!engine_cleanup402()||!cleanup30(1)))return 0;
  /* Discovery proves absence only. It never registers or deletes objects. */
  int fd=openat(stage,".",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
  if(fd<0)return 0;
  DIR *dir=fdopendir(fd);if(!dir){close(fd);return 0;}
  struct dirent *entry;int good=1;unsigned count=0;
  while((entry=readdir(dir))){
    if(!strcmp(entry->d_name,".")||!strcmp(entry->d_name,".."))continue;
    struct stat st;
    if(++count>16||fstatat(stage,entry->d_name,&st,AT_SYMLINK_NOFOLLOW)||
      st.st_dev!=state.rootDev||st.st_ino!=state.rootIno){good=0;break;}
  }closedir(dir);return good;
}
static int source_proof(void){
  if(!intact())return 0;
  for(unsigned n=0;n<3;n++)record_source(n,"source-final");
  return 1;
}
static int release_proved(int recovering){
  /* Startup's engine_clear39() must reject active bootstrap/holds. Runtime
   * local retirement is a different transition and retains those holds. */
  if(registry_recovery_blocked35)return 0;
  if(lifecycle424.phase==R424_UNCERTAIN||lifecycle424.phase==R424_RETIRING||
    lifecycle424.phase==R424_MARKER_RETIRING)return 0;
  if(lifecycle424.phase==R424_MARKER_RETIRED)goto terminal;
  if(lifecycle424.phase==R424_LOCAL_RETIRED)goto terminal;
  /* A missing/previously consumed baseline is not evidence of retirement.
   * The Guardian owns the borrowed FD; its exact local checkpoint is checked
   * again by r423_control_retire before any close is attempted. */
  if(!sealed_baseline||baseline_fd<0||
    baseline_fd!=source_controls423.objects[R40_LOCAL_SLOTS-2].fd||
    source_controls423.phases[R40_LOCAL_SLOTS-2]!=R402_SYNC_COMMITTED)return 0;
  for(unsigned k=0;k<registry30.count;k++)if(object_fds30[k]>=0||object_close_uncertain37[k])return 0;
  int w=work_empty(0),a=auxiliary_empty(0),c=owner_children_empty(),s=intact();
  dprintf(1,"{\"event\":\"release-checks\",\"workEmpty\":%s,\"auxEmpty\":%s,\"ownerChildrenEmpty\":%s,\"sourceIntact\":%s}\n",
    w?"true":"false",a?"true":"false",c?"true":"false",s?"true":"false");
  if(!w||!a||!c||!s||!source_proof())return 0;
  if(recovering&&!clean_stage())return 0;
  if(!recovering&&saw_work&&(!registry30.magic||registry30.removed!=1))return 0;
  if(!r424_begin(&lifecycle424,&bootstrap403,&engine39))return 0;
  for(unsigned n=0;n<3;n++)if(source[n]>=0){
    int fd=source[n];source[n]=-1;
    int closed431=close(fd)==0;
    if(!r431_local_close(n,fd,closed431)||!closed431)goto uncertain;
  }
  if(sealed_baseline){
    const A27Marker *mapping=sealed_baseline;sealed_baseline=NULL;baseline_fd=-1;
    if(munmap((void*)mapping,sizeof(state))||
      !r423_control_retire(R40_LOCAL_SLOTS-2))goto uncertain;
  }
  if(!r424_local_done(&lifecycle424,&bootstrap403))goto uncertain;
  a27_log("local-source-retirement",state.owner,"holds-marker-and-exclusive-lease-retained");
terminal:
  if(lifecycle424.phase==R424_LOCAL_RETIRED){
    /* Own admission/intent BEFORE creation. Both Source names remain until
     * barrier data + directory + exact A403/reference checkpoint are durable.
     * No absent/malformed barrier or torn journal can authorize marker unlink. */
    if(!r424_refusal_create()||!r424_refusal_same()||
      !r403_slot_same(&bootstrap403,0)||!r403_slot_same(&bootstrap403,1)||
      !r418_slot_same(&bootstrap403,0)||!r418_slot_same(&bootstrap403,1)||
      !r424_marker_begin(&lifecycle424,&bootstrap403))goto uncertain;
    if(!r423_control_retire(R40_LOCAL_SLOTS-1)||!r424_refusal_same())goto uncertain;
    const R40LocalObject *baseline=&source_controls423.objects[R40_LOCAL_SLOTS-2];
    const R40LocalObject *marker=&source_controls423.objects[R40_LOCAL_SLOTS-1];
    if(!r424_marker_done(&lifecycle424,&bootstrap403,
      r422_dynamic_slot(&engine39,baseline->reservation),
      r422_dynamic_slot(&engine39,marker->reservation)))goto uncertain;
  }
  /* Local terminal eligibility precedes release REQUEST, and authenticated
   * release precedes canonical destruction. Neither direction is inferred
   * from the other. The actual all-holder authority is still required; no
   * fixture, local-close flag or caller-provided request key can enable this.
   * Derive a stable, operation-separated idempotency key from the ORIGINAL
   * authenticated reservation hash, not from current time or a retry count. */
   if(local40.initialized&&r40_local_retire_root(&local40)!=R39_OK)goto uncertain;
   if(!r424_provider_released(&provider40)){
    R428Holders holders=r428_local_holders(lifecycle424.epoch,lifecycle424.namespaceId,
      lifecycle424.generation);
    if(!r428_local_retired(&holders))return 0;
    if(!terminal_authority424||
      terminal_authority424(lifecycle424.epoch,lifecycle424.namespaceId,
        lifecycle424.generation)!=R40_REFS_NONE)return 0;
    if(provider40.phase==R427_CONFIRMED){
      A24Sha h;char key[65];
      static const unsigned char domain[]="RAHAL_PROVIDER_RELEASE_427";
      a24sha_init(&h);a24sha_update(&h,domain,sizeof(domain));
      a24sha_update(&h,(const unsigned char *)provider40.signedHash,65);
      a24sha_final(&h,key);
      if(!r427_release_begin(&provider40,key,(uint64_t)time(NULL)))return 0;
    }
    if(provider40.phase==R427_RELEASE_PENDING)(void)r427_request_send(&provider40);
    else if(provider40.phase==R427_RELEASE_UNCERTAIN)
      (void)r427_request_reconcile(&provider40,&provider40.intent);
    if(provider40.phase==R427_RELEASE_UNCERTAIN)
      (void)r433_provider_poll(&provider40,(uint64_t)time(NULL));
    return 0;
  }
  /* No normal or recovery path can turn a close/unmap/journal ACK into
   * terminal proof or provider release. Both callbacks remain unavailable.
   * Each eligible dynamic object now has a real canonical destructor caller.
   * Bootstrap/journal/refusal/root holds remain until their OWN terminal path;
   * this loop cannot forgive them or unlock with them outstanding. */
  /* The durable outer-intent store stays live through RELEASE confirmation.
   * Retire its actual descriptors while the canonical root is STILL held,
   * never after destruction of the memory/metadata admission underneath it. */
  if(!r432_provider_store_close(&provider40))goto uncertain;
  if(!r424_refusal_same()||
    !r424_predestroy_allowed(&lifecycle424,&bootstrap403,&engine39,&provider40))return 0;
  for(unsigned i=0;i<R39_SLOTS;i++){
    const R39Obligation *o=&engine39.obligations[i];
    R422MetadataSlot *s=r422_dynamic_slot(&engine39,o->id);
    if(o->state==R39_HELD&&s&&s->reservation==o->id&&
      s->state==R422_META_LOCAL_RETIRED&&
      r424_destroy_one(&lifecycle424,&bootstrap403,o->id)!=R39_OK)goto uncertain;
  }
  if(!r424_final_allowed(&lifecycle424,&bootstrap403,&engine39,&provider40))return 0;
  if(scratch>=0){struct stat st;if(fstat(scratch,&st)||st.st_nlink!=0)return 0;
    int fd=scratch;scratch=-1;if(close(fd))goto uncertain;}
  /* Owner still holds its original reference on normal release. In recovery
   * all source/process/Scratch checks precede last-reference close. */
  if(registry30.magic&&(!registry30.removed||unlinkat(root,A30_REGISTRY,0)||fsync(root)))return 0;
  {int fd=lock;lock=-1;if(close(fd))goto uncertain;}
  a27_log("independent-release",state.owner,recovering?"explicit-native-recovery":"normal-independent-proof");
  return 1;
uncertain:
  r424_uncertain(&lifecycle424);
  return r403_quarantine(&bootstrap403);
}
static void phase_event(const char *name){
  a27_log("phase",state.owner,name);
  if(!strcmp(fault,name)){
    /* Test gate: observer kills the ACTUAL Owner or Guardian while Owner is
     * blocked at this real retained-path operation. No simulated statuses. */
    struct pollfd p[2]={{owner_socket,POLLIN|POLLHUP,0},{observer,POLLIN,0}};
    while(poll(p,2,30000)>0){
      if(p[0].revents&POLLHUP){owner_lost=1;return;}
      if(p[1].revents&POLLIN){char c;if(read(observer,&c,1)!=1)return;if(c=='C')return;}
    }
  }
}
static int self_fd402=-1;
static void controls(const char *group,int before_exec){
  if(self_fd402<0)self_fd402=open("/proc/self/exe",O_RDONLY|O_CLOEXEC);
  char b[4096],path[4096];struct stat self;
  need(self_fd402>=0&&!fstat(self_fd402,&self)&&fcntl(self_fd402,F_GET_SEALS)==15,"sealed-canonical-self");
  char digest[65];need(!a27_digest(self_fd402,digest),"self-digest");
  int exe=open("/proc/self/exe",O_RDONLY|O_CLOEXEC);struct stat executed;
  need(exe>=0&&!fstat(exe,&executed)&&self.st_dev==executed.st_dev&&self.st_ino==executed.st_ino,"executed-self-correspondence");close(exe);
  snprintf(path,sizeof(path),"%s/cgroup.procs",group);need(!a27_text(path,b,sizeof(b))&&strtol(b,NULL,10)==getpid(),"membership");
  for(unsigned i=0;i<4;i++){
    const char *names[]={"memory.max","memory.swap.max","pids.max","memory.oom.group"};
    snprintf(path,sizeof(path),"%s/%s",group,names[i]);need(!a27_text(path,b,sizeof(b)),"control-read");
    need(strncmp(b,"max",3)!=0,"finite-control");
    dprintf(1,"{\"event\":\"guardian-control\",\"phase\":\"%s\",\"name\":\"%s\",\"value\":%llu,\"pid\":%ld,\"selfSHA256\":\"%s\"}\n",
      before_exec?"before-broker-exec":"broker-entry",names[i],strtoull(b,NULL,10),(long)getpid(),digest);
  }
  struct rlimit as,stack_limit,fd_limit;
  need(!getrlimit(RLIMIT_AS,&as)&&as.rlim_max!=RLIM_INFINITY&&!getrlimit(RLIMIT_STACK,&stack_limit)&&!getrlimit(RLIMIT_NOFILE,&fd_limit),"cold-limit-readback");
  dprintf(1,"{\"event\":\"guardian-exec-limits\",\"beforeExec\":%s,\"asSoft\":%llu,\"asHard\":%llu,\"stackSoft\":%llu,\"stackHard\":%llu,\"fdSoft\":%llu,\"fdHard\":%llu}\n",
    before_exec?"true":"false",(unsigned long long)as.rlim_cur,(unsigned long long)as.rlim_max,(unsigned long long)stack_limit.rlim_cur,
    (unsigned long long)stack_limit.rlim_max,(unsigned long long)fd_limit.rlim_cur,(unsigned long long)fd_limit.rlim_max);
}
static void clamp(void){
  char b[128];need(!a27_text("/proc/self/statm",b,sizeof(b)),"VAS");
  uint64_t baseline=strtoull(b,NULL,10)*4096ULL;
  uint64_t margin=8388608ULL+4*65536ULL+3*65536ULL+96*4096ULL+2097152ULL+8388608ULL+1048576ULL;
  struct rlimit as={baseline+margin,baseline+margin},stack_limit={8388608,8388608},fd_limit={96,96},got;
  need(!setrlimit(RLIMIT_AS,&as)&&!getrlimit(RLIMIT_AS,&got)&&got.rlim_cur==as.rlim_cur&&got.rlim_max==as.rlim_max,"AS");
  need(!setrlimit(RLIMIT_STACK,&stack_limit)&&!getrlimit(RLIMIT_STACK,&got)&&got.rlim_cur==8388608&&got.rlim_max==8388608,"stack");
  need(!setrlimit(RLIMIT_NOFILE,&fd_limit)&&!getrlimit(RLIMIT_NOFILE,&got)&&got.rlim_cur==96&&got.rlim_max==96,"fds");
  dprintf(1,"{\"event\":\"guardian-limits\",\"pid\":%ld,\"baselineAS\":%llu,\"margin\":%llu,\"softAS\":%llu,\"hardAS\":%llu,\"stackSoft\":8388608,\"stackHard\":8388608,\"fdSoft\":96,\"fdHard\":96}\n",
    (long)getpid(),(unsigned long long)baseline,(unsigned long long)margin,(unsigned long long)as.rlim_cur,(unsigned long long)as.rlim_max);
  if(run&&observer>=0){
    char path[4096],sample[128],value[128];
    need(snprintf(path,sizeof(path),"%s/broker/memory.current",run)<(int)sizeof(path)&&!a27_text(path,sample,sizeof(sample)),"guardian-bootstrap-charge");
    uint64_t charge=strtoull(sample,NULL,10),ceiling=(charge+margin+65536+2097152+4095)&~4095ULL;
    need(ceiling<=67108864,"guardian-bootstrap-ceiling");
    snprintf(path,sizeof(path),"%s/broker",run);snprintf(value,sizeof(value),"%llu",(unsigned long long)ceiling);
    need(!a27_put(path,"memory.max",value),"derived-guardian-cap");
    dprintf(1,"{\"event\":\"guardian-memcg-bound\",\"baselineCharge\":%llu,\"workingMargin\":%llu,\"imageAllowance\":65536,\"kernelAllowance\":2097152,\"ceiling\":%llu}\n",
      (unsigned long long)charge,(unsigned long long)margin,(unsigned long long)ceiling);
  }
}
static void quarantine_recovery(void){
  r415_service_quarantine();
  if(registry30.magic&&registry_writable35){
    registry30.lifecycle34=A34_QUARANTINED;
    if(!registry_save30())dprintf(2,"{\"event\":\"A34-quarantine-journal-uncertain\",\"leaseReleased\":false}\n");
  }
  if(bootstrap403.phase>=R403_BOOT_JOURNALS){
    R403NamespaceImage *inventory=NULL;
    int decoded=r403_recover_readonly(&bootstrap403,&inventory);
    /* Raw accepted evidence was consumed by r424_recovery_handoff before
     * decoding normalized inventory. Never rehash the normalized object. */
    dprintf(2,"{\"event\":\"a403-recovery-inventory\",\"decoded\":%s,\"quarantineOnly\":true,\"liveIssuerRestored\":false,\"providerRelease\":false}\n",
      decoded?"true":"false");
    for(unsigned i=0;i<R39_SLOTS;i++)if(engine39.obligations[i].state==R39_HELD)
      (void)r39_quarantine(&engine39,engine39.obligations[i].id);
    registry_recovery_blocked35=1;
  }
  a27_log("owner-loss",state.owner,"marker-retained-lease-held");
  int owner_status=0;need(waitpid(state.owner,&owner_status,0)==state.owner,"reap-owner");
  dprintf(1,"{\"event\":\"owner-reaped\",\"pid\":%ld,\"waitStatus\":%d}\n",(long)state.owner,owner_status);
  int no_children=0;
  for(unsigned tries=0;tries<500;tries++){
    int empty=work_empty(1)&auxiliary_empty(1),status;pid_t child;
    while((child=waitpid(-1,&status,WNOHANG))>0)dprintf(1,"{\"event\":\"descendant-reaped\",\"pid\":%ld,\"waitStatus\":%d}\n",(long)child,status);
    no_children=child<0&&errno==ECHILD;if(empty&&no_children)break;usleep(10000);
  }
  int verified=no_children&&work_empty(0)&&auxiliary_empty(0)&&intact();
  dprintf(1,"{\"event\":\"quarantine\",\"broker\":%ld,\"owner\":%ld,\"sourceVerified\":%s,\"noChildren\":%s,\"leaseHeld\":true,\"markerDurable\":true}\n",
    (long)getpid(),(long)state.owner,verified?"true":"false",no_children?"true":"false");
  char command=0;unsigned stale=0;
  for(;;){
    ssize_t got=read(observer,&command,1);
    if(got<0&&errno==EINTR)continue;
    need(got==1,"explicit-recovery-required");
    if(command=='R')break;
    /* A queued test-gate continuation is not a recovery command. It cannot
     * authorize release; boundedly discard it while retaining quarantine. */
    need(command=='C'&&++stale<=8,"unexpected-recovery-command");
    a27_log("stale-test-continuation",state.owner,"quarantine-retained");
  }
  need(verified&&release_proved(1),"recovery-proof");
}
int main(int argc,char **argv){
  /* All production modes, including explicit recovery, pass the source
   * envelope before opening source/lock files, allocating journals, changing
   * cgroups or forking. Qualification calls individual native components;
   * it cannot turn this missing whole-profile proof into actor admission. */
  R40Manifest startup=production_manifest40();R40Evaluation startup_bound;
  if(r40_evaluate(&startup,&startup_bound)!=R39_OK){
    static const char refused[]="A403_ACTOR_SOURCE_ENVELOPE_UNPROVED\n";
    (void)write(2,refused,sizeof(refused)-1);return 78;
  }
  r403_recovery_observer=r424_recovery_handoff;
  if(argc==3&&!strcmp(argv[1],"--recover")){
    /* Admit this actor before source/marker/journal opening. Missing real
     * control-plane supplier fails at installation, not after legacy cleanup.
     * No fresh reservation or replacement idempotency key is created. */
    if(!engine_recovery_admit435(&startup,a27_start(getpid()))||
      !engine_provider_recover435())return 78;
    root=open(argv[2],O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);need(root>=0,"recovery-root");
    int fd=openat(root,A27_MARKER,O_RDONLY|O_NONBLOCK|O_CLOEXEC|O_NOFOLLOW);struct stat m;
    if(fd<0&&errno==ENOENT)fd=openat(root,R424_REFUSAL,O_RDONLY|O_NONBLOCK|O_CLOEXEC|O_NOFOLLOW);
    need(fd>=0&&!fstat(fd,&m)&&S_ISREG(m.st_mode)&&m.st_size==sizeof(state)&&m.st_nlink==1&&(m.st_mode&0777)==0600&&m.st_uid==geteuid(),"private-marker");
    need(read(fd,&state,sizeof(state))==sizeof(state),"marker-read");close(fd);
    need(state.magic==A27_MAGIC&&state.version==1&&state.baseline==1&&memchr(state.source,0,sizeof(state.source))&&memchr(state.stage,0,sizeof(state.stage))&&memchr(state.run,0,sizeof(state.run)),"marker-identity");
    need(!strcmp(state.source,argv[2])&&!a27_live(state.owner,state.ownerStart)&&!a27_live(state.broker,state.brokerStart),"old-process-absence");
    struct stat r,s;need(!fstat(root,&r)&&r.st_dev==state.rootDev&&r.st_ino==state.rootIno,"recovery-source-identity");
    stage=open(state.stage,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
    need(stage>=0&&!fstat(stage,&s)&&s.st_dev==state.stageDev&&s.st_ino==state.stageIno&&(s.st_mode&0777)==0700&&s.st_uid==geteuid(),"recovery-stage");
    run=state.run;fault="none";lock=openat(root,"v2-store.lock",O_RDONLY|O_NOFOLLOW|O_CLOEXEC);
    need(lock>=0&&!fstat(lock,&s)&&s.st_dev==state.lockDev&&s.st_ino==state.lockIno&&!flock(lock,LOCK_EX|LOCK_NB),"recovery-native-exclusive-lock");
    clamp();
    for(unsigned n=0;n<3;n++){
      if(!state.sources[n].ino){
        A27Source absent={0};
        need(n>0&&!memcmp(&state.sources[n],&absent,sizeof(absent))&&source_absent30(n),"recovery-source-absence");
      }else{
        source[n]=r408_open_source_at(root,a27_names[n]);need(source[n]>=0,"recovery-source-pin");
      }
    }
    R403NamespaceImage *recovered=NULL;const char *source_hash=NULL;
#ifdef R402_BUILD_SOURCE_SHA
    source_hash=R402_BUILD_SOURCE_SHA;
#endif
    int journal=r403_recovery_open(&bootstrap403,stage,state.owner,state.ownerStart,
      state.ownerStart,state.ownerStart,state.rootDev,state.rootIno,source_hash,&recovered);
    if(journal){
      /* Optional approved local intent store, never an automatic submit or
       * an alternate provider. Cold restoration is cleanup-only even after
       * signed reservation verification. NULL backend remains disabled. */
      if(journal>0&&!engine_recovery_overlap435(recovered)){
        (void)r39_quarantine(&engine39,root_reservation39);
        a27_log("recovery-source-overlap-unproved",state.owner,"old-charges-retained-no-release");
      }
      /* Raw-image handoff already ran before quarantine normalization. */
      /* Even a valid image is only inventory. External lease freshness and
       * all actor/OFD/VMA references have not been re-proved after a crash. */
      registry_recovery_blocked35=1;registry_writable35=0;
      if(journal>0&&recovered->registryBytes==sizeof(registry30))
        memcpy(&registry30,recovered->registry,sizeof(registry30));
      a27_log("a403-explicit-recovery-quarantine",state.owner,
        journal>0?"native-snapshot-decoded-no-admission-or-release":"partial-or-invalid-no-legacy-fallback");
      return 78;
    }
    need(registry_restore30(),"explicit-recovery-registry");
    need(release_proved(1),"explicit-recovery-verification");return 0;
  }
  if(argc>1&&!strcmp(argv[1],"--bootstrap")){
    /* root, stage, Node, entry, helper, case, observer FD */
    need(argc==17,"bootstrap-requires-native-preload-and-output-contracts");
    run=argv[2];fault=argv[7];observer=atoi(argv[8]);
    char group[4096];snprintf(group,sizeof(group),"%s/broker",run);controls(group,1);
    need(!prctl(PR_SET_CHILD_SUBREAPER,1),"subreaper");
    int nativeHost415=r415_seal_image(argv[9],argv[10]);
    int extension415=r415_seal_image(argv[11],argv[12]);
    int support416=r415_seal_image(argv[13],argv[14]);
    int preload419=r415_seal_image(argv[6],argv[15]);
    need(nativeHost415>=25&&extension415>=25&&support416>=25&&preload419>=25,
      "bounded-sealed-native-images");
    int pair[2];need(!socketpair(AF_UNIX,SOCK_SEQPACKET|SOCK_CLOEXEC,0,pair),"owner-channel");
    int bootstrap_credentials418=1;
    need(!setsockopt(pair[0],SOL_SOCKET,SO_PASSCRED,&bootstrap_credentials418,
      sizeof(bootstrap_credentials418)),"bootstrap-kernel-credentials");
    /* All preparation is in the admitted parent, not a post-fork child.
     * Generic fork/clone policy is unchanged. The only new native launch is
     * VM|PIDFD|INTO_CGROUP -> raw supervisor/trampoline -> pinned execveat. */
    int runtime416=r416_seal_image_limit(argv[4],
      "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b",256*1024*1024);
    int channel416=fcntl(pair[1],F_DUPFD_CLOEXEC,25);
    char owner_group[4096];
    int owner_path_bytes416=snprintf(owner_group,sizeof(owner_group),"%s/owner",run);
    need(owner_path_bytes416>0&&owner_path_bytes416<(int)sizeof(owner_group),"owner-cgroup-path");
    int owner_cgroup416=open(owner_group,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);
    need(runtime416>=24&&channel416>=24&&owner_cgroup416>=0,"owner-exec-pinned-inputs");
    char root_env416[R416_EXEC_STRING_BYTES],tmp_env416[R416_EXEC_STRING_BYTES],
      output_env419[R416_EXEC_STRING_BYTES];
    need(run[0]=='/'&&argv[3][0]=='/'&&argv[16][0]=='/'&&
      snprintf(root_env416,sizeof(root_env416),"RAHAL_A27_ROOT=%s",run)<(int)sizeof(root_env416)&&
      snprintf(tmp_env416,sizeof(tmp_env416),"TMPDIR=%s",argv[3])<(int)sizeof(tmp_env416)&&
      snprintf(output_env419,sizeof(output_env419),"RAHAL_A27_OUT=%s",argv[16])<(int)sizeof(output_env419),
      "owner-bounded-exec-environment");
    /* Source consumers: inspectionLeaseA27 uses SOCKET/ROOT/TMPDIR;
     * inspectionActualA27 uses OUT; loader uses pinned preload/support.
     * No PATH, NODE_OPTIONS, credential or broad Replit passthrough. */
    char *environment416[R416_OWNER_ENV_ENTRIES+1]={"RAHAL_A27_SOCKET=20",root_env416,
      "LD_PRELOAD=/proc/self/fd/24",tmp_env416,"LD_LIBRARY_PATH=" R416_ATOMIC_DIRECTORY,
      output_env419,NULL};
    need(r416_owner_environment(environment416),"owner-shared-environment-contract");
    char *owner_args416[]={argv[4],"--experimental-strip-types","--max-old-space-size=64",
      argv[5],argv[2],argv[7],NULL};
    int owner_descriptors416[4]={channel416,nativeHost415,extension415,support416};
    pid_t owner=r416_actor_exec(owner_cgroup416,runtime416,owner_args416,environment416,
      owner_descriptors416,preload419);
    if(owner<=0&&r418_launch.state==R418_LAUNCH_UNCERTAIN){
      /* A possibly live child or uncertain descriptor must stay supervised.
       * Never exit the Guardian and silently orphan a launch obligation. */
      dprintf(2,"A418_LAUNCH_CUSTODY_UNCERTAIN:pid=%ld:pidfd=%d\n",
        (long)r418_launch.pid,r418_launch.pidfd);
      for(;;)pause();
    }
    need(owner>0,"A416_NARROW_CLONE3_EXEC_REQUIRES_KERNEL_CGROUP_AND_TRACE_QUALIFICATION");
    need(!close(owner_cgroup416)&&!close(runtime416)&&!close(channel416),"owner-launch-input-release");
    close(pair[1]);close(nativeHost415);close(extension415);close(support416);close(preload419);
    A27Message m;int fds[3]={-1,-1,-1};unsigned n=0;R415Packet packet418;
    int64_t now418=r415_now();
    need(now418>=0&&now418<=INT64_MAX-R415_DEADLINE_MS&&
      !r415_receive(pair[0],&packet418,now418+R415_DEADLINE_MS),"owner-bounded-private-handoff");
    int authenticated418=packet418.count==sizeof(m)&&packet418.fdCount<=3&&
      packet418.hasCredentials&&packet418.credentials.pid==owner&&
      packet418.credentials.uid==geteuid()&&packet418.credentials.gid==getegid()&&
      r417_parent(owner)==getpid()&&a27_start(owner)!=0;
    if(!authenticated418){
      (void)r415_dispose(&packet418);(void)r418_launch_abort();
      need(0,"owner-kernel-private-handoff");
    }
    memcpy(&m,packet418.bytes,sizeof(m));n=packet418.fdCount;
    memcpy(fds,packet418.fds,n*sizeof(int));packet418.fdCount=0;
    need(!r415_dispose(&packet418)&&m.magic==A27_MAGIC&&m.owner==owner,
      "owner-correlated-private-handoff");
    r418_launch.state=R418_LAUNCH_ACTOR_AUTHENTICATED;
    if(m.type==A403_PRELEASE_SOURCE_CONTROL){
      need(!n&&r424_prelease_shape(&m,owner,a27_start(owner)),"a424-prelease-source-shape");
      A27Message preparation=m,reply=m;
      reply.type=A27_ACK;reply.error34=R424_PRELEASE_READ_ONLY;
      /* Existing storeLease.acquire opens the pre-existing lock READ ONLY,
       * with no O_CREAT. This reply grants NO Source write or reservation.
       * The final broker admission still reserves and journals both controls
       * before the actual Guardian writer or baseline performs any effect. */
      need(!a27_send(pair[0],&reply,NULL,0),"a424-read-only-acquisition-reply");
      now418=r415_now();
      need(now418>=0&&now418<=INT64_MAX-R415_DEADLINE_MS&&
        !r415_receive(pair[0],&packet418,now418+R415_DEADLINE_MS),
        "a424-prelease-existing-lock-handoff");
      int hello=packet418.count==sizeof(m)&&packet418.fdCount==2&&packet418.hasCredentials&&
        packet418.credentials.pid==owner&&packet418.credentials.uid==geteuid()&&
        packet418.credentials.gid==getegid()&&r417_parent(owner)==getpid()&&
        a27_start(owner)==preparation.offset34;
      if(!hello){(void)r415_dispose(&packet418);need(0,"a424-prelease-actor-changed");}
      memcpy(&m,packet418.bytes,sizeof(m));n=packet418.fdCount;
      memcpy(fds,packet418.fds,n*sizeof(int));packet418.fdCount=0;
      need(!r415_dispose(&packet418)&&m.magic==A27_MAGIC&&m.type==A27_HELLO&&
        m.owner==owner&&m.rootDev==preparation.rootDev&&m.rootIno==preparation.rootIno&&
        memchr(m.path,0,sizeof(m.path))&&!strcmp(m.path,preparation.path),
        "a424-correlated-source-handoff");
    }
    need(m.type==A27_HELLO&&n==2,"owner-acquired-handoff");
    struct stat s;need(!fstat(fds[1],&s)&&s.st_dev==m.rootDev&&s.st_ino==m.rootIno,"trusted-source-root");
    char socket_text[32],root_text[32],lock_text[32],owner_text[32],observer_text[32],original_text[32];
    snprintf(socket_text,sizeof(socket_text),"%d",pair[0]);fcntl(pair[0],F_SETFD,0);
    snprintf(lock_text,sizeof(lock_text),"%d",fds[0]);snprintf(root_text,sizeof(root_text),"%d",fds[1]);
    snprintf(owner_text,sizeof(owner_text),"%ld",(long)owner);snprintf(observer_text,sizeof(observer_text),"%d",observer);
    snprintf(original_text,sizeof(original_text),"%u",m.originalFd);
    clamp();controls(group,1);a27_log("cold-exec-handoff",owner,"same-native-parent-pid-no-source-observation-by-owner");
    char *args[]={"a27-guardian","--broker",(char*)run,argv[3],socket_text,root_text,lock_text,owner_text,observer_text,m.path,(char*)fault,original_text,NULL};
    need(r402_exec_image(self_fd402),"A402_COLD_REEXEC_MAPPING_AUTHORITY_REQUIRED");
    fexecve(self_fd402,args,environ);_exit(93);
  }
  need(argc==12&&!strcmp(argv[1],"--broker"),"broker-arguments");
  run=argv[2];owner_socket=atoi(argv[4]);root=atoi(argv[5]);lock=atoi(argv[6]);observer=atoi(argv[8]);fault=argv[10];
  if(!strncmp(fault,"owner-",6))fault+=6;
  else if(!strncmp(fault,"guardian-",9))fault+=9;
  else if(!strncmp(fault,"both-",5))fault+=5;
  else if(!strncmp(fault,"reader-",7))fault+=7;
  else if(!strncmp(fault,"writer-",7))fault+=7;
  else if(!strncmp(fault,"source-",7))fault="pinned";
  else if(!strcmp(fault,"missing-sidecars-owner-loss"))fault="after-copy";
  else if(!strcmp(fault,"cleanup-refusal"))fault="after-copy";
  if(!strcmp(fault,"stale-after-copy"))fault="after-copy";
  memset(&state,0,sizeof(state));state.magic=A27_MAGIC;state.version=1;state.owner=(pid_t)strtol(argv[7],NULL,10);state.broker=getpid();
  state.ownerStart=a27_start(state.owner);state.brokerStart=a27_start(getpid());
  snprintf(state.source,sizeof(state.source),"%s",argv[9]);snprintf(state.stage,sizeof(state.stage),"%s",argv[3]);snprintf(state.run,sizeof(state.run),"%s",run);
  char group[4096];snprintf(group,sizeof(group),"%s/broker",run);controls(group,0);
  struct stat r,s;stage=open(state.stage,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
  need(stage>=0&&!fstat(root,&r)&&!fstat(stage,&s),"pinned-roots");state.rootDev=r.st_dev;state.rootIno=r.st_ino;state.stageDev=s.st_dev;state.stageIno=s.st_ino;
  need(!fstat(lock,&s),"native-lock-identity");state.lockDev=s.st_dev;state.lockIno=s.st_ino;
  errno=0;long same_ofd=syscall(SYS_kcmp,getpid(),state.owner,KCMP_FILE,lock,atoi(argv[11]));int kcmp_errno=errno;
  dprintf(1,"{\"event\":\"lease-ofd\",\"broker\":%ld,\"owner\":%ld,\"guardianFd\":%d,\"ownerFd\":%d,\"kcmpResult\":%ld,\"kcmpErrno\":%d,\"provenance\":\"SCM_RIGHTS-from-actual-retained-native-exclusive-flock\"}\n",
    (long)getpid(),(long)state.owner,lock,atoi(argv[11]),same_ofd,kcmp_errno);
  need(a27_journal_absent(root),"journal");
  uint64_t total=0;
  for(unsigned i=0;i<3;i++){source[i]=r408_open_source_at(root,a27_names[i]);
    need((source[i]>=0||(errno==ENOENT&&source_absent30(i)))&&
      !source_record30(i,&state.sources[i],1),"native-initial-source-baseline");
    if(source[i]>=0){need(state.sources[i].ino>0,"source-inode-required");expected_source_count++;}
    total+=state.sources[i].size;record_source(i,"source-initial");
  }
  need(total<=4194304,"source-total");state.baseline=1;
  need(engine_admit39()&&r423_control_bind(),"source-control-admission");
  a27_marker_writer=r423_marker_write;
  need(!a27_marker(root,&state),"durable-baseline");
  baseline_fd=r423_baseline_create(&state);
  need(baseline_fd>=0,"immutable-source-baseline");
  sealed_baseline=mmap(NULL,sizeof(state),PROT_READ,MAP_SHARED,baseline_fd,0);
  need(sealed_baseline!=MAP_FAILED,"read-only-baseline");
  char baseline_sha[65];need(!a27_digest(baseline_fd,baseline_sha),"baseline-receipt-hash");
  dprintf(1,"{\"event\":\"immutable-source-baseline\",\"fd\":%d,\"seals\":%d,\"bytes\":%zu,\"sha256\":\"%s\"}\n",
    baseline_fd,fcntl(baseline_fd,F_GET_SEALS),sizeof(state),baseline_sha);
  phase_event("ready");
  if(owner_lost){quarantine_recovery();return 0;}
  A27Message reply={.magic=A27_MAGIC,.type=A27_ACK};
  int passCredentials415=1;
  need(!setsockopt(owner_socket,SOL_SOCKET,SO_PASSCRED,&passCredentials415,
    sizeof(passCredentials415)),"a415-kernel-packet-credentials");
  R415Service *primary417=r417_service_adopt(owner_socket,state.owner,state.ownerStart);
  need(primary417!=NULL,"a417-admitted-primary-actor-channel");
  if(a27_send(owner_socket,&reply,NULL,0)){quarantine_recovery();return 0;}
  unsigned next_session417=0;
  for(;;){
    if(!r417_service_maintenance()){
      r415_service_quarantine();quarantine_recovery();return 78;
    }
    if(primary417->poisoned){
      /* Maintenance may have reaped the primary before this sweep. A dead
       * primary must enter recovery, not leave all poll slots disabled. */
      quarantine_recovery();return 78;
    }
    struct pollfd channels417[R417_SESSIONS];R415Service *selected417=NULL;
    for(unsigned i=0;i<R417_SESSIONS;i++){
      R415Service *s=&r417_services[i];
      if(s->identity.live&&!s->poisoned&&
        !(s->identity.lifecycle&R418_ACTOR_REAPED)&&!r417_channel_same(&s->identity)){
        r417_session_quarantine(s);
        if(s==primary417){quarantine_recovery();return 0;}
      }
      channels417[i]=(struct pollfd){.fd=s->identity.live&&!s->poisoned?s->identity.socket:-1,
        .events=POLLIN|POLLHUP};
    }
    int polled=poll(channels417,R417_SESSIONS,35000);
    if(polled<0&&errno==EINTR)continue;
    if(polled==0){
      /* Idle is normal. The next bounded table sweep checks exact channel,
       * actor start and pidfd liveness. No source/storage observation or
       * authority fabrication is required to keep an idle broker alive. */
      continue;
    }
    if(polled<0){r415_service_quarantine();quarantine_recovery();return 78;}
    for(unsigned n=0;n<R417_SESSIONS;n++){
      unsigned i=(next_session417+n)%R417_SESSIONS;
      if(channels417[i].revents){selected417=&r417_services[i];next_session417=(i+1)%R417_SESSIONS;break;}
    }
    need(selected417!=NULL,"a417-session-poll-correlation");
    R415Packet *packet=&selected417->packet;
    int rc=r415_receive(selected417->identity.socket,packet,r415_now()+R415_DEADLINE_MS);
    if(rc){
      r417_session_quarantine(selected417);
      if(selected417==primary417){quarantine_recovery();return 0;}
      continue;
    }
    uint32_t magic=0;
    if(packet->count>=sizeof(magic))memcpy(&magic,packet->bytes,sizeof(magic));
    if(magic==R415_MAGIC){
      int dispatched=r415_service_dispatch(selected417,packet);
      int closed=r415_dispose(packet);
      if(dispatched||!closed){
        r417_session_quarantine(selected417);
        if(selected417==primary417){quarantine_recovery();return 0;}
      }
      continue;
    }
    int legacy=selected417==primary417&&magic==A27_MAGIC&&packet->count==sizeof(A27Message)&&packet->fdCount<=3&&
      packet->hasCredentials&&packet->credentials.pid==state.owner&&
      packet->credentials.uid==geteuid()&&packet->credentials.gid==getegid()&&
      a27_start(state.owner)==state.ownerStart;
    if(!legacy){
      (void)r415_dispose(packet);r417_session_quarantine(selected417);
      if(selected417==primary417)need(0,"a415-legacy-framing-or-peer");
      continue;
    }
    A27Message m;memcpy(&m,packet->bytes,sizeof(m));int fds[3]={-1,-1,-1};
    unsigned n=packet->fdCount;memcpy(fds,packet->fds,n*sizeof(int));packet->fdCount=0;
    if(m.type==A27_SOURCE){
      need(n==1&&m.index<3&&source[m.index]>=0&&!(source_mask&(1U<<m.index)),"source-descriptor");A27Source check;
      need(!a27_source(fds[0],root,m.index,&check)&&r431_source_same(&check,&state.sources[m.index]),"transferred-source-match");
      need(r431_prepare(m.index,fds[0],m.originalFd,&check),"original-source-authenticated-custody");
      int source_closed431=close(source[m.index])==0;
      need(r431_complete(m.index,source_closed431),"original-source-previous-pin-close-uncertain");
      source_count++;source_mask|=1U<<m.index;
      record_source(m.index,"source-scm-pin");
      dprintf(1,"{\"event\":\"source-ofd-provenance\",\"index\":%u,\"ownerFd\":%u,\"guardianFd\":%d,\"transport\":\"SCM_RIGHTS-before-original-Owner-open-return\"}\n",m.index,m.originalFd,fds[0]);
      if(source_count==expected_source_count)phase_event("pinned");
    }else if(m.type==A39_ENGINE_ADMIT){
      need(!n&&m.owner==state.owner&&!registry30.magic,"a39-admission-state");
      if(!engine_admit39()){
        reply.type=A39_ENGINE_REFUSED;
        snprintf(reply.phase,sizeof(reply.phase),"A39_ENGINE_CAPACITY_UNKNOWN_OR_UNRESERVED");
      }
    }else if(m.type==A40_CREATE_PREFLIGHT){
      need(!n&&m.owner==state.owner&&memchr(m.path,0,sizeof(m.path)),"a40-creation-request-shape");
      /* Do not ACK an Owner-created file before a real native source token,
       * extent/object reservation and durable namespace journal exist.
       * Current actual copier is NOT yet switched to Guardian-created slots.
       * Even a future finite R3 policy cannot bypass this separate R5 gate. */
      reply.type=A39_ENGINE_REFUSED;
      snprintf(reply.phase,sizeof(reply.phase),"A40_CREATION_SITE_OR_RESERVATION_UNPROVED");
      dprintf(1,"{\"event\":\"a40-create-before-open-refused\",\"version\":1,\"owner\":%ld,\"nativeLocalInitialized\":%s,\"categoryAuthority\":\"UNBOUND\",\"performed\":false}\n",
        (long)state.owner,local40.initialized?"true":"false");
    }else if(m.type==A402_NATIVE_CREATE){
      need(!n,"a402-create-unexpected-rights");
      R40LocalObject *object=NULL;int created=engine_native_create402(&m,&object);
      if(created!=R39_OK){
        reply.type=A39_ENGINE_REFUSED;
        snprintf(reply.phase,sizeof(reply.phase),"A402_NATIVE_SITE_OR_JOURNAL_UNRESERVED");
      }else{
        reply.type=A27_ACK;reply.index=object->category;reply.offset34=object->generation;
        reply.rootDev=object->dev;reply.rootIno=object->ino;
        snprintf(reply.path,sizeof(reply.path),"%s",object->name);
        R40FilePlan *plan=&file_plans40[object->category];
        R403Operation op={.magic=0x41343033,.version=2,.category=object->category,
          .sourceToken=object->sourceToken,.epoch=object->epoch,.generation=object->generation,
          .reservation=object->reservation,.dev=object->dev,.ino=object->ino,
          .mount=object->mount,.maximum=object->maximum};
        op.namespaceId=local40.namespaceId;op.namespaceGeneration=local40.namespaceGeneration;
        op.metadataBytes=plan->metadataBytes;op.inodes=plan->inodes;op.entries=plan->directoryEntries;
        op.providerCow=plan->providerCow;op.providerSnapshots=plan->providerSnapshots;
        op.providerReplication=plan->providerReplication;memcpy(op.sourceHash,plan->sourceHash,65);
        r403_operation_pack(&reply,&op);
        /* SQLite objects are now opaque RPC objects. The legacy copier may
         * not receive their protected FDs and bypass Guardian physical I/O. */
        if(object->category<=R39_SQLITE_TEMP)
          need(!a27_send(owner_socket,&reply,NULL,0),"a415-opaque-sqlite-object-handoff");
        else need(!a27_send(owner_socket,&reply,&object->fd,1),"a402-native-created-fd-handoff");
        continue;
      }
    }else if(m.type==A403_NAMESPACE_CREATE){
      need(!n,"a403-namespace-unexpected-rights");
      if(!engine_root_held39()||!engine_scratch403(&m)){
        reply.type=A39_ENGINE_REFUSED;
        snprintf(reply.phase,sizeof(reply.phase),"A403_NAMESPACE_RESERVATION_OR_BIND_REFUSED");
      }else{
        reply.type=A27_ACK;reply.owner=state.owner;reply.rootDev=local40.dev;reply.rootIno=local40.ino;
        reply.offset34=local40.namespaceId;reply.bytes34=local40.namespaceGeneration;
        size_t parent_length=strlen(state.stage),leaf_length=strlen(bootstrap403.scratchLeaf);
        need(parent_length+1+leaf_length<sizeof(reply.path),"a403-bounded-namespace-path");
        memcpy(reply.path,state.stage,parent_length);reply.path[parent_length]='/';
        memcpy(reply.path+parent_length+1,bootstrap403.scratchLeaf,leaf_length+1);
        need(!a27_send(owner_socket,&reply,&scratch,1),"a403-namespace-transfer");continue;
      }
    }else if(m.type==A30_SCRATCH_CREATE){
      /* No second, Owner-created namespace can replace the bound capability. */
      for(unsigned k=0;k<n;k++)if(fds[k]>=0)close(fds[k]);
      reply.type=A39_ENGINE_REFUSED;
      snprintf(reply.phase,sizeof(reply.phase),"A403_OWNER_MKDIR_ROUTE_UNSUPPORTED");
    }else if(m.type==A30_SCRATCH_FILE){
      need(engine_root_held39(),"a39-file-without-native-reservation");
      need(register_file30(&m,fds,n),cleanup_reason30);
    }else if(m.type==A34_COPY_IO||m.type==A34_RESERVE_IO){
      need(engine_root_held39(),"a39-copy-without-native-reservation");
      need(engine_copy_intent402(&m),"a402-operation-identity-or-durable-intent-missing");
      need(copy_progress34(&m,fds,n),cleanup_reason30);
      if(m.type==A34_RESERVE_IO&&!strcmp(m.phase,"allocation-entry"))
        need(engine_file_reserve39(&m),"a39-file-extent-unreserved");
    }else if(m.type==A30_SCRATCH_CLEAN){
      need(!n,"cleanup-fds");
      if(!engine_cleanup402()||!cleanup30(0)){
        registry30.lifecycle34=A34_QUARANTINED;(void)registry_save30();
        cleanup_refused30=1;reply.type=A30_SCRATCH_CLEAN;
        snprintf(reply.phase,sizeof(reply.phase),"%s",cleanup_reason30);
        dprintf(2,"{\"event\":\"scratch-delete-refused\",\"reason\":\"%s\",\"owner\":%ld,\"registered\":false}\n",cleanup_reason30,(long)state.owner);
        int verified=intact();
        dprintf(1,"{\"event\":\"quarantine\",\"sourceVerified\":%s,\"noChildren\":%s,\"leaseHeld\":true,\"markerDurable\":true}\n",
          verified?"true":"false",owner_children_empty()?"true":"false");
      }
    }else if(m.type==A27_SCRATCH){
      need(0,"legacy-unregistered-scratch-disabled");
    }else if(m.type==A27_PHASE&&memchr(m.phase,0,sizeof(m.phase))&&!strcmp(m.phase,R436_DISPOSITION)){
      R436Disposition query={0};memcpy(&query,m.stage,sizeof(query));
      need(n==0&&m.owner==state.owner&&query.epoch==lifecycle424.epoch&&
        query.namespaceId==lifecycle424.namespaceId&&query.generation==lifecycle424.generation&&
        !query.noReferences,"A436_DISPOSITION_IDENTITY");
      R428Holders holders=r428_local_holders(query.epoch,query.namespaceId,query.generation);
      query.noReferences=r428_local_retired(&holders)&&terminal_authority424&&
        terminal_authority424(query.epoch,query.namespaceId,query.generation)==R40_REFS_NONE&&
        r424_provider_released(&provider40)&&
        r424_final_allowed(&lifecycle424,&bootstrap403,&engine39,&provider40);
      reply=m;reply.type=A27_ACK;memset(reply.stage,0,sizeof(reply.stage));
      memcpy(reply.stage,&query,sizeof(query));
    }else if(m.type==A27_PHASE&&memchr(m.phase,0,sizeof(m.phase))&&!strcmp(m.phase,R436_INFO)){
      R436Grant grant;
      need(!n&&m.owner==state.owner&&r431_original_grant436(&grant),"original-source-namespace-authority");
      _Static_assert(sizeof(grant)<=sizeof(reply.stage),"source grant frame");
      reply=m;reply.type=A27_ACK;memset(reply.stage,0,sizeof(reply.stage));
      memcpy(reply.stage,&grant,sizeof(grant));
      snprintf(reply.path,sizeof(reply.path),"%s",state.source);
    }else if(m.type==A27_PHASE&&memchr(m.phase,0,sizeof(m.phase))&&
      (!strcmp(m.phase,R436_BOUND)||!strcmp(m.phase,R436_RETIRED))){
      need(!n&&r431_wrapper_event436(&m),"original-source-wrapper-observation");
      reply=m;reply.type=A27_ACK;
    }else if(r434_close_phase(&m)){
      need(!n&&r431_owner_close_event(&m),"original-source-close-observation");
      reply=m;reply.type=A27_ACK;
      phase_event(m.error34?"owner-source-close-uncertain":"owner-source-close-observation");
    }else if(m.type==A27_PHASE){
      need(!n,"phase-fds");
      need(memchr(m.phase,0,sizeof(m.phase))!=NULL,"phase-terminated");
      if(!strcmp(m.phase,R4_PREFLIGHT_PHASE)){
        /* Existing authenticated primary channel and existing canonical
         * reservations only. No fixture flag, new receipt or provider grant.
         * This checks current controls; A22/mapping/close-effects acceptance
         * is STILL independently required before any Owner source opening. */
        need(m.owner==state.owner&&m.rootDev==state.rootDev&&m.rootIno==state.rootIno&&
          m.offset34==state.ownerStart,"r4-correlated-source-control");
        need(engine_root_held39()&&sealed_baseline&&pinned_metadata_intact()&&intact()&&
          owner_children_empty()&&work_empty(0)&&auxiliary_empty(0),
          "r4-source-or-quiescence-control-unproved");
        reply=m;reply.type=A27_ACK;reply.error34=0;
      }
      if(!strcmp(m.phase,"after-copy"))need(copied_lifecycle30(),cleanup_reason30);
      phase_event(m.phase);
    }
    else if(m.type==A27_VERIFY){
      need(!n,"verify-fds");
      if(source_count==expected_source_count)need(pinned_metadata_intact(),"pinned-source-continuity");
      if(work_empty(0)&&saw_work&&scratch>=0)phase_event("late-cleanup");
    }else if(m.type==A27_FINAL){
      need(!n&&source_count==expected_source_count,"final-state");phase_event("pre-final-verify");
      if(owner_lost){quarantine_recovery();return 0;}
      need(release_proved(0),"independent-final-verification");
      need(!a27_send(owner_socket,&reply,NULL,0),"final-ack");int status=0;need(waitpid(state.owner,&status,0)==state.owner,"normal-owner-reap");
      dprintf(1,"{\"event\":\"owner-reaped\",\"pid\":%ld,\"waitStatus\":%d}\n",(long)state.owner,status);
      return WIFEXITED(status)?WEXITSTATUS(status):128+WTERMSIG(status);
    }else need(0,"unknown-message");
    if(owner_lost||a27_send(owner_socket,&reply,NULL,0)){quarantine_recovery();return 0;}
  }
}

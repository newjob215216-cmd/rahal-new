/* Early native ancestor/lease broker; no SQLite, copier or observation parser.
 * The retained Owner still performs the actual copy and starts A24/A26 work.
 * Every release is conditional on independent native source/drain evidence. */
#define _GNU_SOURCE
#include "inspectionBrokerA27.node.h"
#include <linux/kcmp.h>
#include "restrictedProfileA402.node.h"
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
static void need(int ok,const char *what){if(!ok){
  dprintf(2,"A27_NATIVE_REFUSED:%s:%d\n",what,errno);
  if(root>=0&&lock>=0){a27_log("quarantine",state.owner,"uncertain-native-proof-marker-and-lease-retained");for(;;)pause();}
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
#include "scratchRegistryA30.node.h"
#include "scratchReservationA39.node.h"
#include "sourcePolicyA40.node.h"
#include "localStorageA40.node.h"
#include "namespaceJournalA402.node.h"
#include "namespaceOperationA402.node.h"
#include "providerReservationA40.node.h"
static R39Ledger engine39;
/* No provider control-plane authority has been supplied. Null verifier is an
 * explicit boundary, never a production fixture or locally generated key. */
static R40Provider provider40;
static uint64_t root_reservation39;
static R40Local local40;
static R40FilePlan file_plans40[10];
/* Native site inventory, not a basename-derived authority. Every category has
 * a stable source token; incomplete VFS/namespace/metadata proof refuses.
 * Actual MAIN/WAL maxima retain the existing pinned source-size cap. */
static void engine_file_plans40(void){
  for(unsigned i=0;i<10;i++)file_plans40[i]=(R40FilePlan){
    .category=i,.sourceToken=UINT64_C(0x4134300000000000)+i+1};
  file_plans40[R39_MAIN].maximumBytes=state.sources[0].size;
  file_plans40[R39_WAL].maximumBytes=state.sources[1].size;
  file_plans40[R39_SHM].maximumBytes=4194304;
  for(unsigned i=0;i<3;i++){
    file_plans40[i].leaf=a27_names[i];file_plans40[i].maximumObjects=1;
  }
  file_plans40[R39_REGISTRY].maximumBytes=sizeof(A30Registry);
  file_plans40[R39_CLEANUP_JOURNAL].maximumBytes=sizeof(R39Journal);
  file_plans40[R39_RECOVERY].maximumBytes=sizeof(A27Marker);
  for(unsigned i=0;i<10;i++)file_plans40[i].evidence=R40_SITE;
}
static int engine_admit39(void){
  if(root_reservation39)return 0;
  if(!engine_clear39())return 0;
  engine_file_plans40();
  /* One policy evaluator, one canonical R39 byte issuer. A partial source
   * inventory is executable refusal evidence, never a synthetic finite policy. */
  R40Manifest manifest40=production_manifest40();R40Evaluation envelope40;
  int policy40=r40_evaluate(&manifest40,&envelope40);
  dprintf(1,"{\"event\":\"a40-source-envelope\",\"version\":1,\"terms\":%u,\"result\":%d,\"firstUnprovedTerm\":%u,\"missingEvidence\":%u,\"inventoryComplete\":false,\"wholeEngineMaximum\":null}\n",
    manifest40.count,policy40,envelope40.badTerm,envelope40.missingEvidence);
  if(!engine39.magic)r39_init(&engine39,&envelope40.policy);
  /* Bind the actual pre-existing private stage dir, never the source/Health
   * directory. This initializes namespace identity, NOT reserved capacity.
   * Pre-provisioned journal slots still require native reservation authority. */
  if(!local40.initialized&&stage>=0){
    int local_result=r40_local_init(&local40,&engine39,stage,file_plans40);
    dprintf(1,"{\"event\":\"a402-local-initialization\",\"version\":1,\"result\":%d,\"rootInode\":\"%llu\",\"mount\":\"%llu\",\"journalReady\":false,\"metadataReserved\":false}\n",
      local_result,(unsigned long long)local40.ino,(unsigned long long)local40.mount);
    if(local_result!=R39_OK)return 0;
  }
  dprintf(1,"{\"event\":\"a40-storage-layers\",\"version\":1,\"categories\":10,\"LOCAL_GUEST_RESERVATION\":\"UNKNOWN\",\"OUTER_PROVIDER_RESERVATION\":\"%s\",\"metadataReserved\":false,\"R5\":\"OPEN\"}\n",
    provider40.state==R40_PROVIDER_RESERVED?"RESERVED":"UNKNOWN");
  if(policy40!=R39_OK)return 0;
  if(provider40.state!=R40_PROVIDER_RESERVED)return 0;
  /* Prevent the legacy Owner mkdir path from becoming active merely because
   * some future R3 policy is populated. No first namespace side effect until
   * journal capacity and Scratch creation authority are independently bound. */
  if(!local40.initialized||!local40.journalReady||!local40.metadataReserved)return 0;
  uint64_t request[R39_DOMAINS][R39_CATEGORIES]={{0}};
  request[R39_MEMORY][0]=sizeof(engine39)+2*sizeof(A30Registry)+2*sizeof(A27Message);
  request[R39_STORAGE][R39_MAIN]=state.sources[0].size;
  request[R39_STORAGE][R39_WAL]=state.sources[1].size;
  request[R39_STORAGE][R39_SHM]=4194304;
  request[R39_STORAGE][R39_REGISTRY]=2*sizeof(A30Registry);
  request[R39_STORAGE][R39_RECOVERY]=sizeof(A27Marker);
  int result=r39_reserve(&engine39,state.rootIno,state.ownerStart,request,&root_reservation39);
  dprintf(1,"{\"event\":\"a39-engine-reservation\",\"guardian\":%ld,\"owner\":%ld,\"ownerEpoch\":%llu,\"result\":%d,\"reservation\":%llu,\"memoryCharged\":%llu,\"storageCharged\":%llu,\"wholeEnginePolicy\":\"UNKNOWN\",\"capacityStatus\":\"NOT_RESERVED\",\"accountingComplete\":false}\n",
    (long)getpid(),(long)state.owner,(unsigned long long)state.ownerStart,result,
    (unsigned long long)root_reservation39,(unsigned long long)engine39.charged[R39_MEMORY],
    (unsigned long long)engine39.charged[R39_STORAGE]);
  if(result!=R39_OK)return 0;
  if(!r39_journal(root,&engine39)){(void)r39_quarantine(&engine39,root_reservation39);return 0;}
  return 1;
}
static int engine_root_held39(void){
  R39Obligation *o=r39_find(&engine39,root_reservation39);
  return o&&o->state==R39_HELD&&o->actorEpoch==state.ownerStart&&o->object==state.rootIno;
}
static int engine_native_create402(const A27Message *m,R40LocalObject **out){
  if(!engine_root_held39()||provider40.state!=R40_PROVIDER_RESERVED||
    !local40.initialized||!local40.journalReady||scratch<0||
    m->owner!=state.owner||m->rootIno!=state.ownerStart||m->index>=10||
    m->offset34!=file_plans40[m->index].sourceToken||
    (m->originalFd&(O_ACCMODE|O_CREAT|O_EXCL))!=(O_RDWR|O_CREAT|O_EXCL))
    return R39_CAPACITY_UNKNOWN;
  /* The namespace must be the exact registered Scratch, not merely stage. */
  if(local40.dev!=registry30.root.dev||local40.ino!=registry30.root.ino||
    local40.mount!=registry30.root.mount)return R39_BAD_STATE;
  int rc=r40_local_create(&local40,m->index,m->offset34,state.ownerStart,out);
  if(rc)return rc;
  if(!local40.durable(&local40,*out,R402_MATERIALIZED)||
    !local40.durable(&local40,*out,R402_SYNC_COMMITTED)){
    (void)r39_quarantine(&engine39,(*out)->reservation);return R39_BAD_STATE;
  }
  return R39_OK;
}
static R39Extent file_extents39[A30_OBJECTS];
static R40LocalObject *engine_operation402(const A27Message *m){
  R402Operation op;
  if(!engine_root_held39()||m->owner!=state.owner||!r402_operation_read(m,&op)||
    op.epoch!=state.ownerStart||!local40.initialized||!local40.journalReady||
    !local40.metadataReserved)return NULL;
  for(unsigned i=0;i<R40_LOCAL_SLOTS;i++){
    R40LocalObject *o=&local40.objects[i];
    if(o->state==R39_HELD&&local40.phases[i]==R402_SYNC_COMMITTED&&
      o->sourceToken==op.sourceToken&&o->generation==op.generation&&o->reservation==op.reservation&&
      o->category==op.category&&o->epoch==op.epoch&&o->dev==op.dev&&o->ino==op.ino&&
      o->mount==op.mount&&o->maximum==op.maximum&&r40_local_identity(&local40,o))return o;
  }return NULL;
}
static int engine_copy_intent402(const A27Message *m){
  R40LocalObject *o=engine_operation402(m);if(!o)return 0;
  if(!strcmp(m->phase,"copy-entry")){
    if(o->copyInFlight||m->offset34>o->maximum||m->bytes34>o->maximum-m->offset34)return 0;
    o->copyInFlight=1;o->plannedOffset=m->offset34;o->plannedLength=m->bytes34;
  }else if(!strcmp(m->phase,"copy-exit")){
    if(!o->copyInFlight||m->bytes34>o->plannedLength||
      (!m->error34&&m->bytes34!=o->plannedLength)||o->copiedBytes>UINT64_MAX-m->bytes34)return 0;
    o->copiedBytes+=m->bytes34;o->copyInFlight=0;
  }else if(strcmp(m->phase,"allocation-entry")&&strcmp(m->phase,"allocation-exit"))return 0;
  return local40.durable(&local40,o,R402_SYNC_COMMITTED);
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
      native=&local40.objects[i];
    if(!native||native->category>=10||native->sourceToken!=file_plans40[native->category].sourceToken||
      m->bytes34>native->maximum||!r40_local_identity(&local40,native))return 0;
    file_extents39[k]=(R39Extent){.reservation=native->reservation,.dev=native->dev,.ino=native->ino,
      .mount=native->mount,.bytes=native->maximum,.rounded=native->rounded,.fd=native->fd,
      .mountValid=1,.rangeAllocated=1};
    int rc=R39_OK;
    dprintf(1,"{\"event\":\"a39-visible-filesystem-extent\",\"object\":%u,\"result\":%d,\"reservation\":%llu,\"bytes\":%llu,\"roundedBytes\":%llu,\"mount\":%llu,\"rangeAllocated\":%s,\"outerProviderReservation\":\"UNKNOWN\"}\n",
      k,rc,(unsigned long long)file_extents39[k].reservation,(unsigned long long)m->bytes34,
      (unsigned long long)file_extents39[k].rounded,(unsigned long long)file_extents39[k].mount,
      file_extents39[k].rangeAllocated?"true":"false");
    if(rc!=R39_OK)return 0;
    if(!local40.durable(&local40,native,R402_SYNC_COMMITTED)){
      (void)r39_quarantine(&engine39,file_extents39[k].reservation);return 0;
    }return 1;
  }return 0;
}
static int engine_clear39(void){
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
    if(o->state==R39_HELD&&r40_local_release(&local40,o,cleanup_authority402)!=R39_OK)
      return refuse30("A402_CLEANUP_REFERENCES_UNPROVED_CHARGE_RETAINED");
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
  if(!engine_clear39())return 0;
  if(registry_recovery_blocked35)return 0;
  for(unsigned k=0;k<registry30.count;k++)if(object_fds30[k]>=0||object_close_uncertain37[k])return 0;
  int w=work_empty(0),a=auxiliary_empty(0),c=owner_children_empty(),s=intact();
  dprintf(1,"{\"event\":\"release-checks\",\"workEmpty\":%s,\"auxEmpty\":%s,\"ownerChildrenEmpty\":%s,\"sourceIntact\":%s}\n",
    w?"true":"false",a?"true":"false",c?"true":"false",s?"true":"false");
  if(!w||!a||!c||!s||!source_proof())return 0;
  if(recovering&&!clean_stage())return 0;
  if(!recovering&&saw_work&&(!registry30.magic||registry30.removed!=1))return 0;
  if(scratch>=0){struct stat s;if(fstat(scratch,&s)||s.st_nlink!=0)return 0;}
  for(unsigned n=0;n<3;n++){if(source[n]>=0&&close(source[n]))return 0;source[n]=-1;}
  if(scratch>=0){if(close(scratch))return 0;scratch=-1;}
  if(sealed_baseline){if(munmap((void*)sealed_baseline,sizeof(state))||close(baseline_fd))return 0;sealed_baseline=NULL;baseline_fd=-1;}
  /* Owner still holds its original reference on normal release. In recovery
   * all source/process/Scratch checks precede last-reference close. */
  if(registry30.magic&&(!registry30.removed||unlinkat(root,A30_REGISTRY,0)||fsync(root)))return 0;
  if(unlinkat(root,A27_MARKER,0))return 0;
  if(fsync(root)){(void)a27_marker(root,&state);return 0;}
  if(close(lock))return 0;
  lock=-1;
  a27_log("independent-release",state.owner,recovering?"explicit-native-recovery":"normal-independent-proof");
  return 1;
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
  if(registry30.magic&&registry_writable35){
    registry30.lifecycle34=A34_QUARANTINED;
    if(!registry_save30())dprintf(2,"{\"event\":\"A34-quarantine-journal-uncertain\",\"leaseReleased\":false}\n");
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
  if(argc==3&&!strcmp(argv[1],"--recover")){
    root=open(argv[2],O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);need(root>=0,"recovery-root");
    int fd=openat(root,A27_MARKER,O_RDONLY|O_NONBLOCK|O_CLOEXEC|O_NOFOLLOW);struct stat m;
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
        source[n]=openat(root,a27_names[n],O_RDONLY|O_CLOEXEC|O_NOFOLLOW);need(source[n]>=0,"recovery-source-pin");
      }
    }
    need(registry_restore30(),"explicit-recovery-registry");
    need(release_proved(1),"explicit-recovery-verification");return 0;
  }
  if(argc>1&&!strcmp(argv[1],"--bootstrap")){
    /* root, stage, Node, entry, helper, case, observer FD */
    need(argc==9,"bootstrap-arguments");run=argv[2];fault=argv[7];observer=atoi(argv[8]);
    char group[4096];snprintf(group,sizeof(group),"%s/broker",run);controls(group,1);
    need(!prctl(PR_SET_CHILD_SUBREAPER,1),"subreaper");
    int pair[2];need(!socketpair(AF_UNIX,SOCK_SEQPACKET|SOCK_CLOEXEC,0,pair),"owner-channel");
    uint64_t no_args402[6]={0};
    need(r402_route(SYS_fork,no_args402)==R402_ROUTE_OK,
      "A402_OWNER_FORK_REFUSED_UNOBSERVABLE_COW_NO_KERNEL_PROBE");
    pid_t owner=fork();need(owner>=0,"owner-fork");
    if(owner==0){
      close(pair[0]);need(dup2(pair[1],20)==20&&!fcntl(20,F_SETFD,0),"owner-channel-inherit");
      if(pair[1]!=20)close(pair[1]);
      close(observer);
      char owner_group[4096];snprintf(owner_group,sizeof(owner_group),"%s/owner",run);
      need(!a27_put(owner_group,"cgroup.procs","0"),"owner-membership");
      setenv("RAHAL_A27_SOCKET","20",1);setenv("RAHAL_A27_ROOT",run,1);setenv("LD_PRELOAD",argv[6],1);
      setenv("TMPDIR",argv[3],1);
      char *args[]={argv[4],"--experimental-strip-types","--max-old-space-size=64",argv[5],argv[2],argv[7],NULL};
      execv(argv[4],args);_exit(92);
    }
    close(pair[1]);A27Message m;int fds[3];unsigned n=0;
    need(!a27_recv(pair[0],&m,fds,&n)&&m.type==A27_HELLO&&n==2&&m.owner==owner,"owner-acquired-handoff");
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
  for(unsigned i=0;i<3;i++){source[i]=openat(root,a27_names[i],O_RDONLY|O_NOFOLLOW|O_CLOEXEC);
    need((source[i]>=0||(errno==ENOENT&&source_absent30(i)))&&
      !source_record30(i,&state.sources[i],1),"native-initial-source-baseline");
    if(source[i]>=0){need(state.sources[i].ino>0,"source-inode-required");expected_source_count++;}
    total+=state.sources[i].size;record_source(i,"source-initial");
  }
  need(total<=4194304,"source-total");state.baseline=1;need(!a27_marker(root,&state),"durable-baseline");
  baseline_fd=memfd_create("rahal-a27-source-baseline",MFD_ALLOW_SEALING|MFD_CLOEXEC);
  need(baseline_fd>=0&&write(baseline_fd,&state,sizeof(state))==sizeof(state)&&!fcntl(baseline_fd,F_ADD_SEALS,15),"immutable-source-baseline");
  sealed_baseline=mmap(NULL,sizeof(state),PROT_READ,MAP_SHARED,baseline_fd,0);
  need(sealed_baseline!=MAP_FAILED,"read-only-baseline");
  char baseline_sha[65];need(!a27_digest(baseline_fd,baseline_sha),"baseline-receipt-hash");
  dprintf(1,"{\"event\":\"immutable-source-baseline\",\"fd\":%d,\"seals\":%d,\"bytes\":%zu,\"sha256\":\"%s\"}\n",
    baseline_fd,fcntl(baseline_fd,F_GET_SEALS),sizeof(state),baseline_sha);
  phase_event("ready");
  if(owner_lost){quarantine_recovery();return 0;}
  A27Message reply={.magic=A27_MAGIC,.type=A27_ACK};
  if(a27_send(owner_socket,&reply,NULL,0)){quarantine_recovery();return 0;}
  for(;;){
    struct pollfd p={owner_socket,POLLIN|POLLHUP,0};int polled=poll(&p,1,35000);need(polled>0,"bounded-control-wait");
    A27Message m;int fds[3];unsigned n=0;int rc=a27_recv(owner_socket,&m,fds,&n);
    if(rc==1||(rc<0&&(errno==ECONNRESET||errno==EPIPE))){quarantine_recovery();return 0;}
    need(rc==0,"bounded-message");
    if(m.type==A27_SOURCE){
      need(n==1&&m.index<3&&source[m.index]>=0&&!(source_mask&(1U<<m.index)),"source-descriptor");A27Source check;
      need(!a27_source(fds[0],root,m.index,&check)&&!memcmp(&check,&state.sources[m.index],sizeof(check)),"transferred-source-match");
      close(source[m.index]);source[m.index]=fds[0];source_count++;source_mask|=1U<<m.index;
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
        R402Operation op={.magic=0x41343032,.version=1,.category=object->category,
          .sourceToken=object->sourceToken,.epoch=object->epoch,.generation=object->generation,
          .reservation=object->reservation,.dev=object->dev,.ino=object->ino,
          .mount=object->mount,.maximum=object->maximum};
        r402_operation_pack(&reply,&op);
        need(!a27_send(owner_socket,&reply,&object->fd,1),"a402-native-created-fd-handoff");
        continue;
      }
    }else if(m.type==A30_SCRATCH_CREATE){
      need(engine_root_held39(),"a39-root-without-native-reservation");
      need(register_root30(&m,fds,n),cleanup_reason30);
      phase_event("before-reserve");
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
    }else if(m.type==A27_PHASE){
      need(!n,"phase-fds");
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

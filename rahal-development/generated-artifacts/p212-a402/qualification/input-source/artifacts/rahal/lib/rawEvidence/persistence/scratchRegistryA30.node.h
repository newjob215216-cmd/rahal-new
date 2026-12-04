/* Private bounded Scratch registry, owned by the early native Guardian.
 * Registration is exclusively from successful creation events, never scans.
 * Cooperative exclusive ownership, not protection from hostile same-UID code.
 * A separate durable record preserves original quarantine binary semantics. */
#ifndef RAHAL_SCRATCH_REGISTRY_A30
#define RAHAL_SCRATCH_REGISTRY_A30
#define A30_REGISTRY ".a30-scratch-registry"
#define A30_REGISTRY_TMP ".a30-scratch-registry.pending"
#define A30_OBJECTS 4
#include "scratchProgressA34.node.h"
#ifndef A30_TEST_POINT
#define A30_TEST_POINT(name) phase_event(name)
#endif
typedef struct {
  uint64_t dev,ino,mount,uid,gid,mode,links,initialSize;
} A30Identity;
typedef struct {
  A30Identity identity;
  char name[32],operation[24],role[32],finalDigest[65];
  pid_t creator;uint64_t creatorStart;
  unsigned openedFd,state; /* 1=live, 2=durable unlink intent, 3=unlinked */
  A34Progress progress34;
} A30Object;
typedef struct {
  uint32_t magic,version,count,removed;
  uint64_t sourceDev,sourceIno,ownerStart;
  pid_t owner;
  A30Identity parent,root;
  unsigned rootOpenedFd,parentOpenedFd;
  char rootOperation[24],rootRole[32];
  char name[96];
  A30Object objects[A30_OBJECTS];
  unsigned lifecycle34;uint64_t transition34;
} A30Registry;
static A30Registry registry30;
/* Never rewrite an incompatible, truncated or not-yet-validated recovery
 * record merely because its first word happened to contain the magic. */
static int registry_writable35=0;
static int registry_recovery_blocked35=0;
static int registry_published35=0;
static int object_fds30[A30_OBJECTS]={-1,-1,-1,-1};
/* A failed close may or may not have consumed the FD. Never retry its number
 * or let a later in-process completion turn that uncertainty into release.
 * A new recovery process must independently prove all former holders gone. */
static unsigned object_close_uncertain37[A30_OBJECTS];
static const char *cleanup_reason30="A30_CLEANUP_UNPROVED";
static int cleanup_refused30=0;
static int refuse30(const char *reason){cleanup_reason30=reason;return 0;}
static int identity30(int fd,A30Identity *id){
  struct stat st;struct statx sx;
  if(fstat(fd,&st)||st.st_size<0)return 0;
  memset(id,0,sizeof(*id));
  id->dev=st.st_dev;id->ino=st.st_ino;id->uid=st.st_uid;id->gid=st.st_gid;
  id->mode=st.st_mode;id->links=st.st_nlink;id->initialSize=st.st_size;
  if(syscall(SYS_statx,fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&sx)==0){
    if(sx.stx_mask&STATX_MNT_ID)id->mount=sx.stx_mnt_id;
  }else if(errno!=ENOSYS&&errno!=EINVAL)return 0;
  return 1;
}
static int same30(int fd,const A30Identity *saved,int directory){
  A30Identity got;if(!identity30(fd,&got))return 0;
  return got.dev==saved->dev&&got.ino==saved->ino&&got.mount==saved->mount&&
    got.uid==saved->uid&&got.gid==saved->gid&&got.mode==saved->mode&&
    (directory?S_ISDIR(got.mode):S_ISREG(got.mode))&&
    /* Some supported filesystems report one directory link, including a
     * nonempty directory. Regular-file single-link policy remains exact. */
    (directory?got.links>=1:got.links==1);
}
/* Every component is descriptor-relative and no-follow. No path traversal
 * fallback, including on systems without openat2. */
static int absolute_dir30(const char *path){
  if(!path||path[0]!='/'||strlen(path)>=4096)return -1;
  char copy[4096];snprintf(copy,sizeof(copy),"%s",path);
  int fd=open("/",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);if(fd<0)return -1;
  char *save=NULL,*part=strtok_r(copy+1,"/",&save);unsigned n=0;
  while(part){
    if(++n>128||!strcmp(part,".")||!strcmp(part,"..")){close(fd);return -1;}
    int next=openat(fd,part,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);close(fd);
    if(next<0)return -1;
    fd=next;part=strtok_r(NULL,"/",&save);
  }return fd;
}
/* Exact fixed-size registry I/O, not an unbounded retry loop. Positive short
 * transfers advance by their ACTUAL returned length; only EINTR is retried,
 * at most eight times. Persistence/close errors are never retried as success. */
static int registry_io37(int fd,void *buffer,size_t length,int writing){
  size_t at=0;unsigned interrupted=0;
  if(length>sizeof(A30Registry))return 0;
  while(at<length){
    ssize_t n=writing?pwrite(fd,(char*)buffer+at,length-at,(off_t)at):
      pread(fd,(char*)buffer+at,length-at,(off_t)at);
    if(n<0&&errno==EINTR&&interrupted++<8)continue;
    if(n<=0||(size_t)n>length-at)return 0;
    at+=(size_t)n;
  }
  return 1;
}
static int registry_save30(void){
  if(!registry_writable35||registry_recovery_blocked35||registry30.magic!=0x41333052||registry30.version!=2)
    return refuse30("A35_REGISTRY_NOT_WRITABLE_QUARANTINED");
  if(!registry_published35){
    struct stat existing;
    if(!fstatat(root,A30_REGISTRY,&existing,AT_SYMLINK_NOFOLLOW)||errno!=ENOENT){
      registry_recovery_blocked35=1;
      return refuse30("A35_EXISTING_REGISTRY_REQUIRES_RECOVERY");
    }
  }else{
    int prior=openat(root,A30_REGISTRY,O_RDONLY|O_NONBLOCK|O_NOFOLLOW|O_CLOEXEC);
    uint32_t header[2]={0};struct stat current;
    int valid=prior>=0&&!fstat(prior,&current)&&S_ISREG(current.st_mode)&&
      current.st_size==sizeof(registry30)&&current.st_nlink==1&&current.st_uid==geteuid()&&
      (current.st_mode&0777)==0600&&pread(prior,header,sizeof(header),0)==sizeof(header)&&
      header[0]==0x41333052&&header[1]==2;
    if(prior>=0)close(prior);
    if(!valid){registry_recovery_blocked35=1;return refuse30("A35_REGISTRY_REPLACEMENT_QUARANTINED");}
  }
  int fd=openat(root,A30_REGISTRY_TMP,O_WRONLY|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);
  if(fd<0)return refuse30("A30_REGISTRY_DURABILITY");
  int good=registry_io37(fd,&registry30,sizeof(registry30),1)&&!fsync(fd);
  if(close(fd))good=0;
  int published=good?(int)syscall(SYS_renameat2,root,A30_REGISTRY_TMP,root,A30_REGISTRY,
    registry_published35?0U:1U):-1; /* RENAME_NOREPLACE on first publication */
  if(!good||published||fsync(root)){
    registry_recovery_blocked35=1;
    return refuse30("A30_REGISTRY_DURABILITY");
  }
  registry_published35=1;
  return 1;
}
static int register_root30(const A27Message *m,const int *fds,unsigned n){
  if(n!=2||scratch>=0||registry30.magic||m->owner!=state.owner||
    !memchr(m->path,0,sizeof(m->path))||
    strncmp(m->path,"rahal-v2-stage-",15)||strchr(m->path,'/')||
    strlen(m->path)>=sizeof(registry30.name))
    return refuse30("A30_ROOT_CREATION_EVENT");
  A30Identity parent,dir;struct stat named;
  if(!identity30(fds[0],&parent)||!identity30(fds[1],&dir)||
    parent.dev!=state.stageDev||parent.ino!=state.stageIno||
    !S_ISDIR(dir.mode)||(dir.mode&0777)!=0700||dir.uid!=geteuid()||
    fstatat(fds[0],m->path,&named,AT_SYMLINK_NOFOLLOW)||
    named.st_dev!=dir.dev||named.st_ino!=dir.ino||dir.dev!=parent.dev||dir.mount!=parent.mount)
    return refuse30("A30_ROOT_CREATION_IDENTITY");
  registry30=(A30Registry){.magic=0x41333052,.version=2,.sourceDev=state.rootDev,
    .sourceIno=state.rootIno,.owner=state.owner,.ownerStart=state.ownerStart,.parent=parent,.root=dir,
    .rootOpenedFd=m->originalFd,.parentOpenedFd=m->index,.lifecycle34=A34_REGISTERED};
  registry_writable35=1;
  snprintf(registry30.rootOperation,sizeof(registry30.rootOperation),"mkdirat+openat");
  snprintf(registry30.rootRole,sizeof(registry30.rootRole),"private-Scratch-root");
  snprintf(registry30.name,sizeof(registry30.name),"%s",m->path);
  scratch=fds[1];close(fds[0]);
  /* Registration precedes possible cleanup; namespace durability additionally
   * needs the actual creation parent synced, not just the registry parent. */
  if(!registry_save30())return 0;
  if(fsync(stage))return refuse30("A37_ROOT_CREATION_PARENT_SYNC_UNCERTAIN");
  return 1;
}
static int role30(const char *name){
  for(unsigned n=0;n<3;n++)if(!strcmp(name,a27_names[n]))return (int)n;
  return !strcmp(name,"catalog.sqlite-journal")?3:-1;
}
static int register_file30(const A27Message *m,const int *fds,unsigned n){
  int role=memchr(m->path,0,sizeof(m->path))?role30(m->path):-1;
  if(n!=1||scratch<0||role<0||registry30.count>=A30_OBJECTS||m->owner!=state.owner||
    (m->index&(O_CREAT|O_EXCL))!=(O_CREAT|O_EXCL)||registry30.removed)
    return refuse30("A30_FILE_CREATION_EVENT");
  for(unsigned k=0;k<registry30.count;k++)if(!strcmp(registry30.objects[k].name,m->path))
    return refuse30("A30_DUPLICATE_REGISTRATION");
  A30Identity id;struct stat named;
  if(!identity30(fds[0],&id)||!S_ISREG(id.mode)||id.links!=1||
    (id.mode&0777)!=0600||id.uid!=geteuid()||id.initialSize!=0||
    id.dev!=registry30.root.dev||id.mount!=registry30.root.mount||
    fstatat(scratch,m->path,&named,AT_SYMLINK_NOFOLLOW)||named.st_ino!=id.ino||named.st_dev!=id.dev)
    return refuse30("A30_FILE_CREATION_IDENTITY");
  unsigned at=registry30.count++;
  A30Object *o=&registry30.objects[at];
  *o=(A30Object){.identity=id,.creator=state.owner,.creatorStart=state.ownerStart,.openedFd=m->originalFd,.state=1};
  o->progress34.phase=A34_REGISTERED;
  snprintf(o->name,sizeof(o->name),"%s",a27_names[role<3?role:0]);
  if(role==3)snprintf(o->name,sizeof(o->name),"catalog.sqlite-journal");
  snprintf(o->operation,sizeof(o->operation),"open(O_CREAT|O_EXCL)");
  snprintf(o->role,sizeof(o->role),"%s",role==0?"copied-MAIN":role==1?"copied-WAL":role==2?"reconstructed-SHM":"SQLite-journal");
  object_fds30[at]=fds[0];
  if(fsync(scratch))return refuse30("A35_REGISTERED_FILE_DIRECTORY_SYNC_UNCERTAIN");
  dprintf(1,"{\"event\":\"scratch-object-registered\",\"name\":\"%s\",\"inode\":%llu,\"openedFd\":%u,\"creator\":%ld,\"initialSize\":0}\n",
    o->name,(unsigned long long)id.ino,o->openedFd,(long)o->creator);
  return registry_save30();
}
/* Every copy intent is fsynced before the Owner is allowed to write. Only a
 * transferred descriptor matching a registered object can update this state.
 * A lost completion retains an in-flight intent for quarantine/recovery. */
static int copy_progress34(const A27Message *m,const int *fds,unsigned n){
  if(n!=1||m->owner!=state.owner||registry30.removed||registry30.count>A30_OBJECTS||
    !memchr(m->phase,0,sizeof(m->phase))||
    registry30.lifecycle34>=A34_CLOSE_UNCERTAIN||registry30.transition34==UINT64_MAX)
    return refuse30("A34_COPY_MESSAGE");
  A30Object *o=NULL;unsigned object_index=A30_OBJECTS;
  for(unsigned k=0;k<registry30.count;k++)if(registry30.objects[k].openedFd==m->originalFd&&
    same30(fds[0],&registry30.objects[k].identity,0)){o=&registry30.objects[k];object_index=k;}
  if(!o)return refuse30("A34_UNREGISTERED_COPY_DESCRIPTOR");
  int role=role30(o->name);
  if(role<0||role>2||(role==2&&m->type!=A34_RESERVE_IO))return refuse30("A34_COPY_ROLE");
  if(m->type==A34_RESERVE_IO){
    if(registry30.transition34||m->offset34)return refuse30("A34_ALLOCATION_AFTER_COPY_OR_OFFSET");
    uint64_t maximum=role==2?4194304:state.sources[role].size;
    if(!strcmp(m->phase,"allocation-entry")){
      if((role==2&&(m->bytes34<32768||m->bytes34%32768))||
        (role<2&&m->bytes34!=maximum)||!allocation_entry34(&o->progress34,m->bytes34,maximum))
        return refuse30("A34_ALLOCATION_RANGE");
    }else if(!strcmp(m->phase,"allocation-exit")){
      if(!allocation_exit34(&o->progress34,m->error34))return refuse30("A34_ALLOCATION_COMPLETION");
    }else return refuse30("A34_ALLOCATION_STAGE");
  }else if(!strcmp(m->phase,"copy-entry")){
    if(!progress_entry34(&o->progress34,m->offset34,m->bytes34,state.sources[role].size))
      return refuse30("A34_COPY_RANGE_OR_SEQUENCE");
  }else if(!strcmp(m->phase,"copy-exit")){
    if(!progress_exit34(&o->progress34,m->bytes34,m->error34))return refuse30("A34_COPY_COMPLETION");
  }else return refuse30("A34_COPY_STAGE");
  struct stat st;if(fstat(fds[0],&st)||st.st_blocks<0||st.st_size<0)return refuse30("A34_COPY_ALLOCATION");
  o->progress34.observedLogicalBytes=(uint64_t)st.st_size;
  o->progress34.allocatedBlocks=(uint64_t)st.st_blocks;
  registry30.lifecycle34=o->progress34.phase;
  if(m->type==A34_COPY_IO)registry30.transition34++;
  /* This transferred duplicate is also a live holder. Failure cannot be
   * acknowledged as durable progress or retried against a reused FD number.
   * Persist uncertainty where possible; failed persistence already blocks
   * recovery/release. ABI V2 is unchanged. A new process must re-prove all
   * holders gone; this flag is never cleared by a same-process retry. */
  if(close(fds[0])){
    object_close_uncertain37[object_index]=1;
    registry30.lifecycle34=A34_CLOSE_UNCERTAIN;
    (void)registry_save30();
    return refuse30("A38_PROGRESS_DESCRIPTOR_CLOSE_UNCERTAIN");
  }
  return registry_save30();
}
static int copied_lifecycle30(void){
  unsigned mask=0;
  for(unsigned k=0;k<registry30.count;k++){
    A30Object *o=&registry30.objects[k];int role=role30(o->name);
    if(role<0||role>2||!same30(object_fds30[k],&o->identity,0))return refuse30("A30_COPY_LIFECYCLE");
    mask|=1u<<role;
    if(role<2){
      struct stat st;
      if(fstat(object_fds30[k],&st)||st.st_size!=(off_t)state.sources[role].size||
        a27_digest(object_fds30[k],o->finalDigest)||strcmp(o->finalDigest,state.sources[role].sha))
        return refuse30("A30_COPY_LIFECYCLE_DIGEST");
      if(o->progress34.inFlight||o->progress34.allocationInFlight||o->progress34.lastErrno||o->progress34.allocationErrno||
        o->progress34.fallocationSuccessfulBytes!=state.sources[role].size||
        o->progress34.writtenEnd!=state.sources[role].size)return refuse30("A34_COPY_COVERAGE_UNPROVED");
      /* Write completion is not durability. Failure/EINTR leaves the copy
       * obligation outstanding; never retry an ambiguous persistence result. */
      if(fdatasync(object_fds30[k])||!same30(object_fds30[k],&o->identity,0)||
        a27_digest(object_fds30[k],o->finalDigest)||strcmp(o->finalDigest,state.sources[role].sha))
        return refuse30("A35_COPY_SYNC_OR_POST_SYNC_IDENTITY_UNCERTAIN");
      o->progress34.phase=A34_COPY_VERIFIED;
    }else{
      struct stat st;if(fstat(object_fds30[k],&st)||st.st_size<32768||st.st_size>4194304||st.st_size%32768)
        return refuse30("A30_SHM_LIFECYCLE_EXTENT");
    }
  }
  if(!(mask&1)||((mask&2)!=0)!=(state.sources[1].ino!=0))return refuse30("A30_COPY_LIFECYCLE_INVENTORY");
  if(fsync(scratch))return refuse30("A35_COPY_DIRECTORY_SYNC_UNCERTAIN");
  dprintf(1,"{\"event\":\"A35-copy-durability\",\"mask\":%u,\"dataSynced\":true,\"directorySynced\":true,\"sourceChecked\":true,\"capacityStatus\":\"NOT_RESERVED\"}\n",mask);
  registry30.lifecycle34=A34_COPY_VERIFIED;return registry_save30();
}
static int root_intact30(void){
  int parent=absolute_dir30(state.stage);struct stat named;
  int good=parent>=0&&same30(parent,&registry30.parent,1)&&same30(stage,&registry30.parent,1)&&
    same30(scratch,&registry30.root,1)&&
    !fstatat(stage,registry30.name,&named,AT_SYMLINK_NOFOLLOW)&&
    named.st_dev==registry30.root.dev&&named.st_ino==registry30.root.ino&&S_ISDIR(named.st_mode);
  if(parent>=0)close(parent);
  return good?1:refuse30("A30_ROOT_OR_PARENT_REPLACED");
}
static int enumerate30(int require_empty){
  int fd=openat(scratch,".",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
  if(fd<0)return refuse30("A30_ENUMERATION_OPEN");
  DIR *dir=fdopendir(fd);if(!dir){close(fd);return refuse30("A30_ENUMERATION_OPEN");}
  unsigned mask=0,count=0;struct dirent *entry;int good=1;
  errno=0;
  while((entry=readdir(dir))){
    if(!strcmp(entry->d_name,".")||!strcmp(entry->d_name,".."))continue;
    A30_TEST_POINT("cleanup-enumeration-entry");
    if(++count>A30_OBJECTS||require_empty){good=refuse30("A30_UNEXPECTED_ENTRY");break;}
    unsigned k;for(k=0;k<registry30.count;k++)if(!strcmp(entry->d_name,registry30.objects[k].name))break;
    if(k==registry30.count||registry30.objects[k].state==3||(mask&(1u<<k))){
      good=refuse30("A30_UNREGISTERED_ENTRY");break;
    }
    struct stat s;if(fstatat(scratch,entry->d_name,&s,AT_SYMLINK_NOFOLLOW)||
      !S_ISREG(s.st_mode)||s.st_nlink!=1||
      s.st_dev!=registry30.objects[k].identity.dev||s.st_ino!=registry30.objects[k].identity.ino){
      good=refuse30("A30_REGISTERED_OBJECT_CHANGED");break;
    }mask|=1u<<k;errno=0;
  }
  if(good&&errno)good=refuse30("A30_ENUMERATION_READ");
  closedir(dir);
  if(good&&!require_empty)for(unsigned k=0;k<registry30.count;k++){
    if(!(mask&(1u<<k))&&registry30.objects[k].state==1)return refuse30("A30_REGISTERED_OBJECT_MISSING");
  }return good;
}
static int owner_fds_closed30(int recovering){
  if(recovering)return 1; /* caller already proved actual owner death/reap */
  char path[128],link[4096],prefix[4096];
  if(snprintf(prefix,sizeof(prefix),"%s/%s/",state.stage,registry30.name)>=(int)sizeof(prefix))
    return refuse30("A30_FD_SCAN_PATH");
  snprintf(path,sizeof(path),"/proc/%ld/fd",(long)state.owner);
  DIR *dir=opendir(path);if(!dir)return refuse30("A30_FD_SCAN");
  struct dirent *entry;unsigned count=0;int good=1;
  errno=0;
  while((entry=readdir(dir))){
    if(entry->d_name[0]=='.')continue;
    if(++count>128){good=refuse30("A30_FD_SCAN_LIMIT");break;}
    char file[512];snprintf(file,sizeof(file),"%s/%s",path,entry->d_name);
    ssize_t n=readlink(file,link,sizeof(link)-1);
    if(n<0){good=refuse30("A30_FD_SCAN");break;}
    link[n]=0;struct stat s;
    if(!strncmp(link,prefix,strlen(prefix))){good=refuse30("A30_OPEN_SCRATCH_DESCRIPTOR");break;}
    if(stat(file,&s)){good=refuse30("A37_FD_IDENTITY_UNOBSERVED");break;}
    for(unsigned k=0;k<registry30.count;k++)
      if(s.st_dev==registry30.objects[k].identity.dev&&s.st_ino==registry30.objects[k].identity.ino)
        good=refuse30("A30_OPEN_SCRATCH_DESCRIPTOR");
    if(!good)break;
    errno=0;
  }
  if(good&&errno)good=refuse30("A37_FD_ENUMERATION_INCOMPLETE");
  if(closedir(dir)&&good)good=refuse30("A37_FD_DIRECTORY_CLOSE_UNCERTAIN");
  return good;
}
/* Internal Guardian completion, never an admission API. A state=2 durable
 * intent remains charged until absence, sync, own-FD close and journal commit. */
static int complete_unlink36(unsigned k){
  if(k>=registry30.count||registry30.objects[k].state!=2||scratch<0)
    return refuse30("A361_UNLINK_COMPLETION_STATE");
  if(object_close_uncertain37[k])return refuse30("A37_PRIOR_OBJECT_CLOSE_UNCERTAIN");
  A30Object *o=&registry30.objects[k];struct stat named;
  if(!fstatat(scratch,o->name,&named,AT_SYMLINK_NOFOLLOW)||errno!=ENOENT)
    return refuse30("A361_UNLINK_ABSENCE_UNPROVED");
  if(object_fds30[k]>=0){
    struct stat held;
    if(fstat(object_fds30[k],&held)||held.st_nlink!=0||
      held.st_dev!=o->identity.dev||held.st_ino!=o->identity.ino)
      return refuse30("A361_UNLINK_PIN_IDENTITY");
  }
  if(fsync(scratch))return refuse30("A361_UNLINK_DIRECTORY_SYNC");
  if(object_fds30[k]>=0){
    int closing=object_fds30[k];object_fds30[k]=-1;
    if(close(closing)){
      object_close_uncertain37[k]=1;
      return refuse30("A361_OBJECT_CLOSE_UNCERTAIN");
    }
  }
  o->state=3;
  return registry_save30();
}
static int cleanup30(int recovering){
  if(registry_recovery_blocked35)return refuse30("A35_INCOMPATIBLE_REGISTRY_LEASE_RETAINED");
  for(unsigned k=0;k<A30_OBJECTS;k++)
    if(object_close_uncertain37[k])return refuse30("A37_PRIOR_OBJECT_CLOSE_UNCERTAIN");
  if(cleanup_refused30&&!recovering)return refuse30("A30_PRIOR_CLEANUP_REFUSAL");
  if(!registry30.magic)return refuse30("A30_REGISTRY_REQUIRED");
  if(!intact())return refuse30("A30_SOURCE_NOT_INTACT");
  if(!work_empty(0)||!auxiliary_empty(0)||!owner_children_empty())
    return refuse30("A30_WORK_NOT_REAPED");
  if(registry30.removed!=1){registry30.lifecycle34=A34_CLOSE_UNCERTAIN;if(!registry_save30())return 0;}
  if(!owner_fds_closed30(recovering))return 0;
  if(registry30.removed==1)return 1;
  if(!root_intact30()||!enumerate30(0))return 0;
  registry30.lifecycle34=A34_CLEANING;if(!registry_save30())return 0;
  A30_TEST_POINT("cleanup-enumerated");
  /* Validate every live descriptor and lifecycle before deleting any object. */
  for(unsigned k=0;k<registry30.count;k++){
    A30Object *o=&registry30.objects[k];if(o->state==3)continue;
    if(o->state==2&&object_fds30[k]<0)continue; /* durable prior unlink intent */
    if(!same30(object_fds30[k],&o->identity,0))return refuse30("A30_PINNED_OBJECT_CHANGED");
    char digest[65];if(a27_digest(object_fds30[k],digest))return refuse30("A30_FINAL_LIFECYCLE_DIGEST");
    if(o->finalDigest[0]&&strcmp(digest,o->finalDigest))return refuse30("A30_FINAL_CONTENT_CHANGED");
    snprintf(o->finalDigest,sizeof(o->finalDigest),"%s",digest);
  }
  if(!registry_save30())return 0;
  for(unsigned k=0;k<registry30.count;k++){
    A30Object *o=&registry30.objects[k];if(o->state==3)continue;
    struct stat entry;
    if(fstatat(scratch,o->name,&entry,AT_SYMLINK_NOFOLLOW)){
      if(errno==ENOENT&&recovering&&o->state==2){
        if(!complete_unlink36(k))return 0;
        continue;
      }
      return refuse30("A30_REGISTERED_OBJECT_MISSING");
    }
    if(!root_intact30()||!same30(object_fds30[k],&o->identity,0)||
      entry.st_dev!=o->identity.dev||entry.st_ino!=o->identity.ino||entry.st_nlink!=1)
      return refuse30("A30_PRE_UNLINK_IDENTITY");
    o->state=2;if(!registry_save30())return 0;
    if(unlinkat(scratch,o->name,0))return refuse30("A30_UNLINK_FAILED");
    struct stat pinned;if(fstat(object_fds30[k],&pinned)||pinned.st_nlink!=0)return refuse30("A30_UNLINK_IDENTITY");
    A30_TEST_POINT("cleanup-unlink-before-commit"); /* durable intent; unlink happened; completion not committed */
    /* Retain state=2 until namespace durability AND the Guardian's own pinned
     * FD closure. st_nlink==0 with an open FD is not physical block release. */
    if(!complete_unlink36(k))return 0;
    dprintf(1,"{\"event\":\"scratch-registered-unlink\",\"name\":\"%s\",\"inode\":%llu}\n",o->name,(unsigned long long)o->identity.ino);
    A30_TEST_POINT("cleanup-after-unlink");
  }
  A30_TEST_POINT("cleanup-before-rmdir");
  if(!enumerate30(1)||!root_intact30())return 0;
  if(fsync(scratch))return refuse30("A30_FINAL_DIRECTORY_SYNC");
  registry30.removed=2;if(!registry_save30())return 0; /* durable root unlink intent */
  if(close(scratch)){scratch=-1;return refuse30("A30_ROOT_CLOSE");}scratch=-1;
  if(unlinkat(stage,registry30.name,AT_REMOVEDIR)||fsync(stage))return refuse30("A30_ROOT_REMOVE");
  struct stat gone;if(!fstatat(stage,registry30.name,&gone,AT_SYMLINK_NOFOLLOW)||errno!=ENOENT)
    return refuse30("A30_ROOT_NOT_GONE");
  for(unsigned k=0;k<registry30.count;k++)
    if(object_fds30[k]>=0||object_close_uncertain37[k])return refuse30("A361_RELEASE_WITH_OPEN_OBJECT");
  registry30.removed=1;registry30.lifecycle34=A34_RELEASED;if(!registry_save30())return 0;
  dprintf(1,"{\"event\":\"scratch-cleaned-native\",\"registeredObjects\":%u,\"recursive\":false,\"directoryFsynced\":true,\"parentFsynced\":true}\n",registry30.count);
  return 1;
}
static int registry_restore30(void){
  registry_writable35=0;registry_recovery_blocked35=0;registry_published35=0;
  int fd=openat(root,A30_REGISTRY,O_RDONLY|O_NONBLOCK|O_NOFOLLOW|O_CLOEXEC);struct stat st;
  if(fd<0){
    if(errno==ENOENT)return 1;
    registry_recovery_blocked35=1;return refuse30("A30_REGISTRY_OPEN");
  }
  registry_recovery_blocked35=1;
  uint32_t header[2]={0};
  if(pread(fd,header,sizeof(header),0)!=sizeof(header)||header[0]!=0x41333052){
    close(fd);return refuse30("A35_REGISTRY_HEADER_QUARANTINED");
  }
  if(header[1]!=2){
    close(fd);
    dprintf(2,"{\"event\":\"registry-incompatible-quarantined\",\"observedABI\":%u,\"supportedABI\":2,\"rewritten\":false,\"deleted\":false}\n",header[1]);
    return refuse30(header[1]==1?"A35_REGISTRY_ABI_V1_QUARANTINED":"A35_REGISTRY_ABI_UNKNOWN_QUARANTINED");
  }
  A30Registry candidate;
  int good=!fstat(fd,&st)&&S_ISREG(st.st_mode)&&st.st_size==sizeof(registry30)&&st.st_nlink==1&&
    st.st_uid==geteuid()&&(st.st_mode&0777)==0600&&registry_io37(fd,&candidate,sizeof(candidate),0);
  if(close(fd))good=0;
  if(!good)return refuse30("A35_REGISTRY_TRUNCATED_OR_METADATA_QUARANTINED");
  registry30=candidate;
  if(!good||registry30.magic!=0x41333052||registry30.version!=2||registry30.count>A30_OBJECTS||
    registry30.sourceDev!=state.rootDev||registry30.sourceIno!=state.rootIno||
    registry30.owner!=state.owner||registry30.ownerStart!=state.ownerStart||
    !memchr(registry30.name,0,sizeof(registry30.name))||strchr(registry30.name,'/')||
    strncmp(registry30.name,"rahal-v2-stage-",15))return refuse30("A30_REGISTRY_INVALID");
  if(registry30.removed>2||registry30.lifecycle34<A34_REGISTERED||registry30.lifecycle34>A34_RELEASED)
    return refuse30("A30_REGISTRY_ROOT_STATE");
  for(unsigned k=0;k<registry30.count;k++){
    A30Object *o=&registry30.objects[k];
    if(!memchr(o->name,0,sizeof(o->name))||!memchr(o->finalDigest,0,sizeof(o->finalDigest))||
      o->state<1||o->state>3)return refuse30("A30_REGISTRY_OBJECT_INVALID");
    const A34Progress *progress=&registry30.objects[k].progress34;
    int role=role30(registry30.objects[k].name);
    if(role<0||role>2||progress->phase<A34_REGISTERED||progress->phase>A34_RELEASED||
      progress->inFlight>1||progress->allocationInFlight>1||
      ((progress->inFlight||progress->allocationInFlight)&&progress->phase!=A34_COPY_INTENT)||
      (progress->inFlight&&progress->allocationInFlight)||progress->allocationErrno>4095)
      return refuse30("A34_RECOVERY_PROGRESS_STATE");
    if(role<2&&(progress->writtenEnd>state.sources[role].size||
      progress->pendingOffset>state.sources[role].size||
      progress->pendingBytes>state.sources[role].size-progress->pendingOffset))
      return refuse30("A34_RECOVERY_PROGRESS_RANGE");
    for(unsigned j=0;j<k;j++)if(!strcmp(o->name,registry30.objects[j].name))return refuse30("A30_REGISTRY_DUPLICATE");
    if(registry30.removed&&o->state!=3)return refuse30("A35_REMOVED_ROOT_WITH_LIVE_OBLIGATION");
  }
  if(!same30(stage,&registry30.parent,1))return refuse30("A37_RECOVERY_PARENT_IDENTITY");
  if(registry30.removed==1){
    struct stat named;
    if(registry30.lifecycle34!=A34_RELEASED||
      !fstatat(stage,registry30.name,&named,AT_SYMLINK_NOFOLLOW)||errno!=ENOENT||fsync(stage))
      return refuse30("A37_RELEASED_ROOT_ABSENCE_UNPROVED");
    registry_writable35=1;registry_published35=1;registry_recovery_blocked35=0;return 1;
  }
  scratch=openat(stage,registry30.name,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
  if(scratch<0&&errno==ENOENT&&registry30.removed==2){
    if(fsync(stage))return refuse30("A30_PARENT_SYNC");
    registry_writable35=1;registry_published35=1;registry_recovery_blocked35=0;
    registry30.removed=1;registry30.lifecycle34=A34_RELEASED;return registry_save30();
  }
  if(scratch<0||!root_intact30())return refuse30("A30_RECOVERY_ROOT");
  for(unsigned k=0;k<registry30.count;k++){
    A30Object *o=&registry30.objects[k];
    if(o->state==3)continue;
    object_fds30[k]=openat(scratch,o->name,O_RDONLY|O_NOFOLLOW|O_CLOEXEC|O_NONBLOCK);
    if(object_fds30[k]<0&&!(errno==ENOENT&&o->state==2))return refuse30("A30_RECOVERY_OBJECT_MISSING");
  }
  registry_writable35=1;registry_published35=1;registry_recovery_blocked35=0;return 1;
}
#endif

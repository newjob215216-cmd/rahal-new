/* Native range reservation on exact registered FDs, scoped to their visible
 * filesystem only. No VFS retrofit, second SQLite engine, provider quota
 * claim, or release based on pathname/unlink alone. */
#ifndef RAHAL_SCRATCH_RESERVATION39
#define RAHAL_SCRATCH_RESERVATION39
#include "resourceAdmissionA39.node.h"
#include <sys/statvfs.h>
#include <linux/falloc.h>
enum {R39_MAIN=0,R39_WAL,R39_SHM,R39_SQLITE_TEMP,R39_WORKER_FILES,R39_SCRATCH,
  R39_REGISTRY,R39_CLEANUP_JOURNAL,R39_RECOVERY,R39_OTHER};
typedef struct {
  uint64_t reservation,dev,ino,mount,bytes,rounded,blocksBefore,blocksAfter;
  int fd,allocationError;unsigned mountValid,rangeAllocated;
} R39Extent;
static inline int r39_round(uint64_t bytes,uint64_t unit,uint64_t *rounded){
  if(!unit||bytes>UINT64_MAX-(unit-1))return 0;
  *rounded=((bytes+unit-1)/unit)*unit;return 1;
}
static inline int r39_extent(R39Ledger *l,int fd,unsigned category,uint64_t bytes,
  uint64_t object,uint64_t epoch,R39Extent *out){
  if(!out||category>=R39_CATEGORIES||bytes>4194304)return R39_BAD_STATE;
  struct stat st,after;struct statvfs fs;struct statx sx={0},ax={0};
  if(fstat(fd,&st)||!S_ISREG(st.st_mode)||st.st_nlink!=1||st.st_size!=0||st.st_blocks<0||
    fstatvfs(fd,&fs)||!fs.f_frsize||(fs.f_flag&ST_RDONLY)||
    syscall(SYS_statx,fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_BASIC_STATS|STATX_MNT_ID,&sx)||
    !(sx.stx_mask&STATX_MNT_ID))return R39_BAD_STATE;
  uint64_t rounded,request[R39_DOMAINS][R39_CATEGORIES]={{0}};
  if(!r39_round(bytes,fs.f_frsize,&rounded))return R39_BAD_STATE;
  request[R39_STORAGE][category]=rounded;
  uint64_t id=0;int rc=r39_reserve(l,object,epoch,request,&id);if(rc)return rc;
  memset(out,0,sizeof(*out));
  *out=(R39Extent){.reservation=id,.dev=st.st_dev,.ino=st.st_ino,.mount=sx.stx_mnt_id,
    .bytes=bytes,.rounded=rounded,.fd=fd,.blocksBefore=(uint64_t)st.st_blocks,.mountValid=1};
  /* KEEP_SIZE reserves covered filesystem extents before writes. It is not
   * an outer-provider reservation or proof of COW/metadata headroom. */
  int error=bytes&&fallocate(fd,FALLOC_FL_KEEP_SIZE,0,(off_t)bytes)?errno:0;
  out->allocationError=error;
  if(error||fstat(fd,&after)||after.st_size!=st.st_size||after.st_dev!=st.st_dev||
    after.st_ino!=st.st_ino||after.st_nlink!=1||after.st_blocks<0||
    syscall(SYS_statx,fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&ax)||
    !(ax.stx_mask&STATX_MNT_ID)||ax.stx_mnt_id!=sx.stx_mnt_id){
    (void)r39_quarantine(l,id);return R39_BAD_STATE;
  }
  out->blocksAfter=(uint64_t)after.st_blocks;
  if(bytes&&out->blocksAfter<(rounded/512+(rounded%512!=0))){
    (void)r39_quarantine(l,id);return R39_BAD_STATE;
  }
  out->rangeAllocated=1;return R39_OK;
}
/* Fixed snapshot journal. Only native-owned directory FDs and dedicated
 * names. V1 historical registry/marker bytes are never rewritten.
 * Failure leaves retained pending/current evidence; never unlink it blindly. */
typedef struct {R39Ledger ledger;char sha256[65];} R39Journal;
static inline int r39_io(int fd,void *p,size_t size,int writing){
  size_t at=0;unsigned retries=0;
  while(at<size){
    ssize_t n=writing?pwrite(fd,(char*)p+at,size-at,(off_t)at):pread(fd,(char*)p+at,size-at,(off_t)at);
    if(n<0&&errno==EINTR&&retries++<8)continue;
    if(n<=0||(size_t)n>size-at)return 0;
    at+=(size_t)n;
  }return 1;
}
static inline int r39_journal(int dir,R39Ledger *l){
  if(!r39_owner(l))return 0;
  R39Journal image;memset(&image,0,sizeof(image));image.ledger=*l;
  A24Sha h;a24sha_init(&h);a24sha_update(&h,(const unsigned char *)&image.ledger,sizeof(image.ledger));a24sha_final(&h,image.sha256);
  int fd=openat(dir,".a39-reservations.pending",O_WRONLY|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);
  if(fd<0)return 0;
  int written=r39_io(fd,&image,sizeof(image),1),synced=written&&!fsync(fd);
  int closed=close(fd)==0; /* exactly one close, never retry */
  if(!synced||!closed)return 0;
  if(renameat(dir,".a39-reservations.pending",dir,".a39-reservations")||fsync(dir))return 0;
  return 1;
}
static inline int r39_restore(int dir,R39Ledger *out){
  int fd=openat(dir,".a39-reservations",O_RDONLY|O_NONBLOCK|O_NOFOLLOW|O_CLOEXEC);
  if(fd<0)return 0;
  struct stat st;R39Journal image;char digest[65];memset(&image,0,sizeof(image));
  int good=!fstat(fd,&st)&&S_ISREG(st.st_mode)&&st.st_nlink==1&&st.st_uid==geteuid()&&
    st.st_size==(off_t)sizeof(image)&&r39_io(fd,&image,sizeof(image),0);
  if(close(fd))good=0;
  if(!good||image.ledger.magic!=0x5233394c||image.ledger.version!=1)return 0;
  A24Sha h;a24sha_init(&h);a24sha_update(&h,(const unsigned char *)&image.ledger,sizeof(image.ledger));a24sha_final(&h,digest);
  if(memcmp(digest,image.sha256,sizeof(digest)))return 0;
  /* This is immutable recovery inventory, not admission/release authority.
   * Keep prior Guardian PID; mutation APIs refuse in a replacement process.
   * Never rewrite or normalize the on-disk bytes during observation. */
  *out=image.ledger;
  out->guardian=-1; /* recovery observation can NEVER become a live issuer */
  for(unsigned i=0;i<R39_SLOTS;i++)if(out->obligations[i].state==R39_HELD)
    out->obligations[i].state=R39_QUARANTINED;
  return 1;
}
#endif

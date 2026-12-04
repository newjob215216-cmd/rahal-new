/* Linux public PROCMAP_QUERY UAPI (fs.h, 104-byte ABI).
 * A query is a self-consistent kernel VMA snapshot, NOT an OFD/mount receipt.
 * No pathname/hash/dev-number reinterpretation repairs a mismatch.
 * Caller must hold the task's whole-mm mutation scope and its pinned file. */
#ifndef RAHAL_KERNEL_MAPPING402
#define RAHAL_KERNEL_MAPPING402
#include <sys/ioctl.h>
typedef struct {
  uint64_t size,flags,address,start,end,permissions,pageSize,offset,inode;
  uint32_t major,minor,nameSize,buildSize;uint64_t nameAddress,buildAddress;
} R402Procmap;
_Static_assert(sizeof(R402Procmap)==104,"Linux PROCMAP_QUERY ABI");
typedef struct {
  R402Procmap vma;
  uint64_t fileInode,fileMount;unsigned fileMajor,fileMinor;
  int queryErrno,metadataValid,inodeDeviceMatched;
} R402KernelMapping;
static inline int r402_kernel_mapping(pid_t tid,uint64_t address,int pinned,R402KernelMapping *out){
  memset(out,0,sizeof(*out));uint64_t epoch=a27_start(tid);
  struct stat st;struct statx sx={0};
  if(!epoch||fstat(pinned,&st)||!S_ISREG(st.st_mode)||
    syscall(SYS_statx,pinned,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&sx)||
    !(sx.stx_mask&STATX_MNT_ID)){out->queryErrno=EINVAL;return 0;}
  out->fileInode=st.st_ino;out->fileMajor=major(st.st_dev);out->fileMinor=minor(st.st_dev);
  out->fileMount=sx.stx_mnt_id;
  char path[80];snprintf(path,sizeof(path),"/proc/%ld/maps",(long)tid);
  int fd=open(path,O_RDONLY|O_CLOEXEC|O_NOFOLLOW);
  if(fd<0){out->queryErrno=errno;return 0;}
  out->vma=(R402Procmap){.size=sizeof(R402Procmap),.flags=0x20,.address=address};
  int rc=ioctl(fd,_IOWR('f',17,R402Procmap),&out->vma),saved=errno;
  int closed=close(fd);
  if(rc||closed){out->queryErrno=rc?saved:EIO;return 0;}
  R402Procmap *v=&out->vma;
  if(a27_start(tid)!=epoch||v->start>address||v->end<=address||v->start>=v->end||
    !v->inode||!v->pageSize||(v->pageSize&(v->pageSize-1))||
    (v->permissions&~UINT64_C(15))){out->queryErrno=EPROTO;return 0;}
  out->metadataValid=1;
  out->inodeDeviceMatched=v->inode==out->fileInode&&v->major==out->fileMajor&&v->minor==out->fileMinor;
  return out->inodeDeviceMatched;
}
#endif

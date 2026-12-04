/* Linux backend only. Descriptor-relative source pinning; no creation, writes,
 * mount changes, /proc/map_files fallback, or device-ID normalization.
 * A successful pin proves this filesystem object, NOT the backing of a VMA
 * nor external provider capacity. Callers still require a trusted lease.
 */
#ifndef RAHAL_INSPECTION_PATH408
#define RAHAL_INSPECTION_PATH408
#include <linux/openat2.h>
#include <linux/stat.h>
#include <sys/stat.h>
#include <sys/syscall.h>
#include <unistd.h>
#include <fcntl.h>
#include <errno.h>
#include <stdint.h>
#include <string.h>
typedef struct {
  uint64_t inode,mount;
  uint32_t major,minor,mode,uid,nlink;
} R408PathIdentity;
static inline int r408_path_identity(int dir,const char *name,int flags,
  R408PathIdentity *out){
  struct statx s={0};
  unsigned mask=STATX_INO|STATX_TYPE|STATX_MODE|STATX_UID|STATX_NLINK|STATX_MNT_ID;
  memset(out,0,sizeof(*out));
  if(syscall(SYS_statx,dir,name,flags|AT_SYMLINK_NOFOLLOW|AT_NO_AUTOMOUNT,mask,&s))return -1;
  if((s.stx_mask&mask)!=mask||!s.stx_ino||!s.stx_mnt_id){errno=EPROTO;return -1;}
  *out=(R408PathIdentity){.inode=s.stx_ino,.mount=s.stx_mnt_id,
    .major=s.stx_dev_major,.minor=s.stx_dev_minor,.mode=s.stx_mode,
    .uid=s.stx_uid,.nlink=s.stx_nlink};
  return 0;
}
static inline int r408_fd_identity(int fd,R408PathIdentity *out){
  return r408_path_identity(fd,"",AT_EMPTY_PATH,out);
}
static inline int r408_same_object(const R408PathIdentity *a,const R408PathIdentity *b){
  return a->inode==b->inode&&a->major==b->major&&a->minor==b->minor&&a->mount==b->mount&&
    a->mode==b->mode&&a->uid==b->uid;
}
static inline int r408_source_at(int fd,int root,const char *leaf,R408PathIdentity *out){
  R408PathIdentity named,dir;
  if(r408_fd_identity(fd,out)||r408_fd_identity(root,&dir)||
    r408_path_identity(root,leaf,0,&named)||!r408_same_object(out,&named)||
    out->mount!=dir.mount||out->major!=dir.major||out->minor!=dir.minor||
    (out->mode&S_IFMT)!=S_IFREG||(dir.mode&S_IFMT)!=S_IFDIR||
    (dir.mode&0777)!=0700||dir.uid!=geteuid())return -1;
  return 0;
}
static inline int r408_open_source_at(int root,const char *leaf){
  if(!leaf||!leaf[0]||strchr(leaf,'/')||!strcmp(leaf,".")||!strcmp(leaf,"..")){
    errno=EINVAL;return -1;
  }
  struct open_how how={.flags=O_RDONLY|O_CLOEXEC|O_NOFOLLOW,
    .resolve=RESOLVE_BENEATH|RESOLVE_NO_MAGICLINKS|RESOLVE_NO_SYMLINKS|RESOLVE_NO_XDEV};
  int fd=(int)syscall(SYS_openat2,root,leaf,&how,sizeof(how));
  if(fd<0)return -1; /* no weaker openat/path-based retry */
  R408PathIdentity identity;
  if(r408_source_at(fd,root,leaf,&identity)){
    int e=ESTALE;
    if(close(fd))e=EIO; /* consume once, never retry a numeric descriptor */
    errno=e;return -1;
  }
  return fd;
}
#endif

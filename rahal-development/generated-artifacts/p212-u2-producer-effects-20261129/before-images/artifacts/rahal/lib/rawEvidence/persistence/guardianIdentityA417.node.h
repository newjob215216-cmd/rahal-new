/* Truthful HAS_MOVED without following a substituted leaf. This query does
 * not grant storage authority or forgive a wrong pinned FD/root identity. */
#ifndef RAHAL_GUARDIAN_IDENTITY417
#define RAHAL_GUARDIAN_IDENTITY417
#include "inspectionPathA408.node.h"
#include <sqlite3.h>
/* A metadata probe owns only a transient Guardian O_PATH FD, not a fictional
 * storage object/reservation for a missing SQLite sidecar. No physical FD is
 * transferred. openat2/faccessat2 have no weaker fallback. */
static inline int r417_namespace_access(int root,const char *leaf,int flags,
 const R408PathIdentity *expectedRoot,uint64_t maximum,int *out){
 if(!out)return SQLITE_MISUSE;
 *out=0;
 R408PathIdentity parent,pinned,after;struct stat st;
 if(!maximum||!leaf||!leaf[0]||strchr(leaf,'/')||!strcmp(leaf,".")||!strcmp(leaf,"..")||
   !expectedRoot||r408_fd_identity(root,&parent)||!r408_same_object(&parent,expectedRoot)||
   (parent.mode&S_IFMT)!=S_IFDIR||parent.uid!=geteuid()||(parent.mode&0777)!=0700||
   (flags!=SQLITE_ACCESS_EXISTS&&flags!=SQLITE_ACCESS_READ&&flags!=SQLITE_ACCESS_READWRITE))
  return SQLITE_IOERR_ACCESS;
 struct open_how how={.flags=O_PATH|O_NOFOLLOW|O_CLOEXEC,
  .resolve=RESOLVE_BENEATH|RESOLVE_NO_MAGICLINKS|RESOLVE_NO_SYMLINKS|RESOLVE_NO_XDEV};
 int fd=(int)syscall(SYS_openat2,root,leaf,&how,sizeof(how));
 if(fd<0){
  int absent=errno==ENOENT;
  /* Even an absence observation must retain the exact pinned parent. */
  if(!absent||r408_fd_identity(root,&after)||!r408_same_object(&parent,&after))
   return SQLITE_IOERR_ACCESS;
  return SQLITE_OK;
 }
 int rc=SQLITE_IOERR_ACCESS,result=0;
 if(!r408_fd_identity(fd,&pinned)&&(pinned.mode&S_IFMT)==S_IFREG&&
   pinned.uid==geteuid()&&pinned.nlink==1&&pinned.mount==parent.mount&&
   pinned.major==parent.major&&pinned.minor==parent.minor&&!fstat(fd,&st)&&
   st.st_size>=0&&(uint64_t)st.st_size<=maximum){
  if(flags==SQLITE_ACCESS_EXISTS){result=1;rc=SQLITE_OK;}
  else{
   int mode=flags==SQLITE_ACCESS_READ?R_OK:R_OK|W_OK;
   if(!syscall(SYS_faccessat2,fd,"",mode,AT_EMPTY_PATH|AT_EACCESS)){
    result=1;rc=SQLITE_OK;
   }else if(errno==EACCES||errno==EROFS)rc=SQLITE_OK;
  }
  if(r408_path_identity(root,leaf,0,&after)||!r408_same_object(&pinned,&after)||
    after.nlink!=1||r408_fd_identity(root,&after)||!r408_same_object(&parent,&after))
   rc=SQLITE_IOERR_ACCESS;
 }
 if(close(fd))rc=SQLITE_IOERR_ACCESS; /* uncertain close never retried */
 if(rc==SQLITE_OK)*out=result;
 return rc;
}
static inline int r417_has_moved(int root,int fd,const char *leaf,
 const R408PathIdentity *expectedRoot,const R408PathIdentity *expectedFile,int *out){
 R408PathIdentity parent,pinned,named;
 if(!out)return SQLITE_MISUSE;
 *out=1;
 if(!leaf||!leaf[0]||strchr(leaf,'/')||!strcmp(leaf,".")||!strcmp(leaf,"..")||
   !expectedRoot||!expectedFile||r408_fd_identity(root,&parent)||
   r408_fd_identity(fd,&pinned)||!r408_same_object(&parent,expectedRoot)||
   !r408_same_object(&pinned,expectedFile)||(parent.mode&S_IFMT)!=S_IFDIR||
   (pinned.mode&S_IFMT)!=S_IFREG||parent.uid!=geteuid()||
   (parent.mode&0777)!=0700||pinned.uid!=geteuid()||
   pinned.mount!=parent.mount||pinned.major!=parent.major||pinned.minor!=parent.minor)
  return SQLITE_IOERR_FSTAT;
 if(r408_path_identity(root,leaf,0,&named)){
  return errno==ENOENT?SQLITE_OK:SQLITE_IOERR_FSTAT;
 }
 *out=!r408_same_object(&pinned,&named)||pinned.nlink!=1||named.nlink!=1;
 return SQLITE_OK;
}
#endif

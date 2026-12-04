/* Read-only native metadata of explicitly selected files/directories; not capacity
 * reservation, actual Scratch binding or a kernel backing-identity proof. */
#define _GNU_SOURCE
#include <sys/stat.h>
#include <sys/statvfs.h>
#include <sys/syscall.h>
#include <fcntl.h>
#include <unistd.h>
#include <stdio.h>
#include <errno.h>
#include <string.h>
#include <stdint.h>
#include <stdlib.h>
int main(int argc,char **argv){
  if(argc<2||argc>8)return 2;
  for(int n=1;n<argc;n++){
    /* Output paths are diagnostic fixed arguments, never arbitrary JSON. */
    if(strchr(argv[n],'"')||strchr(argv[n],'\\')||strchr(argv[n],'\n'))return 2;
    int fd=open(argv[n],O_RDONLY|O_NONBLOCK|O_NOFOLLOW|O_CLOEXEC);
    if(fd<0){printf("{\"path\":\"%s\",\"openErrno\":%d}\n",argv[n],errno);continue;}
    struct stat s;struct statx x;struct statvfs v;
    if(fstat(fd,&s)||(!S_ISDIR(s.st_mode)&&!S_ISREG(s.st_mode))||fstatvfs(fd,&v)){close(fd);return 3;}
    memset(&x,0,sizeof(x));errno=0;
    int rc=(int)syscall(SYS_statx,fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,
      STATX_BASIC_STATS|STATX_MNT_ID,&x),err=rc?errno:0;
    printf("{\"path\":\"%s\",\"fd\":%d,\"stat\":{\"dev\":%llu,\"inode\":%llu,\"blocks\":%llu},"
      "\"statx\":{\"result\":%d,\"errno\":%d,\"mask\":%u,\"devMajor\":%u,\"devMinor\":%u,\"inode\":%llu,"
      "\"mountIdValid\":%s,\"mountId\":%llu},\"vfs\":{\"unit\":%lu,\"blocksAvailable\":%lu,\"inodesAvailable\":%lu},"
      "\"reservationProved\":false}\n",argv[n],fd,(unsigned long long)s.st_dev,(unsigned long long)s.st_ino,
      (unsigned long long)s.st_blocks,rc,err,x.stx_mask,x.stx_dev_major,x.stx_dev_minor,(unsigned long long)x.stx_ino,
      !rc&&(x.stx_mask&STATX_MNT_ID)?"true":"false",(unsigned long long)x.stx_mnt_id,
      v.f_frsize,v.f_bavail,v.f_favail);
    if(close(fd))return 4;
  }
  return 0;
}

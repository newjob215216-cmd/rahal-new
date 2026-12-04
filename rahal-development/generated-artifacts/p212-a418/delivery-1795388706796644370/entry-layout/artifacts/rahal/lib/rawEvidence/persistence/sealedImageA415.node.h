/* Native parent-only preparation. Caller supplies A24Sha implementation.
 * One bounded image per invocation, two images in the actual launch contract.
 * An immutable copy, not an additional loaded engine/DSO. No source mutation.
 * Resource admission MUST precede this allocator; this helper grants none. */
#ifndef RAHAL_SEALED_IMAGE415
#define RAHAL_SEALED_IMAGE415
#include <sys/mman.h>
#include <sys/stat.h>
#include <fcntl.h>
#include <unistd.h>
#include <string.h>
#include <stdint.h>
#include <sys/syscall.h>
#include <linux/openat2.h>
#define R415_IMAGE_MAX (16*1024*1024)
static inline int r415_image_stat_same(const struct stat *a,const struct stat *b){
 return a->st_dev==b->st_dev&&a->st_ino==b->st_ino&&a->st_size==b->st_size&&
  a->st_mode==b->st_mode&&a->st_nlink==b->st_nlink&&a->st_uid==b->st_uid&&
  a->st_mtim.tv_sec==b->st_mtim.tv_sec&&a->st_mtim.tv_nsec==b->st_mtim.tv_nsec&&
  a->st_ctim.tv_sec==b->st_ctim.tv_sec&&a->st_ctim.tv_nsec==b->st_ctim.tv_nsec;
}
static inline int r416_seal_image_limit(const char *path,const char *expected,off_t maximum){
 if(maximum<64||maximum>256*1024*1024)return -1;
 if(!path||path[0]!='/'||!expected||strlen(expected)!=64)return -1;
 for(unsigned i=0;i<64;i++)
  if(!((expected[i]>='0'&&expected[i]<='9')||(expected[i]>='a'&&expected[i]<='f')))return -1;
 struct open_how how={.flags=O_RDONLY|O_NOFOLLOW|O_NONBLOCK|O_CLOEXEC,
  .resolve=RESOLVE_NO_SYMLINKS|RESOLVE_NO_MAGICLINKS};
 int fd=(int)syscall(SYS_openat2,AT_FDCWD,path,&how,sizeof(how)),sealed=-1,held=-1;
 struct stat a,b;unsigned char block[65536];char digest[65];A24Sha sha;
 if(fd<0)return -1;
 if(fstat(fd,&a)||!S_ISREG(a.st_mode)||a.st_uid!=geteuid()||a.st_nlink!=1||
   a.st_size<64||a.st_size>maximum)goto fail;
 sealed=memfd_create("rahal-native-image415",MFD_CLOEXEC|MFD_ALLOW_SEALING);
 if(sealed<0)goto fail;
 a24sha_init(&sha);
 for(off_t at=0;at<a.st_size;){
  size_t count=(uint64_t)(a.st_size-at)>sizeof(block)?sizeof(block):(size_t)(a.st_size-at);
  ssize_t n=pread(fd,block,count,at);
  if(n<=0||pwrite(sealed,block,(size_t)n,at)!=n)goto fail;
  a24sha_update(&sha,block,(size_t)n);at+=n;
 }
 a24sha_final(&sha,digest);
 if(strcmp(expected,digest)||fstat(fd,&b)||!r415_image_stat_same(&a,&b)||
   fcntl(sealed,F_ADD_SEALS,F_SEAL_WRITE|F_SEAL_GROW|F_SEAL_SHRINK|F_SEAL_SEAL)||
   fcntl(sealed,F_GET_SEALS)!=(F_SEAL_WRITE|F_SEAL_GROW|F_SEAL_SHRINK|F_SEAL_SEAL))
  goto fail;
 /* Reserve away from the protocol's 20, host's 21 and extension's 22. */
 held=fcntl(sealed,F_DUPFD_CLOEXEC,24);
 if(held<0)goto fail;
 if(close(fd)){fd=-1;goto fail;}fd=-1;
 if(close(sealed)){sealed=-1;goto fail;}sealed=-1;
 return held;
fail:
 if(fd>=0)(void)close(fd);
 if(sealed>=0)(void)close(sealed);
 if(held>=0)(void)close(held);
 /* Failure is not a cleanup receipt; caller refuses launch/retains its
  * process resource envelope until independent teardown. No close retry. */
 return -1;
}
static inline int r415_seal_image(const char *path,const char *expected){
 return r416_seal_image_limit(path,expected,R415_IMAGE_MAX);
}
#endif

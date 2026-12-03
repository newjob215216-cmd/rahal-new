/* Real local file/mappings; controlled transport outcome, NOT authentication,
 * a Guardian/Owner launch, successful backing qualification or capacity. */
#define _GNU_SOURCE
#include <sys/mman.h>
#include <sys/syscall.h>
#include <unistd.h>
#include <errno.h>
static void *fail_address;static unsigned attempts;
static int controlled_unmap(void *p,size_t n){
 attempts++;if(p==fail_address){errno=EINVAL;return -1;}
 return (int)syscall(SYS_munmap,p,n);
}
#define munmap controlled_unmap
#include "../../artifacts/rahal/lib/rawEvidence/persistence/catalogCombinedA28.node.c"
#undef munmap
#include <assert.h>
static unsigned begins,ends,quarantines;static int begin_result;
static int transport(const R405VfsRequest *q,unsigned action,R420SharedTransfer *reply){
 (void)q;(void)reply;
 if(action==R420_SHARED_UNMAP_BEGIN){begins++;return begin_result;}
 if(action==R420_SHARED_UNMAP_END)ends++;
 if(action==R420_SHARED_QUARANTINE)quarantines++;
 return SQLITE_OK;
}
static void control(unsigned uncertain,int begin,unsigned fail){
 memset(r405_vfs_files,0,sizeof(r405_vfs_files));memset(r405_vfs_slot_used,0,sizeof(r405_vfs_slot_used));
 begins=ends=quarantines=attempts=0;begin_result=begin;
 sqlite3_file raw={0};R405VfsFile *f=&r405_vfs_files[0];r405_vfs_slot_used[0]=1;f->real=&raw;
 r405_vfs_host.shared=transport;
 char path[]="/tmp/rahal-local-shm-XXXXXX";int fd=mkstemp(path);
 assert(fd>=0&&!unlink(path)&&!ftruncate(fd,3*R420_SHM_PAGE_BYTES));
 f->shared.attached=1;f->shared.fd=fd;f->shared.uncertain=uncertain;
 for(unsigned i=0;i<3;i++){
  f->shared.pages[i]=mmap(NULL,R420_SHM_PAGE_BYTES,PROT_READ|PROT_WRITE,MAP_SHARED,fd,(off_t)i*R420_SHM_PAGE_BYTES);
  assert(f->shared.pages[i]!=MAP_FAILED);
 }
 fail_address=fail?f->shared.pages[1]:NULL;
 int rc=r420_proxy_shm_unmap(&raw,1);
 assert(attempts==3&&fcntl(fd,F_GETFD)==-1&&errno==EBADF);
 if(uncertain||begin!=SQLITE_OK||fail){
  assert(rc!=SQLITE_OK&&ends==0&&quarantines==1&&f->shared.uncertain&&f->shared.unmapping);
  assert(!f->shared.pages[0]&&!f->shared.pages[2]&&f->shared.fd==-1);
  unsigned old=attempts;assert(r420_proxy_shm_unmap(&raw,1)!=SQLITE_OK&&attempts==old);
  if(fail){assert(f->shared.pages[1]==fail_address);assert(!syscall(SYS_munmap,fail_address,R420_SHM_PAGE_BYTES));}
 }else assert(rc==SQLITE_OK&&ends==1&&!f->shared.attached);
 assert(begins==(uncertain?0U:1U));
 printf("{\"uncertain\":%u,\"beginResult\":%d,\"failedMapping\":%u,\"attempts\":%u,\"terminalAcks\":%u,\"productionAuthority\":false}\n",
  uncertain,begin,fail,attempts,ends);
}
int main(void){
 control(0,SQLITE_OK,0);control(0,SQLITE_OK,1);control(0,SQLITE_IOERR,0);control(1,SQLITE_OK,0);
 return 0;
}

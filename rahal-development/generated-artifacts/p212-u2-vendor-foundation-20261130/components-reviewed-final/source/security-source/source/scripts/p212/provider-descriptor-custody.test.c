/* Actual two-file pins only. No provider bind/seal/authentication/request. */
#define main guardian_not_launched440
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
int main(void){
 for(unsigned i=0;i<2;i++){
  char path[]="/tmp/rahal-provider-pin-XXXXXX";int fd=mkostemp(path,O_CLOEXEC);
  assert(fd>=0&&!fchmod(fd,0600)&&!posix_fallocate(fd,0,R432_RECORD_BYTES));
  struct stat st;struct statx sx={0};
  assert(!fstat(fd,&st)&&!syscall(SYS_statx,fd,"",AT_EMPTY_PATH,STATX_MNT_ID,&sx));
  provider_store432.authority.fd[i]=fd;
  provider_store432.authority.device[i]=st.st_dev;provider_store432.authority.inode[i]=st.st_ino;
  provider_store432.authority.mount[i]=sx.stx_mnt_id;
  /* Keep one hardlink during pin validation; remove the owned fixture later. */
  snprintf((char *)provider_store432.frame+i*128,128,"%s",path);
 }
 assert(r432_pins());
 for(unsigned i=0;i<2;i++){
  int fd=provider_store432.authority.fd[i];assert(!fcntl(fd,F_SETFD,0));
  assert(!r432_pins());assert(!fcntl(fd,F_SETFD,FD_CLOEXEC));assert(r432_pins());
 }
 for(unsigned i=0;i<2;i++){assert(!close(provider_store432.authority.fd[i]));
  assert(!unlink((char *)provider_store432.frame+i*128));}
 puts("{\"descriptorFlagControls\":5,\"providerBound\":false,\"providerCalls\":0,\"capacityReserved\":false}");
 return 0;
}

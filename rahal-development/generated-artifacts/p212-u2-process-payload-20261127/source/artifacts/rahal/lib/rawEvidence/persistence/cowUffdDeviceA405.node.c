/* RAHAL-owned implementation of the Owner-supplied header. The handoff did
 * not include its .c file; this is NOT the implementation named by its hash.
 * Public Linux UAPI only, no copied upstream implementation or syscall retry. */
#define _GNU_SOURCE
#include "cowUffdDeviceA405.node.h"
#include <linux/userfaultfd.h>
#include <sys/ioctl.h>
#include <fcntl.h>
#include <unistd.h>
#include <errno.h>
#include <string.h>
#include <stdatomic.h>
#include <sys/syscall.h>
#include "cowUffdUserModeA407.node.h"

static atomic_flag usermode_attempt407=ATOMIC_FLAG_INIT;
int rahal_a407_uffd_open_usermode_once(uint64_t required,RahalA405Uffd *out){
  if(!out){errno=EINVAL;return -1;}
  memset(out,0,sizeof(*out));out->fd=out->device_fd=-1;
  out->requested_features=required;
  if(atomic_flag_test_and_set_explicit(&usermode_attempt407,memory_order_acq_rel)){
    errno=EALREADY;return -1;
  }
  /* Explicit new Owner authorization, not an automatic device fallback.
   * UFFD_USER_MODE_ONLY excludes kernel-origin faults. Negotiation of a
   * feature bit does not enlarge that coverage. */
  out->fd=(int)syscall(SYS_userfaultfd,UFFD_USER_MODE_ONLY|O_CLOEXEC|O_NONBLOCK);
  if(out->fd<0)return -1;
  struct uffdio_api api={.api=UFFD_API,.features=required};
  if(ioctl(out->fd,UFFDIO_API,&api))return -1;
  out->negotiated_features=api.features;out->api_ioctls=api.ioctls;
  if(api.api!=UFFD_API||(api.features&required)!=required||
    !(api.ioctls&(UINT64_C(1)<<_UFFDIO_REGISTER))){
    errno=ENOTSUP;return -1;
  }
  out->api_initialized=1;return 0;
}

int rahal_a405_uffd_open_device(uint64_t required,RahalA405Uffd *out){
  if(!out){errno=EINVAL;return -1;}
  memset(out,0,sizeof(*out));out->fd=out->device_fd=-1;
  out->requested_features=required;
  out->device_fd=open("/dev/userfaultfd",O_RDWR|O_CLOEXEC|O_NOFOLLOW);
  if(out->device_fd<0)return -1;
  out->fd=ioctl(out->device_fd,USERFAULTFD_IOC_NEW,O_CLOEXEC|O_NONBLOCK);
  if(out->fd<0)return -1; /* retain device ownership even on negotiation failure */
  struct uffdio_api api={.api=UFFD_API,.features=required};
  if(ioctl(out->fd,UFFDIO_API,&api))return -1;
  out->negotiated_features=api.features;out->api_ioctls=api.ioctls;
  if(api.api!=UFFD_API||(api.features&required)!=required||
    !(api.ioctls&(UINT64_C(1)<<_UFFDIO_REGISTER))){
    errno=ENOTSUP;return -1;
  }
  out->api_initialized=1;return 0;
}
static int valid_range405(const RahalA405Uffd *u,void *address,size_t length){
  long page=sysconf(_SC_PAGESIZE);uintptr_t start=(uintptr_t)address;
  if(!u||u->fd<0||!u->api_initialized||u->close_uncertain||page<=0||
    !length||start%(size_t)page||length%(size_t)page||start>UINTPTR_MAX-length){
    errno=EINVAL;return 0;
  }
  return 1;
}
int rahal_a405_uffd_register_wp(const RahalA405Uffd *u,void *address,size_t length,
  uint64_t *range_ioctls_out){
  if(range_ioctls_out)*range_ioctls_out=0;
  if(!range_ioctls_out||!valid_range405(u,address,length)){errno=EINVAL;return -1;}
  struct uffdio_register reg={.range={.start=(uintptr_t)address,.len=length},
    .mode=UFFDIO_REGISTER_MODE_WP};
  if(ioctl(u->fd,UFFDIO_REGISTER,&reg))return -1;
  *range_ioctls_out=reg.ioctls;
  if(!(reg.ioctls&(UINT64_C(1)<<_UFFDIO_WRITEPROTECT))){errno=ENOTSUP;return -1;}
  return 0;
}
int rahal_a405_uffd_writeprotect(const RahalA405Uffd *u,void *address,size_t length){
  if(!valid_range405(u,address,length))return -1;
  struct uffdio_writeprotect wp={.range={.start=(uintptr_t)address,.len=length},
    .mode=UFFDIO_WRITEPROTECT_MODE_WP};
  return ioctl(u->fd,UFFDIO_WRITEPROTECT,&wp);
}
int rahal_a405_uffd_close(RahalA405Uffd *u){
  if(!u){errno=EINVAL;return -1;}
  int saved=u->close_uncertain?EIO:0,fd=u->fd,device=u->device_fd;
  u->fd=u->device_fd=-1;u->api_initialized=0;
  if(fd>=0&&close(fd)){saved=errno;u->close_uncertain=1;}
  if(device>=0&&device!=fd&&close(device)){if(!saved)saved=errno;u->close_uncertain=1;}
  if(saved){errno=saved;return -1;}
  return 0;
}

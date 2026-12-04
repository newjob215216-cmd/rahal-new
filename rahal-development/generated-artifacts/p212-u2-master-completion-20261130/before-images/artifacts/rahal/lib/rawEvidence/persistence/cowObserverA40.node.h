/* Original self-mm observer using public Linux UAPI. Not an authorization
 * mechanism: independent FD/VMA authority must bind ranges and exported FDs.
 * No PFNs, ptrace injection, privilege changes or anonymous-fork-COW claim. */
#ifndef RAHAL_COW_OBSERVER40
#define RAHAL_COW_OBSERVER40
#include <linux/userfaultfd.h>
#include <linux/fs.h>
#include <sys/ioctl.h>
#include "cowUffdDeviceA405.node.h"
#include "cowUffdUserModeA407.node.h"
#define R40_PAGE_REGIONS 256
#define R405_COW_EVENTS 64
typedef struct {
  uint64_t sequence,epoch,mapping,from,to,length;unsigned event;
  int childUffd; /* owned, but NOT a PID/mm identity or proven fork-COW */
} R405CowEvent;
typedef struct {
  int uffd,pagemap;pid_t actor;uint64_t epoch,page,start,end,mapping,interval;
  struct page_region before[R40_PAGE_REGIONS],after[R40_PAGE_REGIONS];
  unsigned beforeCount,afterCount,armed,quarantined;
  RahalA405Uffd device;
  R405CowEvent events[R405_COW_EVENTS];unsigned eventCount,rangeInvalidated;
  unsigned userModeOnly;
} R40Cow;
static inline int r407_cow_open_route(R40Cow *o,uint64_t epoch,unsigned userModeOnly){
  memset(o,0,sizeof(*o));o->uffd=o->pagemap=-1;
  o->device.fd=o->device.device_fd=-1;
  long page=sysconf(_SC_PAGESIZE);if(!epoch||page<=0){errno=EINVAL;return 0;}
  o->actor=getpid();o->epoch=epoch;o->page=(uint64_t)page;
  o->userModeOnly=userModeOnly;
  uint64_t required=UFFD_FEATURE_PAGEFAULT_FLAG_WP|UFFD_FEATURE_WP_UNPOPULATED|
    UFFD_FEATURE_WP_ASYNC|UFFD_FEATURE_EVENT_FORK|UFFD_FEATURE_EVENT_REMAP|
    UFFD_FEATURE_EVENT_UNMAP|UFFD_FEATURE_EVENT_REMOVE;
  int opened=userModeOnly?rahal_a407_uffd_open_usermode_once(required,&o->device):
    rahal_a405_uffd_open_device(required,&o->device);
  o->uffd=o->device.fd;
  if(opened)goto refused;
  o->pagemap=open("/proc/self/pagemap",O_RDONLY|O_CLOEXEC|O_NOFOLLOW);
  if(o->pagemap<0)goto refused;
  return 1;
refused:
  o->quarantined=1; /* descriptors retained for native cleanup; no blind retry */
  return 0;
}
static inline int r40_cow_open(R40Cow *o,uint64_t epoch){
  return r407_cow_open_route(o,epoch,0);
}
static inline int r407_cow_open_usermode(R40Cow *o,uint64_t epoch){
  return r407_cow_open_route(o,epoch,1);
}
/* Bounded nonblocking event drain. A fork notification gives a new UFFD,
 * not a child PID. Preserve it for the native causal tracer; never infer mm
 * lineage from event order. Remap/unmap/remove invalidates the armed range
 * before another scan. Unknown/full/lost events quarantine, never drop. */
static inline int r405_cow_drain(R40Cow *o){
  if(!o||o->quarantined||o->actor!=getpid()||o->uffd<0)return 0;
  for(unsigned n=0;n<R405_COW_EVENTS;n++){
    if(o->eventCount==R405_COW_EVENTS){errno=ENOSPC;goto refused;}
    struct uffd_msg m={0};ssize_t bytes=read(o->uffd,&m,sizeof(m));
    if(bytes<0&&errno==EAGAIN)return 1;
    if(bytes!=(ssize_t)sizeof(m))goto refused;
    R405CowEvent *e=&o->events[o->eventCount++];
    *e=(R405CowEvent){.sequence=o->eventCount,.epoch=o->epoch,.mapping=o->mapping,
      .event=m.event,.childUffd=-1};
    if(m.event==UFFD_EVENT_FORK){
      if(m.arg.fork.ufd>INT32_MAX)goto refused;
      e->childUffd=(int)m.arg.fork.ufd;
      int flags=fcntl(e->childUffd,F_GETFD);
      if(flags<0||fcntl(e->childUffd,F_SETFD,flags|FD_CLOEXEC))goto refused;
      /* Child mm/range and inherited protection must be independently bound.
       * Stop interval classification rather than silently use a parent scan. */
      o->rangeInvalidated=1;
    }else if(m.event==UFFD_EVENT_REMAP){
      e->from=m.arg.remap.from;e->to=m.arg.remap.to;e->length=m.arg.remap.len;
      o->rangeInvalidated=1;
    }else if(m.event==UFFD_EVENT_UNMAP||m.event==UFFD_EVENT_REMOVE){
      e->from=m.arg.remove.start;e->to=m.arg.remove.end;o->rangeInvalidated=1;
    }else goto refused;
  }
  errno=ENOSPC;
refused:
  o->quarantined=1;return 0;
}
static inline int r405_cow_close(R40Cow *o){
  int saved=0;
  for(unsigned i=0;i<o->eventCount;i++)if(o->events[i].childUffd>=0){
    int fd=o->events[i].childUffd;o->events[i].childUffd=-1;
    if(close(fd)&&!saved)saved=errno;
  }
  o->uffd=-1;
  if(rahal_a405_uffd_close(&o->device)&&!saved)saved=errno;
  int fd=o->pagemap;o->pagemap=-1;
  if(fd>=0&&close(fd)&&!saved)saved=errno;
  if(saved){o->quarantined=1;o->device.close_uncertain=1;errno=saved;return 0;}
  return 1;
}
static inline int r40_cow_scan(R40Cow *o,int after){
  /* One baseline/one interval per registration. Reusing an old file baseline
   * would incorrectly count an already-anonymous page as a new COW event. */
  if(o->quarantined||o->actor!=getpid()||!o->armed||(after&&o->interval)||
    !r405_cow_drain(o)||o->rangeInvalidated)return 0;
  struct page_region *regions=after?o->after:o->before;
  memset(regions,0,R40_PAGE_REGIONS*sizeof(*regions));
  struct pm_scan_arg scan={.size=sizeof(scan),.start=o->start,.end=o->end,
    .vec=(uint64_t)(uintptr_t)regions,.vec_len=R40_PAGE_REGIONS,
    .return_mask=PAGE_IS_WRITTEN|PAGE_IS_FILE|PAGE_IS_PRESENT|PAGE_IS_SWAPPED|PAGE_IS_WPALLOWED};
  if(after){scan.flags=PM_SCAN_WP_MATCHING|PM_SCAN_CHECK_WPASYNC;scan.category_mask=PAGE_IS_WRITTEN;}
  long count=ioctl(o->pagemap,PAGEMAP_SCAN,&scan);
  if(count<0||count>R40_PAGE_REGIONS||scan.walk_end!=o->end)goto refused;
  uint64_t previous=o->start;
  for(long i=0;i<count;i++){
    struct page_region *r=&regions[i];
    if(r->start<previous||(!after&&r->start!=previous)||r->start<o->start||r->end>o->end||r->start>=r->end||
      r->start%o->page||r->end%o->page||
      (after&&!(r->categories&PAGE_IS_WRITTEN)))goto refused;
    previous=r->end;
  }
  if(!after&&previous!=o->end)goto refused;
  if(after){o->afterCount=(unsigned)count;o->interval++;}
  else o->beforeCount=(unsigned)count;
  return 1;
refused:
  o->quarantined=1;return 0;
}
static inline int r40_cow_arm(R40Cow *o,uint64_t mapping,uint64_t start,uint64_t length){
  if(o->actor!=getpid()||o->quarantined||o->armed||!o->page||!mapping||!length||
    start%o->page||length%o->page||start>UINT64_MAX-length)return 0;
  uint64_t ioctls=0;
  if(rahal_a405_uffd_register_wp(&o->device,(void *)(uintptr_t)start,length,&ioctls)||
    rahal_a405_uffd_writeprotect(&o->device,(void *)(uintptr_t)start,length))goto refused;
  o->start=start;o->end=start+length;o->mapping=mapping;o->armed=1;
  return r40_cow_scan(o,0);
refused:
  o->quarantined=1;return 0;
}
/* Count only exact file -> non-file transitions on pages that this observer
 * actually armed, saw file-backed beforehand and saw WRITTEN afterwards.
 * Caller must separately bind mapping/interval against the native VMA graph.
 * An anonymous fork-COW transition is deliberately not classified here. */
static inline int r40_cow_file_pages(const R40Cow *o,uint64_t *pages){
  if(!pages||!o->interval||o->quarantined||o->rangeInvalidated||o->actor!=getpid())return 0;
  uint64_t n=0;
  for(unsigned a=0;a<o->afterCount;a++){
    const struct page_region *post=&o->after[a];
    if(!(post->categories&PAGE_IS_WRITTEN)||(post->categories&PAGE_IS_FILE)||
      !(post->categories&(PAGE_IS_PRESENT|PAGE_IS_SWAPPED)))continue;
    for(unsigned b=0;b<o->beforeCount;b++){
      const struct page_region *pre=&o->before[b];
      if(!(pre->categories&PAGE_IS_FILE))continue;
      uint64_t lo=pre->start>post->start?pre->start:post->start;
      uint64_t hi=pre->end<post->end?pre->end:post->end;
      if(lo<hi){uint64_t count=(hi-lo)/o->page;if(n>UINT64_MAX-count)return 0;n+=count;}
    }
  }*pages=n;return 1;
}
#endif

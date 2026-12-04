/* Original self-mm observer using public Linux UAPI. Not an authorization
 * mechanism: independent FD/VMA authority must bind ranges and exported FDs.
 * No PFNs, ptrace injection, privilege changes or anonymous-fork-COW claim. */
#ifndef RAHAL_COW_OBSERVER40
#define RAHAL_COW_OBSERVER40
#include <linux/userfaultfd.h>
#include <linux/fs.h>
#include <sys/ioctl.h>
#define R40_PAGE_REGIONS 256
typedef struct {
  int uffd,pagemap;pid_t actor;uint64_t epoch,page,start,end,mapping,interval;
  struct page_region before[R40_PAGE_REGIONS],after[R40_PAGE_REGIONS];
  unsigned beforeCount,afterCount,armed,quarantined;
} R40Cow;
static inline int r40_cow_open(R40Cow *o,uint64_t epoch){
  memset(o,0,sizeof(*o));o->uffd=o->pagemap=-1;
  long page=sysconf(_SC_PAGESIZE);if(!epoch||page<=0)return 0;
  o->actor=getpid();o->epoch=epoch;o->page=(uint64_t)page;
  o->uffd=(int)syscall(SYS_userfaultfd,O_CLOEXEC|O_NONBLOCK|UFFD_USER_MODE_ONLY);
  if(o->uffd<0)return 0;
  uint64_t required=UFFD_FEATURE_PAGEFAULT_FLAG_WP|UFFD_FEATURE_WP_UNPOPULATED|UFFD_FEATURE_WP_ASYNC;
  struct uffdio_api api={.api=UFFD_API,.features=required};
  if(ioctl(o->uffd,UFFDIO_API,&api)||api.api!=UFFD_API||(api.features&required)!=required)goto refused;
  o->pagemap=open("/proc/self/pagemap",O_RDONLY|O_CLOEXEC|O_NOFOLLOW);
  if(o->pagemap<0)goto refused;
  return 1;
refused:
  o->quarantined=1; /* descriptors retained for native cleanup; no blind retry */
  return 0;
}
static inline int r40_cow_scan(R40Cow *o,int after){
  /* One baseline/one interval per registration. Reusing an old file baseline
   * would incorrectly count an already-anonymous page as a new COW event. */
  if(o->quarantined||o->actor!=getpid()||!o->armed||(after&&o->interval))return 0;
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
  if(o->actor!=getpid()||o->quarantined||o->armed||!mapping||!length||
    start%o->page||length%o->page||start>UINT64_MAX-length)return 0;
  struct uffdio_register reg={.range={.start=start,.len=length},.mode=UFFDIO_REGISTER_MODE_WP};
  if(ioctl(o->uffd,UFFDIO_REGISTER,&reg)||!(reg.ioctls&(UINT64_C(1)<<_UFFDIO_WRITEPROTECT)))goto refused;
  struct uffdio_writeprotect wp={.range=reg.range,.mode=UFFDIO_WRITEPROTECT_MODE_WP};
  if(ioctl(o->uffd,UFFDIO_WRITEPROTECT,&wp))goto refused;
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
  if(!pages||!o->interval||o->quarantined||o->actor!=getpid())return 0;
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

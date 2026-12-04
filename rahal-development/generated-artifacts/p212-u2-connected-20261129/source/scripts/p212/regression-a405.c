/* Focused changed-source tests, not U2 acceptance. Real device open attempted
 * ONCE by --device. Synthetic event frames below test refusal/invalidation,
 * not actual kernel events, child identity or successful fork-COW coverage. */
#define _GNU_SOURCE
#define main retained_guardian_main405
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include "../../artifacts/rahal/lib/rawEvidence/persistence/cowObserverA40.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/localPoolA405.node.h"
#include <assert.h>
static void event_tests405(void){
  int pipefds[2];assert(!pipe2(pipefds,O_NONBLOCK|O_CLOEXEC));
  R40Cow o={.uffd=pipefds[0],.actor=getpid(),.epoch=17,.mapping=99};
  struct uffd_msg message={.event=UFFD_EVENT_REMAP};
  message.arg.remap.from=4096;message.arg.remap.to=8192;message.arg.remap.len=4096;
  assert(write(pipefds[1],&message,sizeof(message))==sizeof(message));
  assert(r405_cow_drain(&o)&&o.rangeInvalidated&&o.eventCount==1);
  assert(o.events[0].epoch==17&&o.events[0].mapping==99&&o.events[0].to==8192);
  uint64_t count=123;o.interval=1;assert(!r40_cow_file_pages(&o,&count)&&count==123);
  message.event=255;
  assert(write(pipefds[1],&message,sizeof(message))==sizeof(message));
  assert(!r405_cow_drain(&o)&&o.quarantined);
  assert(!close(pipefds[0])&&!close(pipefds[1]));
  R40Cow uninitialized={.actor=getpid()};assert(!r40_cow_arm(&uninitialized,1,4096,4096));
}
static void close_tests405(void){
  int p[2];assert(!pipe2(p,O_CLOEXEC));
  RahalA405Uffd u={.fd=p[0],.device_fd=p[1]};
  assert(!rahal_a405_uffd_close(&u)&&u.fd==-1&&u.device_fd==-1);
  /* Reuse the FD number: a second cleanup may NOT close its new occupant. */
  int fd=open("/dev/null",O_RDONLY|O_CLOEXEC);assert(fd>=0);
  assert(!rahal_a405_uffd_close(&u)&&fcntl(fd,F_GETFD)>=0);assert(!close(fd));
  u=(RahalA405Uffd){.fd=-1,.device_fd=-1};uint64_t ioctls=5;
  assert(rahal_a405_uffd_register_wp(&u,(void *)4096,4096,&ioctls)==-1&&ioctls==0);
  assert(rahal_a405_uffd_writeprotect(&u,(void *)1,1)==-1);
  assert(rahal_a405_uffd_open_device(0,NULL)==-1&&errno==EINVAL);
}
static void pool_tests405(const char *fixture){
  int dir=open(fixture,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);assert(dir>=0);
  /* Only a newly created, disposable qualification object. No metadata or
   * provider reservation is asserted by these object-identity tests. */
  int fd=openat(dir,"catalog.sqlite",O_RDWR|O_CREAT|O_EXCL|O_CLOEXEC|O_NOFOLLOW,0600);
  assert(fd>=0);R405LocalPool pool={0};assert(r405_pool_init(&pool,dir,17,19,23));
  assert(r405_pool_adopt(&pool,fd,R39_MAIN,0,getpid()));
  assert(!r405_pool_adopt(&pool,fd,R39_WAL,0,getpid()));
  const char *source=r403_site_hash(&r403_sites[R39_MAIN]);
  assert(!r405_pool_claim(&pool,R39_MAIN,r403_sites[0].token,17,19,24,source));
  R405PoolSlot *slot=r405_pool_claim(&pool,R39_MAIN,r403_sites[0].token,17,19,23,source);
  assert(slot&&slot->state==R405_POOL_HELD&&r405_pool_same(&pool,slot));
  assert(!r405_pool_claim(&pool,R39_MAIN,r403_sites[0].token,17,19,23,source));
  assert(!ftruncate(fd,1)&&!r405_pool_same(&pool,slot));
  assert(!unlinkat(dir,"catalog.sqlite",0));assert(!close(fd)&&!close(dir));
}
static void transition_tests405(void){
  R40LocalObject object={.maximum=8192};
  assert(!r405_storage_transition(&object,"allocation-entry",8192,1,0)&&!object.copyInFlight);
  assert(r405_storage_transition(&object,"allocation-entry",0,4096,0));
  assert(!r405_storage_transition(&object,"copy-exit",0,4096,0));
  assert(!r405_storage_transition(&object,"allocation-exit",1,4096,0));
  assert(!r405_storage_transition(&object,"allocation-exit",0,4096,ENOSPC));
  assert(object.copyInFlight==R405_ALLOCATION_IO);
  assert(r405_storage_transition(&object,"allocation-exit",0,4096,0)&&!object.copyInFlight);
  assert(r405_storage_transition(&object,"copy-entry",4096,4096,0));
  assert(!r405_storage_transition(&object,"copy-exit",4096,4095,0));
  assert(r405_storage_transition(&object,"copy-exit",4096,4096,0)&&object.copiedBytes==4096);
}
int main(int argc,char **argv){
  if(argc==2&&!strcmp(argv[1],"--device")){
    R40Cow o;errno=0;int ready=r40_cow_open(&o,17),saved=errno;
    printf("{\"event\":\"a405-device-route\",\"ready\":%s,\"errno\":%d,"
      "\"deviceFD\":%d,\"uffd\":%d,\"requested\":%llu,\"negotiated\":%llu,"
      "\"forkCOW\":\"UNKNOWN\",\"provider\":\"UNKNOWN\"}\n",ready?"true":"false",saved,
      o.device.device_fd,o.uffd,(unsigned long long)o.device.requested_features,
      (unsigned long long)o.device.negotiated_features);
    int closed=r405_cow_close(&o);
    return closed?0:1;
  }
  assert(argc==2);event_tests405();close_tests405();pool_tests405(argv[1]);transition_tests405();
  printf("{\"event\":\"a405-focused-native\",\"result\":\"TARGETED CHECKED\","
    "\"kernelEvents\":\"NOT TESTED\",\"memoryCOW\":\"UNKNOWN\","
    "\"poolBytes\":%zu,\"cowBytes\":%zu,\"bootstrapWithPoolBytes\":%zu,\"provider\":\"UNKNOWN\"}\n",
    sizeof(R405LocalPool),sizeof(R40Cow),sizeof(R403Bootstrap)+sizeof(R405LocalPool));return 0;
}

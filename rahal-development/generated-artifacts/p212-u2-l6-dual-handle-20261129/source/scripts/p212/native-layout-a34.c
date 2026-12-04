/* Compiler-derived sizeof only. Never invoke either retained actor's main.
 * This proves static C payload, not libc/stack/heap/process maxima. */
#define main retained_main34
#ifdef A34_TRACE
#include "../../artifacts/rahal/lib/rawEvidence/persistence/runtimeTraceA28.node.c"
#else
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#endif
#undef main
int main(void){
#ifdef A35_REGISTRY_REFUSAL
  char directory[]="/tmp/rahal-p212-a35-abi-XXXXXX";if(!mkdtemp(directory))return 21;
  root=open(directory,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);if(root<0)return 22;
  uint32_t legacy[2]={0x41333052,1},after[2]={0};const char unknown[]="retain-unknown-owner";
  int record=openat(root,A30_REGISTRY,O_CREAT|O_EXCL|O_WRONLY|O_CLOEXEC,0600);
  int object=openat(root,"unknown-obligation",O_CREAT|O_EXCL|O_RDWR|O_CLOEXEC,0600);
  if(record<0||object<0||write(record,legacy,sizeof(legacy))!=sizeof(legacy)||
    write(object,unknown,sizeof(unknown))!=sizeof(unknown)||fsync(record)||close(record))return 23;
  if(registry_restore30()||registry_writable35||strcmp(cleanup_reason30,"A35_REGISTRY_ABI_V1_QUARANTINED"))return 24;
  if(!registry_recovery_blocked35||cleanup30(1)||release_proved(1))return 29;
  registry30.magic=0x41333052;registry30.version=2;
  if(registry_save30())return 25;
  registry_writable35=1;registry_recovery_blocked35=0;
  if(registry_save30()||!registry_recovery_blocked35)return 30;
  record=openat(root,A30_REGISTRY,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);struct stat st;
  char remaining[sizeof(unknown)];
  if(record<0||fstat(record,&st)||st.st_size!=sizeof(legacy)||read(record,after,sizeof(after))!=sizeof(after)||
    memcmp(legacy,after,sizeof(legacy))||pread(object,remaining,sizeof(remaining),0)!=sizeof(remaining)||
    memcmp(unknown,remaining,sizeof(unknown)))return 26;
  if(fstatat(root,A30_REGISTRY_TMP,&st,AT_SYMLINK_NOFOLLOW)==0||errno!=ENOENT)return 27;
  close(record);close(object);
  if(unlinkat(root,A30_REGISTRY,0)||unlinkat(root,"unknown-obligation",0)||close(root)||rmdir(directory))return 28;
  puts("{\"unit\":\"ABI-v1-refusal\",\"recordUnchanged\":true,\"unknownObligationUnchanged\":true,\"rewriteRefused\":true,\"pendingCreated\":false,\"SQLiteOpened\":false}");
  return 0;
#endif
#ifdef A34_TRACE
  printf("{\"actor\":\"tracer\",\"taskBytes\":%zu,\"maximumTasks\":%d,\"taskTablePayload\":%zu,\"snapshotCapacity\":%d,\"eventLimit\":%d,\"logPayloadMaximum\":%d,\"wholeActorMaximum\":null}\n",
    sizeof(Task),TASKS,sizeof(Task)*TASKS,SNAPSHOT,EVENTS,LOGMAX);
#else
  printf("{\"actor\":\"Guardian\",\"registryBytes\":%zu,\"objectBytes\":%zu,\"progressBytes\":%zu,\"markerBytes\":%zu,\"messageBytes\":%zu,\"sourceBytes\":%zu,\"objectSlots\":%d,\"wholeActorMaximum\":null}\n",
    sizeof(A30Registry),sizeof(A30Object),sizeof(A34Progress),sizeof(A27Marker),sizeof(A27Message),sizeof(A27Source),A30_OBJECTS);
#endif
  return 0;
}

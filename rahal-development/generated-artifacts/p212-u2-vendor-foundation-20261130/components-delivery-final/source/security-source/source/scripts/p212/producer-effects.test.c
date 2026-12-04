/* NEW production producer boundary witnesses. Finite values below are
 * COMPONENT FIXTURE inputs, never provider authority or qualification. */
#define main guardian_production_entry_not_invoked438
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
#undef main
#include <assert.h>
static unsigned checks,cut,swap_category;
static void fixture_policy(R39Ledger *l){
 R39Policy p={0};
 for(unsigned d=0;d<2;d++){
  p.aggregate[d]=(R39Maximum){.knowledge=R39_FINITE,.bytes=67108864,.instances=256};
  for(unsigned c=0;c<10;c++)p.category[d][c]=p.aggregate[d];
 }
 r39_init(l,&p);
}
static int checkpoint_fixture(R40Local *l,R40LocalObject *o,unsigned phase){
 if(phase==cut){
  if(swap_category)o->category=(o->category+1)%10;
  else assert(r39_quarantine(l->issuer,o->reservation)==R39_OK);
 }
 return 1; /* callback injection ONLY, not claimed durable production evidence */
}
static void creator(unsigned category,unsigned kind,unsigned interruption){
 char dir[]="generated-artifacts/p212-u2-producer-effects-20261129/files/native-XXXXXX";
 assert(mkdtemp(dir));int rootfd=open(dir,O_RDONLY|O_DIRECTORY|O_CLOEXEC);assert(rootfd>=0);
 struct stat st;struct statx sx={0};assert(!fstat(rootfd,&st));
 assert(!syscall(SYS_statx,rootfd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&sx));
 R39Ledger ledger;fixture_policy(&ledger);
 R40Local l={.issuer=&ledger,.root=rootfd,.dev=st.st_dev,.ino=st.st_ino,.mount=sx.stx_mnt_id,
  .initialized=1,.metadataReserved=1,.journalReady=1,.journalEpoch=7,
  .namespaceEpoch=7,.namespaceId=9,.namespaceGeneration=11,.durable=checkpoint_fixture};
 const R403StorageSite *site=&r403_sites[category];
 l.plans[category]=(R40FilePlan){.category=category,.sourceToken=site->token,
  .sourceHash=r403_site_hash(site),.leaf=site->scope==R403_SCOPE_SCRATCH?site->leaf:NULL,
  .maximumBytes=4096,.maximumObjects=kind?2:1,.metadataBytes=64,.inodes=1,.directoryEntries=1,
  .providerCow=1,.providerSnapshots=1,.providerReplication=1,.dimensionEvidence=R40_ALL,.evidence=R40_ALL};
 cut=interruption;R40LocalObject *out=NULL;
 int rc=r420_local_create_kind(&l,category,site->token,7,&out,kind);
 R40LocalObject *o=&l.objects[0];
 if(interruption){
  assert(rc!=R39_OK&&out==NULL&&o->state==R39_QUARANTINED);checks++;
  if(interruption==R402_INTENT){assert(o->fd==-1);assert(faccessat(rootfd,o->name,F_OK,0)<0&&errno==ENOENT);checks++;}
  else{assert(o->fd>=0);struct stat file;assert(!fstat(o->fd,&file)&&file.st_size==0&&file.st_blocks==0);checks++;}
 }else{
  assert(rc==R39_OK&&out==o&&o->category==category&&o->fd>=0);checks++;
  assert(write(o->fd,"retained",8)==8&&!fsync(o->fd));char data[8];
  assert(pread(o->fd,data,8,0)==8&&!memcmp(data,"retained",8));checks++;
 }
 uint64_t charged=ledger.charged[R39_STORAGE];assert(charged>0);
 if(o->fd>=0){assert(!close(o->fd));o->fd=-1;assert(!unlinkat(rootfd,o->name,0));}
 assert(ledger.charged[R39_STORAGE]==charged);checks++; /* local cleanup never forgives capacity */
 assert(!close(rootfd)&&!rmdir(dir));
}
static void retained_journal(void){
 fixture_policy(&engine39);state.rootIno=42;state.ownerStart=7;
 uint64_t request[2][10]={{0}};
 request[R39_MEMORY][R39_MAIN]=2*sizeof(R403NamespaceImage);
 assert(r39_reserve(&engine39,42,7,request,&root_reservation39)==R39_OK);
 memset(request,0,sizeof(request));
 uint64_t rounded;assert(r39_round(sizeof(R403NamespaceImage),4096,&rounded));
 request[1][R39_CLEANUP_JOURNAL]=rounded-R403_REGISTRY_BYTES;
 request[1][R39_REGISTRY]=R403_REGISTRY_BYTES;uint64_t id=0;
 assert(r39_reserve(&engine39,43,7,request,&id)==R39_OK);
 char dir[]="generated-artifacts/p212-u2-producer-effects-20261129/files/journal-XXXXXX";
 assert(mkdtemp(dir));char file[4096];assert(snprintf(file,sizeof(file),"%s/journal",dir)>0);
 int fd=open(file,O_CREAT|O_EXCL|O_RDWR|O_CLOEXEC,0600);assert(fd>=0);
 assert(!ftruncate(fd,sizeof(R403NamespaceImage)));
 struct stat st;struct statx sx={0};assert(!fstat(fd,&st));
 assert(!syscall(SYS_statx,fd,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&sx));
 metadata_pool422.guardian=getpid();metadata_pool422.receipt.epoch=7;
 metadata_pool422.receipt.namespaceId=9;metadata_pool422.receipt.generation=11;
 R422MetadataSlot *s=&metadata_pool422.slots[0];
 *s=(R422MetadataSlot){.object=43,.reservation=id,.epoch=7,.namespaceId=9,.generation=11,
  .category=R39_CLEANUP_JOURNAL,.state=R422_META_PHYSICAL,.fd=fd,.dev=st.st_dev,
  .ino=st.st_ino,.mount=sx.stx_mnt_id,.bytes=sizeof(R403NamespaceImage),.rounded=rounded};
 static R403NamespaceImage bytes;memset(&bytes,0,sizeof(bytes));
 assert(r422_metadata_effect(s));checks++;
 assert(engine_journal_io39(fd,&bytes,sizeof(bytes),1)&&!fsync(fd));checks++;
 assert(!engine_journal_io39(fd,&bytes,sizeof(bytes)-1,1));checks++;
 s->category=R39_RECOVERY;assert(!engine_journal_io39(fd,&bytes,sizeof(bytes),1));checks++;s->category=R39_CLEANUP_JOURNAL;
 uint64_t charge=engine39.charged[1];
 assert(r39_quarantine(&engine39,id)==R39_OK);
 assert(!r422_metadata_effect(s));checks++; /* no fresh creation */
 assert(engine_journal_io39(fd,&bytes,sizeof(bytes),1));checks++; /* existing bounded journal */
 assert(r39_authorize_retained(&engine39,id,43,8,R39_REGISTRY,0,1)==R39_BAD_STATE);checks++;
 assert(r39_authorize_retained(&engine39,id,43,7,R39_REGISTRY,0,R403_REGISTRY_BYTES+1)==R39_OVER_LIMIT);checks++;
 engine39.policy.aggregate[R39_MEMORY].knowledge=R39_UNKNOWN;
 assert(engine_journal_io39(fd,&bytes,sizeof(bytes),1));checks++;
 assert(engine39.charged[1]==charge);checks++;
 assert(!close(fd));s->fd=-1;assert(!unlink(file)&&!rmdir(dir));
}
static void holders(void){
 fixture_policy(&engine39);uint64_t request[2][10]={{0}},id;
 request[0][0]=64;request[1][0]=64;assert(r39_reserve(&engine39,17,7,request,&id)==R39_OK);
 memset(&local40,0,sizeof(local40));memset(&source_controls423,0,sizeof(source_controls423));
 local40.initialized=source_controls423.initialized=1;
 local40.namespaceEpoch=source_controls423.namespaceEpoch=7;
 local40.namespaceId=source_controls423.namespaceId=9;
 local40.namespaceGeneration=source_controls423.namespaceGeneration=11;
 local40.objects[0]=(R40LocalObject){.reservation=id,.generation=17,.epoch=7,.category=0,
  .state=R39_HELD,.fd=-1,.sourceToken=123};
 source_controls423.objects[0]=local40.objects[0];
 local40.phases[0]=source_controls423.phases[0]=R402_LOCAL_RELEASED;
 R428Holders v={.epoch=7,.namespaceId=9,.generation=11};
 r428_local_objects(&v,&local40);r428_local_objects(&v,&source_controls423);
 assert(v.objects==1&&!v.open&&!v.unknown);checks++;
 source_controls423.objects[0].rpcTicket=3;
 v=(R428Holders){.epoch=7,.namespaceId=9,.generation=11};
 r428_local_objects(&v,&local40);r428_local_objects(&v,&source_controls423);
 assert(v.objects==1&&(v.open&R428_OBJECT));checks++;
 source_controls423.objects[0].rpcTicket=0;
 assert(r39_quarantine(&engine39,id)==R39_OK);
 v=(R428Holders){.epoch=7,.namespaceId=9,.generation=11};
 r428_local_objects(&v,&local40);assert(v.unknown&R428_OBJECT);checks++;
}
int main(void){
 (void)mkdir("generated-artifacts/p212-u2-producer-effects-20261129/files",0700);
 creator(R39_MAIN,0,0);creator(R39_MAIN,0,R402_INTENT);creator(R39_MAIN,0,R402_OBJECT_CREATED);
 creator(R39_SQLITE_TEMP,SQLITE_OPEN_TEMP_DB,0);
 creator(R39_SQLITE_TEMP,SQLITE_OPEN_TEMP_DB,R402_INTENT);
 creator(R39_SQLITE_TEMP,SQLITE_OPEN_TEMP_DB,R402_OBJECT_CREATED);
 swap_category=1;creator(R39_SQLITE_TEMP,SQLITE_OPEN_TEMP_DB,R402_INTENT);swap_category=0;
 retained_journal();holders();
 printf("{\"newNativeAssertions\":%u,\"actualProductionCreatorsInvoked\":true,\"qualification\":false,\"providerAuthority\":\"NONE_COMPONENT_ONLY\"}\n",checks);
 return 0;
}

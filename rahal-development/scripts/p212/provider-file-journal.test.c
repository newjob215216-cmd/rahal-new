/* Real isolated POSIX journal I/O. ONLY external authentication, metadata
 * authority and provider callbacks are adapters. Never linked into Guardian.
 * Includes actual source, not a duplicate provider/journal implementation. */
#define _GNU_SOURCE
#define main retained_provider_file_fixture_main
#include "provider-lifecycle-contract.test.c"
#undef main
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionSha256A24.node.h"
#include <errno.h>
/* Real close, with one explicit post-consumption EINTR adapter for the new
 * retirement fault case only. Production has no adapter/selector. */
static int closeFault432=-1,closeCalls432;
static int fixture_close432(int fd){
 int rc=close(fd);closeCalls432++;
 if(fd==closeFault432){closeFault432=-1;errno=EINTR;return -1;}
 return rc;
}
#define close fixture_close432
#include "../../artifacts/rahal/lib/rawEvidence/persistence/providerJournalA432.node.h"
#undef close
#include <sys/wait.h>
#include <stdlib.h>
static unsigned file_checks,externalCalls,writePermits,writeAcks,sealOK=1,permitOK=1;
static unsigned authenticated=1,replyKind=1,replyReady=1,callbackMutation,releaseTerminal;
static unsigned terminalReentry432,terminalReentryRefused432;
static char fixtureRoot[4096],names432[2][4096];
static R432StoreContract cap432;
#define MUST(x) do{file_checks++;if(!(x)){fprintf(stderr,"FILE_JOURNAL_CHECK:%u:%s\n",file_checks,#x);abort();}}while(0)
static int fixture_seal(const unsigned char *p,size_t n,char out[65]){
 A24Sha sha;a24sha_init(&sha);
 static const unsigned char domain[]="EXTERNAL_AUTH_BOUNDARY_FIXTURE_NOT_A_REAL_KEY";
 a24sha_update(&sha,domain,sizeof(domain));a24sha_update(&sha,p,n);a24sha_final(&sha,out);
 return sealOK;
}
static int fixture_auth(const unsigned char *p,size_t n,const char tag[65]){
 char out[65];return fixture_seal(p,n,out)&&!memcmp(out,tag,65);
}
static int authenticate_store(const R432StoreContract *c,const R40Provider *p){
 return authenticated&&c->category==8&&c->resourceHold==731&&
  !strcmp(p->workspace,"FIXTURE_ONLY");
}
static int permit_write(const R432StoreContract *c,uint64_t seq,unsigned slot,unsigned phase){
 (void)c;(void)seq;(void)slot;(void)phase;writePermits++;return permitOK;
}
static int acknowledge_write(const R432StoreContract *c,uint64_t seq,unsigned slot,unsigned phase,int done){
 (void)c;(void)seq;(void)slot;(void)phase;writeAcks++;return done;
}
static int terminal_store(const R432StoreContract *c,const R40Provider *p){
 if(terminalReentry432){
  terminalReentry432=0;
  terminalReentryRefused432=!r432_provider_store_close((R40Provider *)p);
 }
 (void)c;return releaseTerminal&&(r424_provider_released(p)||
  (!provider_store432.sequence&&!p->attempts));
}
static int receive_reply(const R427ProviderRequest *q,R433ProviderReply *r){
 externalCalls++;
 if(callbackMutation==1&&active)active->request.object++;
 if(callbackMutation==2&&active)active->recoveryOnly=1;
 if(callbackMutation==3&&active)active->recoveryReplaying=1;
 if(!replyReady)return 0;
 r->body=body(q);r->body.kind=replyKind;
 if(q->kind==R427_RELEASE){r->body.issued=101;r->body.expires=200;}
 r->canonicalBytes=1;r->canonical[0]=7;r->signatureBytes=1;r->signature[0]=9;
 return 1;
}
static int durable_submit(const R427ProviderRequest *q){
 static unsigned char actual[R432_RECORD_BYTES];
 MUST(provider_store432.sequence>=2&&
  r427_request_same(q,&provider_store432.record.intent));
 MUST(provider_store432.record.phase==
  (q->kind==R427_RELEASE?R427_RELEASE_UNCERTAIN:R427_UNCERTAIN));
 MUST(r432_read_fd(cap432.fd[provider_store432.sequence&1U],actual)&&
  !memcmp(actual,provider_store432.frame,sizeof(actual)));
 return submit(q); /* genuine EXTERNAL vendor boundary only */
}
static R40Provider file_provider(void){
 R40Provider p=configured();p.request=request();p.receive=receive_reply;
 p.transport.submit=durable_submit;return p;
}
static void reset_store(void){
 /* Test process/restart fixture reset, NOT a production reset API. */
 memset(&provider_store432,0,sizeof(provider_store432));active=NULL;
 authenticated=sealOK=permitOK=replyReady=signatureValid=persist=transport=1;
 replyKind=1;releaseTerminal=callbackMutation=reenter=0;
}
static void pin_cap(void){
 for(unsigned i=0;i<2;i++){
  struct stat st;struct statx sx={0};
  MUST(!fstat(cap432.fd[i],&st));
  MUST(!syscall(SYS_statx,cap432.fd[i],"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&sx));
  cap432.device[i]=(uint64_t)st.st_dev;cap432.inode[i]=(uint64_t)st.st_ino;
  cap432.mount[i]=sx.stx_mnt_id;
 }
}
static void pair(unsigned number){
 reset_store();
 cap432=(R432StoreContract){.fd={-1,-1},.resourceHold=731,.epoch=1,.category=8,.fresh=1,
  .authenticate=authenticate_store,.seal=fixture_seal,.verify=fixture_auth,
  .before=permit_write,.after=acknowledge_write,.terminal=terminal_store};
 memcpy(cap432.storeId,hashC,65);
 for(unsigned i=0;i<2;i++){
  int n=snprintf(names432[i],sizeof(names432[i]),"%s/case-%u-slot-%u",fixtureRoot,number,i);
  MUST(n>0&&(size_t)n<sizeof(names432[i]));
  cap432.fd[i]=open(names432[i],O_RDWR|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);
  MUST(cap432.fd[i]>=0);
  MUST(!ftruncate(cap432.fd[i],R432_RECORD_BYTES));
  if(number!=17)MUST(!posix_fallocate(cap432.fd[i],0,R432_RECORD_BYTES));
  MUST(!fdatasync(cap432.fd[i]));
 }
 pin_cap();
}
static void detach(void){
 for(unsigned i=0;i<2;i++){
  if(cap432.fd[i]>=0)MUST(!close(cap432.fd[i]));
  cap432.fd[i]=-1;
 }
}
static void reopen(void){
 reset_store();
 for(unsigned i=0;i<2;i++){
  cap432.fd[i]=open(names432[i],O_RDWR|O_NOFOLLOW|O_CLOEXEC);
  MUST(cap432.fd[i]>=0);
 }
 pin_cap();
}
static void begin_send(R40Provider *p){
 MUST(r432_provider_store_bind(p,&cap432));
 MUST(p->phase==R427_IDLE&&provider_store432.loaded&&!provider_store432.sequence);
 MUST(r427_request_begin(p,&p->request,0x3ff)&&provider_store432.sequence==1);
 MUST(provider_store432.record.phase==R427_PENDING);
 MUST(r427_request_send(p)&&provider_store432.sequence==2);
 MUST(provider_store432.record.phase==R427_UNCERTAIN);
}
static void damage_bank(int fd){
 unsigned char damaged=0;
 MUST(pread(fd,&damaged,1,80)==1);damaged^=0x80;
 MUST(pwrite(fd,&damaged,1,80)==1&&!fdatasync(fd));
}
#ifndef R435_FILE_ENTRY
#define R435_FILE_ENTRY main
#endif
int R435_FILE_ENTRY(int argc,char **argv){
 if(argc!=2)return 2;
 int n=snprintf(fixtureRoot,sizeof(fixtureRoot),"%s/provider-store.XXXXXX",argv[1]);
 MUST(n>0&&(size_t)n<sizeof(fixtureRoot)&&mkdtemp(fixtureRoot));
 R40Provider p;
 pair(1);p=file_provider();active=&p;begin_send(&p);
 MUST(r433_provider_poll(&p,20)&&r40_provider_reserved(&p,20));
 MUST(provider_store432.sequence==3&&provider_store432.record.reservationBytes==1);
 MUST(!r432_provider_store_close(&p)); /* not a release receipt */
 MUST(r427_release_begin(&p,hashC,101)&&r427_request_send(&p));
 MUST(!r433_provider_poll(&p,110)); /* wrong reservation-shaped response */
 MUST(p.phase==R427_RELEASE_UNCERTAIN);
 replyKind=2;MUST(r433_provider_poll(&p,110)&&r424_provider_released(&p));
 MUST(provider_store432.sequence==6&&provider_store432.record.releaseBytes==1);
 MUST(!r432_provider_store_close(&p));releaseTerminal=1;
 MUST(r432_provider_store_close(&p)&&provider_store432.closed);
 MUST(r432_provider_store_close(&p));cap432.fd[0]=cap432.fd[1]=-1;
 /* Actual independently reopened files, not an in-memory journal mock. */
 reopen();p=file_provider();
 MUST(r432_provider_store_bind(&p,&cap432)&&p.phase==R427_DISABLED);
 uint64_t seq=provider_store432.sequence;
 MUST(r429_provider_recover(&p,300)&&r424_provider_released(&p));
 MUST(provider_store432.sequence==seq+1); /* ONE final replay checkpoint */
 MUST(p.recoveryOnly&&!r40_provider_reserved(&p,20)&&!p.recoveryReplaying);
 detach();
 /* An authenticated uncertain request after an actual fixture process death
  * is looked up with the SAME key. No production actor is launched. */
 pair(2);
 pid_t child=fork();MUST(child>=0);
 if(!child){
  p=file_provider();begin_send(&p);_exit(73);
 }
 int status=0;MUST(waitpid(child,&status,0)==child&&WIFEXITED(status)&&WEXITSTATUS(status)==73);
 detach();reopen();p=file_provider();externalCalls=submits=lookups=0;
 MUST(r432_provider_store_bind(&p,&cap432)&&p.phase==R427_DISABLED);
 MUST(r429_provider_recover(&p,20)&&p.phase==R427_UNCERTAIN);
 MUST(!submits&&!externalCalls&&r427_request_same(&p.intent,&p.request));
 R427ProviderRequest original=request();
 MUST(r427_request_same(&p.intent,&original));
 /* Vendor-side idempotency knowledge is EXTERNAL to the crashed process.
  * The retained generic lookup fixture's parent memory still holds case 1's
  * release; seed its genuine external boundary from the original request,
  * not from the just-decoded candidate whose equality is checked above. */
 submitted=original;
 MUST(!memcmp(p.intent.idempotency,hashA,65)&&r427_request_reconcile(&p,&p.intent)&&lookups==1);
 MUST(r433_provider_poll(&p,20)&&p.recoveryOnly&&!r40_provider_reserved(&p,20));
 MUST(r427_release_begin(&p,hashC,101)&&r427_request_send(&p));
 detach();reopen();p=file_provider();
 MUST(r432_provider_store_bind(&p,&cap432));seq=provider_store432.sequence;
 MUST(r429_provider_recover(&p,110)&&p.phase==R427_RELEASE_UNCERTAIN);
 MUST(provider_store432.sequence==seq+1&&!memcmp(p.intent.idempotency,hashC,65));
 replyKind=2;MUST(r433_provider_poll(&p,110)&&r424_provider_released(&p));
 detach();
 /* Metadata refusal prevents the first persistence and therefore send. */
 pair(3);p=file_provider();MUST(r432_provider_store_bind(&p,&cap432));
 permitOK=0;unsigned sent=submits;
 MUST(!r427_request_begin(&p,&p.request,0x3ff)&&provider_store432.uncertain);
 MUST(!r427_request_send(&p)&&submits==sent);detach();
 /* A genuine short file is rejected, not padded into successful recovery. */
 pair(4);MUST(!ftruncate(cap432.fd[1],128));p=file_provider();
 MUST(!r432_provider_store_bind(&p,&cap432)&&provider_store432.uncertain);detach();
 /* Tampered newest bank falls back to SAME intent in previous valid bank. */
 pair(5);p=file_provider();begin_send(&p);
 damage_bank(cap432.fd[0]);
 detach();reopen();p=file_provider();MUST(r432_provider_store_bind(&p,&cap432));
 MUST(provider_store432.sequence==1&&r429_provider_recover(&p,20));
 MUST(p.phase==R427_UNCERTAIN&&!memcmp(p.intent.idempotency,hashA,65));
 damage_bank(cap432.fd[0]); /* new recovery checkpoint must also be corrupt */
 detach();
 /* Antirollback floor refuses the older bank when floor requires latest. */
 reopen();cap432.minimumSequence=2;p=file_provider();
 MUST(!r432_provider_store_bind(&p,&cap432)&&provider_store432.uncertain);detach();
 cap432.minimumSequence=0;
 /* Missing authenticity, bad exact FD identity, mount and modes all refuse. */
 pair(6);authenticated=0;p=file_provider();MUST(!r432_provider_store_bind(&p,&cap432));detach();
 pair(7);cap432.inode[0]++;p=file_provider();MUST(!r432_provider_store_bind(&p,&cap432));detach();
 pair(8);cap432.mount[0]++;p=file_provider();MUST(!r432_provider_store_bind(&p,&cap432));detach();
 pair(9);MUST(!fchmod(cap432.fd[0],0644));p=file_provider();MUST(!r432_provider_store_bind(&p,&cap432));detach();
 pair(10);p=file_provider();begin_send(&p);replyReady=0;
 MUST(!r433_provider_poll(&p,20)&&p.phase==R427_UNCERTAIN);
 replyReady=1;signatureValid=0;MUST(!r433_provider_poll(&p,20)&&p.phase==R427_UNCERTAIN);
 signatureValid=1;MUST(r433_provider_poll(&p,20));detach();
 /* External callback cannot mutate request/config while supplying a reply. */
 pair(11);p=file_provider();active=&p;begin_send(&p);callbackMutation=1;
 MUST(!r433_provider_poll(&p,20)&&p.phase==R427_QUARANTINED);detach();
 /* Real OFD contention: a separately opened writer is refused. */
 pair(12);p=file_provider();begin_send(&p);
 int blocked=open(names432[0],O_RDWR|O_NOFOLLOW|O_CLOEXEC);MUST(blocked>=0);
 struct flock lock={.l_type=F_WRLCK,.l_whence=SEEK_SET,.l_start=0,.l_len=0};
 MUST(fcntl(blocked,F_OFD_SETLK,&lock)==-1&&(errno==EAGAIN||errno==EACCES));
 MUST(!close(blocked));detach();
 pair(13);p=file_provider();MUST(r432_provider_store_bind(&p,&cap432));
 releaseTerminal=1;MUST(r432_provider_store_close(&p)&&!r424_provider_released(&p));
 cap432.fd[0]=cap432.fd[1]=-1;
 pair(18);p=file_provider();MUST(r432_provider_store_bind(&p,&cap432));
 releaseTerminal=1;terminalReentry432=1;terminalReentryRefused432=0;
 MUST(r432_provider_store_close(&p)&&terminalReentryRefused432&&!provider_store432.busy);
 cap432.fd[0]=cap432.fd[1]=-1;
 pair(19);p=file_provider();MUST(r432_provider_store_bind(&p,&cap432));
 releaseTerminal=1;closeFault432=cap432.fd[0];
 int other432=cap432.fd[1],beforeCloses432=closeCalls432;
 MUST(!r432_provider_store_close(&p)&&!provider_store432.closed&&
  provider_store432.closeUnknown&&provider_store432.uncertain&&!provider_store432.busy);
 MUST(closeCalls432==beforeCloses432+2);
 MUST(fcntl(other432,F_GETFD)==-1&&errno==EBADF);
 MUST(!r432_provider_store_close(&p)&&closeCalls432==beforeCloses432+2);
 cap432.fd[0]=cap432.fd[1]=-1;
 for(unsigned mutation=2;mutation<=3;mutation++){
  pair(12+mutation);p=file_provider();active=&p;begin_send(&p);callbackMutation=mutation;
  MUST(!r433_provider_poll(&p,20)&&p.phase==R427_QUARANTINED);detach();
 }
 pair(17);p=file_provider();
 MUST(!r432_provider_store_bind(&p,&cap432)&&provider_store432.uncertain);detach();
 printf("{\"checks\":%u,\"failed\":0,\"scope\":\"REAL_ISOLATED_PROVIDER_JOURNAL_IO\","
  "\"actualFixtureCrashExit\":73,\"liveProviderCalls\":0,\"productionActors\":0,"
  "\"providerCapacityReserved\":false,\"externalAuthentication\":\"FIXTURE_ONLY\","
  "\"writePermits\":%u,\"writeAcknowledgements\":%u}\n",file_checks,writePermits,writeAcks);
 return 0;
}

/* Provider control-plane durability for the existing R427/R429 machine.
 * No pathname opener, key generator, capacity issuer or provider state machine.
 * The actual authenticated control plane must transfer TWO preallocated
 * RecoveryMetadata descriptors, their resource/antirollback authority, and its
 * seal/verification implementation. Inner A403 bootstrap requires a provider
 * grant, so its not-yet-created journals CANNOT persist the first outer intent.
 * This distinct pre-provisioned control-plane resource resolves that cycle
 * without changing A403/A402/A418 or treating local bytes as outer capacity.
 *
 * Record version 432 is NEW, explicitly encoded (never C padding). Existing
 * accepted persisted formats are not modified or interpreted as this record.
 */
#ifndef RAHAL_PROVIDER_JOURNAL432
#define RAHAL_PROVIDER_JOURNAL432
#include <sys/stat.h>
#include <fcntl.h>
#include <unistd.h>
#include <errno.h>
#include <sys/syscall.h>
#include <linux/stat.h>
#include "providerReservationA40.node.h"
#define R432_RECORD_BYTES 196608U
#define R432_TAG_BYTES 65U
#define R432_CONTENT_BYTES (R432_RECORD_BYTES-R432_TAG_BYTES)
typedef struct R432StoreContract R432StoreContract;
struct R432StoreContract {
 int fd[2];
 uint64_t device[2],inode[2],mount[2],minimumSequence,resourceHold,epoch;
 unsigned category,fresh;
 char storeId[65];
 /* Authentication must bind descriptor identities, fixed bytes, category,
  * configuration, minimum sequence and fresh-store authorization. These
  * callbacks are trusted native control-plane boundaries, NOT JS setters.
  * Provisioning also owns the durable parent/name/alias lifecycle. before()
  * revalidates that ownership and admits the complete bounded operation;
  * after() must retain any ambiguous effect. st_blocks is a guest allocation
  * check ONLY, never a substitute for the control-plane or provider receipt.
  * terminal() authorizes retiring this actor's descriptor custody, not
  * deleting the control plane's durable history or forging physical GC. */
 int (*authenticate)(const R432StoreContract *,const R40Provider *);
 int (*seal)(const unsigned char *,size_t,char[65]);
 int (*verify)(const unsigned char *,size_t,const char[65]);
 int (*before)(const R432StoreContract *,uint64_t,unsigned,unsigned);
 int (*after)(const R432StoreContract *,uint64_t,unsigned,unsigned,int);
 int (*terminal)(const R432StoreContract *,const R40Provider *);
};
typedef struct {
 R40Provider *owner;
 R432StoreContract authority,snapshot;
 R429ProviderRecovery record;
 R427ProviderConfiguration configuration;
 uint64_t sequence;
 unsigned bound,busy,uncertain,loaded,closed,closeUnknown;
 unsigned char frame[R432_RECORD_BYTES],readback[R432_RECORD_BYTES];
} R432ProviderStore;
static R432ProviderStore provider_store432;
typedef struct {unsigned char *p;size_t at,limit;int ok,read;} R432Codec;
static void r432_bytes(R432Codec *c,void *p,size_t n){
 if(!c->ok||c->at>c->limit||n>c->limit-c->at){c->ok=0;return;}
 if(c->read)memcpy(p,c->p+c->at,n);else memcpy(c->p+c->at,p,n);
 c->at+=n;
}
static void r432_u64(R432Codec *c,uint64_t *v){
 unsigned char b[8]={0};
 if(!c->read)for(unsigned i=0;i<8;i++)b[i]=(unsigned char)(*v>>(56-8*i));
 r432_bytes(c,b,8);
 if(c->read){*v=0;for(unsigned i=0;i<8;i++)*v=(*v<<8)|b[i];}
}
static void r432_unsigned(R432Codec *c,unsigned *v){
 uint64_t n=*v;r432_u64(c,&n);
 if(n>UINT32_MAX)c->ok=0;else if(c->read)*v=(unsigned)n;
}
static void r432_string(R432Codec *c,char *p,size_t cap){
 uint64_t n=c->read?0:strnlen(p,cap);
 r432_u64(c,&n);
 if(n>=cap){c->ok=0;return;}
 if(c->read)memset(p,0,cap);
 r432_bytes(c,p,(size_t)n);
 if(c->read&&memchr(p,0,(size_t)n))c->ok=0;
}
static void r432_quantity(R432Codec *c,R40ProviderQuantity *q){
 r432_u64(c,&q->bytes);r432_u64(c,&q->metadata);
 r432_u64(c,&q->inodes);r432_u64(c,&q->entries);
}
static void r432_request(R432Codec *c,R427ProviderRequest *q){
 r432_unsigned(c,&q->kind);r432_u64(c,&q->epoch);r432_u64(c,&q->namespaceId);
 r432_u64(c,&q->generation);r432_u64(c,&q->object);r432_u64(c,&q->cow);
 r432_u64(c,&q->replication);
 for(unsigned i=0;i<10;i++)r432_quantity(c,&q->categories[i]);
 r432_string(c,q->idempotency,65);r432_string(c,q->reservationHash,65);
}
static void r432_body(R432Codec *c,R40ProviderBody *b){
 unsigned v=b->version,k=b->kind;
 r432_unsigned(c,&v);r432_unsigned(c,&k);
 if(c->read){b->version=v;b->kind=k;}
 r432_string(c,b->provider,96);r432_string(c,b->workspace,96);
 r432_string(c,b->volume,96);r432_string(c,b->reservation,96);
 r432_string(c,b->lease,96);r432_string(c,b->key,96);
 r432_string(c,b->reservationHash,65);r432_u64(c,&b->issued);r432_u64(c,&b->expires);
 r432_u64(c,&b->cowSnapshot);r432_u64(c,&b->replicationSnapshot);
 for(unsigned i=0;i<10;i++)r432_quantity(c,&b->categories[i]);
 r432_string(c,b->requestHash,65);r432_u64(c,&b->epoch);r432_u64(c,&b->namespaceId);
 r432_u64(c,&b->generation);r432_u64(c,&b->object);
}
static void r432_blob(R432Codec *c,unsigned char *p,size_t *n,size_t cap){
 uint64_t length=*n;r432_u64(c,&length);
 if(length>cap){c->ok=0;return;}
 if(c->read){*n=(size_t)length;memset(p,0,cap);}
 r432_bytes(c,p,(size_t)length);
}
static int r432_same(void){
 R432ProviderStore *s=&provider_store432;
 return s->bound&&!s->closed&&!s->closeUnknown&&
  !memcmp(&s->authority,&s->snapshot,sizeof(s->snapshot));
}
static int r432_pins(void){
 R432ProviderStore *s=&provider_store432;
 for(unsigned i=0;i<2;i++){
  struct stat st;struct statx sx={0};
   int flags=fcntl(s->authority.fd[i],F_GETFL);
   int descriptorFlags=fcntl(s->authority.fd[i],F_GETFD);
   if(descriptorFlags<0||!(descriptorFlags&FD_CLOEXEC)||
    flags<0||(flags&O_ACCMODE)!=O_RDWR||(flags&O_APPEND)||
   fstat(s->authority.fd[i],&st)||!S_ISREG(st.st_mode)||st.st_nlink!=1||
   st.st_uid!=geteuid()||(st.st_mode&0777)!=0600||
   st.st_size!=R432_RECORD_BYTES||st.st_blocks<0||
   (uint64_t)st.st_blocks<(R432_RECORD_BYTES/512U+(R432_RECORD_BYTES%512U!=0))||
   (uint64_t)st.st_dev!=s->authority.device[i]||
   (uint64_t)st.st_ino!=s->authority.inode[i]||
   syscall(SYS_statx,s->authority.fd[i],"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&sx)||
   !(sx.stx_mask&STATX_MNT_ID)||sx.stx_mnt_id!=s->authority.mount[i])return 0;
 }
 return 1;
}
static int r432_read_fd(int fd,unsigned char *bytes){
 size_t at=0;
 for(unsigned calls=0;at<R432_RECORD_BYTES&&calls<64;calls++){
  ssize_t n=pread(fd,bytes+at,R432_RECORD_BYTES-at,(off_t)at);
  if(n<=0)return 0;
  at+=(size_t)n;
 }
 return at==R432_RECORD_BYTES;
}
static int r432_codec(R432ProviderStore *s,int read){
 R432Codec c={.p=s->frame,.limit=R432_CONTENT_BYTES,.ok=1,.read=read};
 uint64_t magic=UINT64_C(0x524148414c343332),version=432;
 uint64_t sequence=s->record.sequence;
 char store[65];memcpy(store,s->authority.storeId,65);
 r432_u64(&c,&magic);r432_u64(&c,&version);r432_u64(&c,&sequence);
 r432_string(&c,store,65);
 if(magic!=UINT64_C(0x524148414c343332)||version!=432||!sequence||
   sequence<s->authority.minimumSequence||memcmp(store,s->authority.storeId,65))return 0;
 s->record.sequence=sequence;
 char *names[]={s->configuration.provider,s->configuration.workspace,s->configuration.volume,
  s->configuration.lease,s->configuration.key};
 for(unsigned i=0;i<5;i++){
  char value[96];memcpy(value,names[i],96);r432_string(&c,value,96);
  if(memcmp(value,names[i],96))return 0;
 }
 r432_request(&c,&s->record.intent);r432_unsigned(&c,&s->record.phase);
 r432_unsigned(&c,&s->record.known);
 r432_string(&c,s->record.priorReservationHash,65);r432_string(&c,s->record.outcomeHash,65);
 r432_body(&c,&s->record.reservation);r432_body(&c,&s->record.release);
 r432_blob(&c,s->record.reservationCanonical,&s->record.reservationBytes,65536);
 r432_blob(&c,s->record.reservationSignature,&s->record.reservationSignatureBytes,8192);
 r432_blob(&c,s->record.releaseCanonical,&s->record.releaseBytes,65536);
 r432_blob(&c,s->record.releaseSignature,&s->record.releaseSignatureBytes,8192);
 if(!c.ok||!r429_request_shape(&s->record.intent,s->record.known)||
   s->record.phase<R427_PENDING||s->record.phase>R427_QUARANTINED)return 0;
 if(read)for(size_t i=c.at;i<c.limit;i++)if(c.p[i])return 0;
 return 1;
}
static int r432_tag(void){
 R432ProviderStore *s=&provider_store432;
 const char *tag=(const char *)s->frame+R432_CONTENT_BYTES;
 return r40_hash(tag)&&s->authority.verify(s->frame,R432_CONTENT_BYTES,tag)==1&&
  r432_same()&&r432_pins();
}
static int r432_load(R429ProviderRecovery *out){
 R432ProviderStore *s=&provider_store432;
 if(!out||!r432_same()||s->busy||s->uncertain||!r432_pins())return 0;
 s->busy=1;uint64_t best=0;int selected=-1,nonzero=0;
 for(unsigned i=0;i<2;i++){
  if(!r432_read_fd(s->authority.fd[i],s->frame))goto failed;
  for(unsigned n=0;n<R432_RECORD_BYTES;n++)nonzero|=s->frame[n]!=0;
  memset(&s->record,0,sizeof(s->record));
  if(!r432_tag()||!r432_codec(s,1))continue;
  if(s->record.sequence==best&&best)goto failed; /* divergent/equal heads */
  if(s->record.sequence>best){best=s->record.sequence;selected=(int)i;}
 }
 if(selected<0){
  s->loaded=1;s->sequence=0;s->busy=0;
  /* Only the separately authenticated fresh pre-provisioned control store
   * may start empty. Malformed/nonempty journals cannot mint a new request. */
  if(nonzero||!s->authority.fresh||s->authority.minimumSequence)goto failed;
  memset(&s->record,0,sizeof(s->record));return 0;
 }
 if(!r432_read_fd(s->authority.fd[selected],s->frame)||
   !r432_tag()||!r432_codec(s,1)||s->record.sequence!=best)goto failed;
 *out=s->record;s->sequence=best;s->loaded=1;s->busy=0;return 1;
failed:s->busy=0;s->uncertain=1;return 0;
}
static int r432_authenticate(const R429ProviderRecovery *r,const R427ProviderConfiguration *c){
 R432ProviderStore *s=&provider_store432;
 if(!(r&&c&&r432_same()&&!s->busy&&!s->uncertain&&s->loaded&&
  r->sequence==s->sequence&&!memcmp(r,&s->record,sizeof(*r))&&
  !strcmp(c->provider,s->configuration.provider)&&!strcmp(c->workspace,s->configuration.workspace)&&
  !strcmp(c->volume,s->configuration.volume)&&!strcmp(c->lease,s->configuration.lease)&&
  !strcmp(c->key,s->configuration.key)&&r432_pins()))return 0;
 /* Cold authentication uses the same native verifier as load. Hold the
  * existing store guard so callback re-entry cannot replace its record. */
 s->busy=1;int valid=r432_tag();s->busy=0;
 return valid&&!s->uncertain&&s->loaded&&r->sequence==s->sequence&&
  !memcmp(r,&s->record,sizeof(*r));
}
static int r432_retain(const R40ProviderBody *b,R40SignedBytes bytes,
 R40SignedBytes sig,const char *digest){
 R432ProviderStore *s=&provider_store432;
 if(!b||!r432_same()||s->uncertain||s->busy||!r40_hash(digest)||
   !r40_provider_shape(b)||!bytes.bytes||!bytes.length||bytes.length>65536||
   !sig.bytes||!sig.length||sig.length>8192)return 0;
 if(b->kind==R427_RESERVE){
  s->record.reservation=*b;s->record.reservationBytes=bytes.length;
  s->record.reservationSignatureBytes=sig.length;
  memcpy(s->record.reservationCanonical,bytes.bytes,bytes.length);
  memcpy(s->record.reservationSignature,sig.bytes,sig.length);
 }else if(b->kind==R427_RELEASE){
  s->record.release=*b;s->record.releaseBytes=bytes.length;
  s->record.releaseSignatureBytes=sig.length;
  memcpy(s->record.releaseCanonical,bytes.bytes,bytes.length);
  memcpy(s->record.releaseSignature,sig.bytes,sig.length);
 }else return 0;
 return 1; /* only the existing verified-receipt caller stages these bytes */
}
static int r432_checkpoint(const R427ProviderRequest *q,unsigned phase,const char *digest){
 R432ProviderStore *s=&provider_store432;
 if(!q||!r432_same()||!s->loaded||s->uncertain||s->busy||s->sequence==UINT64_MAX||
   !r432_pins()||!r429_request_shape(q,0x3ff))return 0;
 s->busy=1;s->record.intent=*q;s->record.phase=phase;s->record.known=0x3ff;
 s->record.sequence=s->sequence+1;
 memcpy(s->record.priorReservationHash,q->reservationHash,65);
 memset(s->record.outcomeHash,0,65);
 if(digest){if(!r40_hash(digest))goto failed;memcpy(s->record.outcomeHash,digest,65);}
 memset(s->frame,0,sizeof(s->frame));
 if(!r432_codec(s,0))goto failed;
 char tag[65]={0};
 if(s->authority.seal(s->frame,R432_CONTENT_BYTES,tag)!=1||
   !r40_hash(tag)||!r432_same())goto failed;
 memcpy(s->frame+R432_CONTENT_BYTES,tag,65);
 unsigned slot=(unsigned)(s->record.sequence&1U);
 if(s->authority.before(&s->authority,s->record.sequence,slot,phase)!=1||
   !r432_same()||!r432_pins())goto failed;
 size_t at=0;
 for(unsigned calls=0;at<sizeof(s->frame)&&calls<64;calls++){
  ssize_t n=pwrite(s->authority.fd[slot],s->frame+at,sizeof(s->frame)-at,(off_t)at);
  if(n<=0)goto effect_failed;
  at+=(size_t)n;
 }
 if(at!=sizeof(s->frame)||fdatasync(s->authority.fd[slot])||
   !r432_read_fd(s->authority.fd[slot],s->readback)||
   memcmp(s->frame,s->readback,sizeof(s->frame))||!r432_pins())goto effect_failed;
 if(s->authority.after(&s->authority,s->record.sequence,slot,phase,1)!=1||
   !r432_same()||!r432_pins())goto failed;
 s->sequence=s->record.sequence;s->busy=0;return 1;
effect_failed:
 (void)s->authority.after(&s->authority,s->record.sequence,slot,phase,0);
failed:s->busy=0;s->uncertain=1;return 0;
}
/* Install only against a private, authenticated native control-plane contract.
 * Merely possessing a regular local file is explicitly NOT such authority.
 * Descriptor custody transfers on attempted bind and is retained on failure.
 * No open/create/unlink, URL, env key, SQL or N-API authority surface exists. */
static int r432_provider_store_bind(R40Provider *p,const R432StoreContract *c){
 R432ProviderStore *s=&provider_store432;
 if(!p||!c||s->bound||s->uncertain||!p->verify||!p->receive||
  !p->transport.submit||!p->transport.lookup||
  (p->phase!=R427_IDLE&&p->phase!=R427_DISABLED)||p->busy||
  p->state!=R40_PROVIDER_UNKNOWN||!p->provider||!p->workspace||!p->volume||
  !p->lease||!p->pinnedKey)return 0;
 s->owner=p;s->authority=s->snapshot=*c;s->bound=1;
 if(c->fd[0]<0||c->fd[1]<0||c->fd[0]==c->fd[1]||
   (c->device[0]==c->device[1]&&c->inode[0]==c->inode[1])||
   c->category!=8||!c->resourceHold||!c->epoch||c->fresh>1||
   !r40_hash(c->storeId)||!c->authenticate||!c->seal||!c->verify||
   !c->before||!c->after||!c->terminal||!r432_pins())goto refused;
 char *dst[]={s->configuration.provider,s->configuration.workspace,s->configuration.volume,
  s->configuration.lease,s->configuration.key};
 const char *src[]={p->provider,p->workspace,p->volume,p->lease,p->pinnedKey};
 for(unsigned i=0;i<5;i++){
  if(!src[i][0]||strnlen(src[i],96)>=96)goto refused;
  snprintf(dst[i],96,"%s",src[i]);
 }
 R40Provider initial=*p;
 if(c->authenticate(c,p)!=1||!r432_same()||memcmp(&initial,p,sizeof(initial)))goto refused;
 /* Native exclusive OFD locks supplement (never replace) authenticated
  * single-writer descriptor custody. Conflicts are real refusal, not retries. */
 for(unsigned i=0;i<2;i++){
  struct flock lock={.l_type=F_WRLCK,.l_whence=SEEK_SET,.l_start=0,.l_len=0};
  if(c->before(c,0,i,R427_IDLE)!=1||!r432_same()||!r432_pins())goto refused;
  int locked=fcntl(c->fd[i],F_OFD_SETLK,&lock)==0;
  if(c->after(c,0,i,R427_IDLE,locked)!=1||!locked||!r432_same()||!r432_pins())goto refused;
 }
 p->transport.checkpoint=r432_checkpoint;p->retain=r432_retain;
 p->journal=(R429ProviderJournal){r432_load,r432_authenticate};
 /* Read/verify the existing pair now, so a pending old intent cannot be
  * overwritten by request_begin on restart. Empty signed-fresh is distinct. */
 if(r432_load(&provider_recovery429)){
  p->phase=R427_DISABLED;return 1; /* existing recovery must run first */
 }
 if(s->uncertain||!r432_same()||!r432_pins())goto refused;
 p->phase=R427_IDLE;return 1;
refused:s->uncertain=1;return 0;
}
static int r432_provider_store_close(R40Provider *p){
 R432ProviderStore *s=&provider_store432;
 if(!s->bound)return 1;
 if(s->closed)return !s->closeUnknown;
 int neverSubmitted=s->sequence==0&&s->loaded&&!s->record.sequence&&
  !s->record.intent.kind&&!p->attempts&&!p->recoveryOnly&&!p->recoveryAttempted&&
  p->phase==R427_IDLE&&p->state==R40_PROVIDER_UNKNOWN;
 if(s->owner!=p||s->busy||s->uncertain||s->closeUnknown||
  (!r424_provider_released(p)&&!neverSubmitted)||!s->authority.terminal)return 0;
 /* terminal is an external callback too. Hold the existing operation guard
  * across callback, validation and retirement, not just file checkpoints. */
 s->busy=1;
 if(s->authority.terminal(&s->authority,p)!=1||!r432_same()||!r432_pins())
  goto retained;
 if(s->uncertain||!s->loaded||s->owner!=p||
   (!neverSubmitted&&!r424_provider_released(p))||
   (neverSubmitted&&(s->sequence||s->record.sequence||s->record.intent.kind||
    p->attempts||p->recoveryOnly||p->recoveryAttempted||
    p->phase!=R427_IDLE||p->state!=R40_PROVIDER_UNKNOWN)))goto retained;
 if(neverSubmitted)for(unsigned slot=0;slot<2;slot++){
  if(!r432_read_fd(s->authority.fd[slot],s->readback))goto retained;
  for(unsigned i=0;i<R432_RECORD_BYTES;i++)if(s->readback[i])goto retained;
 }
 for(unsigned i=0;i<2;i++){
  int fd=s->authority.fd[i];
  /* Consume once. A close error cannot justify retrying a reused integer. */
  s->authority.fd[i]=s->snapshot.fd[i]=-1;
  /* An error on one consumed FD cannot strand the other independent FD.
   * Neither integer is retried, even EINTR; uncertain custody is retained. */
  if(close(fd)){s->closeUnknown=1;s->uncertain=1;}
 }
 /* closed means proven local retirement to lifecycleController, not merely
  * that both integers were consumed. Keep the parent hold on uncertainty. */
 s->closed=!s->closeUnknown;s->busy=0;return !s->closeUnknown;
retained:
 s->busy=0;return 0;
}
#endif

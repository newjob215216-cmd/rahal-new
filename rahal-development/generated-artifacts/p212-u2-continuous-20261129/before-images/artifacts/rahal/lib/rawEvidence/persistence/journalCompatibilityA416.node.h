/* Historical native x86-64 v1 layout, recovered from the A415 before-images.
 * Decoder only. Never serialize this layout or restore an issuer/descriptor.
 * Not a migration: legacy journal bytes and historical receipts stay intact. */
#ifndef RAHAL_JOURNAL_COMPATIBILITY416
#define RAHAL_JOURNAL_COMPATIBILITY416
#include "localStorageA40.node.h"
typedef struct {
 uint64_t reservation,sourceToken,generation,epoch,dev,ino,mount,maximum,rounded;
 uint64_t plannedOffset,plannedLength,copiedBytes;unsigned copyInFlight;
 int fd;unsigned category,state;char name[80];
} R416LegacyObject;
_Static_assert(sizeof(void *)==8,"historical journal ABI requires 64-bit pointers");
_Static_assert(sizeof(R416LegacyObject)==offsetof(R40LocalObject,rpcConnection),
 "v1 prefix must match the recorded historical layout");
typedef struct {
 uint32_t magic,version;
 uint64_t sequence,epoch,rootDev,rootIno,rootMount;
 R39Ledger ledger;R416LegacyObject objects[R40_LOCAL_SLOTS];
 unsigned phases[R40_LOCAL_SLOTS];char sha[65];
} R416LegacyNamespace;
enum {R416_JOURNAL_INVALID=0,R416_JOURNAL_V2=1,R416_JOURNAL_V1_INVENTORY=2};
/* Read only an O_RDONLY inode, exact size, single link. pread has no shared
 * seek-state side effects. O_NOATIME is required by production recovery open.
 * The caller owns a finite arena; no heap or variable-sized stack object. */
static inline int r416_journal_read(int fd,void *bytes,size_t size,size_t hashOffset,
 uint32_t magic,uint32_t version,int readonlyOnly){
 struct stat before,after;int flags=fcntl(fd,F_GETFL);
 if(flags<0||((flags&O_ACCMODE)!=O_RDONLY&&
    (readonlyOnly||(flags&O_ACCMODE)!=O_RDWR))||fstat(fd,&before)||
   !S_ISREG(before.st_mode)||before.st_nlink!=1||before.st_uid!=geteuid()||
   (before.st_mode&0777)!=0600||before.st_size!=(off_t)size||
   size<8||hashOffset>size||size-hashOffset<65)return 0;
 size_t done=0;
 while(done<size){
  ssize_t n=pread(fd,(unsigned char *)bytes+done,size-done,(off_t)done);
  if(n<=0)return 0;
  done+=(size_t)n;
 }
 if(fstat(fd,&after)||before.st_dev!=after.st_dev||before.st_ino!=after.st_ino||
   before.st_size!=after.st_size||before.st_mtim.tv_sec!=after.st_mtim.tv_sec||
   before.st_mtim.tv_nsec!=after.st_mtim.tv_nsec||
   before.st_ctim.tv_sec!=after.st_ctim.tv_sec||before.st_ctim.tv_nsec!=after.st_ctim.tv_nsec||
   memcmp(bytes,&magic,4)||memcmp((unsigned char *)bytes+4,&version,4))return 0;
 A24Sha h;char digest[65];a24sha_init(&h);
 a24sha_update(&h,bytes,hashOffset);a24sha_final(&h,digest);
 if(memcmp(digest,(unsigned char *)bytes+hashOffset,65))return 0;
 for(size_t i=hashOffset+65;i<size;i++)if(((unsigned char *)bytes)[i])return 0;
 return 1;
}
static inline void r416_legacy_object(const R416LegacyObject *old,R40LocalObject *out){
 memset(out,0,sizeof(*out));
 memcpy(out,old,sizeof(*old));
 /* Even syntactically FREE objects cannot restore a historical descriptor. */
 out->fd=-1;
 if(out->state)out->state=R39_QUARANTINED;
}
static inline void r416_inventory_quarantine(R39Ledger *l,R40LocalObject objects[64],
 unsigned phases[64]){
 l->guardian=-1;
 for(unsigned i=0;i<R39_SLOTS;i++)
  if(l->obligations[i].state==R39_HELD)l->obligations[i].state=R39_QUARANTINED;
 for(unsigned i=0;i<R40_LOCAL_SLOTS;i++){
  objects[i].fd=-1;
  if(objects[i].state){objects[i].state=R39_QUARANTINED;phases[i]=R402_QUARANTINED;}
 }
}
#endif

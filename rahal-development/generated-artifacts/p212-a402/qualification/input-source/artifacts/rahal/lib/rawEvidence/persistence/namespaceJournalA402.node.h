/* Native alternating pre-provisioned journal slots. No recursive journal-file
 * creation, path discovery, JS receipt, or provider-capacity fabrication.
 * Provisioning must supply two independently reserved/pinned fixed objects.
 * Until then the real production create path refuses before O_CREAT. */
#ifndef RAHAL_NAMESPACE_JOURNAL402
#define RAHAL_NAMESPACE_JOURNAL402
#include <stddef.h>
#include "localStorageA40.node.h"
typedef struct {
  uint32_t magic,version;
  uint64_t sequence,epoch,rootDev,rootIno,rootMount;
  R39Ledger ledger;R40LocalObject objects[R40_LOCAL_SLOTS];
  unsigned phases[R40_LOCAL_SLOTS];
  char sha[65];
} R402NamespaceImage;
static inline int r402_journal_slot(R40Local *l,unsigned slot){
  struct stat st;struct statx x={0};
  R39Obligation *o=r39_find(l->issuer,l->journalReservations[slot]);
  if(!o||o->state!=R39_HELD||o->actorEpoch!=l->journalEpoch||
    o->bytes[R39_STORAGE][R39_CLEANUP_JOURNAL]<sizeof(R402NamespaceImage)||
    fstat(l->journalFds[slot],&st)||!S_ISREG(st.st_mode)||st.st_uid!=geteuid()||
    st.st_nlink!=1||st.st_dev!=l->dev||(st.st_mode&0777)!=0600||st.st_size!=(off_t)sizeof(R402NamespaceImage)||
    st.st_blocks<0||(uint64_t)st.st_blocks<(sizeof(R402NamespaceImage)+511)/512||
    syscall(SYS_statx,l->journalFds[slot],"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,
      STATX_MNT_ID,&x)||!(x.stx_mask&STATX_MNT_ID)||x.stx_mnt_id!=l->mount)return 0;
  /* Reservation identity must be the independently registered inode. */
  return o->object==st.st_ino;
}
static inline int r402_namespace_commit(R40Local *l,R40LocalObject *o,unsigned phase){
  if(!l->journalReady||!r39_owner(l->issuer)||phase>R402_QUARANTINED||
    l->journalSequence==UINT64_MAX)return 0;
  uintptr_t address=(uintptr_t)o,first=(uintptr_t)l->objects;
  if(address<first||address>=first+sizeof(l->objects)||(address-first)%sizeof(*o))return 0;
  size_t index=(address-first)/sizeof(*o);
  unsigned previous=l->phases[index];
  if(phase!=R402_QUARANTINED&&(previous==R402_QUARANTINED||
    (phase!=previous+1&&!(phase==previous&&phase==R402_SYNC_COMMITTED))))return 0;
  /* Provider/final release require a separate authenticated provider path;
   * this local journal cannot mint either transition. */
  if(phase==R402_PROVIDER_RELEASED||phase==R402_FINAL_RELEASED)return 0;
  unsigned slot=(unsigned)((l->journalSequence+1)&1U);
  if(!r402_journal_slot(l,slot))return 0;
  R402NamespaceImage image;memset(&image,0,sizeof(image));
  image.magic=0x41343032;image.version=1;image.sequence=l->journalSequence+1;
  image.epoch=l->journalEpoch;image.rootDev=l->dev;image.rootIno=l->ino;image.rootMount=l->mount;
  image.ledger=*l->issuer;memcpy(image.objects,l->objects,sizeof(image.objects));
  memcpy(image.phases,l->phases,sizeof(image.phases));image.phases[index]=phase;
  A24Sha h;a24sha_init(&h);a24sha_update(&h,(const unsigned char *)&image,offsetof(R402NamespaceImage,sha));
  a24sha_final(&h,image.sha);
  if(!r39_io(l->journalFds[slot],&image,sizeof(image),1)||fsync(l->journalFds[slot])||fsync(l->root))return 0;
  l->journalSequence=image.sequence;l->phases[index]=phase;return 1;
}
static inline int r402_namespace_bind(R40Local *l,const int fds[2],const uint64_t ids[2],uint64_t epoch){
  if(!l->initialized||l->journalReady||!epoch||ids[0]==ids[1]||fds[0]==fds[1])return 0;
  l->journalEpoch=epoch;
  for(unsigned i=0;i<2;i++){l->journalFds[i]=fds[i];l->journalReservations[i]=ids[i];}
  struct stat a,b;
  if(!r402_journal_slot(l,0)||!r402_journal_slot(l,1)||fstat(fds[0],&a)||fstat(fds[1],&b)||
    (a.st_dev==b.st_dev&&a.st_ino==b.st_ino))return 0;
  /* Ownership is transferred by the private native provisioning call, not
   * inferred from an integer or a JS Boolean. The caller retains on failure. */
  l->durable=r402_namespace_commit;l->journalReady=1;return 1;
}
/* Read-only crash inventory. A torn slot is never ignored in favor of an
 * older FREE-looking image. No object/charge becomes a live issuer here. */
static inline int r402_namespace_recover(R40Local *l,R402NamespaceImage *out){
  if(!l->initialized||!out)return 0;
  R402NamespaceImage image[2];
  for(unsigned i=0;i<2;i++){
    if(l->journalFds[i]<0||!r39_io(l->journalFds[i],&image[i],sizeof(image[i]),0))return 0;
    char hash[65];A24Sha h;a24sha_init(&h);
    a24sha_update(&h,(const unsigned char *)&image[i],offsetof(R402NamespaceImage,sha));a24sha_final(&h,hash);
    if(image[i].magic!=0x41343032||image[i].version!=1||!image[i].sequence||
      image[i].epoch!=l->journalEpoch||image[i].rootDev!=l->dev||image[i].rootIno!=l->ino||
      image[i].rootMount!=l->mount||memcmp(hash,image[i].sha,65))return 0;
  }
  if(image[0].sequence==image[1].sequence||
    (image[0].sequence>image[1].sequence?image[0].sequence-image[1].sequence:
      image[1].sequence-image[0].sequence)!=1)return 0;
  *out=image[image[1].sequence>image[0].sequence];out->ledger.guardian=-1;
  for(unsigned i=0;i<R39_SLOTS;i++)if(out->ledger.obligations[i].state==R39_HELD)
    out->ledger.obligations[i].state=R39_QUARANTINED;
  for(unsigned i=0;i<R40_LOCAL_SLOTS;i++)if(out->objects[i].state){
    out->objects[i].state=R39_QUARANTINED;out->phases[i]=R402_QUARANTINED;out->objects[i].fd=-1;
  }return 1;
}
#endif

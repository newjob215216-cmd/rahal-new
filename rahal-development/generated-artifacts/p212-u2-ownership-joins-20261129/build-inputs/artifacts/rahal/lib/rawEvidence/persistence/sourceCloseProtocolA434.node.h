/* Correlated observations on the EXISTING authenticated A27 primary channel.
 * No new persisted/wire structure. Descriptor close is NOT wrapper/OFD/VMA
 * terminal proof and never grants release or renews source admission. */
#ifndef RAHAL_SOURCE_CLOSE_PROTOCOL434
#define RAHAL_SOURCE_CLOSE_PROTOCOL434
#define R434_CLOSE_BEFORE "original-source-close-before"
#define R434_CLOSE_AFTER "original-source-close-after"
static inline int r434_close_phase(const A27Message *m){
 if(!m||m->type!=A27_PHASE||!memchr(m->phase,0,sizeof(m->phase)))return 0;
 return !strcmp(m->phase,R434_CLOSE_BEFORE)?1:!strcmp(m->phase,R434_CLOSE_AFTER)?2:0;
}
static inline int r434_close_ack(const A27Message *q,const A27Message *r,unsigned rights){
 return r434_close_phase(q)&&q->magic==A27_MAGIC&&q->owner>0&&q->index<3&&
  q->rootIno&&q->offset34&&r&&rights==0&&r->magic==A27_MAGIC&&r->type==A27_ACK&&
  r->owner==q->owner&&r->index==q->index&&r->originalFd==q->originalFd&&
  r->rootDev==q->rootDev&&r->rootIno==q->rootIno&&r->offset34==q->offset34&&
  r->bytes34==q->bytes34&&r->error34==q->error34&&
  !memcmp(r->phase,q->phase,sizeof(q->phase));
}
#endif

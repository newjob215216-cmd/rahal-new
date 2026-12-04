/* Correlation only, NOT an authority issuer. The native caller must already
 * hold the authenticated primary channel and exact retained production lease.
 * Uses the existing A27Message layout; no persisted bytes/layout are changed. */
#ifndef RAHAL_PRODUCTION_INSPECTION_PROTOCOL
#define RAHAL_PRODUCTION_INSPECTION_PROTOCOL
#define R4_PREFLIGHT_PHASE "production-inspection-preflight"
static inline int r4_preflight_ack(const A27Message *request,const A27Message *reply,unsigned fds){
 return request&&reply&&!fds&&request->magic==A27_MAGIC&&request->type==A27_PHASE&&
  request->owner>0&&request->rootIno&&request->offset34&&
  memchr(request->phase,0,sizeof(request->phase))&&!strcmp(request->phase,R4_PREFLIGHT_PHASE)&&
  reply->magic==A27_MAGIC&&reply->type==A27_ACK&&reply->owner==request->owner&&
  reply->rootDev==request->rootDev&&reply->rootIno==request->rootIno&&
  reply->offset34==request->offset34&&!reply->error34&&
  memchr(reply->phase,0,sizeof(reply->phase))&&!strcmp(reply->phase,request->phase);
}
#endif

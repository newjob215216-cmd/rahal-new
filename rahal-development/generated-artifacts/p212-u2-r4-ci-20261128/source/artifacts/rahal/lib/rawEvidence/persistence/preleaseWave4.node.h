/* Correlated permission for READ-ONLY acquisition of an EXISTING lock only.
 * Not capacity, a marker-writer capability, a provider receipt or admission.
 * The authenticated Guardian creates every marker/baseline after HELLO using
 * its canonical R39 + durable-intent boundary, before its final ready ACK. */
#ifndef RAHAL_PRELEASE_WAVE4
#define RAHAL_PRELEASE_WAVE4
#define R424_PRELEASE_READ_ONLY UINT32_C(0x41343234)
static inline int r424_prelease_shape(const A27Message *m,pid_t owner,uint64_t epoch){
 return m&&m->magic==A27_MAGIC&&m->type==A403_PRELEASE_SOURCE_CONTROL&&
  m->owner==owner&&owner>0&&epoch&&m->offset34==epoch&&
  m->index==8&&m->bytes34==sizeof(A27Marker)&&!m->originalFd&&!m->error34&&
  m->rootIno&&m->path[0]=='/'&&memchr(m->path,0,sizeof(m->path))&&
  !m->stage[0]&&!m->phase[0];
}
static inline int r424_prelease_reply(const A27Message *request,const A27Message *reply){
 return request&&reply&&r424_prelease_shape(request,request->owner,request->offset34)&&
  reply->magic==A27_MAGIC&&reply->type==A27_ACK&&
  reply->error34==R424_PRELEASE_READ_ONLY&&reply->owner==request->owner&&
  reply->index==request->index&&reply->bytes34==request->bytes34&&
  reply->offset34==request->offset34&&reply->rootDev==request->rootDev&&
  reply->rootIno==request->rootIno&&!reply->originalFd&&
  memchr(reply->path,0,sizeof(reply->path))&&!strcmp(reply->path,request->path)&&
  !reply->stage[0]&&!reply->phase[0];
}
#endif

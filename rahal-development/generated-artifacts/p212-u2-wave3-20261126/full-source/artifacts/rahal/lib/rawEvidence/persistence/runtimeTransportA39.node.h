/* Actual tracer integration: bounded causal SCM_RIGHTS for controlled
 * AF_UNIX SOCK_SEQPACKET socketpairs. Unsupported paths abort before receive.
 * No kcmp substitution or pathname/OFD equality assumption.
 * Every accepted transfer is a successful send -> matching payload digest ->
 * successful receive edge between kernel-created peer descriptions.
 * Initial inherited sockets still require an independently proven parent edge.
 */
#ifndef RAHAL_RUNTIME_TRANSPORT39
#define RAHAL_RUNTIME_TRANSPORT39
#define PAIRS39 128
#define TRANSFERS39 256
#define RIGHTS39 3
typedef struct {uint64_t left,right,leftBusy,rightBusy;unsigned live;} Pair39;
typedef struct {
  int held;uint64_t dev,ino,mount,mode;unsigned mountValid,proven;
} KernelRight40;
typedef struct {
  uint64_t serial,peer,senderEpoch,operation;
  unsigned count,live;char digest[65];
  uint64_t descriptions[RIGHTS39],generations[RIGHTS39];
  KernelRight40 pins[RIGHTS39];
} Transfer39;
typedef struct {
  struct msghdr header;unsigned count;
  int fds[RIGHTS39];char digest[65];
  KernelRight40 pins[RIGHTS39];
} Message39;
static Pair39 pairs39[PAIRS39];
static Transfer39 transfers39[TRANSFERS39];
static uint64_t transfer_sequence39;
static KernelRight40 right_pin40(Task *t,int fd){
  /* Called only inside the actual sender/receiver scoped all-sharer stop.
   * Unlike regular-file ELF pins, this also accepts sockets/pipes/eventfds.
   * Metadata equality alone is NOT asserted to be OFD equality. */
  leader(t);
  if(t->tid!=t->tgid){
    Task *owner=NULL;
    for(unsigned i=0;i<TASKS;i++)if(tasks[i].live&&tasks[i].tid==t->tgid)owner=&tasks[i];
    require(owner&&owner->stopped&&owner->lineage_known&&t->lineage_known&&
      owner->fdtable==t->fdtable,"A40_RIGHT_THREAD_TABLE_UNPROVED");
  }
  int pidfd=(int)syscall(SYS_pidfd_open,t->tgid,0);require(pidfd>=0,"A40_RIGHT_PIDFD");
  int held=(int)syscall(SYS_pidfd_getfd,pidfd,fd,0),closed=close(pidfd);
  require(held>=0&&!closed,"A40_RIGHT_KERNEL_PIN");
  struct stat st;struct statx x={0};
  require(!fstat(held,&st)&&!syscall(SYS_statx,held,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,
    STATX_BASIC_STATS|STATX_MNT_ID,&x)&&(x.stx_mask&STATX_BASIC_STATS)==STATX_BASIC_STATS&&x.stx_ino==st.st_ino&&
    makedev(x.stx_dev_major,x.stx_dev_minor)==st.st_dev,"A40_RIGHT_PIN_IDENTITY");
  return (KernelRight40){.held=held,.dev=st.st_dev,.ino=st.st_ino,.mount=x.stx_mnt_id,
    .mode=st.st_mode,.mountValid=(x.stx_mask&STATX_MNT_ID)!=0,.proven=1};
}
static Slot29 *slot39(Task *t,int fd){
  require(fd>=0&&fd<FDS29,"A39_FD_NUMBER_BOUND");
  Slot29 *s=&table29(t->fdtable)->fd[fd];
  require(s->live&&s->description&&s->generation,"A39_DESCRIPTOR_ORIGIN_UNKNOWN");return s;
}
static uint64_t peer39(uint64_t description){
  for(unsigned i=0;i<PAIRS39;i++)if(pairs39[i].live){
    if(pairs39[i].left==description)return pairs39[i].right;
    if(pairs39[i].right==description)return pairs39[i].left;
  }return 0;
}
static uint64_t *endpoint_lock39(uint64_t description){
  for(unsigned i=0;i<PAIRS39;i++)if(pairs39[i].live){
    if(pairs39[i].left==description)return &pairs39[i].leftBusy;
    if(pairs39[i].right==description)return &pairs39[i].rightBusy;
  }abort_trace("A39_SOCKET_LOCK_UNBOUND");return NULL;
}
static void socket_pair39(Task *t,int64_t result){
  if(result<0||t->nr!=SYS_socketpair)return;
  int fds[2];require(remote_bytes(t,t->args[3],fds,sizeof(fds)),"A39_SOCKETPAIR_OUTPUT");
  if(t->args[0]!=AF_UNIX||(t->args[1]&0xf)!=SOCK_SEQPACKET)return;
  for(unsigned i=0;i<PAIRS39;i++)if(!pairs39[i].live){
    pairs39[i]=(Pair39){.left=slot39(t,fds[0])->description,.right=slot39(t,fds[1])->description,.live=1};
    emit("{\"event\":\"a39-socket-peer\",\"tid\":%ld,\"epoch\":%llu,\"left\":%llu,\"right\":%llu,\"kernelSocketpairExit\":true}\n",
      (long)t->tid,(unsigned long long)t->epoch,(unsigned long long)pairs39[i].left,(unsigned long long)pairs39[i].right);
    return;
  }abort_trace("A39_SOCKET_PAIR_HISTORY_BOUND");
}
static void message39(Task *t,uint64_t address,Message39 *out,int receiving,int64_t result){
  memset(out,0,sizeof(*out));
  require(remote_bytes(t,address,&out->header,sizeof(out->header)),"A39_MSGHDR_READ");
  struct msghdr *h=&out->header;
  require(h->msg_iovlen==1&&h->msg_controllen<=CMSG_SPACE(RIGHTS39*sizeof(int))&&
    !(h->msg_flags&(MSG_TRUNC|MSG_CTRUNC)),"A39_TRANSPORT_SHAPE_OR_TRUNCATION");
  struct iovec io;
  require(remote_bytes(t,(uint64_t)(uintptr_t)h->msg_iov,&io,sizeof(io))&&
    io.iov_len==sizeof(A27Message),"A39_CANONICAL_BROKER_FRAME_REQUIRED");
  unsigned char payload[sizeof(A27Message)];
  require(!receiving||result==(int64_t)sizeof(payload),"A39_RECEIVE_BYTE_COUNT");
  require(remote_bytes(t,(uint64_t)(uintptr_t)io.iov_base,payload,sizeof(payload)),"A39_BROKER_FRAME_READ");
  A27Message frame;memcpy(&frame,payload,sizeof(frame));
  require(frame.magic==A27_MAGIC,"A39_BROKER_MAGIC");
  A24Sha hash;a24sha_init(&hash);a24sha_update(&hash,payload,sizeof(payload));a24sha_final(&hash,out->digest);
  unsigned char control[CMSG_SPACE(RIGHTS39*sizeof(int))];
  size_t n=h->msg_controllen,at=0;
  require(!n||remote_bytes(t,(uint64_t)(uintptr_t)h->msg_control,control,n),"A39_ANCILLARY_READ");
  while(at<n){
    require(n-at>=sizeof(struct cmsghdr),"A39_ANCILLARY_TAIL");
    struct cmsghdr c;memcpy(&c,control+at,sizeof(c));
    require(c.cmsg_len>=CMSG_LEN(0)&&c.cmsg_len<=n-at&&c.cmsg_level==SOL_SOCKET&&
      c.cmsg_type==SCM_RIGHTS,"A39_UNSUPPORTED_ANCILLARY");
    size_t bytes=c.cmsg_len-CMSG_LEN(0);
    require(bytes%sizeof(int)==0&&bytes/sizeof(int)<=RIGHTS39-out->count,"A39_RIGHTS_BOUND");
    memcpy(out->fds+out->count,control+at+CMSG_LEN(0),bytes);out->count+=(unsigned)(bytes/sizeof(int));
    size_t advance=CMSG_ALIGN(c.cmsg_len);
    require(advance<=n-at||c.cmsg_len==n-at,"A39_ANCILLARY_ALIGNMENT");
    at+=advance<=n-at?advance:c.cmsg_len;
  }
}
static void transport_commit39(Task *t,const Message39 *sent,int64_t result){
  if(result<0)return; /* Failed sends/receives create NO lineage edge. */
  uint64_t description=slot39(t,(int)t->args[0])->description,peer=peer39(description);
  require(peer!=0,"A39_SOCKET_PEER_NOT_OBSERVED");
  if(t->nr==SYS_sendmsg){
    require(result==(int64_t)sizeof(A27Message),"A39_PARTIAL_BROKER_SEND");
    for(unsigned i=0;i<TRANSFERS39;i++)if(!transfers39[i].live){
      Transfer39 *p=&transfers39[i];memset(p,0,sizeof(*p));
      require(transfer_sequence39<UINT64_MAX,"A39_TRANSFER_EPOCH_OVERFLOW");
      p->serial=++transfer_sequence39;p->peer=peer;p->senderEpoch=t->epoch;p->operation=t->operation35;
      p->count=sent->count;p->live=1;memcpy(p->digest,sent->digest,sizeof(p->digest));
      for(unsigned k=0;k<p->count;k++){
        Slot29 *s=slot39(t,sent->fds[k]);p->descriptions[k]=s->description;p->generations[k]=s->generation;
        p->pins[k]=sent->pins[k];
      }
      emit("{\"event\":\"a39-transfer-send\",\"serial\":%llu,\"tid\":%ld,\"epoch\":%llu,\"operation\":%llu,\"peer\":%llu,\"rights\":%u,\"payloadSHA256\":\"%s\"}\n",
        (unsigned long long)p->serial,(long)t->tid,(unsigned long long)t->epoch,
        (unsigned long long)t->operation35,(unsigned long long)peer,p->count,p->digest);
      for(unsigned k=0;k<p->count;k++)
        emit("{\"event\":\"a39-transfer-right\",\"serial\":%llu,\"direction\":\"send\",\"index\":%u,\"description\":%llu,\"generation\":%llu,\"fd\":%d,\"table\":%llu}\n",
          (unsigned long long)p->serial,k,(unsigned long long)p->descriptions[k],
          (unsigned long long)p->generations[k],sent->fds[k],(unsigned long long)t->fdtable);
      return;
    }abort_trace("A39_PENDING_TRANSFER_BOUND");
  }else{
    Message39 got;message39(t,t->args[1],&got,1,result);
    Transfer39 *first=NULL;
    for(unsigned i=0;i<TRANSFERS39;i++)if(transfers39[i].live&&transfers39[i].peer==description&&
      (!first||transfers39[i].serial<first->serial))first=&transfers39[i];
    require(first&&first->count==got.count&&!strcmp(first->digest,got.digest),"A39_TRANSFER_PAIR_UNPROVEN");
    for(unsigned i=0;i<got.count;i++){
      if(first->pins[i].proven){
        KernelRight40 received=right_pin40(t,got.fds[i]),*donor=&first->pins[i];
        require(received.dev==donor->dev&&received.ino==donor->ino&&received.mode==donor->mode&&
          received.mountValid==donor->mountValid&&(!donor->mountValid||received.mount==donor->mount),
          "A40_RIGHT_RECEIVER_OBJECT_MISMATCH");
        emit("{\"event\":\"a40-transfer-kernel-pin\",\"version\":1,\"serial\":%llu,\"index\":%u,\"receiverTid\":%ld,\"receiverFd\":%d,\"donorGeneration\":%llu,\"dev\":\"%llu\",\"inode\":\"%llu\",\"mount\":\"%llu\",\"mountValid\":%s,\"senderAndReceiverPidfdPinned\":true,\"sameOFDByKcmp\":false}\n",
          (unsigned long long)first->serial,i,(long)t->tid,got.fds[i],(unsigned long long)first->generations[i],
          (unsigned long long)received.dev,(unsigned long long)received.ino,(unsigned long long)received.mount,
          received.mountValid?"true":"false");
        int a=close(received.held),b=close(donor->held);
        require(!a&&!b,"A40_RIGHT_PIN_CLOSE_UNCERTAIN");donor->proven=0;donor->held=-1;
      }
      unsigned clo=(t->args[2]&MSG_CMSG_CLOEXEC)!=0;
      install29(table29(t->fdtable),got.fds[i],first->descriptions[i],first->generations[i],clo);
    }
    emit("{\"event\":\"a39-transfer-receive\",\"serial\":%llu,\"tid\":%ld,\"epoch\":%llu,\"operation\":%llu,\"rights\":%u,\"matchedSendEpoch\":%llu,\"payloadSHA256\":\"%s\"}\n",
      (unsigned long long)first->serial,(long)t->tid,(unsigned long long)t->epoch,
      (unsigned long long)t->operation35,got.count,(unsigned long long)first->senderEpoch,got.digest);
    for(unsigned k=0;k<got.count;k++)
      emit("{\"event\":\"a39-transfer-right\",\"serial\":%llu,\"direction\":\"receive\",\"index\":%u,\"description\":%llu,\"generation\":%llu,\"parentGeneration\":%llu,\"fd\":%d,\"table\":%llu}\n",
        (unsigned long long)first->serial,k,(unsigned long long)first->descriptions[k],
        (unsigned long long)slot39(t,got.fds[k])->generation,(unsigned long long)first->generations[k],
        got.fds[k],(unsigned long long)t->fdtable);
    first->live=0;
  }
}
static void isolated_transport39(Task *t){
  if(t->nr==SYS_recvmsg&&!transport_ready39(t)){
    /* A receiver stop may arrive before the sender EXIT stop is drained.
     * Keep it at ENTRY (no kernel consumption, no fake EAGAIN), and resume
     * only after the matching successful send is committed to the ledger. */
    transport_wait39[t-tasks]=1;return;
  }
  transport_wait39[t-tasks]=0;
  uint64_t description=slot39(t,(int)t->args[0])->description;
  require(peer39(description)!=0,"A39_UNCONTROLLED_BROKER_ENDPOINT");
  uint64_t *busy=endpoint_lock39(description);
  require(!*busy,"A39_CONCURRENT_ENDPOINT_OPERATION_UNSUPPORTED");*busy=t->epoch;
  freeze(t);
  /* PEEK would duplicate rights without consuming the queued transfer. */
  require(!(t->args[2]&(MSG_PEEK|MSG_TRUNC|MSG_OOB)),"A39_TRANSPORT_FLAGS_UNSUPPORTED");
  Message39 sent={0};
  if(t->nr==SYS_sendmsg){
    message39(t,t->args[1],&sent,0,0);
    for(unsigned k=0;k<sent.count;k++){
      (void)slot39(t,sent.fds[k]);sent.pins[k]=right_pin40(t,sent.fds[k]);
    }
    /* Kernel cannot consume a partial mutable send buffer while a sharer runs.
     * The enclosing freeze remains active until syscall completion. */
  }
  resume(t,0);
  for(;;){
    pid_t pid=t->live?(t->pending?t->tid:wait_event(0)):0;
    require(t->live,"A39_TRANSPORT_ACTOR_LOST");
    if(pid!=t->tid){service_unrelated30(t);continue;}
    require(WSTOPSIG(t->status)==(SIGTRAP|0x80),"A39_TRANSPORT_INTERRUPTED_OR_LOST");
    Info i=info(t);require(t->live&&i.op==2,"A39_TRANSPORT_EXIT_PAIR");
    transport_commit39(t,&sent,i.u.exit.result);
    if(t->nr==SYS_sendmsg&&i.u.exit.result<0)for(unsigned k=0;k<sent.count;k++)
      if(sent.pins[k].proven)require(!close(sent.pins[k].held),"A40_FAILED_SEND_PIN_CLOSE");
    syscall_exit36(t,i.u.exit.result);fd_exit29(t,i.u.exit.result);
    require(*busy==t->epoch,"A39_SOCKET_LOCK_LOST");*busy=0;
    t->pending=0;t->entered=0;return;
  }
}
static int transport_ready39(Task *t){
  uint64_t description=slot39(t,(int)t->args[0])->description;
  require(peer39(description)!=0,"A39_UNCONTROLLED_BROKER_ENDPOINT");
  for(unsigned i=0;i<TRANSFERS39;i++)if(transfers39[i].live&&transfers39[i].peer==description)return 1;
  return 0;
}
#endif

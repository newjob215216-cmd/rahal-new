/* Actual private custody transitions, inert descriptor numbers, no live
 * source, actor, SQLite, production session or global retirement claim. */
#define R428_FIXTURE_MAIN retained_source_holder_fixture_main
#include "guardian-holder-retainers.test.c"
#include <assert.h>
static unsigned current_checks;
#define REQUIRE(x) do{current_checks++;assert(x);}while(0)
static void transferring(void){
 state.owner=123;state.ownerStart=1;root_reservation39=9;source[0]=17;
 original_custody431[0]=(R431OriginalCustody){.phase=R431_TRANSFERRING,
  .index=0,.owner=123,.ownerStart=1,.epoch=1,.namespaceId=2,.namespaceGeneration=3,
  .reservation=9,.previousFd=17,.incomingFd=18,.ownerWrapperUnknown=1};
}
int main(void){
 A27Source exact={.dev=1,.ino=2,.size=3,.mode=0600,.nlink=1,.uid=4,
  .mtime=5,.mtimeNs=6,.ctime=7,.ctimeNs=8,.mount=9};
 memset(exact.sha,'a',64);exact.sha[64]=0;
 A27Source equivalent=exact;
 for(size_t i=offsetof(A27Source,sha)+sizeof(exact.sha);i<sizeof(exact);i++)
  ((unsigned char *)&equivalent)[i]=0xa5;
 REQUIRE(r431_source_same(&exact,&equivalent));
 equivalent.ctimeNs++;REQUIRE(!r431_source_same(&exact,&equivalent));
 equivalent=exact;equivalent.sha[63]='b';REQUIRE(!r431_source_same(&exact,&equivalent));
 equivalent=exact;equivalent.mount++;REQUIRE(!r431_source_same(&exact,&equivalent));
 REQUIRE(!r431_source_same(NULL,&exact));
 REQUIRE(!retained_source_holder_fixture_main());
 transferring();
 REQUIRE(!r431_complete(0,0));
 REQUIRE(source[0]==17&&original_custody431[0].incomingFd==18&&
  original_custody431[0].previousFd==17&&original_custody431[0].phase==R431_UNCERTAIN);
 REQUIRE(!r431_complete(0,1)); /* no retry after uncertain close */
 transferring();root_reservation39=10;
 REQUIRE(!r431_complete(0,1)&&source[0]==17);
 transferring();state.ownerStart=2;
 REQUIRE(!r431_complete(0,1)&&source[0]==17);
 transferring();
 REQUIRE(r431_complete(0,1)&&source[0]==18&&original_custody431[0].previousFd==-1);
 REQUIRE(!r431_complete(0,1)); /* one-use handoff */
 transferring();REQUIRE(r431_complete(0,1));
 REQUIRE(!r431_local_close(0,19,1)&&original_custody431[0].incomingFd==18);
 transferring();REQUIRE(r431_complete(0,1));
 REQUIRE(!r431_local_close(0,18,0)&&original_custody431[0].phase==R431_UNCERTAIN);
 REQUIRE(!r431_local_close(0,18,1));
 transferring();REQUIRE(r431_complete(0,1));source[0]=-1;
 REQUIRE(r431_local_close(0,18,1)&&original_custody431[0].incomingFd==-1&&
  original_custody431[0].phase==R431_LOCAL_CLOSED);
 REQUIRE(original_custody431[0].ownerWrapperUnknown);
 R428Holders v=scan();
 REQUIRE(v.unknown&R428_SOURCE); /* local fd closure is NOT Owner/global proof */
 REQUIRE(!r428_local_retired(&v)&&!terminal_authority424);
 REQUIRE(!r431_prepare(3,1,1,NULL)&&!r431_prepare(0,-1,1,NULL));
 REQUIRE(!r431_complete(3,1)&&!r431_local_close(3,1,1));
 transferring();REQUIRE(r431_complete(0,1));
 state.rootDev=55;state.rootIno=66;
 original_custody431[0].diagnosticOwnerFd=41;
 A27Message closeEvent={.magic=A27_MAGIC,.type=A27_PHASE,.owner=123,
  .index=0,.originalFd=41,.rootDev=55,.rootIno=66,.offset34=7};
 snprintf(closeEvent.phase,sizeof(closeEvent.phase),"%s",R434_CLOSE_AFTER);
 closeEvent.bytes34=1;
 REQUIRE(!r431_owner_close_event(&closeEvent)); /* no actual before */
 snprintf(closeEvent.phase,sizeof(closeEvent.phase),"%s",R434_CLOSE_BEFORE);
 closeEvent.bytes34=0;
 REQUIRE(r431_owner_close_event(&closeEvent)&&original_custody431[0].ownerFdState==1);
 REQUIRE(!r431_owner_close_event(&closeEvent));
 snprintf(closeEvent.phase,sizeof(closeEvent.phase),"%s",R434_CLOSE_AFTER);
 closeEvent.offset34++;
 REQUIRE(!r431_owner_close_event(&closeEvent));closeEvent.offset34--;
 closeEvent.error34=EINTR;
 REQUIRE(r431_owner_close_event(&closeEvent)&&original_custody431[0].ownerFdState==3);
 REQUIRE(!r431_owner_close_event(&closeEvent)&&original_custody431[0].ownerWrapperUnknown);
 transferring();REQUIRE(r431_complete(0,1));
 original_custody431[0].diagnosticOwnerFd=41;
 snprintf(closeEvent.phase,sizeof(closeEvent.phase),"%s",R434_CLOSE_BEFORE);closeEvent.error34=0;
 REQUIRE(r431_owner_close_event(&closeEvent));
 snprintf(closeEvent.phase,sizeof(closeEvent.phase),"%s",R434_CLOSE_AFTER);
 closeEvent.bytes34=1;
 REQUIRE(r431_owner_close_event(&closeEvent)&&original_custody431[0].ownerFdState==2);
 REQUIRE(original_custody431[0].ownerWrapperUnknown); /* never global terminal */
 A27Message acknowledgement=closeEvent;acknowledgement.type=A27_ACK;
 REQUIRE(r434_close_ack(&closeEvent,&acknowledgement,0));
 acknowledgement.offset34++;
 REQUIRE(!r434_close_ack(&closeEvent,&acknowledgement,0));acknowledgement.offset34--;
 REQUIRE(!r434_close_ack(&closeEvent,&acknowledgement,1));
 printf("{\"checks\":%u,\"failed\":0,\"scope\":\"ORIGINAL_SCM_CUSTODY_TRANSITIONS_ONLY\","
  "\"sourceAuthorityQualified\":false,\"sqliteOpens\":0,\"actorsLaunched\":0}\n",current_checks);
 return 0;
}

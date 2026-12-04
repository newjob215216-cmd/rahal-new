/* Pure shape/correlation test only. No Guardian/lease/authority is created. */
#include "inspectionBrokerA27.node.h"
#include "productionInspectionProtocol.node.h"
#include <assert.h>
int main(void){
 A27Message request={.magic=A27_MAGIC,.type=A27_PHASE,.owner=17,.rootDev=5,.rootIno=7,.offset34=11};
 snprintf(request.phase,sizeof(request.phase),"%s",R4_PREFLIGHT_PHASE);
 A27Message reply=request;reply.type=A27_ACK;unsigned cases=0;
 assert(r4_preflight_ack(&request,&reply,0));cases++;
 A27Message old={.magic=A27_MAGIC,.type=A27_ACK};
 assert(!r4_preflight_ack(&request,&old,0));cases++;
 assert(!r4_preflight_ack(NULL,&reply,0));cases++;
 assert(!r4_preflight_ack(&request,NULL,0));cases++;
 assert(!r4_preflight_ack(&request,&reply,1));cases++;
#define MUTATE(field) do{reply.field++;assert(!r4_preflight_ack(&request,&reply,0));reply.field--;cases++;}while(0)
 MUTATE(magic);MUTATE(type);MUTATE(owner);MUTATE(rootDev);MUTATE(rootIno);MUTATE(offset34);MUTATE(error34);
#undef MUTATE
 reply.phase[0]='x';assert(!r4_preflight_ack(&request,&reply,0));cases++;
 memset(reply.phase,'x',sizeof(reply.phase));assert(!r4_preflight_ack(&request,&reply,0));cases++;
 printf("{\"correlationCasesPassed\":%u,\"authenticatedLeaseExercised\":false,\"authorityGranted\":false}\n",cases);
 return 0;
}

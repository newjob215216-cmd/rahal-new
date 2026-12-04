/* Frozen production copy-progress transitions; auxiliary boundary checks. */
#include <stdint.h>
#include <assert.h>
#include <stdio.h>
#include <string.h>
#include "../../artifacts/rahal/lib/rawEvidence/persistence/scratchProgressA34.node.h"
int main(void){
  A34Progress p={.phase=A34_REGISTERED},before;
  assert(!allocation_entry34(&p,65,64)&&allocation_entry34(&p,64,64));
  assert(!allocation_exit34(&p,4096)&&allocation_exit34(&p,0));
  assert(progress_entry34(&p,0,64,64));before=p;
  assert(!progress_exit34(&p,0,4096)&&!memcmp(&before,&p,sizeof(p)));
  assert(!progress_exit34(&p,65,0)&&!memcmp(&before,&p,sizeof(p)));
  assert(!progress_exit34(&p,1,4)&&!memcmp(&before,&p,sizeof(p)));
  assert(progress_exit34(&p,17,0)&&p.writtenEnd==17);
  assert(!progress_entry34(&p,16,1,64)&&!progress_entry34(&p,17,48,64));
  assert(progress_entry34(&p,17,47,64)&&progress_exit34(&p,0,4));
  assert(p.writtenEnd==17&&p.lastErrno==4&&p.phase==A34_COPY_FAILED);
  assert(progress_entry34(&p,17,47,64)&&progress_exit34(&p,47,0)&&p.writtenEnd==64);
  assert(!progress_entry34(&p,64,1,64));
  puts("{\"passed\":true,\"scope\":\"copy-progress-boundaries-not-actor-lifecycle\"}");
  return 0;
}

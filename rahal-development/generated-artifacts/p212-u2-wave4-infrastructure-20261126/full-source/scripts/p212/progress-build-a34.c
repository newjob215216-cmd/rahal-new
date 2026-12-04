/* Narrow state-machine check, not Owner/Guardian integrated acceptance. */
#include <stdint.h>
#include <errno.h>
#include <assert.h>
#include <stdio.h>
#include "../../artifacts/rahal/lib/rawEvidence/persistence/scratchProgressA34.node.h"
int main(void){
  A34Progress p={.phase=A34_REGISTERED};
  assert(!progress_entry34(&p,0,8,8));
  assert(!allocation_entry34(&p,9,8));
  assert(allocation_entry34(&p,8,8));
  assert(!progress_entry34(&p,0,8,8));
  assert(allocation_exit34(&p,ENOSPC)&&p.fallocationSuccessfulBytes==0);
  assert(allocation_entry34(&p,8,8));
  assert(allocation_exit34(&p,0)&&p.fallocationSuccessfulBytes==8);
  assert(!progress_entry34(&p,1,4,8));
  assert(!progress_entry34(&p,0,9,8));
  assert(progress_entry34(&p,0,8,8));
  assert(!progress_entry34(&p,0,8,8));
  assert(!progress_exit34(&p,9,0));
  assert(progress_exit34(&p,3,0)&&p.writtenEnd==3);
  assert(!progress_entry34(&p,0,5,8));
  assert(progress_entry34(&p,3,5,8));
  assert(progress_exit34(&p,0,ENOSPC)&&p.phase==A34_COPY_FAILED&&p.writtenEnd==3);
  assert(progress_entry34(&p,3,5,8));
  assert(progress_exit34(&p,5,0)&&p.writtenEnd==8&&p.lastErrno==0);
  p.phase=A34_COPY_VERIFIED;
  assert(!progress_entry34(&p,8,0,8));
  printf("{\"stateAssertions\":19,\"progressBytes\":%zu,\"integratedAcceptance\":false}\n",sizeof(p));
  return 0;
}

#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionSha256A24.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/sealedImageA415.node.h"
/* Component qualification only: actual production image preparer + Node.
 * No Guardian is impersonated, no host callbacks/DB admissions are issued. */
int main(int argc,char **argv){
 if(argc!=9)return 64;
 int host=r415_seal_image(argv[3],argv[4]),extension=r415_seal_image(argv[5],argv[6]);
 if(host<24||extension<24)return 65;
 if(dup3(host,21,0)!=21||dup3(extension,22,0)!=22)return 66;
 close(host);close(extension);
 char *args[]={argv[1],"--experimental-strip-types",argv[2],argv[3],argv[4],argv[5],argv[6],argv[7],argv[8],NULL};
 execv(argv[1],args);return 67;
}

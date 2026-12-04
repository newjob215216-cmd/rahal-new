#define _GNU_SOURCE
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionSha256A24.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/sealedImageA415.node.h"
/* New support image path only. No Guardian/authentication impersonation,
 * no limit callback invocation, no file-backed SQLite/production opening. */
int main(int argc,char **argv){
 if(argc!=5)return 64;
 int held=r415_seal_image(argv[3],argv[4]);
 if(held<24||dup3(held,23,0)!=23)return 65;
 if(close(held))return 66;
 char *args[]={argv[1],"--experimental-strip-types",argv[2],argv[4],NULL};
 execv(argv[1],args);return 67;
}

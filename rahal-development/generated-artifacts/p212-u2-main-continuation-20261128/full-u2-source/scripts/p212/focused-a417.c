#define _GNU_SOURCE
/* New kernel transport/identity component checks, not admitted Guardian
 * startup, capacity, provider, COW, SQLite or unit acceptance. No fake host,
 * supplier, reservation or successful authentication callback is installed. */
#include <assert.h>
#include <spawn.h>
#include <sys/wait.h>
#include <sys/sysmacros.h>
#include "../../artifacts/rahal/lib/rawEvidence/persistence/inspectionBrokerA27.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/guardianIdentityA417.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/guardianSessionsA417.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/guardianGrantPolicyA417.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/guardianSessionStateA417.node.h"
extern char **environ;
static unsigned checks;
#define CHECK(x) do {if(!(x)){fprintf(stderr,"line %d: %s errno=%d\n",__LINE__,#x,errno);exit(1);}checks++;}while(0)
static void identities(const char *out){
 char name[4096];CHECK(snprintf(name,sizeof(name),"%s/identity-cases-%ld",out,(long)getpid())<(int)sizeof(name));
 CHECK(!mkdir(name,0700));
 int root=open(name,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);CHECK(root>=0);
 R408PathIdentity parent,file,wrong;CHECK(!r408_fd_identity(root,&parent));
 int fd=openat(root,"object",O_RDWR|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);CHECK(fd>=0);
 CHECK(write(fd,"data",4)==4);CHECK(!r408_fd_identity(fd,&file));int moved=-1;
 CHECK(r417_has_moved(root,fd,"object",&parent,&file,&moved)==SQLITE_OK&&!moved);
 int access=-1;
 CHECK(r417_namespace_access(root,"object",SQLITE_ACCESS_EXISTS,&parent,4,&access)==SQLITE_OK&&access==1);
 CHECK(r417_namespace_access(root,"object",SQLITE_ACCESS_READWRITE,&parent,4,&access)==SQLITE_OK&&access==1);
 CHECK(r417_namespace_access(root,"object",SQLITE_ACCESS_READ,&parent,4,&access)==SQLITE_OK&&access==1);
 CHECK(r417_namespace_access(root,"object",SQLITE_ACCESS_EXISTS,&parent,3,&access)==SQLITE_IOERR_ACCESS&&!access);
 CHECK(r417_namespace_access(root,"absent",SQLITE_ACCESS_EXISTS,&parent,4,&access)==SQLITE_OK&&!access);
 CHECK(r417_namespace_access(root,"../object",SQLITE_ACCESS_EXISTS,&parent,4,&access)==SQLITE_IOERR_ACCESS);
 CHECK(r417_namespace_access(root,"object",99,&parent,4,&access)==SQLITE_IOERR_ACCESS);
 CHECK(!renameat(root,"object",root,"renamed"));
 CHECK(r417_has_moved(root,fd,"object",&parent,&file,&moved)==SQLITE_OK&&moved);
 CHECK(!symlinkat("renamed",root,"object"));
 CHECK(r417_has_moved(root,fd,"object",&parent,&file,&moved)==SQLITE_OK&&moved);
 CHECK(r417_namespace_access(root,"object",SQLITE_ACCESS_EXISTS,&parent,4,&access)!=SQLITE_OK&&!access);
 CHECK(!unlinkat(root,"object",0));CHECK(!linkat(root,"renamed",root,"object",0));
 CHECK(r417_has_moved(root,fd,"object",&parent,&file,&moved)==SQLITE_OK&&moved);
 CHECK(r417_namespace_access(root,"object",SQLITE_ACCESS_EXISTS,&parent,4,&access)==SQLITE_IOERR_ACCESS);
 CHECK(!unlinkat(root,"renamed",0));
 CHECK(r417_has_moved(root,fd,"object",&parent,&file,&moved)==SQLITE_OK&&!moved);
 wrong=parent;wrong.inode++;
 CHECK(r417_has_moved(root,fd,"object",&wrong,&file,&moved)==SQLITE_IOERR_FSTAT&&moved);
 wrong=file;wrong.inode++;
 CHECK(r417_has_moved(root,fd,"object",&parent,&wrong,&moved)==SQLITE_IOERR_FSTAT&&moved);
 CHECK(!unlinkat(root,"object",0));
 CHECK(r417_has_moved(root,fd,"object",&parent,&file,&moved)==SQLITE_OK&&moved);
 CHECK(!close(fd));CHECK(!close(root));
}
static int actor(void){
 char go;if(read(20,&go,1)!=1||go!='G')return 41;
 R415Frame q;r415_frame(&q,R415_BIND,1);
 q.owner=getpid();q.ownerStart=r415_start(getpid());q.guardian=getppid();
 q.guardianStart=r415_start(getppid());q.bytes=R415_HEADER;
 if(r415_send(20,&q,-1,r415_now()+R415_DEADLINE_MS))return 42;
 if(read(20,&go,1)!=1||go!='Q')return 43;
 return 0;
}
static void sessions(void){
 int channels[2][2];pid_t children[2];R417SessionIdentity identities[2]={{0}};
 for(unsigned i=0;i<2;i++){
  CHECK(!socketpair(AF_UNIX,SOCK_SEQPACKET|SOCK_CLOEXEC,0,channels[i]));
  int enabled=1;CHECK(!setsockopt(channels[i][0],SOL_SOCKET,SO_PASSCRED,&enabled,sizeof(enabled)));
  posix_spawn_file_actions_t actions;CHECK(!posix_spawn_file_actions_init(&actions));
  CHECK(!posix_spawn_file_actions_adddup2(&actions,channels[i][1],20));
  char *args[]={"focused-a417","--actor",NULL};
  CHECK(!posix_spawn(&children[i],"/proc/self/exe",&actions,NULL,args,environ));
  CHECK(!posix_spawn_file_actions_destroy(&actions));CHECK(!close(channels[i][1]));
  uint64_t start=r415_start(children[i]);CHECK(start!=0);
  CHECK(r417_channel_adopt(&identities[i],channels[i][0],children[i],start,i+1));
  CHECK(write(channels[i][0],"G",1)==1);
 }
 R415Packet packets[2];R415Frame frames[2];
 for(unsigned i=0;i<2;i++){
  CHECK(!r415_receive(channels[i][0],&packets[i],r415_now()+R415_DEADLINE_MS));
  CHECK(r415_decode(&packets[i],&frames[i]));
  CHECK(r417_packet_actor(&identities[i],&packets[i],&frames[i],0));
  CHECK(!r417_packet_actor(&identities[1-i],&packets[i],&frames[i],0));
  CHECK(!r417_packet_actor(&identities[i],&packets[i],&frames[i],1));
  R415Frame corrupt=frames[i];corrupt.ownerStart++;
  CHECK(!r417_packet_actor(&identities[i],&packets[i],&corrupt,0));
  CHECK(r415_dispose(&packets[i]));
 }
 for(unsigned i=0;i<2;i++){
  CHECK(write(channels[i][0],"Q",1)==1);int status;
  CHECK(waitpid(children[i],&status,0)==children[i]&&WIFEXITED(status)&&WEXITSTATUS(status)==0);
  CHECK(!r417_channel_same(&identities[i]));CHECK(!close(channels[i][0]));
 }
}
static void grant_policy(void){
 R415Frame q={.object=R405_VFS_OPEN,.flags=SQLITE_OPEN_MAIN_DB|SQLITE_OPEN_READONLY};
 unsigned flags=q.flags;
 CHECK(r417_grant_operation(R405_VFS_OPEN,flags,-1,0,&q)==SQLITE_OK);
 q.flags=SQLITE_OPEN_MAIN_DB|SQLITE_OPEN_READWRITE;
 CHECK(r417_grant_operation(R405_VFS_OPEN,flags,-1,0,&q)==SQLITE_AUTH);
 q.object=R405_VFS_WRITE;q.flags=0;q.length=4;
 CHECK(r417_grant_operation(R405_VFS_OPEN,flags,3,0,&q)==SQLITE_READONLY);
 CHECK(r417_grant_operation(R405_VFS_OPEN,SQLITE_OPEN_READWRITE,3,0,&q)==SQLITE_OK);
 q.object=R409_VFS_READ;
 CHECK(r417_grant_operation(R405_VFS_OPEN,flags,3,0,&q)==SQLITE_OK);
 q.object=R405_VFS_TRUNCATE;
 CHECK(r417_grant_operation(R405_VFS_OPEN,flags,3,0,&q)==SQLITE_READONLY);
 q.object=R409_VFS_CONTROL;q.length=0;q.flags=SQLITE_FCNTL_HAS_MOVED;
 CHECK(r417_grant_operation(R405_VFS_OPEN,flags,3,0,&q)==SQLITE_OK);
 q.flags=SQLITE_FCNTL_FILE_POINTER;
 CHECK(r417_grant_operation(R405_VFS_OPEN,flags,3,0,&q)==SQLITE_NOTFOUND);
 q.object=R405_VFS_SHM;q.flags=0;
 CHECK(r417_grant_operation(R405_VFS_OPEN,flags,3,0,&q)==SQLITE_NOTFOUND);
 q.object=R405_VFS_CLOSE;
 CHECK(r417_grant_operation(R405_VFS_OPEN,flags,3,0,&q)==SQLITE_OK);
 CHECK(r417_grant_operation(R405_VFS_OPEN,flags,-1,1,&q)==SQLITE_AUTH);
 q.object=R409_VFS_ACCESS;q.flags=SQLITE_ACCESS_EXISTS;
 CHECK(r417_grant_operation(R409_VFS_ACCESS,SQLITE_ACCESS_EXISTS,-1,0,&q)==SQLITE_OK);
 CHECK(r417_grant_operation(R409_VFS_ACCESS,SQLITE_ACCESS_EXISTS,-1,1,&q)==SQLITE_AUTH);
 q.object=R405_VFS_WRITE;q.length=4;
 CHECK(r417_grant_operation(R409_VFS_ACCESS,SQLITE_ACCESS_EXISTS,-1,0,&q)==SQLITE_AUTH);
}
int main(int argc,char **argv){
 if(argc==2&&!strcmp(argv[1],"--actor"))return actor();
 CHECK(argc==2);identities(argv[1]);sessions();grant_policy();
 printf("{\"checks\":%u,\"kernelCredentialChannels\":2,\"physicalIdentityChecks\":true,"
  "\"knownSessionStaticPayload\":%zu,\"productionAuthorityInstalled\":false,"
  "\"productionStartup\":false,\"unitAcceptance\":false}\n",checks,(size_t)R417_SESSION_WORKSPACE_BYTES);
 return 0;
}

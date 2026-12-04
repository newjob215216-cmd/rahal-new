/* Private, confined tmpfs for the actual retained NAPI reservation race.
 * No database operation is performed by this launcher. */
#define _GNU_SOURCE
#include <sys/mount.h>
#include <sys/stat.h>
#include <sched.h>
#include <unistd.h>
#include <stdio.h>
#include <fcntl.h>
#include <string.h>
static int text(const char *path,const char *value){
  int fd=open(path,O_WRONLY|O_CLOEXEC);if(fd<0)return -1;
  size_t n=strlen(value);int ok=write(fd,value,n)==(ssize_t)n;close(fd);return ok?0:-1;
}
int main(int argc,char **argv){
  if(argc<3)return 81;
  uid_t uid=getuid();gid_t gid=getgid();char map[128];
  if(unshare(CLONE_NEWUSER|CLONE_NEWNS)||text("/proc/self/setgroups","deny")){
    perror("A26_PRIVATE_USER_NAMESPACE_UNAVAILABLE");return 82;
  }
  snprintf(map,sizeof(map),"0 %u 1\n",(unsigned)uid);
  if(text("/proc/self/uid_map",map)){perror("A26_UID_MAP");return 82;}
  snprintf(map,sizeof(map),"0 %u 1\n",(unsigned)gid);
  if(text("/proc/self/gid_map",map)){perror("A26_GID_MAP");return 82;}
  if(mount(NULL,"/",NULL,MS_REC|MS_PRIVATE,NULL)||
    mount("rahal-a26-private",argv[1],"tmpfs",MS_NODEV|MS_NOSUID,"size=4194304,mode=0700")){
    perror("A26_PRIVATE_TMPFS_UNAVAILABLE");return 82;
  }
  execv(argv[2],argv+2);perror("A26_OWNER_EXEC");return 83;
}

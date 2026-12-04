/* Original bounded directory-relative interpreter resolver. Every traversed
 * object, including every symlink inode, is pinned before reading its target.
 * The result binds FILE bytes only, not the kernel's eventual VMA backing. */
#ifndef RAHAL_INTERPRETER_PIN40
#define RAHAL_INTERPRETER_PIN40
static int interpreter_pin40(const char *path,uint64_t parent){
  if(path[0]!='/'||strlen(path)>=4096)return -1;
  char pending[4096];snprintf(pending,sizeof(pending),"%s",path+1);
  int dir=open("/",O_PATH|O_DIRECTORY|O_CLOEXEC);if(dir<0)return -1;
  unsigned links=0;
  for(unsigned step=0;step<128;step++){
    char *slash=strchr(pending,'/');if(slash)*slash=0;
    if(!pending[0])goto refused;
    int node=openat(dir,pending,O_PATH|O_NOFOLLOW|O_CLOEXEC);
    struct stat st;struct statx sx={0};
    if(node<0)goto refused;
    if(fstat(node,&st)||syscall(SYS_statx,node,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,
      STATX_BASIC_STATS|STATX_MNT_ID,&sx)||!(sx.stx_mask&STATX_MNT_ID)){close(node);goto refused;}
    emit("{\"event\":\"a40-interpreter-path-pin\",\"version\":1,\"parent\":%llu,\"step\":%u,\"dev\":\"%llu\",\"inode\":\"%llu\",\"mount\":\"%llu\",\"mode\":%llu,\"symlink\":%s}\n",
      (unsigned long long)parent,step,(unsigned long long)st.st_dev,(unsigned long long)st.st_ino,
      (unsigned long long)sx.stx_mnt_id,(unsigned long long)st.st_mode,S_ISLNK(st.st_mode)?"true":"false");
    if(S_ISLNK(st.st_mode)){
      char target[4096],next[4096];
      ssize_t n=readlinkat(node,"",target,sizeof(target)-1);int closed=close(node);
      if(n<=0||n>=(ssize_t)sizeof(target)-1||closed||++links>32)goto refused;
      target[n]=0;
      if(snprintf(next,sizeof(next),"%s%s%s",target,slash?"/":"",slash?slash+1:"")>=(int)sizeof(next))goto refused;
      const char *from=next;
      if(*from=='/'){
        int base=open("/",O_PATH|O_DIRECTORY|O_CLOEXEC);
        if(base<0||close(dir)){if(base>=0)close(base);return -1;}dir=base;from++;
      }
      memmove(pending,from,strlen(from)+1);continue;
    }
    if(slash){
      if(!S_ISDIR(st.st_mode)){close(node);goto refused;}
      if(close(dir)){close(node);return -1;}dir=node;
      memmove(pending,slash+1,strlen(slash+1)+1);continue;
    }
    if(!S_ISREG(st.st_mode)){close(node);goto refused;}
    int file=openat(dir,pending,O_RDONLY|O_NOFOLLOW|O_CLOEXEC|O_NONBLOCK);
    struct stat actual;struct statx ax={0};
    int exact=file>=0&&!fstat(file,&actual)&&actual.st_dev==st.st_dev&&actual.st_ino==st.st_ino&&
      !syscall(SYS_statx,file,"",AT_EMPTY_PATH|AT_SYMLINK_NOFOLLOW,STATX_MNT_ID,&ax)&&
      (ax.stx_mask&STATX_MNT_ID)&&ax.stx_mnt_id==sx.stx_mnt_id;
    int a=close(node),b=close(dir);
    if(!exact||a||b){if(file>=0)close(file);return -1;}
    return file;
  }
refused:
  (void)close(dir);return -1;
}
#endif

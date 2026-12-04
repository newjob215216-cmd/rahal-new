/* Syscall-level descriptor bridge. Never uses PFN, map_files or path/hash
 * equivalence. Observer duplicates /proc/TID/fd/N while the actual mmap
 * caller is stopped, retains that backing file, and reconciles the returned
 * VMA. Concurrent fd reuse, exec-internal loader and inherited mappings are
 * NOT silently called complete coverage. x86-64 Linux qualification only. */
#define _GNU_SOURCE
#include <sys/ptrace.h>
#include <sys/types.h>
#include <sys/wait.h>
#include <sys/user.h>
#include <sys/stat.h>
#include <sys/sysmacros.h>
#include <sys/syscall.h>
#include <sys/mman.h>
#include <elf.h>
#include <fcntl.h>
#include <unistd.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <errno.h>
#include "inspectionSha256A24.node.h"
typedef struct {pid_t pid;int entered,fd,held,io;unsigned long length,offset,prot,flags;struct stat st;} Trace;
static Trace tasks[256];
typedef struct {dev_t dev;ino_t ino;off_t size;struct timespec ctime;char hash[65];} HashCache;
static HashCache hashes[128];static unsigned hash_count=0;
static unsigned live=0,records=0,unmatched=0;static FILE *out;
static pid_t owner_pid=0;static const char *owner_group=NULL;
static void quote(const char *s){
  fputc('"',out);for(;*s;s++){unsigned char c=(unsigned char)*s;
    if(c=='"'||c=='\\')fprintf(out,"\\%c",c);else if(c<32)fprintf(out,"\\u%04x",c);else fputc(c,out);
  }fputc('"',out);
}
static Trace *task(pid_t pid){
  for(unsigned i=0;i<256;i++)if(tasks[i].pid==pid)return &tasks[i];
  for(unsigned i=0;i<256;i++)if(!tasks[i].pid){tasks[i]=(Trace){.pid=pid,.fd=-1,.held=-1};live++;return &tasks[i];}
  return NULL;
}
static void start_identity(pid_t pid){
  char path[64],b[4096];snprintf(path,sizeof(path),"/proc/%ld/stat",(long)pid);FILE *f=fopen(path,"r");
  if(f&&fgets(b,sizeof(b),f)){b[strcspn(b,"\n")]=0;quote(b);}else fprintf(out,"null");if(f)fclose(f);
}
static void memory_sample(const char *group){
  static const char *names[]={"memory.current","memory.peak","memory.stat","memory.events.local"};
  fprintf(out,"{");
  for(unsigned j=0;j<4;j++){
    char path[4096],b[8192];snprintf(path,sizeof(path),"%s/%s",group,names[j]);FILE *f=fopen(path,"r");
    if(j)fprintf(out,",");
    quote(names[j]);fprintf(out,":");
    if(f){size_t n=fread(b,1,sizeof(b)-1,f);b[n]=0;quote(b);fclose(f);}else fprintf(out,"null");
  }fprintf(out,"}");
}
static void io_entry(Trace *t,struct user_regs_struct *r){
  if(t->pid!=owner_pid||!owner_group||!strcmp(owner_group,"-"))return;
  char path[128],name[512];snprintf(path,sizeof(path),"/proc/%ld/fd/%llu",(long)t->pid,r->rdi);
  ssize_t n=readlink(path,name,sizeof(name)-1);if(n<=0)return;name[n]=0;
  if(!strstr(name,"/catalog.sqlite"))return;
  t->held=open(path,O_RDONLY|O_CLOEXEC);if(t->held<0)return;
  t->fd=(int)r->rdi;t->io=(int)r->orig_rax;
  fprintf(out,"{\"event\":\"ownerIOBefore\",\"tid\":%ld,\"syscall\":%d,\"fdAtOperation\":%d,\"requestedBytes\":%llu,\"requestedOffset\":%llu,\"file\":",
    (long)t->pid,t->io,t->fd,r->orig_rax==SYS_pwrite64?r->rdx:r->r10,r->orig_rax==SYS_pwrite64?r->r10:r->rdx);quote(name);
  fprintf(out,",\"ownerMemory\":");memory_sample(owner_group);fprintf(out,"}\n");fflush(out);
}
static void io_exit(Trace *t,struct user_regs_struct *r){
  struct stat st;int good=!fstat(t->held,&st);
  fprintf(out,"{\"event\":\"ownerIOAfter\",\"tid\":%ld,\"syscall\":%d,\"fdAtOperation\":%d,\"return\":%ld",
    (long)t->pid,t->io,t->fd,(long)r->rax);
  if(good)fprintf(out,",\"fileBytes\":%ld,\"allocatedBlocks\":%ld,\"device\":\"%x:%x\",\"inode\":%lu",(long)st.st_size,(long)st.st_blocks,major(st.st_dev),minor(st.st_dev),(unsigned long)st.st_ino);
  fprintf(out,",\"ownerMemory\":");memory_sample(owner_group);
  char parent[4096];snprintf(parent,sizeof(parent),"%s/..",owner_group);fprintf(out,",\"rootMemory\":");memory_sample(parent);fprintf(out,"}\n");fflush(out);
  close(t->held);t->held=-1;t->fd=-1;t->io=0;
}
static void enter_map(Trace *t,struct user_regs_struct *r){
  if((long)r->r8<0||r->r8>1048576||!r->rsi)return;
  char path[96];snprintf(path,sizeof(path),"/proc/%ld/fd/%llu",(long)t->pid,r->r8);
  t->held=open(path,O_RDONLY|O_CLOEXEC);t->fd=(int)r->r8;t->length=r->rsi;t->offset=r->r9;t->prot=r->rdx;t->flags=r->r10;
  if(t->held>=0&&fstat(t->held,&t->st)){close(t->held);t->held=-1;}
}
static void mapped(Trace *t,struct user_regs_struct *r){
  if(t->fd<0)return;
  unsigned long addr=r->rax;int failed=(long)addr<0&&(long)addr>=-4095;
  char path[128],line[4096],perm[8]="";unsigned long lo=0,hi=0,offset=0,inode=0;
  unsigned major_v=0,minor_v=0;int found=0,exact=0;
  if(!failed){
    snprintf(path,sizeof(path),"/proc/%ld/maps",(long)t->pid);FILE *f=fopen(path,"r");
    if(f){while(fgets(line,sizeof(line),f)){
      if(sscanf(line,"%lx-%lx %7s %lx %x:%x %lu",&lo,&hi,perm,&offset,&major_v,&minor_v,&inode)==7&&lo<=addr&&hi>=addr+((t->length+4095)&~4095UL)){found=1;break;}
    }fclose(f);}
  }
  if(found&&t->held>=0)exact=major(t->st.st_dev)==major_v&&minor(t->st.st_dev)==minor_v&&t->st.st_ino==inode&&offset+addr-lo==t->offset;
  if(!failed&&!exact)unmatched++;
  fprintf(out,"{\"event\":\"mmap\",\"sequence\":%u,\"tid\":%ld,\"startIdentity\":",++records,(long)t->pid);start_identity(t->pid);
  fprintf(out,",\"fdAtOperation\":%d,\"retainedObserverFd\":%d,\"requestedLength\":%lu,\"requestedOffset\":%lu,\"prot\":%lu,\"flags\":%lu,\"failed\":%s,\"exact\":%s",
    t->fd,t->held,t->length,t->offset,t->prot,t->flags,failed?"true":"false",exact?"true":"false");
  if(t->held>=0){
    char link[512];snprintf(path,sizeof(path),"/proc/self/fd/%d",t->held);ssize_t n=readlink(path,link,sizeof(link)-1);
    fprintf(out,",\"backingName\":");if(n>=0){link[n]=0;quote(link);}else fprintf(out,"null");
    fprintf(out,",\"fdDevice\":\"%x:%x\",\"fdInode\":%lu,\"fileBytes\":%ld,\"seals\":%d",
      major(t->st.st_dev),minor(t->st.st_dev),(unsigned long)t->st.st_ino,(long)t->st.st_size,fcntl(t->held,F_GET_SEALS));
    snprintf(path,sizeof(path),"/proc/self/fdinfo/%d",t->held);FILE *f=fopen(path,"r");unsigned long mid=0;
    if(f){while(fgets(line,sizeof(line),f))if(sscanf(line,"mnt_id: %lu",&mid)==1)break;fclose(f);}
    fprintf(out,",\"observerMountId\":%lu",mid);
    /* Full hash from the pinned backing descriptor, not its pathname. */
    if(S_ISREG(t->st.st_mode)&&t->st.st_size>0&&t->st.st_size<=268435456){
      A24Sha h;char digest[65];unsigned char bytes[65536];off_t at=0;int good=1;a24sha_init(&h);
      HashCache *cached=NULL;
      for(unsigned j=0;j<hash_count;j++)if(hashes[j].dev==t->st.st_dev&&hashes[j].ino==t->st.st_ino&&hashes[j].size==t->st.st_size&&
        hashes[j].ctime.tv_sec==t->st.st_ctim.tv_sec&&hashes[j].ctime.tv_nsec==t->st.st_ctim.tv_nsec){cached=&hashes[j];break;}
      while(!cached&&at<t->st.st_size){size_t want=(uint64_t)(t->st.st_size-at)>sizeof(bytes)?sizeof(bytes):(size_t)(t->st.st_size-at);
        ssize_t got=pread(t->held,bytes,want,at);if(got<=0){good=0;break;}a24sha_update(&h,bytes,(size_t)got);at+=got;}
      struct stat after;if(fstat(t->held,&after)||after.st_size!=t->st.st_size||after.st_ctim.tv_sec!=t->st.st_ctim.tv_sec||after.st_ctim.tv_nsec!=t->st.st_ctim.tv_nsec)good=0;
      if(cached)memcpy(digest,cached->hash,65);else a24sha_final(&h,digest);
      if(good&&!cached&&hash_count<128){HashCache *c=&hashes[hash_count++];c->dev=t->st.st_dev;c->ino=t->st.st_ino;c->size=t->st.st_size;c->ctime=t->st.st_ctim;memcpy(c->hash,digest,65);}
      fprintf(out,",\"sha256\":");if(good)quote(digest);else fprintf(out,"null");
      Elf64_Ehdr e;
      if(pread(t->held,&e,sizeof(e),0)==sizeof(e)&&!memcmp(e.e_ident,ELFMAG,SELFMAG)&&e.e_ident[EI_CLASS]==ELFCLASS64&&e.e_phentsize==sizeof(Elf64_Phdr)&&e.e_phnum<=128){
        fprintf(out,",\"loadSegments\":[");int first=1;
        for(unsigned j=0;j<e.e_phnum;j++){Elf64_Phdr ph;
          if(pread(t->held,&ph,sizeof(ph),(off_t)(e.e_phoff+j*sizeof(ph)))!=sizeof(ph))break;
          if(ph.p_type!=PT_LOAD)continue;
          fprintf(out,"%s{\"offset\":%lu,\"fileBytes\":%lu,\"memoryBytes\":%lu,\"virtualAddress\":%lu,\"flags\":%u}",first?"":",",(unsigned long)ph.p_offset,(unsigned long)ph.p_filesz,(unsigned long)ph.p_memsz,(unsigned long)ph.p_vaddr,ph.p_flags);first=0;
        }fprintf(out,"]");
      }
    }
  }
  if(found)fprintf(out,",\"start\":\"%lx\",\"end\":\"%lx\",\"vmaOffset\":%lu,\"permissions\":\"%s\",\"vmaDevice\":\"%x:%x\",\"vmaInode\":%lu",lo,hi,offset,perm,major_v,minor_v,inode);
  fprintf(out,",\"lifetime\":\"caller stopped at mmap entry; proc-fd backing pinned through mmap exit; observer closes after record\",\"scope\":\"mmap syscall only; concurrent fd table changes and exec-internal mappings require separate reconciliation\"}\n");fflush(out);
  if(t->held>=0)close(t->held);
  t->held=-1;t->fd=-1;
}
int main(int argc,char **argv){
  /* output, owner cgroup or '-', executable, arguments... */
  if(argc<4)return 81;
  out=fopen(argv[1],"wx");if(!out)return 82;
  pid_t child=fork();if(child<0)return 83;
  if(child==0){
    fclose(out); /* observer log fd is never inherited by the actual runtime */
    if(strcmp(argv[2],"-")){char path[4096];snprintf(path,sizeof(path),"%s/cgroup.procs",argv[2]);int fd=open(path,O_WRONLY);if(fd<0||write(fd,"0",1)!=1)_exit(84);close(fd);}
    if(ptrace(PTRACE_TRACEME,0,NULL,NULL)){perror("A26_PTRACE_UNAVAILABLE");_exit(85);}
    raise(SIGSTOP);execv(argv[3],argv+3);_exit(86);
  }
  owner_pid=child;owner_group=argv[2];
  int status;if(waitpid(child,&status,0)!=child||!WIFSTOPPED(status)){
    fprintf(out,"{\"capability\":\"UNAVAILABLE\",\"waitStatus\":%d}\n",status);fclose(out);return 85;
  }
  long options=PTRACE_O_TRACESYSGOOD|PTRACE_O_TRACEFORK|PTRACE_O_TRACEVFORK|PTRACE_O_TRACECLONE|PTRACE_O_TRACEEXEC;
  if(ptrace(PTRACE_SETOPTIONS,child,NULL,(void*)options))return 87;
  task(child);ptrace(PTRACE_SYSCALL,child,NULL,NULL);int code=88;
  while(live){
    pid_t pid=waitpid(-1,&status,__WALL);if(pid<0){if(errno==EINTR)continue;break;}
    Trace *t=task(pid);if(!t)break;
    if(WIFEXITED(status)||WIFSIGNALED(status)){
      fprintf(out,"{\"event\":\"exit\",\"tid\":%ld,\"waitStatus\":%d}\n",(long)pid,status);
      if(t->held>=0)close(t->held);
      t->pid=0;live--;if(pid==child)code=WIFEXITED(status)?WEXITSTATUS(status):128+WTERMSIG(status);continue;
    }
    int sig=WSTOPSIG(status);unsigned event=(unsigned)status>>16;
    if(sig==(SIGTRAP|0x80)){
      struct user_regs_struct r;if(!ptrace(PTRACE_GETREGS,pid,NULL,&r)){
        /* GET_SYSCALL_INFO gives entry/exit even across exec/fork stops. */
        struct {uint8_t op;uint8_t pad[3];uint32_t arch;uint64_t ip,sp;uint64_t data[8];} info={0};
        long n=ptrace(PTRACE_GET_SYSCALL_INFO,pid,(void*)sizeof(info),&info);
        int entering=n>=0?info.op==1:!t->entered;
        if(entering){t->entered=1;if(r.orig_rax==SYS_mmap)enter_map(t,&r);
          else if(r.orig_rax==SYS_pwrite64||r.orig_rax==SYS_fallocate)io_entry(t,&r);}
        else {if(r.orig_rax==SYS_mmap)mapped(t,&r);else if(t->io)io_exit(t,&r);t->entered=0;}
      }sig=0;
    }else if(sig==SIGTRAP&&event){
      if(event==PTRACE_EVENT_FORK||event==PTRACE_EVENT_VFORK||event==PTRACE_EVENT_CLONE){unsigned long next=0;
        ptrace(PTRACE_GETEVENTMSG,pid,NULL,&next);task((pid_t)next);
        fprintf(out,"{\"event\":\"lineage\",\"parent\":%ld,\"child\":%lu,\"kind\":%u}\n",(long)pid,next,event);
      }else if(event==PTRACE_EVENT_EXEC)fprintf(out,"{\"event\":\"exec\",\"tid\":%ld,\"kernelExecMappingsBound\":false}\n",(long)pid);
      sig=0;
    }else if(sig==SIGSTOP)sig=0;
    ptrace(PTRACE_SYSCALL,pid,NULL,(void*)(long)sig);
  }
  fprintf(out,"{\"event\":\"bridgeFinal\",\"records\":%u,\"unmatchedMmap\":%u,\"completeRuntimeCoverage\":false,\"commandCode\":%d}\n",records,unmatched,code);
  fclose(out);return code;
}

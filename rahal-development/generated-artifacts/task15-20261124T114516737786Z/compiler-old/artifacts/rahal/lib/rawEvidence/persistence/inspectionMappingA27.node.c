/* Single-threaded, audited descriptor-owner controls, not a claim about the
 * actual multithreaded Node mmap bridge. No PFNs, map_files or inferred IDs. */
#define _GNU_SOURCE
#include "inspectionBrokerA27.node.h"
#include <sys/mount.h>
#include <sys/utsname.h>
#include <elf.h>
static void must(int ok,const char *why){if(!ok){dprintf(2,"A27_MAPPING_REFUSED:%s:%d\n",why,errno);exit(81);}}
static void q(const char *s){
  putchar('"');for(;*s;s++){unsigned char c=*s;if(c=='"'||c=='\\'){putchar('\\');putchar(c);}
    else if(c<32)printf("\\u%04x",c);else putchar(c);}putchar('"');
}
static void text(const char *name,const char *path){
  char b[65536];printf("{\"event\":\"environment\",\"name\":");q(name);printf(",\"content\":");
  if(!a27_text(path,b,sizeof(b)))q(b);else printf("null");
  printf(",\"errno\":%d}\n",errno);
}
static unsigned threads(void){
  DIR *d=opendir("/proc/self/task");must(d!=NULL,"task-list");unsigned count=0;struct dirent *e;
  while((e=readdir(d)))if(e->d_name[0]>='0'&&e->d_name[0]<='9')count++;
  closedir(d);return count;
}
static void identity(const char *label,int fd){
  struct stat st;struct statfs fs;struct statx sx;char digest[65],path[128],info[2048];
  must(!fstat(fd,&st)&&!fstatfs(fd,&fs)&&!a27_digest(fd,digest),"fd-identity");
  memset(&sx,0,sizeof(sx));int result=(int)syscall(SYS_statx,fd,"",AT_EMPTY_PATH,STATX_BASIC_STATS|STATX_MNT_ID,&sx);
  snprintf(path,sizeof(path),"/proc/self/fdinfo/%d",fd);must(!a27_text(path,info,sizeof(info)),"fdinfo");
  printf("{\"event\":\"fd\",\"label\":");q(label);
  printf(",\"pid\":%ld,\"fd\":%d,\"device\":\"%x:%x\",\"inode\":%llu,\"size\":%llu,\"fsMagic\":\"%lx\",\"statxResult\":%d,\"statxMask\":%u,\"statxDevice\":\"%x:%x\",\"statxInode\":%llu,\"mountId\":%llu,\"sha256\":\"%s\",\"fdinfo\":",
    (long)getpid(),fd,major(st.st_dev),minor(st.st_dev),(unsigned long long)st.st_ino,(unsigned long long)st.st_size,
    (unsigned long)fs.f_type,result,sx.stx_mask,sx.stx_dev_major,sx.stx_dev_minor,(unsigned long long)sx.stx_ino,(unsigned long long)sx.stx_mnt_id,digest);q(info);puts("}");
  Elf64_Ehdr elf;
  if(pread(fd,&elf,sizeof(elf),0)==sizeof(elf)&&!memcmp(elf.e_ident,ELFMAG,SELFMAG)&&elf.e_phentsize==sizeof(Elf64_Phdr)&&elf.e_phnum<=128){
    for(unsigned i=0;i<elf.e_phnum;i++){Elf64_Phdr ph;must(pread(fd,&ph,sizeof(ph),elf.e_phoff+i*sizeof(ph))==sizeof(ph),"ELF-phdr");
      if(ph.p_type==PT_LOAD)printf("{\"event\":\"PT_LOAD\",\"fd\":%d,\"offset\":%llu,\"vaddr\":%llu,\"fileBytes\":%llu,\"memoryBytes\":%llu,\"flags\":%u}\n",fd,
        (unsigned long long)ph.p_offset,(unsigned long long)ph.p_vaddr,(unsigned long long)ph.p_filesz,(unsigned long long)ph.p_memsz,ph.p_flags);
      if(ph.p_type==PT_INTERP){char b[4096]={0};must(ph.p_filesz<sizeof(b)&&pread(fd,b,ph.p_filesz,ph.p_offset)==(ssize_t)ph.p_filesz,"ELF-interp");
        printf("{\"event\":\"PT_INTERP\",\"fd\":%d,\"path\":",fd);q(b);puts("}");}
    }
  }
}
static void vma(const char *label,void *address){
  FILE *f=fopen("/proc/self/maps","r");must(f!=NULL,"maps-open");char line[8192];int found=0;
  while(fgets(line,sizeof(line),f)){unsigned long lo,hi;
    if(sscanf(line,"%lx-%lx",&lo,&hi)==2&&(uintptr_t)address>=lo&&(uintptr_t)address<hi){
      printf("{\"event\":\"vma\",\"label\":");q(label);printf(",\"address\":\"%lx\",\"raw\":",(unsigned long)address);q(line);puts("}");found=1;break;
    }
  }fclose(f);must(found,"VMA-correspondence");
}
static void *mapping(const char *label,int fd){
  must(threads()==1,"single-threaded-FD-owner");
  identity(label,fd);
  printf("{\"event\":\"mmap-entry\",\"label\":");q(label);
  printf(",\"pid\":%ld,\"fd\":%d,\"offset\":0,\"length\":4096,\"flags\":%d,\"protection\":%d,\"threads\":1,\"uncontrolledCLONE_FILES\":false}\n",(long)getpid(),fd,MAP_PRIVATE,PROT_READ);fflush(stdout);
  void *address=(void*)syscall(SYS_mmap,NULL,4096,PROT_READ,MAP_PRIVATE,fd,0);
  printf("{\"event\":\"mmap-exit\",\"label\":");q(label);
  printf(",\"address\":\"%lx\",\"success\":%s,\"errno\":%d}\n",(unsigned long)address,address==MAP_FAILED?"false":"true",errno);
  must(address!=MAP_FAILED,"native-mmap");identity(label,fd);vma(label,address);return address;
}
static void synthetic(const char *label,const char *folder){
  char path[4096],old[4096];must(snprintf(path,sizeof(path),"%s/original",folder)<(int)sizeof(path),"path");
  must(snprintf(old,sizeof(old),"%s/renamed",folder)<(int)sizeof(old),"path-old");
  int fd=open(path,O_RDWR|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);must(fd>=0,"create-fixture");
  unsigned char bytes[4096];memset(bytes,0x51,sizeof(bytes));must(write(fd,bytes,sizeof(bytes))==sizeof(bytes)&&!fsync(fd),"fixture-bytes");
  void *address=mapping(label,fd);struct stat pinned,changed;must(!fstat(fd,&pinned),"pinned-identity");
  must(!rename(path,old),"rename-original");vma("after-rename",address);
  int replacement=open(path,O_RDWR|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);must(replacement>=0,"same-byte-replacement");
  must(write(replacement,bytes,sizeof(bytes))==sizeof(bytes)&&!fsync(replacement)&&!fstat(replacement,&changed),"replacement-bytes");
  must(pinned.st_dev!=changed.st_dev||pinned.st_ino!=changed.st_ino,"distinct-same-byte-object");
  char a[65],b[65];must(!a27_digest(fd,a)&&!a27_digest(replacement,b)&&!strcmp(a,b),"same-byte-control");
  identity("same-byte-replacement",replacement);vma("after-same-byte-replacement",address);
  must(!memcmp(address,bytes,sizeof(bytes)),"old-mapping-continuity");
  printf("{\"event\":\"replacement-rejected\",\"label\":");q(label);
  printf(",\"oldInode\":%llu,\"replacementInode\":%llu,\"equalDigest\":true,\"acceptedAsOriginal\":false,\"singleThreadedCausalProof\":true}\n",(unsigned long long)pinned.st_ino,(unsigned long long)changed.st_ino);
  must(!munmap(address,4096)&&!close(fd)&&!close(replacement)&&!unlink(path)&&!unlink(old),"fixture-cleanup");
}
int main(int argc,char **argv){
  must(argc==5,"workspace-root,tmpfs-root,libc,nix-runtime");
  struct utsname u;must(!uname(&u),"uname");printf("{\"event\":\"kernel\",\"release\":");q(u.release);printf(",\"build\":");q(u.version);puts("}");
  char ns[4096];ssize_t n=readlink("/proc/self/ns/mnt",ns,sizeof(ns)-1);must(n>0,"mount-namespace");ns[n]=0;
  printf("{\"event\":\"namespace\",\"identity\":");q(ns);puts("}");
  text("mountinfo","/proc/self/mountinfo");text("initial-maps","/proc/self/maps");text("version","/proc/version");
  synthetic("plain-tmpfs",argv[2]);synthetic("workspace",argv[1]);
  int fd=open(argv[3],O_RDONLY|O_CLOEXEC|O_NOFOLLOW);must(fd>=0,"actual-libc");
  int pidfd=(int)syscall(SYS_pidfd_open,getpid(),0),dupfd=-1,error=0;
  if(pidfd>=0){dupfd=(int)syscall(SYS_pidfd_getfd,pidfd,fd,0);error=errno;if(dupfd>=0)close(dupfd);close(pidfd);}
  printf("{\"event\":\"pidfd-getfd-capability\",\"result\":%d,\"errno\":%d,\"fallback\":\"dedicated-single-threaded-owner-only\"}\n",dupfd,error);
  void *address=mapping("actual-runtime-overlay-libc",fd);must(!munmap(address,4096)&&!close(fd),"libc-cleanup");
  fd=open(argv[4],O_RDONLY|O_CLOEXEC|O_NOFOLLOW);must(fd>=0,"actual-nix-file");
  address=mapping("nix-store",fd);must(!munmap(address,4096)&&!close(fd),"nix-cleanup");
  fd=memfd_create("rahal-a27-mapping",MFD_ALLOW_SEALING|MFD_CLOEXEC);must(fd>=0,"memfd");
  unsigned char bytes[4096]={1};must(write(fd,bytes,sizeof(bytes))==sizeof(bytes)&&!fcntl(fd,F_ADD_SEALS,15),"memfd-seals");
  address=mapping("sealed-memfd",fd);
  errno=0;ssize_t changed=pwrite(fd,bytes,1,0);
  printf("{\"event\":\"sealed-memfd-replacement\",\"writeResult\":%ld,\"errno\":%d,\"seals\":%d,\"renamable\":false}\n",(long)changed,errno,fcntl(fd,F_GET_SEALS));
  must(changed<0&&errno==EPERM&&!munmap(address,4096)&&!close(fd),"memfd-control");
  char lower[4096],upper[4096],work[4096],target[4096],options[16384];
  must(snprintf(lower,sizeof(lower),"%s/lower",argv[1])<(int)sizeof(lower),"overlay-path");
  must(snprintf(upper,sizeof(upper),"%s/upper",argv[1])<(int)sizeof(upper),"overlay-path");
  must(snprintf(work,sizeof(work),"%s/work",argv[1])<(int)sizeof(work),"overlay-path");
  must(snprintf(target,sizeof(target),"%s/overlay",argv[1])<(int)sizeof(target),"overlay-path");
  must(!mkdir(lower,0700)&&!mkdir(upper,0700)&&!mkdir(work,0700)&&!mkdir(target,0700),"overlay-private-dirs");
  must(snprintf(options,sizeof(options),"lowerdir=%s,upperdir=%s,workdir=%s,userxattr",lower,upper,work)<(int)sizeof(options),"overlay-options");
  int mounted=mount("overlay",target,"overlay",MS_NODEV|MS_NOSUID,options),mount_errno=errno;
  printf("{\"event\":\"controlled-overlay\",\"available\":%s,\"errno\":%d}\n",mounted?"false":"true",mount_errno);
  if(!mounted){synthetic("controlled-overlay",target);must(!umount(target),"private-overlay-unmount");}
  text("final-maps","/proc/self/maps");
  puts("{\"event\":\"fixture-scope\",\"actualNodeMultithreadedBridgeComplete\":false,\"execInternalMappingsComplete\":false,\"R4\":\"REFUSED\"}");
  return 0;
}

/* Public glibc ELF/link-map + kernel backing evidence. No Node/V8 layouts.
 * Do not translate a device mismatch or use pathname/hash equality instead.
 * No map_files/UFFD probe and no retry of previously denied kernel paths. */
#ifndef RAHAL_LOADED_IMAGE415
#define RAHAL_LOADED_IMAGE415
#include <link.h>
#include <dlfcn.h>
#include <elf.h>
#include <sys/stat.h>
#include <sys/sysmacros.h>
#include <fcntl.h>
#include <unistd.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct {uintptr_t low,high;uint64_t offset;} R415LoadRange;
typedef struct {
 uintptr_t base;int fd;unsigned count,matched;R415LoadRange ranges[64];
} R415Loaded;
static int r415_phdr(struct dl_phdr_info *i,size_t bytes,void *data){
 (void)bytes;R415Loaded *p=data;
 if((uintptr_t)i->dlpi_addr!=p->base)return 0;
 if(p->matched++||i->dlpi_phnum>64)return 1;
 Elf64_Ehdr eh;
 if(pread(p->fd,&eh,sizeof(eh),0)!=sizeof(eh)||eh.e_phnum!=i->dlpi_phnum||
   eh.e_phentsize!=sizeof(Elf64_Phdr))return 1;
 for(unsigned n=0;n<i->dlpi_phnum;n++){
  Elf64_Phdr disk;
  if(eh.e_phoff>16*1024*1024||pread(p->fd,&disk,sizeof(disk),
    (off_t)(eh.e_phoff+n*sizeof(disk)))!=sizeof(disk)||
    memcmp(&disk,&i->dlpi_phdr[n],sizeof(disk)))return 1;
  if(disk.p_type==PT_LOAD&&disk.p_filesz){
   uintptr_t low=(p->base+disk.p_vaddr)&~(uintptr_t)4095;
   uintptr_t high=(p->base+disk.p_vaddr+disk.p_filesz+4095)&~(uintptr_t)4095;
   if(high<=low||p->count>=64)return 1;
   p->ranges[p->count++]=(R415LoadRange){low,high,disk.p_offset&~UINT64_C(4095)};
  }
 }
 p->matched=2;return 1;
}
static int r415_loaded_image(const void *symbol){
 Dl_info info;struct link_map *link=NULL;struct stat st;
 if(sysconf(_SC_PAGESIZE)!=4096||!dladdr(symbol,&info)||!info.dli_fname)return 0;
 void *handle=dlopen(info.dli_fname,RTLD_NOW|RTLD_NOLOAD|RTLD_LOCAL);
 if(!handle)return 0;
 int good=0;R415Loaded image={0};
 if(dlinfo(handle,RTLD_DI_LINKMAP,&link)||!link||link->l_addr!=(Elf64_Addr)info.dli_fbase||
   !link->l_name||strncmp(link->l_name,"/proc/self/fd/",14))goto finish;
 const char *number=link->l_name+14;char *end=NULL;
 long fd=strtol(number,&end,10);
 if(end==number||*end||fd<0||fd>INT32_MAX||fstat((int)fd,&st)||!S_ISREG(st.st_mode)||
   st.st_size<64||st.st_size>16*1024*1024||
   fcntl((int)fd,F_GET_SEALS)!=(F_SEAL_WRITE|F_SEAL_GROW|F_SEAL_SHRINK|F_SEAL_SEAL))
  goto finish;
 image.base=(uintptr_t)info.dli_fbase;image.fd=(int)fd;
 dl_iterate_phdr(r415_phdr,&image);
 if(image.matched!=2||!image.count)goto finish;
 /* Each file-backed PT_LOAD interval must be covered by kernel VMAs with
  * matching device/inode/offset. RELRO splitting is accepted, translation isn't. */
 for(unsigned i=0;i<image.count;i++){
  R415LoadRange range=image.ranges[i];uintptr_t cursor=range.low;
  FILE *maps=fopen("/proc/self/maps","re");if(!maps)goto finish;
  char line[4096];unsigned rows=0;int valid=1;
  while(cursor<range.high&&fgets(line,sizeof(line),maps)){
   unsigned long long low,high,offset,inode;unsigned majorId,minorId;char permissions[5];
   if(++rows>65536||!strchr(line,'\n')){valid=0;break;}
   if(sscanf(line,"%llx-%llx %4s %llx %x:%x %llu",
     &low,&high,permissions,&offset,&majorId,&minorId,&inode)!=7){valid=0;break;}
   if(high<=cursor||low>cursor)continue;
   if(inode!=(uint64_t)st.st_ino||majorId!=major(st.st_dev)||minorId!=minor(st.st_dev)||
     offset+cursor-low!=range.offset+cursor-range.low){valid=0;break;}
   cursor=high<range.high?(uintptr_t)high:range.high;
  }
  if(fclose(maps))valid=0;
  if(!valid||cursor!=range.high)goto finish;
 }
 good=1;
finish:
 if(dlclose(handle))good=0; /* only the temporary NOLOAD reference */
 return good;
}
#endif

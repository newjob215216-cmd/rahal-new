/* Explicit backend profile selected because the retained self-mm UFFD result
 * is EPERM. No repeated capability probe. Scope is syscall entry BEFORE kernel
 * effects; this is refusal of unobservable COW, not proof that COW was observed.
 * Bootstrap/loader/kernel stack allocations still prevent full R3/R4 closure. */
#ifndef RAHAL_RESTRICTED_PROFILE402
#define RAHAL_RESTRICTED_PROFILE402
#include <sys/mman.h>
#include <elf.h>
enum {R402_ROUTE_OK,R402_FORK_COW,R402_PRIVATE_WRITE,R402_EXEC_ANONYMOUS,
  R402_MAPPING_FLAGS,R402_REMAP,R402_PROTECTION,R402_HEAP_GROWTH,R402_SHARING};
static inline unsigned r402_route(uint64_t nr,const uint64_t a[6]){
  if(nr==SYS_fork||nr==SYS_vfork||nr==SYS_clone||nr==SYS_clone3)return R402_FORK_COW;
  if(nr==SYS_unshare)return R402_SHARING;
  if(nr==SYS_brk&&a[0])return R402_HEAP_GROWTH;
  if(nr==SYS_mremap||nr==SYS_madvise)return R402_REMAP;
  if(nr==SYS_mprotect||nr==SYS_pkey_mprotect){
    if(a[2]&~(uint64_t)PROT_READ)return R402_PROTECTION;
  }
  if(nr==SYS_mmap){
    const uint64_t allowed=MAP_PRIVATE|MAP_SHARED|MAP_ANONYMOUS|MAP_FIXED_NOREPLACE;
    if(!a[1]||(a[3]&~allowed)||(a[3]&(MAP_SHARED|MAP_PRIVATE))==0||
      (a[3]&(MAP_SHARED|MAP_PRIVATE))==(MAP_SHARED|MAP_PRIVATE))return R402_MAPPING_FLAGS;
    if(a[2]&~(uint64_t)(PROT_READ|PROT_WRITE|PROT_EXEC))return R402_PROTECTION;
    if((a[3]&MAP_PRIVATE)&&(a[2]&PROT_WRITE))return R402_PRIVATE_WRITE;
    if((a[3]&MAP_ANONYMOUS)&&(a[2]&PROT_EXEC))return R402_EXEC_ANONYMOUS;
    /* Shared writes require a separately admitted exact file-object route;
     * the current caller cannot prove that before materialization. */
    if((a[3]&MAP_SHARED)&&(a[2]&PROT_WRITE))return R402_PRIVATE_WRITE;
  }
  return R402_ROUTE_OK;
}
static inline const char *r402_route_name(unsigned code){
  static const char *const names[]={"IDENTIFIED_READ_ONLY_SUBSET","FORK_OR_CLONE_COW_UNOBSERVABLE",
    "WRITABLE_MAPPING_UNADMITTED","ANONYMOUS_EXECUTABLE_UNADMITTED","MAPPING_FLAGS_UNSUPPORTED",
    "REMAP_OR_ADVICE_UNOBSERVED","PROTECTION_TRANSITION_UNADMITTED","HEAP_GROWTH_UNBOUNDED",
    "RESOURCE_SHARING_UNADMITTED"};
  return code<sizeof(names)/sizeof(names[0])?names[code]:"INVALID_PROFILE";
}
static inline int r402_exec_image(int fd){
  Elf64_Ehdr e;
  if(pread(fd,&e,sizeof(e),0)!=sizeof(e)||memcmp(e.e_ident,ELFMAG,SELFMAG)||
    e.e_ident[EI_CLASS]!=ELFCLASS64||e.e_ident[EI_DATA]!=ELFDATA2LSB||
    e.e_machine!=EM_X86_64||e.e_type!=ET_EXEC||!e.e_phnum||e.e_phnum>128||
    e.e_phentsize!=sizeof(Elf64_Phdr)||e.e_phoff>1048576)return 0;
  for(unsigned i=0;i<e.e_phnum;i++){
    Elf64_Phdr p;
    if(pread(fd,&p,sizeof(p),(off_t)(e.e_phoff+i*sizeof(p)))!=sizeof(p)||
      p.p_type==PT_INTERP||p.p_type==PT_DYNAMIC||
      (p.p_type==PT_LOAD&&(p.p_flags&PF_W)))return 0;
  }
  return 1; /* candidate read-only static class; not whole-engine admission */
}
#endif

/* Explicit backend profile selected because the retained self-mm UFFD result
 * is EPERM. No repeated capability probe. Scope is syscall entry BEFORE kernel
 * effects; this is refusal of unobservable COW, not proof that COW was observed.
 * Bootstrap/loader/kernel stack allocations still prevent full R3/R4 closure. */
#ifndef RAHAL_RESTRICTED_PROFILE402
#define RAHAL_RESTRICTED_PROFILE402
#include <sys/mman.h>
#include <elf.h>
#include <fcntl.h>
enum {R402_ROUTE_OK,R402_FORK_COW,R402_PRIVATE_WRITE,R402_EXEC_ANONYMOUS,
  R402_MAPPING_FLAGS,R402_REMAP,R402_PROTECTION,R402_HEAP_GROWTH,R402_SHARING,
  R402_MUTATION,R402_SHARED_MEMORY,R403_RESOURCE_UNRESERVED,R403_SYSCALL_UNREVIEWED};
static inline unsigned r402_route(uint64_t nr,const uint64_t a[6]){
  if(nr==SYS_fork||nr==SYS_vfork||nr==SYS_clone||nr==SYS_clone3)return R402_FORK_COW;
  if(nr==SYS_unshare)return R402_SHARING;
  if(nr==SYS_shmat||nr==SYS_shmdt||nr==SYS_remap_file_pages||
    nr==SYS_process_madvise||nr==SYS_process_vm_writev||nr==SYS_ptrace)return R402_SHARED_MEMORY;
  if(nr==SYS_open||nr==SYS_openat){
    uint64_t flags=a[nr==SYS_open?1:2];
    if((flags&O_ACCMODE)!=O_RDONLY||(flags&(O_CREAT|O_TRUNC))||
      (flags&O_TMPFILE)==O_TMPFILE)return R402_MUTATION;
  }
  if(nr==SYS_openat2||nr==SYS_pwrite64||nr==SYS_writev||nr==SYS_pwritev||nr==SYS_pwritev2||
    nr==SYS_truncate||nr==SYS_ftruncate||nr==SYS_fallocate||nr==SYS_rename||nr==SYS_renameat||
    nr==SYS_renameat2||nr==SYS_link||nr==SYS_linkat||nr==SYS_symlink||nr==SYS_symlinkat||
    nr==SYS_unlink||nr==SYS_unlinkat||nr==SYS_mkdir||nr==SYS_mkdirat||nr==SYS_rmdir||
    nr==SYS_mknod||nr==SYS_mknodat||nr==SYS_sendfile||nr==SYS_copy_file_range||
    nr==SYS_splice||nr==SYS_tee||nr==SYS_vmsplice||nr==SYS_ioctl)return R402_MUTATION;
  if(nr==SYS_write&&a[0]!=1&&a[0]!=2)return R402_MUTATION;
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
  /* Read-only is not allocation-free: open/dup/mmap and even VMA splitting
   * need source-bound FD/page-table/kernel budgets. The old default-allow
   * admitted unreviewed creators such as memfd, epoll and socketpair.
   * Only the already pinned bootstrap control byte and the separately
   * image-checked FD-3 exec may precede the tiny static exit candidate.
   * This does NOT approve that candidate as a whole R3/R4 actor profile. */
  if(nr==SYS_exit||nr==SYS_exit_group)return R402_ROUTE_OK;
  if(nr==SYS_read&&a[0]==4&&a[2]==1)return R402_ROUTE_OK;
  if(nr==SYS_execveat&&a[0]==3&&a[4]==AT_EMPTY_PATH)return R402_ROUTE_OK;
  if(nr==SYS_open||nr==SYS_openat||nr==SYS_mmap||nr==SYS_mprotect||
    nr==SYS_pkey_mprotect||nr==SYS_brk||nr==SYS_munmap)return R403_RESOURCE_UNRESERVED;
  return R403_SYSCALL_UNREVIEWED;
}
static inline const char *r402_route_name(unsigned code){
  static const char *const names[]={"IDENTIFIED_READ_ONLY_SUBSET","FORK_OR_CLONE_COW_UNOBSERVABLE",
    "WRITABLE_MAPPING_UNADMITTED","ANONYMOUS_EXECUTABLE_UNADMITTED","MAPPING_FLAGS_UNSUPPORTED",
    "REMAP_OR_ADVICE_UNOBSERVED","PROTECTION_TRANSITION_UNADMITTED","HEAP_GROWTH_UNBOUNDED",
    "RESOURCE_SHARING_UNADMITTED","FILESYSTEM_MUTATION_AUTHORITY_ABSENT",
    "SHARED_OR_CROSS_PROCESS_MEMORY_UNOBSERVED","READ_ONLY_RESOURCE_UNRESERVED",
    "SYSCALL_NOT_SOURCE_ADMITTED"};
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

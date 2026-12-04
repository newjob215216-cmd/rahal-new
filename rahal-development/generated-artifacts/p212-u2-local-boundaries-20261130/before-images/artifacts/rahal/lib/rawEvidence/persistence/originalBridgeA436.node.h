/* Native, volatile original-source interface. No persisted layout or second
 * issuer. The producer is the pinned Owner lease image; grants originate only
 * in the existing authenticated Guardian source/baseline custody. */
#ifndef RAHAL_ORIGINAL_BRIDGE436
#define RAHAL_ORIGINAL_BRIDGE436
#include <stdint.h>
#define R436_INFO "original-source-namespace"
#define R436_BOUND "original-wrapper-bound"
#define R436_RETIRED "original-wrapper-retired"
#define R436_DISPOSITION "original-backup-disposition"
typedef struct {uint64_t epoch,namespaceId,generation;uint32_t noReferences;} R436Disposition;
typedef struct {
 uint64_t dev,ino,size,mode,nlink,uid,mtime,mtimeNs,ctime,ctimeNs,mount;
 char sha[65];
} R436Identity;
typedef struct {
 uint32_t abi,bytes;
 uint64_t epoch,namespaceId,namespaceGeneration,reservation,object,sourceToken;
 uint32_t journalAbsent;
 R436Identity source[3];
 unsigned char checkpoint[32];
} R436Grant;
typedef struct {
 uint32_t abi,bytes;
 /* 1=authenticated original grant, 0=no original role, -1=failed/uncertain.
  * Only 0 permits Scratch-only installation; it never enables originals. */
 int (*info)(char *,unsigned,R436Grant *);
 int (*begin)(void *,unsigned);
 int (*finish)(void *,unsigned,int,int *);
 int (*validate)(void *,unsigned,int);
 int (*retire)(void *,unsigned,int);
 int (*terminal)(uint64_t,uint64_t,uint64_t);
 int (*mapping)(void *,int,const void *,uint64_t,uint64_t);
} R436Bridge;
#endif

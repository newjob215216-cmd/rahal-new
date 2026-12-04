/* Byte-identical A30 registry layout, shared with read-only journal decoders.
 * No new writer/version, no migration, and no authority in these types. */
#ifndef RAHAL_REGISTRY_LAYOUT416
#define RAHAL_REGISTRY_LAYOUT416
#include <stdint.h>
#include <sys/types.h>
#include "scratchProgressA34.node.h"
#define A30_OBJECTS 4
typedef struct {
 uint64_t dev,ino,mount,uid,gid,mode,links,initialSize;
} A30Identity;
typedef struct {
 A30Identity identity;
 char name[32],operation[24],role[32],finalDigest[65];
 pid_t creator;uint64_t creatorStart;
 unsigned openedFd,state;
 A34Progress progress34;
} A30Object;
typedef struct {
 uint32_t magic,version,count,removed;
 uint64_t sourceDev,sourceIno,ownerStart;
 pid_t owner;
 A30Identity parent,root;
 unsigned rootOpenedFd,parentOpenedFd;
 char rootOperation[24],rootRole[32];
 char name[96];A30Object objects[A30_OBJECTS];
 unsigned lifecycle34;uint64_t transition34;
} A30Registry;
#endif

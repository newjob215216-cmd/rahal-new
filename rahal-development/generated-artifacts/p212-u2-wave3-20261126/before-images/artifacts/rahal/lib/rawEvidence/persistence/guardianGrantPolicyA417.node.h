/* Pure pre-effect operation narrowing of an already issued native grant.
 * This is not an allocator, storage issuer or substitute for source review. */
#ifndef RAHAL_GUARDIAN_GRANT_POLICY417
#define RAHAL_GUARDIAN_GRANT_POLICY417
#include <sqlite3.h>
#include "guardianWireA415.node.h"
#include "guardianOpsA415.node.h"
#include "guardianRangeA416.node.h"
static inline int r417_grant_operation(unsigned acquired,unsigned flags,
 int fd,int closed,const R415Frame *q){
 if(!q||q->offset<0||q->length<0||q->offset>INT64_MAX-q->length)
  return SQLITE_AUTH;
 if(acquired==R409_VFS_ACCESS){
  return !closed&&q->object==R409_VFS_ACCESS&&!q->offset&&!q->length&&q->flags==flags?
   SQLITE_OK:SQLITE_AUTH;
 }
 if(acquired==R405_VFS_DELETE)
  return !closed&&fd<0&&q->object==R405_VFS_DELETE&&!q->offset&&!q->length&&
   q->flags==flags&&flags<=1?SQLITE_OK:SQLITE_AUTH;
 if(acquired!=R405_VFS_OPEN)return SQLITE_AUTH;
 /* DELETEONCLOSE reuses the last close-verified object capability. No new
  * grant and no second reference is minted for the same deletion. */
 if(q->object==R405_VFS_DELETE)
  return closed&&fd<0&&(flags&SQLITE_OPEN_DELETEONCLOSE)&&
   !q->offset&&!q->length&&q->flags<=1?SQLITE_OK:SQLITE_AUTH;
 if(q->object==R405_VFS_OPEN)
  return fd<0&&!closed&&!q->offset&&!q->length&&q->flags==flags?SQLITE_OK:SQLITE_AUTH;
 if(fd<0||closed)return SQLITE_AUTH;
 if(q->object==R409_VFS_READ||q->object==R405_VFS_WRITE){
  if(q->flags||!r416_transfer(q->offset,q->length))return SQLITE_AUTH;
  if(q->object==R405_VFS_WRITE&&!(flags&SQLITE_OPEN_READWRITE))return SQLITE_READONLY;
  return SQLITE_OK;
 }
 if(q->offset)return SQLITE_AUTH;
 if(q->object==R405_VFS_TRUNCATE){
  if(q->flags)return SQLITE_AUTH;
  return flags&SQLITE_OPEN_READWRITE?SQLITE_OK:SQLITE_READONLY;
 }
 /* SIZE_HINT is optional: let the physical endpoint acknowledge its exact
  * SQLITE_NOTFOUND result through AFTER/settlement, rather than converting
  * unsupported preallocation into an invented SQLITE_FULL before a ticket. */
 if(q->object==R405_VFS_HINT){
  if(q->flags)return SQLITE_AUTH;
  /* An extent request is still a write capability, even when the current
   * physical endpoint only returns NOTFOUND. Do not mint a growth ticket
   * for the read-only role used by same-engine Backup's original MAIN. */
  return flags&SQLITE_OPEN_READWRITE?SQLITE_OK:SQLITE_READONLY;
 }
 /* VFSNAME's bounded byte response is not a file extent. It uses the same
  * full-range ticket state machine, but must not fall into scalar length=0. */
 if(q->object==R409_VFS_CONTROL&&q->flags==SQLITE_FCNTL_VFSNAME)
  return q->length==4096?SQLITE_OK:SQLITE_AUTH;
 if(q->length)return SQLITE_AUTH;
 if(q->object==R405_VFS_LOCK||q->object==R405_VFS_UNLOCK)
  return q->flags<=SQLITE_LOCK_EXCLUSIVE?SQLITE_OK:SQLITE_AUTH;
 if(q->object==R405_VFS_SYNC){
  unsigned mode=q->flags&~SQLITE_SYNC_DATAONLY;
  return mode==SQLITE_SYNC_NORMAL||mode==SQLITE_SYNC_FULL?SQLITE_OK:SQLITE_AUTH;
 }
 if(q->object==R409_VFS_CONTROL)
  return q->flags==SQLITE_FCNTL_LOCKSTATE||q->flags==SQLITE_FCNTL_HAS_MOVED||
   q->flags==SQLITE_FCNTL_DATA_VERSION||q->flags==SQLITE_FCNTL_SYNC||
   q->flags==SQLITE_FCNTL_COMMIT_PHASETWO||q->flags==SQLITE_FCNTL_OVERWRITE?
    SQLITE_OK:SQLITE_NOTFOUND;
 if(q->flags)return SQLITE_AUTH;
 if(q->object==R405_VFS_CLOSE||q->object==R409_VFS_SIZE||
   q->object==R409_VFS_RESERVED||q->object==R409_VFS_SECTOR||
   q->object==R411_VFS_CHARACTERISTICS)return SQLITE_OK;
 return SQLITE_NOTFOUND;
}
#endif

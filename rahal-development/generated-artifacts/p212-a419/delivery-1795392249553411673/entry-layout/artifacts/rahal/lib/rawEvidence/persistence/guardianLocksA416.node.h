/* Actual nonblocking SQLite rollback-lock protocol on independent OFDs.
 * Both Guardian and the owned-file qualification use this implementation.
 * This header neither creates nor authenticates an object capability. */
#ifndef RAHAL_GUARDIAN_LOCKS416
#define RAHAL_GUARDIAN_LOCKS416
#include <fcntl.h>
#include <errno.h>
#include <sqlite3.h>
static inline int r416_lock_range(int fd,int type,off_t at,off_t bytes){
 struct flock lock={.l_type=(short)type,.l_whence=SEEK_SET,.l_start=at,.l_len=bytes};
 if(!fcntl(fd,F_OFD_SETLK,&lock))return SQLITE_OK;
 return errno==EAGAIN||errno==EACCES?SQLITE_BUSY:SQLITE_IOERR_LOCK;
}
static inline int r416_change_lock(int fd,int *current,int wanted,int unlock){
 const off_t pending=0x40000000,reserved=pending+1,shared=pending+2;
 if(fd<0||!current)return SQLITE_IOERR_LOCK;
 if(unlock){
  if(wanted!=SQLITE_LOCK_NONE&&wanted!=SQLITE_LOCK_SHARED)return SQLITE_IOERR_UNLOCK;
  if(r416_lock_range(fd,wanted==SQLITE_LOCK_SHARED?F_RDLCK:F_UNLCK,shared,510)||
    r416_lock_range(fd,F_UNLCK,reserved,1)||r416_lock_range(fd,F_UNLCK,pending,1))
   return SQLITE_IOERR_UNLOCK;
  *current=wanted;return SQLITE_OK;
 }
 if(wanted<SQLITE_LOCK_SHARED||wanted>SQLITE_LOCK_EXCLUSIVE)return SQLITE_IOERR_LOCK;
 if(wanted<=*current)return SQLITE_OK;
 if(*current==SQLITE_LOCK_NONE){
  if(wanted!=SQLITE_LOCK_SHARED)return SQLITE_IOERR_LOCK;
  int rc=r416_lock_range(fd,F_RDLCK,pending,1);if(rc)return rc;
  rc=r416_lock_range(fd,F_RDLCK,shared,510);
  if(r416_lock_range(fd,F_UNLCK,pending,1))return SQLITE_IOERR_LOCK;
  if(!rc)*current=SQLITE_LOCK_SHARED;
  return rc;
 }
 if(wanted==SQLITE_LOCK_RESERVED){
  int rc=r416_lock_range(fd,F_WRLCK,reserved,1);
  if(!rc)*current=wanted;
  return rc;
 }
 if(wanted!=SQLITE_LOCK_EXCLUSIVE)return SQLITE_IOERR_LOCK;
 int rc=r416_lock_range(fd,F_WRLCK,pending,1);if(rc)return rc;
 rc=r416_lock_range(fd,F_WRLCK,shared,510);
 if(rc){
  if(r416_lock_range(fd,F_UNLCK,pending,1))return SQLITE_IOERR_LOCK;
  return rc;
 }
 *current=SQLITE_LOCK_EXCLUSIVE;return SQLITE_OK;
}
#endif

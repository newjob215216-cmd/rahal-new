/* Shared frozen-engine file-kind policy. SQLite kind is NOT a storage
 * category. This validator grants no namespace/object/provider authority. */
#ifndef RAHAL_SQLITE_FILE_POLICY420
#define RAHAL_SQLITE_FILE_POLICY420
#include <sqlite3.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#define R420_SQLITE_KINDS (SQLITE_OPEN_MAIN_DB|SQLITE_OPEN_WAL| \
 SQLITE_OPEN_MAIN_JOURNAL|SQLITE_OPEN_TEMP_DB|SQLITE_OPEN_TEMP_JOURNAL| \
 SQLITE_OPEN_TRANSIENT_DB|SQLITE_OPEN_SUBJOURNAL|SQLITE_OPEN_SUPER_JOURNAL)
typedef struct {
 unsigned kind,category,ephemeral,readOnly,create,exclusive,deleteOnClose;
} R420FilePolicy;
static inline int r420_file_policy(unsigned flags,R420FilePolicy *p){
 unsigned kind=flags&R420_SQLITE_KINDS;
 unsigned access=flags&(SQLITE_OPEN_READONLY|SQLITE_OPEN_READWRITE);
 unsigned allowed=R420_SQLITE_KINDS|SQLITE_OPEN_READONLY|SQLITE_OPEN_READWRITE|
  SQLITE_OPEN_CREATE|SQLITE_OPEN_EXCLUSIVE|SQLITE_OPEN_DELETEONCLOSE|
  SQLITE_OPEN_URI|SQLITE_OPEN_NOFOLLOW;
 /* The accepted Owner profile is single-database. Reject a super-journal
  * before filename/slot/grant handling, not only in one RPC producer. */
 if(!p||!kind||kind==SQLITE_OPEN_SUPER_JOURNAL||(kind&(kind-1))||(flags&~allowed)||
   (access!=SQLITE_OPEN_READONLY&&access!=SQLITE_OPEN_READWRITE)||
   ((flags&SQLITE_OPEN_CREATE)&&access!=SQLITE_OPEN_READWRITE)||
   ((flags&SQLITE_OPEN_EXCLUSIVE)&&!(flags&SQLITE_OPEN_CREATE))||
   ((flags&SQLITE_OPEN_DELETEONCLOSE)&&access!=SQLITE_OPEN_READWRITE))return 0;
 unsigned ephemeral=kind!=SQLITE_OPEN_MAIN_DB&&kind!=SQLITE_OPEN_WAL&&
  kind!=SQLITE_OPEN_MAIN_JOURNAL;
 if(ephemeral&&!(flags&SQLITE_OPEN_DELETEONCLOSE))return 0;
 *p=(R420FilePolicy){.kind=kind,.category=kind==SQLITE_OPEN_MAIN_DB?0:
   kind==SQLITE_OPEN_WAL?1:3,.ephemeral=ephemeral,
  .readOnly=access==SQLITE_OPEN_READONLY,.create=!!(flags&SQLITE_OPEN_CREATE),
  .exclusive=!!(flags&SQLITE_OPEN_EXCLUSIVE),
  .deleteOnClose=!!(flags&SQLITE_OPEN_DELETEONCLOSE)};
 return 1;
}
/* Only Guardian calls this with a freshly reserved monotone generation.
 * Owner may validate a returned name, never choose a generation or leaf. */
static inline int r420_temp_leaf(char *out,size_t cap,uint64_t epoch,
 uint64_t generation,unsigned slot,unsigned kind){
 R420FilePolicy p;
 if(!out||!cap||!epoch||!generation||slot>=64||
   !r420_file_policy(kind|SQLITE_OPEN_READWRITE|SQLITE_OPEN_CREATE|
    SQLITE_OPEN_DELETEONCLOSE,&p)||!p.ephemeral)return 0;
 int n=snprintf(out,cap,".a420-t-%016llx-%016llx-%02x-%08x",
  (unsigned long long)epoch,(unsigned long long)generation,slot,kind);
 return n>0&&(size_t)n<cap;
}
static inline unsigned r420_temp_kind(const char *leaf,uint64_t epoch,
 uint64_t generation,unsigned slot){
 unsigned long long e=0,g=0;unsigned s=0,k=0;char tail=0,canonical[80];
 /* All canonical names fit the existing 80-byte object field. Never let
  * sscanf/strcmp inspect a corrupted unterminated native object name. */
 if(!leaf||strnlen(leaf,80)==80||
   sscanf(leaf,".a420-t-%16llx-%16llx-%2x-%8x%c",&e,&g,&s,&k,&tail)!=4||
   (epoch&&e!=epoch)||(generation&&g!=generation)||(slot<64&&s!=slot)||
   !r420_temp_leaf(canonical,sizeof(canonical),e,g,s,k)||strcmp(leaf,canonical))return 0;
 return k;
}
#endif

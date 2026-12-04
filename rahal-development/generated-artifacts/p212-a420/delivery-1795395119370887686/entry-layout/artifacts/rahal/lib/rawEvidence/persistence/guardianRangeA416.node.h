/* Pure full-ticket/chunk range checks shared by the real client and service.
 * No allocation, capacity authority, physical I/O or synthetic host here. */
#ifndef RAHAL_GUARDIAN_RANGE416
#define RAHAL_GUARDIAN_RANGE416
#include <stdint.h>
#include <limits.h>
#define R416_CHUNK 4096U
/* SQLite's API takes a signed int byte count. Object policy and the single
 * full-ticket deadline are additional bounds. Do not turn the frame size
 * into an arbitrary smaller SQLite page/transfer admission limit. */
#define R416_TRANSFER_MAX UINT32_C(2147483647)
static inline int r416_transfer(int64_t offset,int64_t length){
 return offset>=0&&length>=0&&length<=R416_TRANSFER_MAX&&offset<=INT64_MAX-length;
}
static inline int r416_chunk(int64_t start,int64_t total,int64_t done,
 int64_t offset,int64_t length){
 if(!r416_transfer(start,total)||done<0||done>total||offset!=start+done||
   length<0||length>R416_CHUNK||length>total-done)return 0;
 /* No zero-length intermediate step or shortened non-final request. */
 int64_t expected=total-done;
 if(expected>R416_CHUNK)expected=R416_CHUNK;
 return length==expected;
}
#endif

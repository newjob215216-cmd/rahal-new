/* Distinct A40.7 user-space-only capability route. No device retry, no
 * privileged/kernel-fault handling and no fallback from either route. */
#ifndef RAHAL_COW_UFFD_USER_MODE407
#define RAHAL_COW_UFFD_USER_MODE407
#include "cowUffdDeviceA405.node.h"
int rahal_a407_uffd_open_usermode_once(uint64_t,RahalA405Uffd *);
#endif

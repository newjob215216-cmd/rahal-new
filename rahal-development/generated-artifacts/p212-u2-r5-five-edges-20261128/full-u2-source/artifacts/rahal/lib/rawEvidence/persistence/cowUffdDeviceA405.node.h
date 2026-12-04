#ifndef RAHAL_COW_UFFD_DEVICE_A405_NODE_H
#define RAHAL_COW_UFFD_DEVICE_A405_NODE_H

/*
 * RAHAL A40.5 reference component.
 *
 * Creates a userfaultfd through the permission-controlled /dev/userfaultfd
 * device. It intentionally does NOT retry the userfaultfd(2) syscall.
 *
 * This component only negotiates the kernel interface and registers/protects
 * a caller-supplied range. It does NOT by itself prove fork-COW coverage.
 * The RAHAL tracer must still bind the returned FD to the actor/mm lineage,
 * consume UFFD_EVENT_FORK/REMAP/UNMAP where enabled, and correlate PAGE_IS_WRITTEN
 * observations with a controlled fork/write scenario.
 */

#include <stdint.h>
#include <stddef.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef struct RahalA405Uffd {
    int fd;
    int device_fd;
    int api_initialized;
    int close_uncertain;
    uint64_t requested_features;
    uint64_t negotiated_features;
    uint64_t api_ioctls;
} RahalA405Uffd;

/*
 * Open /dev/userfaultfd and issue USERFAULTFD_IOC_NEW.
 * required_features must include every feature required by the selected
 * observation protocol. No syscall fallback or privilege escalation occurs.
 * Returns 0 on success, -1 with errno preserved on failure.
 */
int rahal_a405_uffd_open_device(uint64_t required_features,
                                RahalA405Uffd *out);

/* Register one aligned range in write-protect mode. */
int rahal_a405_uffd_register_wp(const RahalA405Uffd *uffd,
                                void *address,
                                size_t length,
                                uint64_t *range_ioctls_out);

/* Enable write protection on a previously registered range. */
int rahal_a405_uffd_writeprotect(const RahalA405Uffd *uffd,
                                 void *address,
                                 size_t length);

/* Close each still-owned descriptor exactly once. A failed close is never retried by FD number. */
int rahal_a405_uffd_close(RahalA405Uffd *uffd);

#ifdef __cplusplus
}
#endif

#endif

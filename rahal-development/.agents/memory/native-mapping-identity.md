---
name: Native mapping identity
description: Replit mapping/file identity discrepancies must not be hidden by pathname or hash matching.
---

Do not assume `/proc/self/maps` device identifiers and pathname `stat` device identifiers use an interchangeable filesystem identity in this environment.

**Why:** Isolated qualification of the canonical support library observed matching resolved path and inode but different device identifiers across these interfaces. Opening the corresponding `/proc/self/map_files` backing object was denied with `EPERM`, so exact backing-object reconciliation could not be established from that probe.

**How to apply:** Preserve both identities, successful compatibility observations and denied backing-file evidence separately. Do not invent a device translation or waive the discrepancy using equal paths, inodes or hashes. Keep mapping/runtime closure unproved until the relationship is independently demonstrated. The Owner now restricts qualification to this Replit project, including a nested full-system guest only when safely supported; an external environment is not an authorized fallback.

Do not conclude that a known older-kernel presentation bug explains the discrepancy solely from filesystem type or a matching same-FD mmap control.

**Why:** A pinned-descriptor control reproduced the loader's maps/statx device discrepancy on a reported modern kernel with OverlayFS. This ruled out neither a custom-kernel behavior nor namespace presentation differences; it did not establish the older-kernel explanation.

**How to apply:** Capture path and FD statx/mount IDs, escaped mountinfo, loader and control mappings, and the one bounded map_files result. Preserve UNKNOWN when the approved older-kernel classification conditions are not all proved. A uname release alone does not prove which upstream fixes are present.

Do not generalize a historical ptrace denial to all later self-owned probes.

**Why:** A later owned-child preflight permitted SEIZE, INTERRUPT, syscall entry/exit stops and pidfd_getfd, while kcmp returned ENOSYS and map_files open still returned EPERM. Capability availability changed independently, not as one all-or-nothing tracing permission.

**How to apply:** Report the exact primitive, caller/target relationship and environment binding. A successful owned-child subset does not prove all-task fdtable/mmspace sharing, immutable backing, or full runtime closure; neither assume universal denial nor upgrade partial availability to qualification.

Use an immutable FD-backed image for native loading, with bounded streaming
hashing and independent ELF/link-map/kernel VMA verification. A pathname hash
followed by a separate load does not close the replacement window.

**Why:** The Owner required loader TOCTOU and unbounded hashing to be fixed.
Sealed memfd copies of the native extension/host were independently verifiable
in this environment; that did not qualify the unchanged runtime/support mappings.

**How to apply:** Preserve exact approved bytes, admit copy/pin lifetime costs,
and retain the FD through DSO lifetime. Do not use CJS path resolution as proof
that a `/proc/self/fd` load stayed FD-backed. A native-image success is not an
Owner/Guardian admission, runtime-closure or whole-process COW receipt.

Do not assume successful `statx` on an anonymous memfd supplies a usable mount identity.

**Why:** A real local memfd component control on 2026-11-29 returned a nonzero inode and a successful `statx`, but mount ID zero. The existing production graph correctly refused that identity.

**How to apply:** Preserve the actual mask and mount value. Do not invent a mount ID or substitute a regular-file identity for a production memfd. A separate regular-file tuple control tests only the graph predicate, not the anonymous producer or production admission.

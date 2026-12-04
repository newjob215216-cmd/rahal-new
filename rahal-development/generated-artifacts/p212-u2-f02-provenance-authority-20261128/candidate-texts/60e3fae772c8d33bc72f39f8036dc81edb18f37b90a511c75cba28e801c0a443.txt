# SEND TO REPLIT — RAHAL P2.12 A40.1

This package is an Owner-authorized implementation wave. Read and execute:

`RAHAL_P2.12_A40.1_MASTER_CODE_CLOSURE_DIRECTIVE.md`

Also read:

`research/A40.1_UPSTREAM_ADOPTION_REGISTER.md`

## Included native source

- `native/a40_resource_envelope.h` and `.c` — source-derived R3 phase-overlap evaluator and reserve-before-allocation ledger.
- `native/a40_runtime_fd_bootstrap.h` and `.c` — exact child FD whitelist, `close_range()` and a generation-token bootstrap receipt.
- `native/a40_cow_observer.h` and `.c` — self-process `userfaultfd` WP-async and `PAGEMAP_SCAN` helper.
- `native/a40_local_storage.[ch]` — ten-category guest-local extent and file-object reservation ledger. It confirms guest-visible data extents plus created local inode/directory-entry objects. Release requires the independent FD/VMA authority to report that no external references remain. Generic POSIX APIs cannot guarantee a separate metadata-byte pool, so any non-zero metadata-byte requirement remains `PARTIAL`.
- `native/a40_r5_provider_contract.h` — external provider receipt and exact release-receipt contract. It contains no fake provider implementation, key, or receipt.
- `native/a40_reference_selfcheck.c` — local R3/R5-contract helper self-check only.

These files are integration components, not a drop-in replacement for the current Guardian, Tracer, Broker, SQLite, or VFS implementation. Integrate them into the existing A39.1 lineage. Do not copy them into the application and declare the gates closed without connecting every production allocation, descriptor, mapping, and storage callsite.

## Local validation performed on these supplied helper files

Compiled using:

```sh
gcc -std=c11 -O2 -Wall -Wextra -Werror -pthread \
  native/a40_resource_envelope.c \
  native/a40_reference_selfcheck.c \
  -o /tmp/a40_selfcheck
/tmp/a40_selfcheck

gcc -std=c11 -O2 -Wall -Wextra -Werror \
  -c native/a40_runtime_fd_bootstrap.c -o /tmp/a40_bootstrap.o

gcc -std=c11 -O2 -Wall -Wextra -Werror \
  -c native/a40_cow_observer.c -o /tmp/a40_cow.o

gcc -std=c11 -O2 -Wall -Wextra -Werror -pthread \
  -c native/a40_local_storage.c -o /tmp/a40_local_storage.o
```

The helper self-check passed. All four C translation units compiled with `-Wall -Wextra -Werror` in the available Linux environment.

The R3 helper now separates fixed runtime/metadata/headroom from the dynamic reservation ceiling. It enforces term-specific first/last phase windows and refuses a phase advance while an expired obligation remains held. The COW helper treats `vec_len` as input capacity and counts only the returned, zero-initialized region entries. The FD bootstrap receipt is a public, fixed 96-byte ABI. The R5 release verifier compares the provider's release receipt to the exact original reservation quantities, not only the requested minimum.

The local R5 helper does not claim that guest extents reserve filesystem metadata bytes or remote storage. It leaves a category `PARTIAL` when a separate metadata-byte reservation is required. This distinction is intentional.

This does not mean these helpers have been integrated into Replit, that the Replit kernel supports the required userfaultfd features, that a real provider signature verifier or receipt exists, or that U2/U3/U4 have closed. Replit must integrate them into the exact current workspace implementation and supply the real evidence.

Do not rerun the A39.1 test batch without changed input hashes. Implement first. Freeze source. Run the mandatory final acceptance for each unit once, in U2 → U3 → U4 order.

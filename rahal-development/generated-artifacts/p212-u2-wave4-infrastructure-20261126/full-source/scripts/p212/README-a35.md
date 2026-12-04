# A35 isolated source checkpoint

The `a34` suffixes on retained engineering tools are historical filenames.
Their A34 versions remain in the original, unchanged A34 archive. Current
versions explicitly bind A35 outputs and never overwrite A34 receipts.

## Local affected-source checks

`node scripts/p212/build-check-a34.mjs generated-artifacts/p212-a35/build-final`

This orchestrates strict affected C builds, TypeScript and syntax checks,
new A35 source assertions, the new ABI-v1 preservation unit and matrix export.
It does not launch the real Owner/Guardian/tracer, load the interposer, open a
SQLite database, repeat the unchanged acceptance suite or grant admission.
Canonical Node/support files are checked with two hashing implementations
before executing Node source assertions; only command-scoped library search
is used. No secrets or database configuration enter child environments.

`python scripts/p212/package-checkpoint-a34.py`

Run once after final source stabilization. It checks the exact build binding,
all protected Health hashes, all retained historical evidence, the recovered
specification pin, unchanged HEAD and allowed change scope. It exports all 196
source entries, every changed file and the complete diff against A34's
starting HEAD, not just the diff against the later platform checkpoint.
ZIP entries have fixed timestamps, modes and ordering. Two independent archive
constructions must produce byte-identical files. Do not edit source after the
source-bound build without repeating affected checks and recording why.

## External readiness remains unqualified

`external-build-a34.py` is a source-bound, fail-closed Ubuntu 24.04 x86-64 VM
preflight/build runner. It is NOT authorized to run inside Replit as a
capability workaround. A separately approved VM must provide the exact pinned
Node executable, retained canonical library at its approved path, matching
headers, compiler and workspace dependencies. The archive is a source/evidence
checkpoint, not an assertion those external prerequisites already exist.
The runner verifies its source manifest and refuses before proceeding if a
required OS, VM, ptrace, descriptor or runtime identity prerequisite is absent.
No external execution occurred in A35.

## Deliberate open obligations

The `map_files` descriptor open returned EPERM. Readlink is only display
evidence; modern kernel source/version or OverlayFS labels do not reconcile
the differing statx/maps tuples. No equality waiver is allowed.

The real retained Owner's synchronous single-Buffer, positional write path is
covered through the native `pwrite` and `pwrite64` aliases; sequential `write`
also performs the durable handshake. Registered-object identity selection
does not depend solely on a readable procfs target. Different-number aliases
are refused; same-number descriptor/OFD reopening still requires runtime
lineage proof. Unreachable alternate
vector/kernel-copy/allocation/writable-mmap paths are explicitly refused for
selected scratch objects. Direct syscalls, read-only-mmap then mprotect,
whole-actor immutable backing/COW, native actor execution and complete global
resource reservations remain unqualified, not implicitly covered.

ABI-v1 records and unknown objects are retained and quarantined without
conversion, rewriting or deletion. ABI-v2 copy progress is not a reservation.
Data sync and directory sync precede the new durability event; old ABI-v2
COPY_VERIFIED records are not retroactive evidence of the new sync calls.

U1=CLOSED; U2=OPEN; U3/U4=NOT_ACTIVATED; admission=CLOSED;
materialization=REFUSED; capacity=NOT_RESERVED; accounting.complete=false.

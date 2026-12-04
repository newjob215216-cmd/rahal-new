# A36.1 U2 implementation checkpoint

This is source implementation and focused qualification, not U2 closure. Do not
activate U3/U4 or production writes using this checkpoint.

## Scope and source

The live branch's legitimate A35 descendant is retained. The baseline receipt
independently binds the original 196 sources, complete A35 ZIP payloads, protected
files outside the authorized persistence/tool boundary and all existing evidence.
Never reset the branch to reproduce the earlier receipt's HEAD.

Changed production files remain inside private P2.12 persistence:

- `runtimeTraceA28.node.c`: matched generic events for isolated memory, failed
  clone/exec and FD-array returns; native statx masks/unique mount observations.
- `inspectionLeaseA27.node.c`: all selected-file mmap routes refused before
  effects, including initially readonly mappings that could later gain writes.
- `scratchRegistryA30.node.h`: absent object, directory sync and checked Guardian
  FD close precede unlink completion journal; uncertain operations retain intent.
- `inspectionGuardianA27.node.c`: no release with retained registered object FDs.
- `catalogReaderA28.node.c`: configures/verifies frozen schema limit through the
  actual same-engine SQLite API; Node's JS limits object has no `schema` property.
- `resourceProofA34.node.ts`: records the stronger unlink/close release ordering.
- `catalogManifestA36.node.ts`: expected full SQL/token/object digest manifest;
  no database authority, opener or U3 operational installation.

New private tools are for exact source-bound builds, owned-child capability
observations, emitter/unlink fault regressions, full same-engine file catalog,
online backup and actual native-reader diagnostics, populated matrices, VM
preflight and deterministic source/evidence packaging.

## Running a checkpoint

Only on this isolated authorized development workspace:

```
python scripts/p212/run-a361.py round-UNIQUE
```

Use a fresh lowercase round suffix. Outputs are never overwritten. Child
environments are explicitly constructed without DB credentials. The exact
approved executable/support are verified before/after qualification; support
lookup is command-scoped. Compiles include all discovered header hashes.

The diagnostic fixtures are exclusively created below a fresh private
`/tmp/rahal-p212-a361-*` root and retained on failure. No live application DB path
is accepted. File-backed catalogs/backups are actual built-in Node SQLite.
Native reader loading is fixed-entry-point, exact-build-hash, descriptor-pinned,
read-only-artifact bootstrap; loading is disabled immediately afterward.

The emitter test is not a ptrace test. The unlink tests invoke the real Guardian
helper with disposable files and injected syscall errors, not the full actor
lifecycle. Auxiliary FK timing fixtures are not all 39 frozen-schema row paths.
Diagnostic process maps are not causal backing proof. Neither scalar preflight
nor native bounded rows prove V8/SQLite/global resource reservations.

## External execution boundary

`external-runner-a361.py` only accepts an already provisioned full Ubuntu 24.04
x86-64 VM, bound source manifest and canonical runtime/support prerequisites.
It refuses a container or missing required primitive. It does not provision a
VM, acquire credentials, install packages, loosen security, or implement the
remaining all-actor integrated acceptance suite. No external run is claimed.

The qualification pin remains Node 26.13.0 / SQLite 3.54.0. The A36.1 security
delta requires a separate production runtime decision/requalification; this
checkpoint makes no new Owner decision and authorizes no deployment.

U1 CLOSED; U2 OPEN; U3/U4 NOT_ACTIVATED; applicationAdmission CLOSED;
nativeMaterialization REFUSED; capacityStatus NOT_RESERVED;
accounting.complete false. Mandatory closure conditions remain independently
visible in the requirement-to-evidence matrix.

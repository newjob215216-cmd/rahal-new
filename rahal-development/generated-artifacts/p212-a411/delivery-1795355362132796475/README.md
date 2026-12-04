# A40.11 source and change package — INCOMPLETE IMPLEMENTATION

This is not A40.11 completion, final U2 acceptance, or evidence that independent
source work is exhausted. U1 CLOSED, U2 OPEN, U3/U4 NOT ACTIVATED, official 25%.
No provider, namespace, Guardian host or application admission was fabricated.

`source/` is the ending tracked RAHAL source/static-asset snapshot, plus every
new relevant source/check/delivery file, with original path hierarchy.
`exclusions.json` declares omitted credential/database/private/cache/generated
paths. This is a reviewable source snapshot, NOT a runnable runtime distribution.
Use the project's unchanged dependency/build manifests. `reference-inputs/`
contains exact retained SQLite/N-API headers for the changed native builds.
`source-sha256.json` hashes every exported source/reference file.

`complete-source.diff` contains the full binary-capable Git delta from the
ACTUAL ENTRY HEAD, followed by new source-file patches without staging.
`changed-files.csv` compares entry working bytes (not an imagined old archive)
to ending bytes. `entry.json` and `ending.json` bind branch/HEAD/tree/parents.
`preserved-tracked-sha256.json` proves every other tracked file stayed identical.

Production changes:
* guardianVfsA405.node.h: actual callback dispatch now reports the parent VFS
  chain; frees parent strings on every outcome; suppresses unverified outputs;
  validates method groups, access/lock/sync flags and mmap fallback inputs;
  initializes short-read tails; observes device properties without advertising
  unsupported atomicity/durability; retains malformed-open/uncertain-close holds.
* connectionHostA29.node.c: actual create/init/finalize/invalidate paths use a
  source-finite 16-context native arena and one Owner environment per image.
  Native references/External/Node/SQLite/duplicate DSO costs remain UNKNOWN.
  Invalidated live Externals do not free slots. Uncertain reference cleanup
  retains the slot/module instead of claiming release.

NOT implemented in this delivery: real Guardian authentication/host installation,
actual Owner target opening/verification, production backup/lease routing, full
ten-category callers, final Guard Catalog, full R3 review, provider/local metadata
authority and complete actor/loader/OFD/VMA/COW proof. The exact Owner opening
refusal was kept. The call-graph and category matrix name these unwired edges;
labels do not count as integration.

New checks only: see checks-1.json and raw command stdout/stderr. The C callback
checks use SYNTHETIC TEST authority. The N-API check uses the actual newly built
addon and an isolated in-memory SQLite database under approved Node; it does
not install a Guardian or open the actual Owner database. No A408/A409 batch
was rerun. No full API typecheck or mandatory final unit acceptance was run.

No new public URI exercise was run: the changed callback C checks do not prove
real target VFS selection. Historical URI evidence is identified only by path/
hash and cannot be reused as current acceptance after the VFS source changed.
Runtime maps are observations, NOT exact backing-object proof.

Preservation: no commits/push/ref changes, Main promotion, service/API restart,
deployment, migration, config/dependency/secret change, live DB/R2 access,
kernel-policy changes or UFFD retry. All tracked non-allowed paths, including
Health and Task #8, are content-identical to actual entry.

Evidence coverage limitation: early read-only inspection output remains in chat
tool history, not a fully exported raw shell transcript. No missing transcript
has been fabricated. All child commands run by check-a411.py/package-a411.py
have exact commands, raw stdout/stderr and exit codes here. The entry bootstrap
has captured output and identity JSON; its repeated rev-parse output filename
was overwritten during entry collection, so entry.json is the retained parsed
identity rather than a complete raw transcript of that bootstrap command.

Rebuild checks in a fresh evidence directory with a separately captured live
entry.json; never rerun historical unchanged checks merely to fill a report.
This archive does not claim all Owner-required delivery/closure conditions pass.

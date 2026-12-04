# A38.1 U2 source checkpoint

This source increment does **not** close U2 or activate U3/U4.

Run `python3 scripts/p212/run-a38.py round-<fresh-name>` for the affected-source
build and focused diagnostics. Each round directory must be new. Production
builds contain no diagnostic SQL mutator or link-time failure wrappers.
The full mandatory all-actor acceptance suite is still incomplete.

The runner reuses A37's command recorder through asserted explicit template
expansions; both runner sources and expanded commands/input hashes are retained.
Child commands have CPU 60 seconds, file size 16 MiB, descriptor count 256,
no core dumps and command timeout 120 seconds. These caps are diagnostic
containment, **not** proven preventive whole-engine R3/R5 admission. SQLite
fixtures are created exclusively under fresh private current-test directories.
They are retained with inode/hash records in the evidence archive.

`package-a38.py round-<fresh-name>` packages only a successful, source-stable
final round. It rehashes all protected/historical inventory and all retained
A37/A361 generated files, includes full current source, changed files, both
diffs and the complete immutable A37 ZIP. It constructs two deterministic
archives and independently validates every payload and source entry.

`preflight-a38.py` was executed once. **Do not rerun Nix evaluation** in this
role: the nominal evaluation command attempted an automatic internal Nix
store-schema migration and failed creating its store directory. That failure
is disclosed in the raw receipt and final report, not classified as proof that
all Nix operations are read-only. No package shell/build/image was installed.

`research-a38.py` performs only bounded unauthenticated public HTTP reads.
Pinned source/license rechecks and release/issue/PR/advisory samples are
reference review, not adoption, exhaustive security review or qualification.
The Node 26.13.1 security delta does not change the frozen qualification pin.

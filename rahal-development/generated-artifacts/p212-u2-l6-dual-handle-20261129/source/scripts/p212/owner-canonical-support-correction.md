# Owner decision — canonical support digest correction

The Owner directed correction of the active A33 `libatomic.so.1` digest to the
identity already specified by the final Owner-approved Frozen Specification and
the retained November 18 runtime evidence. This is a correction of A33's digest,
not approval of a new or unverified library.

- Exact path: `/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1`
- Canonical SHA-256: `39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`
- Superseded A33 literal: `ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e62139`
- Approved executable SHA-256: `0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`

Before use, verify the exact path, resolved regular file, ELF identity and hash;
calculate the library hash with two tools. Verify both executable and support
before executing Node. Use this library only with command-scoped
`LD_LIBRARY_PATH`; do not change global, Nix or project runtime configuration.
Record the actual loaded support path/identity and reverify executable/library
hashes after qualification. Verify Node v26.13.0, SQLite 3.54.0 and the exact
approved SQLite Source ID, Database/Statement exports and N-API loading under
the approved executable.

Preserve all historical reports and receipts unchanged.

This decision is limited to isolated U2 qualification. It does not approve
production runtime selection, deployment, application admission, native
materialization or U2 closure. U1 remains CLOSED, U2 OPEN, U3/U4 NOT ACTIVATED,
applicationAdmission=CLOSED, nativeMaterialization=REFUSED,
capacityStatus=NOT_RESERVED and accounting.complete=false.

Do not modify Health V9, Health V2 or Task #8. Do not commit, push, merge,
rebase, reset, deploy, migrate, restart the API or access live databases.

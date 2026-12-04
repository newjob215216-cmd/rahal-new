# Owner decision — maintained U2 runtime fingerprint reconciliation

## Authority

The Owner's **OWNER DECISION AND IMPLEMENTATION AUTHORIZATION**, supplied as
`attached_assets/Pasted-OWNER-DECISION-AND-IMPLEMENTATION-AUTHORIZATION-I-expli_1795899344441.txt`,
explicitly resolves the historical conflict for active U2 runtime enforcement.
The exact uploaded decision SHA-256 is
`a1d85a79f4dab08994b0ca1ca7f3886f7776c9dbbfae404d8105a879893e5b06`.

This decision **supersedes A40.22's conflicting rotated fingerprint declarations
for active runtime enforcement**. A40.22, quoted instructions, signed manifests,
archive checksums, forensic packaging assertions and prior receipts remain
unchanged. Their existence and original results are not rewritten.

## Canonical identities

| Item | Approved identity |
|---|---|
| Node | v26.13.0, Linux x64 |
| Executable SHA-256 | `0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b` |
| GCC 12.2 support SHA-256 | `39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621` |
| Exact support path | `/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1` |
| SQLite | 3.54.0 |
| SQLite Source ID | `2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3` |

The support path is the existing canonical path preserved by this decision, not
a new library location. Hash equality does not replace exact loaded backing
identity, ABI, mapping, loader or COW evidence. Use remains command-scoped; no
global environment, Nix or project runtime configuration change is authorized.

## Scope and unchanged gates

This authorizes only maintained-source pin reconciliation and focused pure/static
verification. It does not authorize native builds, runtime or actor launches,
SQLite lifecycle qualification, Native Qualification, CI dispatch, Git writes,
deployment or production data access.

No hash check may be weakened. A22 allocation refusal, provider and kernel
gates, Health V9/V2 and Task #8 remain protected.

R3/R4/R5/U2 remain **OPEN**; U3/U4 **NOT ACTIVATED**.
Application admission remains **CLOSED**, native materialization **REFUSED**,
capacity **NOT_RESERVED**, accounting **incomplete**.

`scripts/p212/runtime-pins.test.py` checks maintained declarations as text/data
without importing or executing an application, actor, build or SQLite module.
It does not make native CI executable or constitute qualification evidence.

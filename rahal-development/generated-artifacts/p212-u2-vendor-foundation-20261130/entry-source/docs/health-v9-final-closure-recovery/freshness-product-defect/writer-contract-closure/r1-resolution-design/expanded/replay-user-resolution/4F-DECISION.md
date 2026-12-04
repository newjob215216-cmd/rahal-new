# 4F — Decision and integrity

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## B — REPLAY + USER GRAPH STILL REQUIRES MORE DESIGN

No fully source-compatible resolution of all three boundaries is established. This does not assert that no solution can exist.

1. **Replay:** R-C/E preserve the old existing-hit claim/read sequence more closely than a SELECT shortcut, but releasing a new probe before O permits late replay/mismatch and parent failures in a different order. Retaining it restores R1/R2. Existing replay itself has a separate claim/read gap; it is not an atomic current-authorization guarantee.
2. **Uniqueness:** R4 username transition cycle remains a source-derived candidate native schedule. Email has the same database structure with trusted-profile input preconditions that cannot be dismissed by assumptions about Clerk. Available deterministic-order/prevalidation options change discovery, availability or error semantics; parent-first introduces N1.
3. **Bootstrap:** L can lose an existing parent. Additionally its *initial INSERT* can wait deletion and then recreate U/O; prohibiting only a fallback UPSERT does not establish no resurrection. Current UPSERT also permits creation after deletion, so strict no-resurrection plus unchanged concurrency semantics needs explicit adjudication.

## Exact next boundary

Specify the permitted replay outcome and error order across released claim, deletion and redaction; specify username/email rejection when target keys are occupied or transitioning without a global gate or retry; specify whether an authenticated bootstrap overlapping successful deletion may create a new account or must fail, and how that decision is established without silent recreation or schema changes.

These are contract decisions before further implementation design. No timeout, retry, namespace/epoch rewrite, global U manager, schema addition, provider change or Health lock expansion is authorized.

## Gate accounting

Replay observation points, pending behavior, deletion/redaction and same-ID cases are described, but equivalence is unresolved. R4 username/email and lifecycle gates are not closed. No retry is proposed; no safe universal no-resurrection proof exists. N1 is rejected rather than introduced. Cross-owner keys/epochs and privacy checks remain intact as requirements. Mixed builds retain R2. Complete graph acyclicity and all mandatory semantics therefore fail the A criteria. No required source file or specific enabled uncharacterized issuer was found missing, so BLOCKED is not appropriate.

## Integrity baseline

Entry HEAD: `04531187e925f7247d120a4e565e3357c75d2e81`.

Entry clean tree; **2,674 tracked files**, **2,702 inventoried tracked/documentation files**. Full per-path SHA256 baseline captured before edits. All six H4, seven 4D and eight 4E documents were hashed, including the eight 4E documents (the brief's “H4? 4E” interpreted as 4E).

The 13 H4/4D SHA256 values are recorded in the unchanged [4E decision ledger](../4E-DECISION.md#protected-h4-and-4d-package-hashes); the before-work capture independently hashed each of those 13 paths. The additional eight protected 4E values are:

| File | SHA256 at entry and exit |
|---|---|
| 4E-WRITER-ROSTER.md | `216d4fd2063ea0f3a33d36cb24b818663e5ff2e1a7253b928c73ee7313391050` |
| 4E-R2-RESOLUTION.md | `98bf242328dbc2160f65aac64d9ad81537125fcb751e2dcbfb629299a929dcb5` |
| 4E-UO-LIFECYCLE.md | `2aa78a15062a147c2537b2171561fcf5ac879db53daad8eae7053afbb296839f` |
| 4E-REPLAY-COMPATIBILITY.md | `fb03988aabc2b1d011e11600a60b66c28ee25b644db14c40ffff11d08a36a592` |
| 4E-EXPANDED-GRAPH.md | `b49f8cfd8962cf77d00d96cd37436f38823771b1f4e0aaa63dddd4754986dc75` |
| 4E-CROSS-OWNER.md | `34081dc5a8b5768894591e8d71716922dcfa598eb375cfdf05acf362cb264f23` |
| 4E-ADVERSARIAL-REVIEW.md | `b4df4dac0a2349f297e04ebfffcd7d2a7996b7ed215c398d5236c0b861e58a99` |
| 4E-DECISION.md | `80f0eaf1bdfc4a10a1d7a0d106a2f5067ed132a82fe37e3af48c4d6ded87b5d6` |

## Exit integrity

| Measurement | Result |
|---|---|
| HEAD | Unchanged from entry |
| Tracked file count | 2,674 → 2,674 |
| Inventoried tracked/documentation files | 2,702 → 2,710 |
| New files | Exactly the eight requested Markdown filenames |
| Existing inventoried files changed/deleted | 0; all 2,702 per-path SHA256 values matched |
| Prior H4/4D/4E documents changed | 0 of 21 |
| Unexpected repository additions | 0 |
| Documentary checks | Exact filenames, required banners, final decision, whitespace/newlines verified |

Only the eight named files in this directory are new deliverables. No production/test/schema/migration/prior-document change, database connection, SQL execution, app start, Health run, runtime qualification, provider access, provisioning, manual commit or Main apply is part of this work.

## Product state

H5 = NOT AUTHORIZED

Health = OPEN

Freshness defect = OPEN. H4/4D/4E conclusions unchanged. This is a documentary design conclusion, not overall Health correctness or implementation approval.

B — REPLAY + USER GRAPH STILL REQUIRES MORE DESIGN

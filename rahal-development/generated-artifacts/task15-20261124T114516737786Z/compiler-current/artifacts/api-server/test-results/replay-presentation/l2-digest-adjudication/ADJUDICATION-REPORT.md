# Health V9 — L2 digest adjudication

## 1. Decision

**B) L2 is a paired test/harness precondition issue and a narrowly scoped test-only correction is justified.**

The paired test performs a new credential issuance independently in each restored leg. A proven, different native-generated credential UUID is consumed directly by the confirmation receipt's serialized hash input. Matching those UUIDs semantically cannot make the original request bodies byte-identical. Production also independently allocates the bearer credential entropy; its original values are redacted and cannot be assumed equal.

This establishes a nonidentical-input precondition, not a demonstrated production or cryptographic defect. It does **not** validate the original digests against their missing historical preimages. Decision B is justified by the known UUID dependency alone, rather than by pretending the redacted credential is known.

**No correction implemented. No original result promoted. R2 remains closed.**

## 2. Exact differing hash fields

There is **one logical receipt-hash mismatch**, repeated at seven paired observation stages.

| Field | Control | Query |
|---|---|---|
| Table/column | `sync_operations.request_hash` | `sync_operations.request_hash` |
| Receipt owner | `rp-L2-B` | `rp-L2-B` |
| Business operation suffix | `accept-L2-away` | `accept-L2-away` |
| Credential UUID | `a461024f-3940-4416-834d-f1c824fb91ef` | `3aeb99ae-65a9-4449-ba4e-c6a54da8217d` |
| Composite receipt key | `ownership-transfer:a461024f-3940-4416-834d-f1c824fb91ef:accept-L2-away` | `ownership-transfer:3aeb99ae-65a9-4449-ba4e-c6a54da8217d:accept-L2-away` |
| Request hash | `e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373` | `a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd` |

Stages: `after-transfer`, `before-replay`, `after-replay-absent`, `after-replay-Q`, `before-rejection`, `after-rejection`, `final`. Each leg retains its own same digest across all seven stages. Full original field paths are preserved in `EVIDENCE.json`.

Other captured request hashes are **equal**, not additional mismatches:

- Maintenance schedule command: `c6296c1d8bcfc9f39c834f204d01903b9936a7c78c120c108b6f05a485e4f250`.
- Credential issuance receipt: `d471bdc76ec045ff401f2806d62125a678654bd19bb9cc66f9ed58ef6acdd3fe`.

The current saved L2 proof retains `EXACT_MISMATCH`, seven literal mismatches and seven unequal digest observations marked `DERIVATION_UNPROVEN`. It is not rewritten by this adjudication.

## 3. Exact known dependencies and serializers

Production `artifacts/api-server/src/routes/ownership.ts:410–418` extracts the raw credential and business operation ID, constructs the composite receipt key, then constructs this **ordered internal body**:

```ts
const receiptBody = {
  credentialId: req.params.credentialId,
  credential: credentialHash(credential),
};
```

`credentialHash` is SHA-256 of the **raw bearer credential string**, not its UUID (`ownership.ts:22`). Both `readReceipt` and `claimReceipt` hash `JSON.stringify(body)` using SHA-256 (`ownership.ts:39–58`). This route does **not** use the canonical key-sorted sync-command serializer.

For each leg, the exact known formula is:

```text
SHA256(UTF8(JSON.stringify({
  credentialId: that leg's actual URL credential UUID,
  credential: SHA256(that leg's raw bearer credential string)
})))
```

The formula is known; the two **original serialized byte strings are not**. No symbolic unknown in this report is substituted into a historical hash calculation.

| Dependency class | Source/value | Direct confirmation-hash input? |
|---|---|---|
| Generated identity | `randomUUID()` assigned to the credential row at `ownership.ts:263`; returned at line 266; used in confirmation URL by `replayPresentationHarness.ts:166` | **Yes**, exact `credentialId` string |
| Credential entropy | `randomBytes(32)` at `ownership.ts:23`, called by `secureCredential()` at line 260; base64url encoded and prefixed `RAHAL-XFER-` | **Yes**, indirectly through its SHA-256 digest |
| Secret-derived value | `credentialHash(rawBearer)` at lines 22 and 417 | **Yes**, lowercase hex in field named `credential` |
| Issuance operation ID | `transfer-L2-away`, supplied by harness `transfer` at lines 163–165 | No; contributes to the issuance receipt key |
| Acceptance operation ID | `accept-L2-away`, supplied at harness line 167 | No; contributes to the confirmation receipt key, not body |
| Receipt owner / recipient | Authenticated `rp-L2-B`; receipt owner and lookup scope | No direct body field; controls authorization/receipt routing |
| Motorcycle ID | `rp-L2-bike`, restored common fixture and issuance route parameter | No direct confirmation body field; **does** enter issuance hash |
| Issuance expiry | 30 minutes; both captured expiry instants equal | No confirmation body field; minutes enter issuance hash |
| Timestamps | Issuance `now`, expiry, transfer `now`, receipt row creation times | No confirmation body field |
| Ownership epochs | Shared original epoch; independent new epoch `randomUUID()` at `ownership.ts:467–469` | No confirmation body field |
| Public motorcycle identity | Common motorcycle/checkpoint, returned in allowlisted responses | No confirmation body field |
| Test authentication secret | Runner-generated HMAC key and header signature (`replayPresentationDatabase.ts:40–46`) | No confirmation body field; not the bearer credential |
| Health/version/fingerprint | Separate calculation/history state | No confirmation body field |
| Presentation query | Locale, formatting, timezone, display unit/currency | No confirmation body field |
| Actual business inputs | Same issuance operation/expiry, issuer/recipient, motorcycle and acceptance operation; successful ownership transfer | Same intent, but does not eliminate generated credential inputs |

Credential issuance hashes the separately constructed `{ motorcycleId, expiresInMinutes }` (`ownership.ts:241–242`). Ordinary maintenance sync uses canonical key-sorted JSON (`syncPrimitives.ts:5–13`), and its serialized command strings are captured by `replayPresentationHarness.ts:145`. Neither is the unavailable confirmation preimage.

## 4. Available and unavailable original preimage evidence

Available:

- Actual original issuance/confirmation HTTP paths, business operation IDs, actors, status codes, expiry values and returned credential UUIDs.
- Successful issuance **201** and confirmation **200 / COMPLETED** in both legs.
- Original persisted confirmation receipt keys, owner and unequal request hashes.
- Six literal serialized maintenance-command strings; their canonical request hashes validate independently.
- Source of the exact internal confirmation serializer. The ownership route at the original saved execution commit is **byte-identical** to today's route.

Unavailable:

- Raw original bearer credentials. Both issuance response and confirmation request are saved as `[ephemeral fixture credential omitted]`.
- The original inner credential SHA-256 values. The 15-table manifest does **not** capture `motorcycle_transfer_credentials`; its stored `credential_hash` is therefore absent.
- The original `JSON.stringify(receiptBody)` strings or original UTF-8 update bytes passed to SHA-256.
- Separate serialized internal issuance-body bytes; issuance inputs are known from captured request/path, but those bytes are not claimed as literal captures.
- A saved transfer-bearing database dump containing the missing credential material.

The scoped search inspected **225 pre-existing saved files**, including archive contents, totaling **243 inspected artifacts/archive members**. It found:

- **0** serialized confirmation-body candidates containing either original credential UUID followed by the inner credential hash.
- **0** bearer-credential pattern matches in those artifacts.
- No saved original confirmation preimage evidence.

No current database was queried. No historical body was rebuilt from rows, redaction markers or guessed secrets.

**Model caveat:** `replayPresentationCorrespondence.ts:124–126` tests whether issuance/confirmation credential strings match. In saved evidence both strings are the **same redaction marker**, so those booleans cannot prove actual secret equality or cryptographic consistency. The marker even fails the production credential pattern. The causal UUID/issuance/acceptance relation remains supported by the real paths, outcomes and operation memberships; do not treat placeholder equality as extra secret proof. The model was left unchanged.

## 5. Dependency tree

```text
L2 fixture restored independently before each leg
  |
  +-- same issuer / motorcycle / issuance operation / expiry intent
  |
  +-- real POST /motorcycles/rp-L2-bike/transfer-credentials
       |
       +-- secureCredential() -> native randomBytes(32)
       |    -> base64url -> "RAHAL-XFER-" prefix -> raw bearer [NOT SAVED]
       |         +-- SHA256(raw bearer) -> stored credential_hash [NOT CAPTURED]
       |         +-- response to harness -> real confirmation request [REDACTED]
       |
       +-- native randomUUID() -> credential row id [SAVED; DIFFERENT]
            -> issuance response.credentialId
            -> harness confirmation URL
                 |
                 +-- req.params.credentialId -----------------+
                 +-- SHA256(req.body.credential) -------------+
                                                              |
                       receiptBody {credentialId, credential}
                       -> JSON.stringify in insertion order [BYTES NOT SAVED]
                       -> SHA256 -> sync_operations.request_hash [SAVED; UNEQUAL]

Separate branches:
  acceptance operation + UUID -> composite receipt key / lookup
  recipient identity          -> receipt owner / authorization
  now + new epoch UUID        -> ownership transition, NOT receipt hash body
  fixture HMAC key            -> authentication header, NOT receipt hash body
```

## 6. Generated allocation contributes

**Proved:** the two saved credential UUIDs differ, both originate from the legitimate issuance allocation, both flow to their corresponding confirmation URLs, and the historical/current serializer consumes that parameter without remapping it.

**Known from execution path:** the bearer is separately generated on each issuance. Its actual historical values and inner hashes are not saved, so their literal difference is **not** claimed as proved.

The known UUID difference alone guarantees that the two source-defined serialized bodies are not literally equal, regardless of whether the missing bearer values happened to coincide.

Pure source-extracted checks with **fresh synthetic native allocations** demonstrate:

- Change only UUID: serialized body and request hash differ.
- Change only bearer entropy: inner and outer hashes differ.
- Share both actual native UUID and entropy: serialized body and native SHA-256 digest are identical.
- Share only one: unequal digest remains.

These checks do not validate the old digests or constitute live allocation-hook proof.

## 7. Production behavior and proof distinctions

No product/cryptographic contract issue is demonstrated. Production hashes the actual credential identity and a bearer-derived digest, checks those original hashes on retry, authenticates the credential and performs a real ownership transfer. Rejecting a reused operation with a changed internal body is intentional (`ownership.ts:47–48, 57–58`).

The two legs created different credential inputs for otherwise corresponding business operations. A semantic identifier relation is not permission to alter or normalize their cryptographic digests.

Keep these four claims separate:

| Claim | Original L2 status |
|---|---|
| `literalDigestEqual` | **false** |
| Each leg hashes its own original preimage | **UNPROVEN / null**; original bytes unavailable |
| Complete original dependency-difference proof | **false**; UUID difference proved, secret-derived values unavailable |
| Semantic credential/receipt correspondence | Established by actual issuance/confirmation/operation linkage; redaction-equality booleans are not secret proof |

Decision B does not upgrade any of the first three statuses. The saved proof and its `DERIVATION_UNPROVEN` entries remain unchanged.

## 8. Exact proposed test-only correction boundary — NOT IMPLEMENTED

Preserve the current two-leg scenario, including real issuance in each leg. If separately authorized later:

1. Enable a new L2-only controller in the disposable replay fixture, not the closed R2 controller.
2. Establish server-side request context only for **POST `/api/motorcycles/rp-L2-bike/transfer-credentials`**, issuer `rp-L2-A`, the private loopback fixture and known issuance role. Validate the parsed body operation `transfer-L2-away` and expiry 30 at allocation time.
3. Control **only** the two real issuance allocation sites:
   - Native `randomBytes(32)` called by `secureCredential` at the full `ownership.ts` path, line 23, for the issuance at line 260.
   - Native `randomUUID()` assigned specifically to the credential row `id` at the full `ownership.ts` path, line 263.
4. In control, obtain genuine native UUID and 32-byte entropy. Retain them only in that private controller. After restoring the same DB/clock checkpoint, reset attempt/role state and supply the same legitimate allocations at those exact query-leg call sites **before insertion**.
5. Delegate every other UUID/crypto call unchanged. Do not control ownership epoch allocation (line 468), audit allocation (`syncPrimitives.ts:64`), Health/category IDs, fixture DB-name/auth entropy or any unrelated scenario. Match actual source sites, never nth-call ordinals.
6. Clone private entropy buffers on return and clear them on cleanup; do not persist raw bearer credentials or fabricate issuance/confirmation evidence.
7. Optionally capture the **actual** internal serialized update input via a narrowly guarded, pass-through observation at confirmation `readReceipt`/`claimReceipt` hash sites (lines 52/40). Preserve native hashing and record the real UTF-8 bytes, not a reconstruction. This allows future own-preimage validation.
8. Keep the original strict digest comparison, production serializers, receipt ownership/operation scope, real crypto validation, expiry, consumed-credential rules and ownership transitions unchanged. Never rewrite stored hashes, IDs, captured responses or historical results.
9. Restore all intercepted bindings in `finally` and before teardown/another case. A future live positive test and separate real allocation-boundary faults for UUID and entropy must prove isolation and strict mismatch sensitivity before any corrected L2 result is accepted.

Potential later test-source locations: `replayPresentationHarness.ts`, the L2 opt-in in `replayPresentation.integration.test.ts`, and a new narrowly scoped L2 allocation helper/focused runner. None was modified here.

Why this preserves hashing: identical allocations produce the same raw credential, its same inner SHA-256 digest, the same UUID and therefore the same unchanged `JSON.stringify` bytes. Production then computes the same digest normally. This is input coordination in restored test worlds, **not** transformation of unequal stored hashes.

Avoid moving issuance into a shared pre-leg checkpoint as a shortcut: it changes the original per-leg flow, and `splitEvidence` currently shares only motorcycle-creation events (`replayPresentationCorrespondence.ts:10–18`). The proposed dual allocation control preserves the scenario and existing model structure instead.

**Feasibility boundary identified and pure hashing contract demonstrated; live hook/reset feasibility is not yet executed or proved. Implementation remains separately gated.**

## 9. Files changed and before/after SHA-256

**Existing source files changed: none. Existing evidence files changed: none.**

All new files are confined to `artifacts/api-server/test-results/replay-presentation/l2-digest-adjudication/`:

- `investigate.cjs`: read-only saved-evidence/source investigation and pure synthetic checks.
- `before-hashes.json`: original protected-file baseline.
- `EVIDENCE.json`: 10 completed groups, dependencies, search inventory and complete before/after hashes.
- `static-check.log`, `static-check.exit`: completed command output and exit status.
- `ADJUDICATION-REPORT.md`, `REPORT.html`: this report and standalone presentation.
- `DELIVERY-HASHES.json`: hashes of the new delivery files; it excludes itself.

New investigation script: before **ABSENT**, after:

```text
624271d6046e2037030f54bd27f0d695865095124c2ada73eaf24549460a9dcf
```

Selected protected sources, **before = after**:

| File | SHA-256 |
|---|---|
| `src/routes/ownership.ts` | `1675f09c0ac61a26e7f7d56805c1e85abf0529b6f805fe3480a231e01564012c` |
| `src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `src/routes/healthIntelligence.ts` | `226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de` |
| `src/test/replayPresentationHarness.ts` | `3f2b5d7ede64f30fbb55ac52e1b02a96ab1979672c69271ff2238f6a81e41b20` |
| `src/test/replayPresentation.integration.test.ts` | `0443b55d5bea28da95455822ff386a63da938ffea87adae66a7bcc206058dc2a` |
| `src/test/replayPresentationCorrespondence.ts` | `7a1cc1821189531fb72d701bdb2140179a30af4d1952e676bc042018fe35b3dc` |
| `src/test/replayPresentationCorrespondenceComparison.ts` | `8179540d4d0e908ac154e0a9a04a608045bb13a6139f8f43a8f2e9747192f356` |
| `src/test/replayPresentationProof.ts` | `d029dae5dfbb9379830a5a613e2eff55a31d29eaa8946add793d00089a3a3e3f` |
| `src/test/replayPresentationComparison.ts` | `58e100c5ced79b87988b3a012f67e2e84f69e74f804c2b6ca8335178e26448ae` |

Paths in this table are relative to `artifacts/api-server/`. All **730 protected source/asset files**, including API, DB/schema/migrations, API spec, mobile, Control Center and existing tests, are unchanged. Full before/after pairs are in `EVIDENCE.json`.

## 10. Focused validation

Actual command, from repository root:

```sh
node artifacts/api-server/test-results/replay-presentation/l2-digest-adjudication/investigate.cjs
```

**Completed: 10/10 static assertion groups PASS; process exit 0.**

Groups cover the exact mismatch, captured issuance/confirmation linkage, historical source fidelity, unavailable preimage search/redaction caveat, exact source body fields, UUID-only sensitivity, entropy-only sensitivity, dual-input determinism/partial-control insufficiency, ordinary schedule/issuance receipt distinction and full file/native-crypto integrity.

These are static saved-evidence and source-extracted pure-function checks. No live L2 rerun, DB query, crypto interception, global seed, correction implementation, full scenario suite, Main Version operation or GitHub operation occurred.

## 11. Saved original L2 and R2 integrity

**225 pre-existing saved evidence files: unchanged.** This includes original L2, its existing proof, the aggregate and all closed R2 evidence.

Before = after:

```text
L2.json
dfe6913e7796229f4413ac7faad58f092e598f45d0a293cfc702416fc9ae096e

correspondence-focused/L2.proof.json
0e688b9120acb32726e639feee9d7f7c34ff8a6587eb58ebf8b5c8120ae998f8

summary.json
92935fb2cb6911e7d8c64e2029f97eda6ecf92beb3966a3169d59f73ca4f8a7a
```

Paths are relative to `artifacts/api-server/test-results/replay-presentation/`. Source and saved-artifact checks passed without modifying the original proof's seven unequal hash observations, missing-preimage flags or results. The previous corrected R2 source and its 11/11 focused evidence are also unchanged.

## 12. Final gate and stop boundary

**Decision: B. Proposed L2 correction: NOT IMPLEMENTED.**

**Replay × Presentation remains NOT PASS: original 15 executed / 11 PASS / 4 FAIL.**

Original L2 remains FAIL; original R2 remains FAIL in the saved aggregate. No digest equality, historical preimage validation or aggregate promotion is inferred from this adjudication.

Stop after L2 adjudication. Any future fixture correction requires separate authorization.
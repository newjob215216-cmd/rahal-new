# Phase 4D — adversarial design review

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

This is the requested documentary review, not an independent runtime/code-review campaign. Source citations and full actor prefixes are in the other six files.

## Attempts to falsify the proposal

| Challenge | Result and evidence |
|---|---|
| Can maintenance's exact constructed key really be reserved raw? | Yes: raw ≤256 strings in sync/ride lack prefix filtering (`sync.ts:143,536`; `ride.ts:119`). Choose short IDs; pending unique wait precedes mismatch resolution |
| Does raw ride acquire O today? | **No.** It claims I then P/session (`ride.ts:140–164`). Original ride analogue is P↔I, not O↔I |
| Does adding O to those three paths cut original same-owner R1? | Yes, conditionally on required semantic preservation: no participant reserves that raw I before its same owner boundary |
| Are every other garage issuer and compatibility path already owner-first? | **No.** Motorcycle create claims I at `garage.ts:303` before O 313; legacy ride create claims at 878 before O 888 |
| Does compatibility preflight's O save it? | No: `ownedMotorcycle` transaction ends before actual create tx (`garage.ts:45–65,860,874`). Locks cannot span that release |
| Can those prefixed keys collide after the move? | Yes: raw proposed owner-first issuer can choose full `ride-create:a` or `motorcycle-create:a`. R2a/R2b are exact residual cycles |
| Are different constructed prefixes a proof of global namespace separation? | No. They differ from maintenance prefix, but raw families span them |
| Does matching replay already take O? | Sync/clear/ride return before O today; ride never takes O. Literal O-before-I can initialize a missing row or fail before a prior replay/mismatch. Healthy-storage suffix compatibility is not complete replay-footprint compatibility |
| Should clear validate a caller clearEpoch before replay? | No: current clear has **no such validation**, mutate applies equality only to fresh command after replay (`sync.ts:195,533–575`) |
| Are clear's selected bikes simply all non-subscription bikes? | Not exactly: SQL `<>` excludes NULL too. Preserve exact selection, separate entity filtering, response count and one increment |
| Does epoch in receipt key protect transfer privacy? | No epoch is in I schema. Target/epoch checks and private cleanup are separate; raw replay historically skips target recheck |
| Does transfer reserve I before sorted O? | No: first receipt operation is a plain read; claim is at `ownership.ts:464`, after both sorted O/Q/P/E |
| Does every initializer share O-first? | No: account bootstrap U upsert → O INSERT (`account.ts:96–117`) versus deletion O DELETE → U DELETE (`580–591`, ordered plan). R3 is reachable for empty account |
| Is account deletion cycle blocked by ownership retention? | Not for empty account: no retained E satisfies its guard. Do not construct R3 with an impossible retained-motorcycle delete |
| Does public sale/passport lookup lock listing/share before O? | No: discovery SELECT has no FOR UPDATE (`saleListing.ts:360`; `passport.ts:486`). Refuted inverse edge |
| Does storage cleanup hold claim rows before O? | No: plain discovery reads, sorted O later (`storage.ts:132–142`). Refuted inverse edge |
| Does saved-ride/discard cleanup imply a P FK wait? | Do not infer it from column names. Attempt audit has no P FK in schema/migration; new uncommitted receipt not visible to purge response SELECT |
| Is outbox claim retained across owner/provider callback? | No: completed statement versus later callback (`privateObjectCleanup.ts:86–106`). Refuted artificial transaction edge |
| Can live imports, privileged catalog or uncommon utilities be dismissed? | No: live import updates evidence; mounted knowledge/admin and executable vPIC mutate canonical predicates. Actual simulator is development-gated HTTP delegation, not independent root insertion |
| Does removing these cycles fix stale Health persistence? | No. C0/C* guards, current access/E, atomic X/C and terminal policy remain separate unimplemented prerequisites |

## Findings ranked by consequence

1. **HIGH — three-route sufficiency disproved.** Two mounted garage claims retain I→O and oppose new O→raw I. Required next design scope includes both exact transaction callbacks, not a namespace rewrite.
2. **HIGH — non-I initialization/deletion inversion remains.** Bootstrap and empty-account deletion form R3. Existing-versus-new U/O/FK and deletion order require a localized design; cannot assume swapping two calls is legal.
3. **MEDIUM — literal move changes replay/denial availability footprint.** Owner initialization and lock/FK errors may now occur before saved result/mismatch. Preserve the healthy-storage validation suffix and explicitly adjudicate pre-existing receipt/no-owner behavior.
4. **MEDIUM — cross-owner/cleanup qualification remains.** Sorted owners protect scoped transfer order, but retained/re-written old-owner receipts, separate listing/AI/billing uniqueness and batch cleanup require exact future timelines. No source-only runtime PASS.

Severity describes design/availability risk, not a demonstrated stale Health score, data leak or executed deadlock.

## Decision criteria reconciliation

| Brief criterion | Source disposition |
|---|---|
| Complete checked in-contract and receipt roster | Enumerated mounted route/worker/utility families, including new garage exceptions and account bootstrap; no specific extra unknown enabled source issuer found |
| No uncharacterized enabled issuer | Holds for inspected source entry points only. No deployed attestation; any added enabled issuer mandates C/BLOCKED review |
| Required semantics preserved | Fresh suffix can be kept; unconditional replay O footprint/error precedence not proved identical |
| Changed graph no reachable writer cycle | **Fails**: R2a/R2b and R3 |
| Cross-owner/cleanup no new cycle | Sorted transfer owner order compatible with three moves; not universal proof for complete changed graph |
| Clear/ride/maintenance compatibility | Exact current semantics specified; no authorization to change authority. Replay/omitted-issuer gates remain |
| No new unsupported architecture | No gateway/global manager/configuration/provider dependency proposed |

**B**, not A: a narrow additional design scope is identifiable. **Not BLOCKED on missing source**: the sources needed for the counterexamples exist and are characterized. If serving issuer equivalence later cannot be established or required source is missing, that is BLOCKED, not B-by-silent-exclusion.

## Safest next design boundary

Review only:

* Owner-before-claim behavior for **garage motorcycle create and legacy ride-create** together with the three raw issuers, including their replay/preflight/dual idempotency semantics.
* Existing/absent U/O account bootstrap and ordered account deletion, with immediate parent/unique prerequisites; no blind O-before-U swap.
* Replay fast-path/initialization and error precedence for each affected issuer, preserving hashes, namespaces and existing authority rules.

Then reconstruct that **expanded** changed graph, including cross-owner/cleanup branches, before any implementation authorization. Native qualification comes later under explicit authorization. Do not add timers, retries, epoch keys, migrations or Health acquisitions of I/CR/W/J to make the documentary graph look closed.

# Root Settlement design approval addendum

Status: **OWNER APPROVED DESIGN BASELINE. LOCAL IMPLEMENTATION AUTHORIZED.
PRODUCTION ACTIVATION NOT AUTHORIZED.**

Authority: `Pasted-OWNER-MASTER-ENGINEERING-DIRECTIVE-PROJECT-RAHAL-PROGRA_1796063787791.txt`,
§4, explicitly approves the existing
`docs/engineering/OWNER_DECISION_REQUIRED_ROOT_SETTLEMENT.md` recommendation.
That recommendation is preserved as the original proposal, not rewritten as an
historical approval. This addendum supplements
`RAHAL_P2_12_OWNER_AUTHORITY_SUCCESSOR_v1.0.md`; original PDFs remain unchanged.

Approved: `RAHAL_R39_ROOT_SETTLEMENT_EVIDENCE`, version `"1"`; ASCII-subset RFC
8785 canonical UTF-8 JSON; closed schema; uint64 decimal strings; 65,536-byte
logical envelope; INTENT → LOCAL_RETIRED → PROVIDER_RELEASED → SETTLED;
independent append-only carrier, authenticated Head, CAS, operation lookup,
original bytes, monotonic sequence, fence, replay and lost-acknowledgment rules.

The existing R39 authority remains the sole resource authority. Carrier capacity,
metadata, transport, replicas, references and retention need its actual lifetime
accounting. The logical envelope bound is not a physical allocation grant.

No production destructor, positive native supplier, cloud provision, spend,
provider release, credentials, new Registry/ledger/Arbiter, or A402/A403 v2/A418
format change is authorized. Actual authenticated independent carrier, native
all-holder witness, resource supplier and provider contract remain external
inputs. File-backed development adapters are not production authority.

Vendor independence is approved by the same directive §§12–13: narrow
capability-explicit ports in the modular monolith; no production migration,
provider replacement, schema or account-identity change.

U1 remains CLOSED; U2 OPEN; U3/U4 inactive. Admission CLOSED, native
materialization REFUSED, capacity NOT_RESERVED, physical accounting incomplete.

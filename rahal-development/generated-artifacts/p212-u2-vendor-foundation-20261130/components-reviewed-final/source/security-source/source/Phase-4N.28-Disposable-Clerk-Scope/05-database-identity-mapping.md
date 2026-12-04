# Disposable database identity compatibility

No database connection, creation or seed was performed.

| Concept | Minimum real mapping / source |
|---|---|
| Account identity | Genuine disposable Clerk userId must equal rahal_users.id. Schema rahal.ts:46–63 uses a text PK, required unique email, and identifies id as immutable Clerk owner identity |
| Required account data | A unique synthetic email and normal defaults; no real-person profile or custom Clerk metadata is required by this table. Contact/verification needs of the external issuer are separately unverified |
| Owner identity | authenticatedUserId must return the actual Clerk subject; route ownerId must use it unchanged. No qualification-prefix translation or body-provided authority |
| Motorcycle ownership | motorcycles.owner_id references rahal_users.id; actual scoped reads compare motorcycle ID, ownerId and non-deleted status (schema:158–160; garageAccess.ts:122–129) |
| Current ownership/epoch | motorcycle_ownerships has its own ID, owner/motorcycle, CURRENT/HISTORICAL status and timestamps, with one-current uniqueness (schema:204–219). Capture the actual current ownership row ID as epoch where required; it is not a Clerk session ID or invented generation |
| Creation | motorcycleIdentity.ts:50–61 inserts the current ownership row on actual motorcycle creation. Configuration/public motorcycle identity constraints remain in force |
| Garage access | Existing classifications, capacity and entitlements govern access. garageAccess.ts:60 onward calculates included/purchased/subscription capacity; do not fabricate a paid subscription or bypass locks to ease testing |
| Owner-lock/clear state | sync_owner_state keyed by genuine ownerId, clearEpoch distinct from ownership epoch; lockGarageOwner:178–182 performs existing insert-if-absent plus row lock |
| Route authorization | Existing handlers retain access checks and denial precedence; session authentication does not itself establish motorcycle ownership |
| Operation/receipt identity | Original raw/prefixed operation keys and owner-scoped receipts remain unchanged; no new auth-run suffix or re-keying of old receipts |

Account setup must be a genuine new INSERT in a separately authorized disposable database, never an upsert restoring old authority. Synthetic configuration/domain prerequisites must follow the existing schema/routes, not legacy-to-verified promotion.

Current .qualification/phase4n24/bind-production.ts:38–41,58–65 assumes qualification-prefixed owners and HMAC headers. Real Clerk subjects cannot be renamed to satisfy that fixture. A later approved fixture correction must accommodate genuine disposable issuer IDs while retaining target isolation and authority checks.

No new schema, ownership epoch, coordination lock, subscription semantics or production provisioning behavior is proposed. Clerk environment setup alone does not authorize creating these DB records.

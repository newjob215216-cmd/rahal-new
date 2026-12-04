# RAHAL P2.12 — Preceding Proposed V2 Specification Source Bundle

## Purpose and status

This bundle preserves the prior proposed V2 specification material in chronological order for source continuity. It is a reference bundle, not a newly reconciled canonical DDL and not implementation evidence. It does not authorize BUILD, SQL execution, tests, qualification, merge, or deployment.

## Document precedence

1. Part 1 is the original complete seven-table SQLite V2 schema, its index inventory, and the initial Permit UPDATE guard.
2. Part 2 is a continuation. It adds the Permit INSERT guard and additional transition, bridge, authority, resource, runtime, and test specifications. It explicitly says the prior tables, indexes, and UPDATE guard remain unchanged.
3. Part 3 replaces the Permit table definition and the earlier Permit UPDATE guard with a consolidated proposal. It also contains later Permit phase, recovery, and receipt details.
4. The latest subsequent correction supplied in the conversation supersedes conflicting details in these parts. In particular, it restores `records_scope_identity (id, stream_id, session_id)`, the matching retained-record FK order, the frozen block-reason values, NULL-or-1 ACK semantics, and Construction Failure → QUARANTINED behavior. It also adds the strict PREPARED/PUBLISHED checks. Replit must use that latest correction as the controlling delta, not silently prefer an older conflicting definition in Part 3.

## Important completeness boundary

The bundle contains the seven base table definitions and the earlier Permit INSERT/UPDATE guard material. The included sources do not provide a complete, separate literal set of Record lifecycle/publication/immutability triggers. They also do not provide the final Option B Invocation Ledger and Invocation Evidence Journal DDL, ownership constraints, or Finalization V2 specification. Those must be designed explicitly as part of the Option B specification. Do not claim those definitions were already present, and do not invent them as historical baseline.

## Source integrity

### PART 1 — Initial complete SQLite V2 DDL and index inventory (20261102-183911)

```text
The second upload is identical to the first. I’m treating them as one request and will provide the literal DDL and implementation contract in chat only. I won’t execute SQL, open a database, or create files.


2 actions
EXECUTABLE SPECIFICATION COMPLETE — READY FOR OWNER REVIEW
PLAN ONLY. The SQL below is specification text, not executed SQL. No files were created or edited; no database was opened; no tests, builds, installations or Git mutations were performed.

The two latest attachments are identical. This is one specification responding to both.

A. Complete literal SQLite V2 DDL
A1. Creation contract and order
This definition applies only to an exclusively created, empty qualification repository. It must never be applied to an existing V1 or incompatible file.

Creation order:

Verify the pinned runtime and explicit resource policy.
Exclusively create the private repository file.
Establish and verify the frozen new-database configuration, including page size and WAL mode, before beginning the schema transaction.
Execute the following schema transaction through the trigger definition.
Execute the parameter-bound metadata insertion shown afterward.
Commit.
Verify the complete schema inventory and integrity before exposing the repository.
No IF NOT EXISTS, automatic migration, REPLACE, VACUUM, ANALYZE or schema repair is permitted.

Schema versions, boolean values and safe-integer bounds below are structural definitions—not resource-policy defaults.

A2. Tables, constraints, indexes and trigger
PRAGMA foreign_keys = ON;
BEGIN IMMEDIATE;
PRAGMA application_id = 0x52414532;
PRAGMA user_version = 2;
CREATE TABLE meta (
    id INTEGER PRIMARY KEY,
    version INTEGER NOT NULL,
    schema_identity TEXT NOT NULL,
    incarnation TEXT NOT NULL COLLATE BINARY,
    next_namespace INTEGER NOT NULL,
    next_publication INTEGER NOT NULL,
    policy TEXT NOT NULL,
    CONSTRAINT m_id CHECK (id = 1),
    CONSTRAINT m_version CHECK (version = 2),
    CONSTRAINT m_identity CHECK (
        schema_identity = 'RAHAL_RAW_EVIDENCE_SQLITE_V2'
    ),
    CONSTRAINT m_incarnation CHECK (length(incarnation) > 0),
    CONSTRAINT m_counters CHECK (
        next_namespace BETWEEN 1 AND 9007199254740991
        AND next_publication BETWEEN 1 AND 9007199254740991
    ),
    CONSTRAINT m_policy CHECK (length(policy) > 0)
) STRICT;
CREATE TABLE scopes (
    key TEXT PRIMARY KEY COLLATE BINARY,
    account_key TEXT NOT NULL COLLATE BINARY,
    ride_key TEXT NOT NULL COLLATE BINARY,
    epoch INTEGER NOT NULL,
    revoked INTEGER NOT NULL,
    CONSTRAINT sc_keys CHECK (
        length(key) > 0
        AND length(account_key) > 0
        AND length(ride_key) > 0
    ),
    CONSTRAINT sc_epoch CHECK (
        epoch BETWEEN 1 AND 9007199254740991
    ),
    CONSTRAINT sc_revoked CHECK (revoked IN (0, 1))
) STRICT;
CREATE TABLE sessions (
    id TEXT PRIMARY KEY COLLATE BINARY,
    scope_key TEXT NOT NULL COLLATE BINARY,
    state TEXT NOT NULL,
    recovery_epoch INTEGER NOT NULL,
    manifest TEXT,
    CONSTRAINT se_id CHECK (length(id) > 0),
    CONSTRAINT se_state CHECK (
        state IN (
            'OPEN',
            'CLOSING',
            'RECOVERING',
            'QUARANTINED',
            'FINALIZED_COMPLETE',
            'FINALIZED_WITH_DECLARED_LOSS',
            'FINALIZED_INTERRUPTED_LOSS_UNKNOWN'
        )
    ),
    CONSTRAINT se_epoch CHECK (
        recovery_epoch BETWEEN 1 AND 9007199254740991
    ),
    CONSTRAINT se_manifest CHECK (
        (
            state IN (
                'FINALIZED_COMPLETE',
                'FINALIZED_WITH_DECLARED_LOSS',
                'FINALIZED_INTERRUPTED_LOSS_UNKNOWN'
            )
            AND manifest IS NOT NULL
            AND length(manifest) > 0
        )
        OR
        (
            state IN (
                'OPEN',
                'CLOSING',
                'RECOVERING',
                'QUARANTINED'
            )
            AND manifest IS NULL
        )
    ),
    CONSTRAINT fk_sessions_scope
        FOREIGN KEY (scope_key)
        REFERENCES scopes (key)
        ON UPDATE NO ACTION
        ON DELETE NO ACTION
) STRICT;
CREATE TABLE streams (
    id TEXT PRIMARY KEY COLLATE BINARY,
    session_id TEXT NOT NULL COLLATE BINARY,
    epoch INTEGER NOT NULL,
    verifier TEXT NOT NULL,
    claimed INTEGER NOT NULL,
    clean_close TEXT,
    admission_state TEXT NOT NULL,
    disposition TEXT NOT NULL,
    next_invocation INTEGER NOT NULL,
    close_high_water INTEGER,
    gate_close_kind TEXT,
    resolution_epoch INTEGER,
    CONSTRAINT st_id CHECK (length(id) > 0),
    CONSTRAINT st_epoch CHECK (
        epoch BETWEEN 1 AND 9007199254740991
    ),
    CONSTRAINT st_verifier CHECK (length(verifier) > 0),
    CONSTRAINT st_claimed CHECK (claimed IN (0, 1)),
    CONSTRAINT st_admission CHECK (
        admission_state IN ('OPEN', 'CLOSED')
    ),
    CONSTRAINT st_disposition CHECK (
        disposition IN (
            'LIVE',
            'DRAINING',
            'CLEAN',
            'INTERRUPTED_KNOWN',
            'INTERRUPTED_UNKNOWN',
            'UNRESOLVED',
            'QUARANTINED'
        )
    ),
    CONSTRAINT st_invocation CHECK (
        next_invocation BETWEEN 1 AND 9007199254740991
    ),
    CONSTRAINT st_gate CHECK (
        (
            admission_state = 'OPEN'
            AND disposition = 'LIVE'
            AND close_high_water IS NULL
            AND gate_close_kind IS NULL
            AND resolution_epoch IS NULL
        )
        OR
        (
            admission_state = 'CLOSED'
            AND disposition <> 'LIVE'
            AND close_high_water IS NOT NULL
            AND close_high_water BETWEEN 0 AND 9007199254740990
            AND next_invocation = close_high_water + 1
            AND gate_close_kind IS NOT NULL
            AND gate_close_kind IN (
                'STREAM_CLOSE',
                'SESSION_CLOSE',
                'RECOVERY_FENCE'
            )
        )
    ),
    CONSTRAINT st_resolution_epoch CHECK (
        resolution_epoch IS NULL
        OR resolution_epoch BETWEEN 1 AND 9007199254740991
    ),
    CONSTRAINT st_close_proof CHECK (
        disposition NOT IN ('CLEAN', 'INTERRUPTED_KNOWN')
        OR (
            clean_close IS NOT NULL
            AND length(clean_close) > 0
        )
    ),
    CONSTRAINT fk_streams_session
        FOREIGN KEY (session_id)
        REFERENCES sessions (id)
        ON UPDATE NO ACTION
        ON DELETE NO ACTION
) STRICT;
CREATE TABLE rides (
    key TEXT PRIMARY KEY COLLATE BINARY,
    next_ordinal INTEGER NOT NULL,
    CONSTRAINT ri_key CHECK (length(key) > 0),
    CONSTRAINT ri_counter CHECK (
        next_ordinal BETWEEN 1 AND 9007199254740991
    )
) STRICT;
CREATE TABLE records (
    id TEXT PRIMARY KEY COLLATE BINARY,
    session_id TEXT NOT NULL COLLATE BINARY,
    stream_id TEXT NOT NULL COLLATE BINARY,
    ride_key TEXT NOT NULL COLLATE BINARY,
    sequence INTEGER NOT NULL,
    kind TEXT NOT NULL,
    transport TEXT NOT NULL,
    bytes BLOB,
    digest TEXT NOT NULL,
    length INTEGER NOT NULL,
    preparing_epoch INTEGER NOT NULL,
    published INTEGER NOT NULL,
    commit_id TEXT COLLATE BINARY,
    ordinal INTEGER,
    recovered INTEGER NOT NULL,
    purged INTEGER NOT NULL,
    CONSTRAINT r_keys CHECK (
        length(id) > 0
        AND length(ride_key) > 0
        AND length(digest) > 0
    ),
    CONSTRAINT r_sequence CHECK (
        sequence BETWEEN 1 AND 9007199254740991
    ),
    CONSTRAINT r_kind CHECK (
        kind IN ('GPS_POSITION_CALLBACK', 'CAPTURE_EVENT')
    ),
    CONSTRAINT r_transport CHECK (
        transport = 'RAHAL_RAW_ENVELOPE_JSON_V1'
    ),
    CONSTRAINT r_length CHECK (
        length BETWEEN 1 AND 9007199254740991
    ),
    CONSTRAINT r_epoch CHECK (
        preparing_epoch BETWEEN 1 AND 9007199254740991
    ),
    CONSTRAINT r_flags CHECK (
        published IN (0, 1)
        AND recovered IN (0, 1)
        AND purged IN (0, 1)
    ),
    CONSTRAINT r_publication CHECK (
        (
            published = 0
            AND commit_id IS NULL
            AND ordinal IS NULL
        )
        OR
        (
            published = 1
            AND commit_id IS NOT NULL
            AND length(commit_id) > 0
            AND ordinal IS NOT NULL
            AND ordinal BETWEEN 1 AND 9007199254740991
        )
    ),
    CONSTRAINT r_payload CHECK (
        (
            purged = 0
            AND bytes IS NOT NULL
            AND length(bytes) = length
        )
        OR
        (
            purged = 1
            AND published = 1
            AND bytes IS NULL
        )
    ),
    CONSTRAINT fk_records_session
        FOREIGN KEY (session_id)
        REFERENCES sessions (id)
        ON UPDATE NO ACTION
        ON DELETE NO ACTION,
    CONSTRAINT fk_records_stream
        FOREIGN KEY (stream_id, session_id)
        REFERENCES streams (id, session_id)
        ON UPDATE NO ACTION
        ON DELETE NO ACTION
) STRICT;
CREATE TABLE permits (
    id TEXT PRIMARY KEY COLLATE BINARY,
    session_id TEXT NOT NULL COLLATE BINARY,
    stream_id TEXT NOT NULL COLLATE BINARY,
    writer_epoch INTEGER NOT NULL,
    invocation_no INTEGER NOT NULL,
    origin TEXT NOT NULL,
    state TEXT NOT NULL,
    last_confirmed_phase TEXT NOT NULL,
    admitted INTEGER,
    record_id TEXT COLLATE BINARY,
    sequence INTEGER,
    kind TEXT,
    candidate_length INTEGER,
    candidate_digest TEXT,
    retained_record_id TEXT COLLATE BINARY,
    failure_kind TEXT,
    block_reason TEXT,
    ack_observed INTEGER,
    resolution_epoch INTEGER,
    reserve_record INTEGER NOT NULL,
    reserve_ride INTEGER NOT NULL,
    reserved_payload_bytes INTEGER NOT NULL,
    CONSTRAINT p_id CHECK (length(id) > 0),
    CONSTRAINT p_counters CHECK (
        writer_epoch BETWEEN 1 AND 9007199254740991
        AND invocation_no BETWEEN 1 AND 9007199254740991
    ),
    CONSTRAINT p_origin CHECK (
        origin IN (
            'COORDINATOR',
            'DIRECT_APPEND',
            'RECOVERY_SURVIVOR'
        )
    ),
    CONSTRAINT p_state CHECK (
        state IN (
            'RESERVED',
            'BOUND',
            'PREPARED',
            'PUBLISHED',
            'REFUSED',
            'KNOWN_FAILURE',
            'INTERRUPTED_UNKNOWN',
            'UNRESOLVED',
            'QUARANTINED'
        )
    ),
    CONSTRAINT p_phase CHECK (
        last_confirmed_phase IN (
            'RESERVED',
            'BOUND',
            'PREPARED',
            'PUBLISHED'
        )
    ),
    CONSTRAINT p_admitted CHECK (
        admitted IS NULL OR admitted IN (0, 1)
    ),
    CONSTRAINT p_origin_admission CHECK (
        origin = 'COORDINATOR'
        OR admitted IS NULL
    ),
    CONSTRAINT p_candidate_group CHECK (
        (
            record_id IS NULL
            AND sequence IS NULL
            AND kind IS NULL
            AND candidate_length IS NULL
            AND candidate_digest IS NULL
        )
        OR
        (
            record_id IS NOT NULL
            AND sequence IS NOT NULL
            AND kind IS NOT NULL
            AND candidate_length IS NOT NULL
            AND candidate_digest IS NOT NULL
        )
    ),
    CONSTRAINT p_candidate_domain CHECK (
        record_id IS NULL
        OR (
            length(record_id) > 0
            AND sequence BETWEEN 1 AND 9007199254740991
            AND kind IN ('GPS_POSITION_CALLBACK', 'CAPTURE_EVENT')
            AND candidate_length BETWEEN 1 AND 9007199254740991
            AND length(candidate_digest) > 0
        )
    ),
    CONSTRAINT p_retained_link CHECK (
        retained_record_id IS NULL
        OR (
            record_id IS NOT NULL
            AND retained_record_id = record_id
        )
    ),
    CONSTRAINT p_phase_fields CHECK (
        (
            last_confirmed_phase = 'RESERVED'
            AND record_id IS NULL
            AND retained_record_id IS NULL
        )
        OR
        (
            last_confirmed_phase = 'BOUND'
            AND record_id IS NOT NULL
            AND retained_record_id IS NULL
        )
        OR
        (
            last_confirmed_phase IN ('PREPARED', 'PUBLISHED')
            AND record_id IS NOT NULL
            AND retained_record_id IS NOT NULL
        )
    ),
    CONSTRAINT p_state_phase CHECK (
        (state = 'RESERVED' AND last_confirmed_phase = 'RESERVED')
        OR (state = 'BOUND' AND last_confirmed_phase = 'BOUND')
        OR (state = 'PREPARED' AND last_confirmed_phase = 'PREPARED')
        OR (state = 'PUBLISHED' AND last_confirmed_phase = 'PUBLISHED')
        OR (
            state = 'REFUSED'
            AND last_confirmed_phase = 'RESERVED'
            AND admitted IS NOT NULL
            AND admitted = 0
        )
        OR (
            state = 'KNOWN_FAILURE'
            AND failure_kind IS NOT NULL
            AND (
                (
                    failure_kind = 'CONSTRUCTION_NO_CANDIDATE'
                    AND last_confirmed_phase = 'RESERVED'
                )
                OR
                (
                    failure_kind = 'CANDIDATE_NOT_RETAINED'
                    AND last_confirmed_phase = 'BOUND'
                )
            )
        )
        OR (
            state = 'INTERRUPTED_UNKNOWN'
            AND last_confirmed_phase IN ('RESERVED', 'BOUND')
        )
        OR state IN ('UNRESOLVED', 'QUARANTINED')
    ),
    CONSTRAINT p_bound_admission CHECK (
        origin <> 'COORDINATOR'
        OR last_confirmed_phase = 'RESERVED'
        OR (
            admitted IS NOT NULL
            AND admitted = 1
        )
    ),
    CONSTRAINT p_failure CHECK (
        failure_kind IS NULL
        OR (
            failure_kind = 'CONSTRUCTION_NO_CANDIDATE'
            AND origin = 'COORDINATOR'
            AND admitted IS NOT NULL
            AND admitted = 1
            AND last_confirmed_phase = 'RESERVED'
            AND record_id IS NULL
            AND retained_record_id IS NULL
            AND state IN ('KNOWN_FAILURE', 'QUARANTINED')
        )
        OR (
            failure_kind = 'CANDIDATE_NOT_RETAINED'
            AND last_confirmed_phase IN ('BOUND', 'PREPARED', 'PUBLISHED')
            AND state IN (
                'KNOWN_FAILURE',
                'PREPARED',
                'PUBLISHED',
                'UNRESOLVED',
                'QUARANTINED'
            )
            AND resolution_epoch IS NOT NULL
        )
    ),
    CONSTRAINT p_block CHECK (
        (
            state = 'UNRESOLVED'
            AND block_reason IS NOT NULL
            AND block_reason IN (
                'STORAGE_UNKNOWN',
                'EXACT_BYTES_UNAVAILABLE'
            )
        )
        OR
        (
            state = 'QUARANTINED'
            AND block_reason IS NOT NULL
            AND block_reason IN (
                'CANDIDATE_CONFLICT',
                'RECORD_INTEGRITY',
                'PROTOCOL_VIOLATION'
            )
        )
        OR
        (
            state NOT IN ('UNRESOLVED', 'QUARANTINED')
            AND block_reason IS NULL
        )
    ),
    CONSTRAINT p_ack CHECK (
        ack_observed IS NULL
        OR (
            ack_observed = 1
            AND last_confirmed_phase = 'PUBLISHED'
        )
    ),
    CONSTRAINT p_resolution_epoch CHECK (
        resolution_epoch IS NULL
        OR resolution_epoch BETWEEN 1 AND 9007199254740991
    ),
    CONSTRAINT p_reservation CHECK (
        (
            reserve_record = 0
            AND reserve_ride = 0
            AND reserved_payload_bytes = 0
        )
        OR
        (
            reserve_record = 1
            AND reserve_ride = 1
            AND reserved_payload_bytes
                BETWEEN 1 AND 9007199254740991
        )
    ),
    CONSTRAINT p_reservation_state CHECK (
        state IN ('RESERVED', 'BOUND', 'UNRESOLVED', 'QUARANTINED')
        OR (
            reserve_record = 0
            AND reserve_ride = 0
            AND reserved_payload_bytes = 0
        )
    ),
    CONSTRAINT p_active_reservation CHECK (
        state NOT IN ('RESERVED', 'BOUND')
        OR reserve_record = 1
    ),
    CONSTRAINT p_retained_reservation CHECK (
        last_confirmed_phase NOT IN ('PREPARED', 'PUBLISHED')
        OR reserve_record = 0
    ),
    CONSTRAINT fk_permits_session
        FOREIGN KEY (session_id)
        REFERENCES sessions (id)
        ON UPDATE NO ACTION
        ON DELETE NO ACTION,
    CONSTRAINT fk_permits_stream
        FOREIGN KEY (stream_id, session_id)
        REFERENCES streams (id, session_id)
        ON UPDATE NO ACTION
        ON DELETE NO ACTION,
    CONSTRAINT fk_permits_retained
        FOREIGN KEY (retained_record_id, stream_id, session_id)
        REFERENCES records (id, stream_id, session_id)
        ON UPDATE NO ACTION
        ON DELETE NO ACTION
) STRICT;
CREATE INDEX scopes_account
    ON scopes (account_key, key);
CREATE INDEX sessions_scope
    ON sessions (scope_key, id);
CREATE UNIQUE INDEX streams_scope_identity
    ON streams (id, session_id);
CREATE INDEX streams_session
    ON streams (session_id, id);
CREATE UNIQUE INDEX records_scope_identity
    ON records (id, stream_id, session_id);
CREATE UNIQUE INDEX records_stream_sequence
    ON records (stream_id, sequence);
CREATE INDEX records_session
    ON records (session_id, id);
CREATE INDEX records_pending
    ON records (session_id, published, id);
CREATE INDEX records_stream_session
    ON records (stream_id, session_id, id);
CREATE UNIQUE INDEX publication_identity
    ON records (commit_id)
    WHERE commit_id IS NOT NULL;
CREATE UNIQUE INDEX ride_sequence
    ON records (ride_key, ordinal)
    WHERE ordinal IS NOT NULL;
CREATE UNIQUE INDEX permits_invocation
    ON permits (stream_id, invocation_no);
CREATE UNIQUE INDEX permits_capture_sequence
    ON permits (stream_id, sequence)
    WHERE origin = 'COORDINATOR' AND sequence IS NOT NULL;
CREATE INDEX permits_all_sequence
    ON permits (stream_id, sequence, id);
CREATE INDEX permits_stream_state
    ON permits (stream_id, state, id);
CREATE INDEX permits_session_state
    ON permits (session_id, state, id);
CREATE INDEX permits_stream_session
    ON permits (stream_id, session_id, id);
CREATE INDEX permits_retained_record
    ON permits (retained_record_id, stream_id, session_id);
CREATE TRIGGER permits_update_guard
BEFORE UPDATE ON permits
FOR EACH ROW
BEGIN
    SELECT CASE
        WHEN NEW.id IS NOT OLD.id
          OR NEW.session_id IS NOT OLD.session_id
          OR NEW.stream_id IS NOT OLD.stream_id
          OR NEW.writer_epoch IS NOT OLD.writer_epoch
          OR NEW.invocation_no IS NOT OLD.invocation_no
          OR NEW.origin IS NOT OLD.origin
        THEN RAISE(ABORT, 'PERMIT_IDENTITY_IMMUTABLE')
    END;
    SELECT CASE
        WHEN OLD.record_id IS NOT NULL
         AND (
             NEW.record_id IS NOT OLD.record_id
             OR NEW.sequence IS NOT OLD.sequence
             OR NEW.kind IS NOT OLD.kind
             OR NEW.candidate_length IS NOT OLD.candidate_length
             OR NEW.candidate_digest IS NOT OLD.candidate_digest
         )
        THEN RAISE(ABORT, 'PERMIT_BINDING_IMMUTABLE')
    END;
    SELECT CASE
        WHEN OLD.retained_record_id IS NOT NULL
         AND NEW.retained_record_id IS NOT OLD.retained_record_id
        THEN RAISE(ABORT, 'PERMIT_RETAINED_LINK_IMMUTABLE')
    END;
    SELECT CASE
        WHEN
            CASE NEW.last_confirmed_phase
                WHEN 'RESERVED' THEN 0
                WHEN 'BOUND' THEN 1
                WHEN 'PREPARED' THEN 2
                WHEN 'PUBLISHED' THEN 3
                ELSE -1
            END
            <
            CASE OLD.last_confirmed_phase
                WHEN 'RESERVED' THEN 0
                WHEN 'BOUND' THEN 1
                WHEN 'PREPARED' THEN 2
                WHEN 'PUBLISHED' THEN 3
                ELSE -1
            END
        THEN RAISE(ABORT, 'PERMIT_PHASE_REGRESSION')
    END;
    SELECT CASE
        WHEN OLD.admitted IS NOT NULL
         AND NEW.admitted IS NOT OLD.admitted
        THEN RAISE(ABORT, 'PERMIT_ADMISSION_IMMUTABLE')
    END;
    SELECT CASE
        WHEN OLD.ack_observed = 1
         AND NEW.ack_observed IS NOT OLD.ack_observed
        THEN RAISE(ABORT, 'PERMIT_ACK_IMMUTABLE')
    END;
    SELECT CASE
        WHEN OLD.failure_kind IS NOT NULL
         AND NEW.failure_kind IS NOT OLD.failure_kind
        THEN RAISE(ABORT, 'PERMIT_FAILURE_SUBTYPE_IMMUTABLE')
    END;
    SELECT CASE
        WHEN OLD.failure_kind = 'CONSTRUCTION_NO_CANDIDATE'
         AND (
             NEW.state NOT IN ('KNOWN_FAILURE', 'QUARANTINED')
             OR NEW.last_confirmed_phase <> 'RESERVED'
             OR NEW.record_id IS NOT NULL
             OR NEW.sequence IS NOT NULL
             OR NEW.kind IS NOT NULL
             OR NEW.candidate_length IS NOT NULL
             OR NEW.candidate_digest IS NOT NULL
             OR NEW.retained_record_id IS NOT NULL
         )
        THEN RAISE(ABORT, 'CONSTRUCTION_FAILURE_HAS_NO_CANDIDATE')
    END;
    SELECT CASE
        WHEN OLD.state = 'REFUSED'
         AND NEW.state NOT IN ('REFUSED', 'QUARANTINED')
        THEN RAISE(ABORT, 'REFUSED_IS_NOT_ADMITTED')
    END;
    SELECT CASE
        WHEN OLD.state = 'QUARANTINED'
         AND NOT (
             NEW.id IS OLD.id
             AND NEW.session_id IS OLD.session_id
             AND NEW.stream_id IS OLD.stream_id
             AND NEW.writer_epoch IS OLD.writer_epoch
             AND NEW.invocation_no IS OLD.invocation_no
             AND NEW.origin IS OLD.origin
             AND NEW.state IS OLD.state
             AND NEW.last_confirmed_phase IS OLD.last_confirmed_phase
             AND NEW.admitted IS OLD.admitted
             AND NEW.record_id IS OLD.record_id
             AND NEW.sequence IS OLD.sequence
             AND NEW.kind IS OLD.kind
             AND NEW.candidate_length IS OLD.candidate_length
             AND NEW.candidate_digest IS OLD.candidate_digest
             AND NEW.retained_record_id IS OLD.retained_record_id
             AND NEW.failure_kind IS OLD.failure_kind
             AND NEW.block_reason IS OLD.block_reason
             AND NEW.ack_observed IS OLD.ack_observed
             AND NEW.resolution_epoch IS OLD.resolution_epoch
             AND NEW.reserve_record IS OLD.reserve_record
             AND NEW.reserve_ride IS OLD.reserve_ride
             AND NEW.reserved_payload_bytes IS OLD.reserved_payload_bytes
         )
        THEN RAISE(ABORT, 'PERMIT_QUARANTINE_IMMUTABLE')
    END;
    SELECT CASE
        WHEN NOT (
            (OLD.state = 'RESERVED' AND NEW.state IN (
                'RESERVED', 'BOUND', 'REFUSED', 'KNOWN_FAILURE',
                'INTERRUPTED_UNKNOWN', 'UNRESOLVED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'BOUND' AND NEW.state IN (
                'BOUND', 'PREPARED', 'PUBLISHED', 'KNOWN_FAILURE',
                'INTERRUPTED_UNKNOWN', 'UNRESOLVED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'PREPARED' AND NEW.state IN (
                'PREPARED', 'PUBLISHED', 'UNRESOLVED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'PUBLISHED' AND NEW.state IN (
                'PUBLISHED', 'UNRESOLVED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'REFUSED' AND NEW.state IN (
                'REFUSED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'KNOWN_FAILURE' AND NEW.state IN (
                'KNOWN_FAILURE', 'PREPARED', 'PUBLISHED',
                'UNRESOLVED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'INTERRUPTED_UNKNOWN' AND NEW.state IN (
                'INTERRUPTED_UNKNOWN', 'BOUND', 'KNOWN_FAILURE',
                'UNRESOLVED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'UNRESOLVED' AND NEW.state IN (
                'RESERVED', 'BOUND', 'PREPARED', 'PUBLISHED',
                'REFUSED', 'KNOWN_FAILURE', 'INTERRUPTED_UNKNOWN',
                'UNRESOLVED', 'QUARANTINED'
            ))
            OR
            (OLD.state = 'QUARANTINED' AND NEW.state = 'QUARANTINED')
        )
        THEN RAISE(ABORT, 'PERMIT_TRANSITION_FORBIDDEN')
    END;
    SELECT CASE
        WHEN OLD.state = 'KNOWN_FAILURE'
         AND NEW.state IN ('PREPARED', 'PUBLISHED')
         AND OLD.failure_kind IS NOT 'CANDIDATE_NOT_RETAINED'
        THEN RAISE(ABORT, 'ONLY_CANDIDATE_ABSENCE_CAN_BE_RESTORED')
    END;
    SELECT CASE
        WHEN (
            (
                NEW.failure_kind = 'CANDIDATE_NOT_RETAINED'
                AND OLD.failure_kind IS NULL
            )
            OR
            (
                OLD.failure_kind = 'CANDIDATE_NOT_RETAINED'
                AND OLD.last_confirmed_phase = 'BOUND'
                AND NEW.last_confirmed_phase IN ('PREPARED', 'PUBLISHED')
            )
        )
        AND NOT EXISTS (
            SELECT 1
            FROM sessions AS s
            WHERE s.id = NEW.session_id
              AND s.state = 'RECOVERING'
              AND NEW.resolution_epoch IS NOT NULL
              AND NEW.resolution_epoch = s.recovery_epoch
        )
        THEN RAISE(ABORT, 'PERMIT_RECOVERY_EPOCH_REQUIRED')
    END;
END;
The initial metadata insertion is a prepared statement within that same transaction:

INSERT INTO meta (
    id,
    version,
    schema_identity,
    incarnation,
    next_namespace,
    next_publication,
    policy
) VALUES (
    1,
    2,
    'RAHAL_RAW_EVIDENCE_SQLITE_V2',
    :incarnation,
    1,
    1,
    :policy
);
:incarnation is the newly issued repository incarnation. :policy is the validated, schema-ordered serialization of the complete explicit policy—not a default or example policy.

Then:

COMMIT;
Any failure rolls back initialization. A failed initialization file is not silently adopted on the next open.

A3. Expected sqlite_schema inventory
The expected inventory is exactly:

Type	Names
Tables	meta, scopes, sessions, streams, rides, records, permits
Primary-key autoindexes	sqlite_autoindex_scopes_1, sqlite_autoindex_sessions_1, sqlite_autoindex_streams_1, sqlite_autoindex_rides_1, sqlite_autoindex_records_1, sqlite_autoindex_permits_1
Explicit indexes	All eighteen named indexes in A2
Trigger	permits_update_guard
Views	None
meta has an INTEGER PRIMARY KEY rowid alias, so no sqlite_autoindex_meta_1 is expected.

No sqlite_sequence, statistics table, additional trigger or additional view is expected. The catalog itself is not a row in this inventory.

For each table, index and trigger, expected sql is the corresponding literal definition above under the pinned SQLite catalog normalization. Autoindex sql is null. Future qualification must capture and pin the actual catalog representation; it must not silently relax comparison after a mismatch.

A4. Index purposes and foreign-key coverage
Index	Integrity/query purpose
scopes_account	Account attribution and account-quota scope lookup.
sessions_scope	Scope-to-Session lookup; child lookup for fk_sessions_scope.
streams_scope_identity	Exact composite parent key for record/permit Stream relationships.
streams_session	Stream inventory and child lookup for fk_streams_session.
records_scope_identity	Exact composite parent key for retained permit links.
records_stream_sequence	Cross-kind, all-origin durable sequence uniqueness.
records_session	Session inventory; child lookup for fk_records_session.
records_pending	Bounded prepared-record recovery pages.
records_stream_session	Child lookup for fk_records_stream.
publication_identity	No duplicate non-null publication identity.
ride_sequence	No duplicate published ordinal within the exact ride.
permits_invocation	One permit per Stream-local invocation number.
permits_capture_sequence	Detects duplicate Coordinator sequence binding before retention.
permits_all_sequence	Finds competing bound candidates across every origin.
permits_stream_state	Bounded Stream disposition inspection.
permits_session_state	Session permit inventory; child lookup for fk_permits_session.
permits_stream_session	Child lookup for fk_permits_stream.
permits_retained_record	Child lookup for fk_permits_retained.
Composite foreign keys are enforceable through these exact nonpartial parent keys:

Foreign key	Parent uniqueness	Child lookup
records(stream_id,session_id)	streams_scope_identity(id,session_id)	records_stream_session
permits(stream_id,session_id)	streams_scope_identity(id,session_id)	permits_stream_session
permits(retained_record_id,stream_id,session_id)	records_scope_identity(id,stream_id,session_id)	permits_retained_record
The remaining foreign keys reference primary keys. All corresponding text columns use matching types and BINARY collation. Optional retention links are intentionally inactive while retained_record_id is null; mandatory Stream and Session relationships remain enforced.

B. Complete transition and authorization matrices
B1. Permit transition matrix
Abbreviations:

R  RESERVED
B  BOUND
P  PREPARED
D  PUBLISHED
F  REFUSED
K  KNOWN_FAILURE
I  INTERRUPTED_UNKNOWN
U  UNRESOLVED
Q  QUARANTINED
OLD	Permitted NEW states, before additional predicates
R	R, B, F, K, I, U, Q
B	B, P, D, K, I, U, Q
P	P, D, U, Q
D	D, U, Q
F	F, Q
K	K, P, D, U, Q
I	I, B, K, U, Q
U	R, B, P, D, F, K, I, U, Q
Q	Q, identical row only
This is an upper-bound matrix. Every transition must also satisfy the CHECK constraints, immutable-field guard, monotonic confirmed phase, current authority and transaction-specific proof.

Examples:

U → R is possible only if the confirmed phase is still RESERVED.
K → P/D requires CANDIDATE_NOT_RETAINED; construction failure cannot take it.
I → B requires exact surviving bytes and trustworthy invocation linkage.
An interrupted/unknown candidate is not restored directly by inventing a prepared record. Recovery first binds the proved survivor; an absent candidate is classified CANDIDATE_NOT_RETAINED before restoration.
Reconciliation of an already committed preparation/publication is confirmation of existing retention, not a non-retention upgrade.
B2. Enforcement responsibilities
Rule	CHECK	Trigger	Repository transaction
Valid state/phase/field combinations	Yes	—	Validate inputs
Construction failure has no candidate	Yes	Sticky protection	Require actual construction-failure outcome
Construction failure cannot become retained	Yes	Yes	No restoration entrypoint accepts it
Refused cannot become admitted	Yes	Yes	Validate actual admission refusal
Candidate binding immutable	Tuple shape	Yes	Exact original-byte provenance
Writer/invocation identity immutable	Domains/FKs	Yes	Issuance and authorization
Confirmed phase does not regress	Domains	Yes	Establish each advancement
Quarantine cannot reverse	Valid blocked shape	Exact-row-only updates	No ordinary repair API
Absence restoration requires current recovery epoch	Required fields	Yes	Current RECOVER authorization and exact survivor
Candidate equality	No	No	Full canonical-byte comparison
Finalization authorization	No	No	Current FINALIZE grant plus all sealing predicates
Neither CHECKs nor the trigger prove external byte provenance or authenticate a caller. The controlled Core is responsible for those proofs.

B3. Authority matrix
Operation	WRITE	READ	RECOVER	FINALIZE	PURGE
Allocate Session/Stream	Required	—	—	—	—
Reserve ordinary permit	Required	—	—	—	—
Bind/prepare/publish live or valid drain work	Required	—	—	—	—
Close own Stream	Required, plus current writer	—	—	—	—
Read record disposition/receipt	—	Required	—	—	—
Explicit Session closure	—	—	—	Required	—
Fence Session	—	—	Required	—	—
Recovery preparation/publication/resolution	—	—	Required	—	—
Barrier-based public reconciliation	—	Required	Required	—	—
Final seal	—	—	Barrier established separately	Required	—
Explicit sealed-Session payload purge	—	—	—	—	Required
Internal validation necessary for an authorized mutation does not grant a general-purpose READ capability.

A FINALIZE-only caller can close admission. It cannot mint a recovery barrier or perform recovery publication.

B4. Stream transitions
Stream admission and disposition remain separate.

Operation	Transition
Open	Absent → OPEN/LIVE
Close own Stream	OPEN/LIVE → CLOSED/DRAINING, close kind STREAM_CLOSE
Explicit Session close	Every open Stream → CLOSED/DRAINING, close kind SESSION_CLOSE
Fence	Unsealed nonquarantined Stream → CLOSED/UNRESOLVED; preserve an existing legitimate close boundary
Complete producer accounting	DRAINING → CLEAN
Recover complete known accounting	UNRESOLVED → CLEAN or INTERRUPTED_KNOWN
Resolve storage, but capture total unknown	UNRESOLVED → INTERRUPTED_UNKNOWN
Integrity/protocol conflict	Nonquarantined → QUARANTINED
Reopen admission	Forbidden
RECOVERY_FENCE is recorded only when fencing closes a previously open gate. It cannot retroactively prove a clean capture boundary.

B5. Session transitions
Operation	Transition
Allocate	Absent → OPEN
T_CLOSE_SESSION	OPEN → CLOSING
Repeated close	CLOSING → CLOSING, no-op
Close after fencing	RECOVERING → RECOVERING, already closed
T_FENCE	OPEN/CLOSING/RECOVERING → RECOVERING, new epoch
Integrity conflict	Nonterminal → QUARANTINED
T_FINALIZE	RECOVERING → one frozen terminal classification
Repeated finalization	Return identical existing manifest
Different terminal manifest/reopening	Forbidden
B6. Transaction ordering and actor handoff
All mutation transactions use BEGIN IMMEDIATE.

T_RESERVE checks authority, Session OPEN, Stream gate OPEN, current writer and all reservations.
Adapter invocation occurs outside the transaction.
T_BIND records the immutable candidate tuple.
T_PREPARE establishes exact retention and consumes reservations atomically.
T_PUBLISH allocates publication and ordinal once.
T_CLOSE_STREAM closes only its Stream.
T_CLOSE_SESSION closes Session admission and remaining Stream gates.
T_FENCE invalidates every previous writer and permit epoch.
Recovery resolves all permits, records and Stream dispositions in bounded transactions.
Recovery returns a barrier identifying Session, scope and current recovery epoch.
T_FINALIZE independently rechecks that barrier and the entire sealing inventory.
A finalizer must not trust a recovery actor’s boolean “done” response. It verifies the durable state again.

If the recovery actor is unavailable after Session closure:

Session remains CLOSING.
Existing valid permits may finish draining.
New Streams and permits remain prohibited.
No seal is permitted without the required recovery barrier.
Another currently authorized recovery actor may take over.
No new public action or authority bypass is introduced.
B7. Frozen finalization rules
COMPLETE: trustworthy closed capture accounting, no unexplained interruption, every permit resolved, zero exact known loss.
WITH_DECLARED_LOSS: complete known accounting, positive exact loss, explicit declared-loss acceptance.
INTERRUPTED_LOSS_UNKNOWN: resolved storage but missing trustworthy capture-total evidence, explicit unknown-loss acceptance, captureLossCount:null.
Any unresolved storage, candidate conflict or quarantine blocks all classifications. An empty pending-record query is insufficient. An empty Session does not receive a vacuous clean result.

C. Exact candidate survival and permit bridge
C1. Source-of-bytes contract
The original canonical candidate is created once from the already constructed Phase 2 envelope. That initial serialization is not regeneration of a lost candidate.

The bytes are privately owned; mutable typed-array references must not be exposed to callers.

Source	Permitted use
Original live-process private candidate buffer	Bind, prepare, retry exact comparison or authorized recovery.
records.bytes from durable preparation	Verify and publish retained evidence; return existing receipt.
Independently verified byte-exact source	Recovery only if a trusted provenance chain establishes an original-byte comparison and continued byte-exact custody.
Candidate lost after process termination	No reconstruction. Resolve storage; capture knowledge remains unknown or known non-retention as supported.
Digest/length/metadata only	Cannot supply or prove candidate contents. Remain unresolved where equality is required.
An independently verified source must provide:

Repository lineage and immutable candidate identity.
The original byte-comparison event or equivalent trusted custody evidence.
A read of the preserved bytes, not a newly serialized callback.
Current recovery authorization.
Exact comparison with any retained candidate.
A generic uploaded file, matching digest or owner-supplied metadata is not automatically such a source.

Receipt clocks, payloads, sequences and identities must never be regenerated after loss.

C2. Recovery distinctions
A retained preparation already has exact bytes in its BLOB; it does not require reconstruction from the callback.
Restoring a candidate previously classified as absent requires CANDIDATE_NOT_RETAINED, a proved survivor and current barrier.
A construction failure has no envelope to restore.
An unknown invocation may first acquire a trustworthy binding from an exact survivor. Existing retained bytes can then be linked by full comparison. If absent, classify the bound candidate’s absence before restoration.
If proof is unavailable, preserve UNKNOWN/UNRESOLVED.
A purged record cannot supply comparison bytes. Return purge disposition, preserve its historical receipt metadata and prohibit resurrection.

C3. Re-entrancy-safe bridge ordering
For each invocation:

Check the Coordinator’s local admission gate and local capacity.
Execute durable T_RESERVE.
Create a local deferred completion slot and register it in inFlight.
Push a private frame containing that permit, the slot and sinkCaptured=false.
Invoke the existing adapter synchronously.
When the sink bridge is called:
Require a live frame belonging to this Coordinator.
Reject an already captured frame.
Capture the permit into the append operation’s own closure.
Set sinkCaptured=true.
Validate lease and constructed envelope.
Create and privately retain the original canonical bytes.
Execute binding/preparation through the captured permit.
Pop the exact frame in finally immediately after adapter invocation returns.
Perform asynchronous publication using only the captured closure.
Durably account for the actual adapter outcome or establish uncertainty.
Resolve the deferred slot and remove it from inFlight in finally.
No shared “current permit” survives an asynchronous boundary.

Nested calls push independent frames. A nested call cannot consume its parent’s frame. Direct append uses a distinct internal path and never falls back to a Coordinator frame.

The registered deferred slot exists before any receipt-clock call. Therefore re-entrant close() observes the outer invocation even though its final promise has not yet been assigned.

The sink must capture before its first await. A deferred sink invocation …

This response is too long to display in full.
```

### PART 2 — INSERT guard, lifecycle, authority, resources and regression continuation (20261102-185442)

```text
I’ll read the defect-closure request and check which parts of the specification need correction before proceeding.


2 actions
I’ll deliver the missing continuation without repeating the full DDL. I’ll also add the INSERT guard and make the cross-origin collision rules explicit. The bridge needs one further safeguard: an invocation ID that lets a deferred sink call be rejected without borrowing a later call’s permit.


3 actions
Part 1 of 2 — INSERT protection, sequence integrity and complete bridge
This corrects the previous specification without repeating its full V2 DDL. The previous tables, indexes and permits_update_guard remain unchanged. Add the INSERT trigger below and apply the transaction rules stated here.

This is specification text only. No SQL has been executed.

1. Permit INSERT protection
Every origin starts in exactly the same durable phase:

Field	COORDINATOR	DIRECT_APPEND	RECOVERY_SURVIVOR
state	RESERVED	RESERVED	RESERVED
last_confirmed_phase	RESERVED	RESERVED	RESERVED
Candidate fields and retained link	All null	All null	All null
admitted	Null	Null	Null
failure_kind, block_reason, ack_observed	Null	Null	Null
reserve_record, reserve_ride	Both one	Both one	Both one
reserved_payload_bytes	Explicit parser.maxBytes	Same	Same
writer_epoch	Current Stream epoch	Current Stream epoch	Current fenced Stream epoch
resolution_epoch	Null	Null	Current recovery epoch
Session / gate	OPEN / OPEN	OPEN / OPEN	RECOVERING / CLOSED
Additional prerequisite	Adapter claim exists	Current writer	Current recovery authority/barrier
Having survivor bytes available does not justify inserting an already BOUND, PREPARED or PUBLISHED permit.

Closed-Stream invocation allocation
Recovery must not increment the closed capture counter or rewrite its high-water mark.

Ordinary reservation uses streams.next_invocation; increment that counter after the INSERT, in the same transaction.
Recovery-survivor reservation uses:
max(close_high_water, highest existing permit invocation_no) + 1
It does not change streams.next_invocation or close_high_water. Recovery operation numbers therefore lie beyond the closed capture boundary and are excluded from claims about original capture completeness.

The existing unique (stream_id, invocation_no) index remains valid. No replacement index is required.

Literal additional trigger
Create this after the tables/indexes and before initial metadata insertion and commit:

CREATE TRIGGER permits_insert_guard
BEFORE INSERT ON permits
FOR EACH ROW
BEGIN
    SELECT CASE
        WHEN NEW.state IS NOT 'RESERVED'
          OR NEW.last_confirmed_phase IS NOT 'RESERVED'
          OR NEW.admitted IS NOT NULL
          OR NEW.record_id IS NOT NULL
          OR NEW.sequence IS NOT NULL
          OR NEW.kind IS NOT NULL
          OR NEW.candidate_length IS NOT NULL
          OR NEW.candidate_digest IS NOT NULL
          OR NEW.retained_record_id IS NOT NULL
          OR NEW.failure_kind IS NOT NULL
          OR NEW.block_reason IS NOT NULL
          OR NEW.ack_observed IS NOT NULL
        THEN RAISE(ABORT, 'PERMIT_INITIAL_STATE_REQUIRED')
    END;
    SELECT CASE
        WHEN NEW.reserve_record IS NOT 1
          OR NEW.reserve_ride IS NOT 1
          OR NOT EXISTS (
              SELECT 1
              FROM meta AS m
              WHERE m.id = 1
                AND m.version = 2
                AND m.schema_identity =
                    'RAHAL_RAW_EVIDENCE_SQLITE_V2'
                AND typeof(
                    json_extract(m.policy, '$.parser.maxBytes')
                ) = 'integer'
                AND NEW.reserved_payload_bytes =
                    json_extract(m.policy, '$.parser.maxBytes')
          )
        THEN RAISE(ABORT, 'PERMIT_INITIAL_RESERVATION_REQUIRED')
    END;
    SELECT CASE
        WHEN EXISTS (
            SELECT 1
            FROM permits AS p
            WHERE p.id = NEW.id
               OR (
                   p.stream_id = NEW.stream_id
                   AND p.invocation_no = NEW.invocation_no
               )
        )
        THEN RAISE(ABORT, 'PERMIT_INSERT_CANNOT_REPLACE')
    END;
    SELECT CASE
        WHEN NOT EXISTS (
            SELECT 1
            FROM streams AS st
            JOIN sessions AS se ON se.id = st.session_id
            WHERE st.id = NEW.stream_id
              AND st.session_id = NEW.session_id
              AND NEW.writer_epoch = st.epoch
              AND (
                  (
                      NEW.origin IN (
                          'COORDINATOR',
                          'DIRECT_APPEND'
                      )
                      AND se.state = 'OPEN'
                      AND st.admission_state = 'OPEN'
                      AND NEW.resolution_epoch IS NULL
                      AND NEW.invocation_no = st.next_invocation
                      AND (
                          NEW.origin = 'DIRECT_APPEND'
                          OR st.claimed = 1
                      )
                  )
                  OR
                  (
                      NEW.origin = 'RECOVERY_SURVIVOR'
                      AND se.state = 'RECOVERING'
                      AND st.admission_state = 'CLOSED'
                      AND st.close_high_water IS NOT NULL
                      AND NEW.resolution_epoch =
                          se.recovery_epoch
                      AND NEW.invocation_no =
                          max(
                              st.close_high_water,
                              COALESCE(
                                  (
                                      SELECT max(p.invocation_no)
                                      FROM permits AS p
                                      WHERE p.stream_id = st.id
                                  ),
                                  0
                              )
                          ) + 1
                  )
              )
        )
        THEN RAISE(ABORT, 'PERMIT_INITIAL_SCOPE_OR_EPOCH_INVALID')
    END;
END;
The trigger’s JSON extraction adds an explicit runtime requirement: the pinned SQLite build must provide json_extract. Policy validity and resource authorization remain Core responsibilities; the trigger is not authentication.

The expected schema inventory now contains both:

permits_insert_guard
permits_update_guard
All other previously specified objects remain unchanged.

Exact prepared INSERT
INSERT INTO permits (
    id, session_id, stream_id, writer_epoch, invocation_no,
    origin, state, last_confirmed_phase, admitted,
    record_id, sequence, kind, candidate_length, candidate_digest,
    retained_record_id, failure_kind, block_reason,
    ack_observed, resolution_epoch,
    reserve_record, reserve_ride, reserved_payload_bytes
) VALUES (
    :id, :session_id, :stream_id, :writer_epoch, :invocation_no,
    :origin, :state, :phase, :admitted,
    :record_id, :sequence, :kind, :candidate_length, :candidate_digest,
    :retained_record_id, :failure_kind, :block_reason,
    :ack_observed, :resolution_epoch,
    :reserve_record, :reserve_ride, :reserved_payload_bytes
);
Accepted bindings are exactly the initial-state matrix above, using repository-issued identifiers and policy-derived reservations.

Rejected examples using that exact statement:

Changed binding	Required rejection
state='BOUND', 'PREPARED', 'PUBLISHED', 'REFUSED', 'KNOWN_FAILURE', 'INTERRUPTED_UNKNOWN', 'UNRESOLVED' or 'QUARANTINED'	PERMIT_INITIAL_STATE_REQUIRED
phase='BOUND' or another noninitial phase	Same
Any candidate field, retained link, failure, block reason or acknowledgement non-null	Same
admitted=0 or admitted=1	Same
Either reservation flag not one	PERMIT_INITIAL_RESERVATION_REQUIRED
Payload hold differs from explicit parser.maxBytes	Same
Existing permit ID or existing Stream/invocation tuple	PERMIT_INSERT_CANNOT_REPLACE
Ordinary origin after admission closure	PERMIT_INITIAL_SCOPE_OR_EPOCH_INVALID
Stale writer epoch	Same
Recovery origin without current recovery epoch	Same
Recovery origin at/below the capture high-water mark	Same
Coordinator origin without adapter claim	Same
All authorized creation paths use ordinary single-row INSERTs inside BEGIN IMMEDIATE. REPLACE and UPSERT are not alternative creation APIs. The existing-row check prevents resetting a permit through replacement.

The guard applies to inserts regardless of their SQL entrypoint. This is not a claim against a host/database administrator who can drop schema objects or replace the file. Such access is outside the fixture’s security boundary.

2. Cross-origin sequence contract
The identity relation is:

(Stream, sequence) → at most one retained record identity
Multiple permits may refer to that same candidate. Permits are not additional observations.

records_stream_sequence is the all-origin uniqueness constraint.
permits_capture_sequence is an additional Coordinator protocol check.
permits_all_sequence is only a lookup index. It is not a uniqueness guarantee.
Binding transaction
Validate current authority, permit and writer/barrier.
Start BEGIN IMMEDIATE.
Query the retained record at the proposed Stream/sequence.
Query all bound competing permits at that sequence.
If a retained or bound different record identity exists, commit an explicit conflict disposition for the eligible offending permit; do not renumber or overwrite.
If the same identity has retained bytes, compare complete canonical bytes.
If the same identity has only other bound permits:
Available original bytes may be compared.
Unavailable bytes do not establish equality.
Provisional same-identity bindings may coexist until retention resolves them.
Bind once, preserving the original candidate tuple.
Preparation transaction
Recheck authority, epochs and immutable binding under BEGIN IMMEDIATE.
Requery the retained Stream/sequence and record identity.
If no retained row exists, insert the original canonical bytes and establish the permit link atomically.
If an exact retained candidate exists, link to it without another record.
If bytes differ or identities conflict, preserve the existing candidate and commit conflict disposition.
If required comparison bytes are unavailable, preserve UNRESOLVED.
Allocate no publication ordinal during preparation.
The first durably prepared candidate owns its bytes. Other same-identity bound permits are not automatically declared equal.

Collision	Outcome
Same identity, exact bytes, PREPARED	Link to original candidate; publication remains separate.
Same identity, exact bytes, PUBLISHED	Original receipt; no second ordinal.
Same identity, different bytes	Conflict; no replacement.
Different identities, same sequence	Explicit sequence conflict.
Same identity, other permit’s bytes unavailable, no retained row yet	Provisional binding; first durable preparation establishes comparison bytes.
Other interrupted permit still cannot be compared afterward	That permit remains unresolved; finalization blocked.
Purged retained row	PURGED; no equality claim or resurrection.
Duplicate recovery using same issued permit	Idempotent continuation.
Duplicate recovery after publication	Exact-byte lookup returns original receipt without a new permit.
Coordinator/direct admission can overlap while Session admission is open. New recovery-survivor admission occurs only after fencing. Old ordinary writers cannot race successfully against recovery: their epochs are stale. Recovery may resolve their existing permits using current RECOVER authority.

3. Complete re-entrancy-safe bridge
A stack alone is insufficient to identify a delayed call’s origin. Add a Node-reference-only origin attestation using private AsyncLocalStorage<invocationId>.

It propagates only an opaque invocation ID—not a permit, writer capability or ambient authorization. This uses the documented Node API without modifying Phase 2 or the public sink union.

The private registry holds each frame and its deferred completion slot. A frame has a synchronous-entry flag; async propagation never keeps that flag open.

Exact order
Check local admission/capacity.
Commit durable reservation.
Register the deferred completion slot in inFlight.
Enter AsyncLocalStorage.run(invocationId, ...).
Push that invocation’s private frame and mark synchronous entry open.
Invoke the unchanged adapter.
Sink bridge:
Obtain the attested invocation ID.
Require its frame to exist, be the stack top and still be synchronously open.
Require sinkCaptured=false.
Set sinkCaptured=true.
Capture that frame’s permit into the append operation’s private closure.
Save the original constructed record and canonical bytes.
Register the sink task independently of the adapter’s returned promise.
In finally, close synchronous entry and pop the exact frame.
Publication proceeds asynchronously through the captured closure.
Settle both the adapter task and any captured sink task.
Persist outcome accounting or explicit uncertainty.
Settle/remove the deferred slot and registry frame.
No lookup may fall back to “whatever invocation is current.”

Outcome/accounting matrix
Case	Required behavior
Synchronous sink call	Capture own permit before await; follow normal retention protocol.
Deferred async sink call	Closed/missing origin frame: reject before repository delegation; protocol violation, not another invocation’s work.
Adapter returns admission-stage CAPTURE_FAILURE without sink	REFUSED; release future holds.
Adapter returns construction-stage CAPTURE_FAILURE without sink	KNOWN_FAILURE/CONSTRUCTION_NO_CANDIDATE; admitted known failure; release future holds.
Adapter returns another outcome without required sink call	Protocol violation; quarantine, not invented success/loss.
Adapter unexpectedly throws before sink	Reject Coordinator call; quarantine reserved permit as protocol violation; do not infer construction failure.
Adapter unexpectedly throws after sink	Keep and settle captured sink task; preserve any retention; quarantine protocol violation.
Adapter promise unexpectedly rejects	Same before/after-sink distinction.
Sink task rejects normally	Adapter’s existing SINK_FAILURE remains unchanged; accounting uses permit/reconciliation, not rejection alone.
Duplicate sink invocation	Second call rejected without delegation; first task remains tracked; protocol violation.
Nested invocation	Separate reservation, frame, origin ID and slot.
Direct append during Coordinator invocation	Independent direct path; ignores Coordinator context and obtains/reuses its own eligible operation.
Re-entrant close()	Sees the already registered slot; closes admission and waits without cancelling accepted work.
Close before adapter promise assignment	Registered deferred slot still participates in drain.
Drain timeout	Slot and durable work remain unresolved; no false clean close.
Protocol quarantine preserves evidence and blocks sealing. It is not a known-loss classification or an automatic repair path.

Supported operation is the frozen Phase 2 adapter. Arbitrary replacement code that deliberately violates the protected synchronous hand-off is not qualified. Missing/lost origin attestation fails closed.

Interruption boundaries
Interruption	Durable interpretation
Before reservation commits	No reservation is asserted.
After reservation, before local registration/invocation	Reservation is not capture proof; recovery preserves unknown admission knowledge.
After registration/push, before sink	Same unless trustworthy typed outcome was durably recorded.
After candidate construction, before binding	Only a surviving original candidate can establish its contents.
After binding, before preparation	Barrier inspection determines absence; no reconstruction.
During preparation commit	Fresh inspection establishes committed preparation or absence.
After preparation, before publication	Exact prepared candidate remains recoverable.
After publication, before acknowledgement/accounting	Original receipt; acknowledgement remains unknown.
After accounting, before slot removal	Durable accounting governs; local cleanup does not create another invocation.
The continuation below supplies the complete Policy, handoff/runtime requirements, traceability and file boundaries.

Part 2 of 2 — Resource Policy, recovery handoff, runtime and traceability
Together with Part 1, this completes the continuation after C3. The preceding V2 table/index definitions and UPDATE guard remain normative; Part 1 adds the INSERT guard without weakening them.

All resource values below are OWNER DECISION REQUIRED. No defaults are supplied.

4. Complete resource Policy
Exact field names and types
type ParserLimits = Readonly<{
  maxBytes: number;
  maxDepth: number;
  maxTokens: number;
  maxContainerEntries: number;
  maxStringCodeUnits: number;
}>;
type Policy = Readonly<{
  raw: RawEvidenceLimits;
  parser: ParserLimits;
  maxActiveSessions: number;
  maxStreamsPerSession: number;
  maxStreams: number;
  maxCoordinatorInFlight: number;
  maxPendingOperations: number;
  maxPendingBytes: number;
  maxPreparedRecords: number;
  maxPreparedBytes: number;
  maxPublishedRecords: number;
  maxPublishedBytes: number;
  maxSessionRecords: number;
  maxSessionBytes: number;
  maxAccountRecords: number;
  maxAccountBytes: number;
  maxRepositoryRecords: number;
  maxRepositoryBytes: number;
  recoveryPageSize: number;
  maxRecoveryConcurrency: number;
  operationBudgetMs: number;
  drainBudgetMs: number;
  recoveryBudgetMs: number;
  maxMetadataRows: number;
  maxWalBytes: number;
  maxDatabaseBytes: number;
  maxPermitsPerStream: number;
  maxPermitsPerSession: number;
  maxPermitsPerAccount: number;
  maxPermitsPerRepository: number;
  maxPermitBytesPerStream: number;
  maxPermitBytesPerSession: number;
  maxPermitBytesPerAccount: number;
  maxPermitBytesPerRepository: number;
  maxMetadataBytesPerStream: number;
  maxMetadataBytesPerSession: number;
  maxMetadataBytesPerAccount: number;
  maxMetadataBytesPerRepository: number;
  maxIdentifierBytes: number;
  maxCloseProofBytes: number;
  maxSessionManifestBytes: number;
  maxPolicyBytes: number;
  metadataRowBytes: Readonly<{
    meta: number;
    scopes: number;
    sessions: number;
    streams: number;
    rides: number;
    records: number;
    permits: number;
  }>;
  maxOwnedBufferBytes: number;
  maxInspectionSnapshotBytes: number;
  maxInspectionScratchBytes: number;
  maxInspectionSnapshots: number;
  maxInspectionProcesses: number;
  maxInspectionOutputBytes: number;
  maxInspectionBufferBytes: number;
  inspectionCopyChunkBytes: number;
  inspectionScratchAllowanceBytes: number;
  inspectionLockWaitMs: number;
  inspectionBudgetMs: number;
  inspectionLeaseBudgetMs: number;
}>;
RawEvidenceLimits remains the unchanged Phase 1 type. Nothing here modifies its validation contract.

All numerical fields must be positive safe integers. Validate:

Copy chunk ≤ inspection buffer budget.
Inspection lock-wait ≤ inspection execution budget ≤ lease budget.
Policy serialization fits maxPolicyBytes.
Each row cap accommodates its required metadata.
No missing, nonfinite, fractional or silently defaulted value.
Reopening requires the same validated, schema-ordered policy.
Scope and consumption
Limits	Scope and consumption
Active Sessions	Repository; all nonterminal Sessions, including quarantined ones.
Streams per Session / total Streams	Session / Repository; retained Stream rows.
Permit counts and bytes	Their explicitly named Stream, Session, Account and Repository scopes; every retained permit.
Metadata bytes	Their explicitly named scopes, including future reservations and proof slots.
Metadata rows	Repository; persisted rows plus reserved future rows.
Prepared capacity	Repository; prepared records plus pending preparation reservations.
Published capacity	Repository; published records plus capacity held for eventual publication.
Session/Account/Repository records and bytes	Retained nonpurged payloads plus applicable reservations.
Coordinator in-flight	Coordinator instance.
Pending operations/bytes, owned buffers	Repository instance.
Recovery concurrency	Recovery service; durable epochs separately provide cross-process fencing.
Inspection limits	Trusted inspector supervisor, attributed to the inspected qualification repository.
Scope/account attribution comes from immutable repository relationships—not caller-supplied accounting labels.

Exact charging equations
Let:

q = parser.maxBytes
n = validated canonical candidate length
c[t] = metadataRowBytes[t]
rr(p) = reserve_record
rh(p) = reserve_ride
rb(p) = reserved_payload_bytes
For each applicable scope:

recordSlots
  = count(nonpurged retained records)
  + Σ rr(p)
payloadBytes
  = Σ length(nonpurged retained records)
  + Σ rb(p)
preparedSlots
  = count(unpublished nonpurged records)
  + Σ rr(p)
preparedBytes
  = Σ length(unpublished nonpurged records)
  + Σ rb(p)
eventualPublicationSlots
  = count(all nonpurged retained records)
  + Σ rr(p)
eventualPublicationBytes
  = Σ length(all nonpurged retained records)
  + Σ rb(p)
Repository metadata:

metadataRows
  = count(meta + scopes + sessions + streams + rides + records + permits)
  + Σ rr(p)
  + Σ rh(p)
Logical metadata bytes:

metadataBytes
  = Σ c[table(row)] for attributed persisted rows
  + Σ (rr(p) × c[records] + rh(p) × c[rides])
  + attributed closure-proof slots
  + attributed Session-manifest slots
  + repository policy slot
Proof/policy slots are charged at their configured maximum:

actual body bytes + unused reservation = configured slot size
Permit-byte usage:

permitBytes(scope) = permitCount(scope) × c[permits]
Row caps cover schema-ordered nonpayload metadata and logical index-key serializations. They exclude payload BLOBs and separately charged proof/policy bodies. These are conservative logical charges, not SQLite page-packing estimates.

Shared scope/ride headers charge Account and Repository. Session rows charge Session/Account/Repository. Stream, permit and record metadata charge Stream/Session/Account/Repository.

Reservation and release by state
Permit state	Required reservation treatment
RESERVED	rr=1, rh=1, rb=q.
BOUND	rr=1, rh=1, rb=n. Binding releases q−n.
PREPARED	Future holds zero; record and optional ride header are materialized atomically.
PUBLISHED	Future holds zero; retained payload/metadata remain charged.
REFUSED	Future holds zero; permit metadata remains charged.
Construction KNOWN_FAILURE	Future holds zero; no candidate/record is invented.
Candidate-not-retained KNOWN_FAILURE	Future holds zero after authoritative resolution; later restoration must reacquire capacity.
INTERRUPTED_UNKNOWN	Future holds zero only after storage disposition is established; metadata remains.
UNRESOLVED	Preserve existing holds or retained-record charges; no release merely because a promise settled.
QUARANTINED	Preserve charges as entered. The UPDATE guard permits no ordinary cleanup mutation of that permit.
Preparation atomically replaces holds with materialized usage:

insert record
create ride header if absent, without allocating an ordinal
set rr=rh=rb=0
The ride hold is deliberately conservative per permit. If the header already exists, release that hold without another header.

Exact replay links to the existing record/receipt and does not charge another retained record. A retry is not another captured callback.

Exhaustion outcomes
Before adapter invocation: refuse admission; no source sequence is consumed.
Definite pre-preparation failure: applicable existing REJECTED code.
After preparation may have committed: retention-pending/unknown exception, never definitive non-retention.
Recovery capacity/budget exhaustion: defer with durable disposition preserved.
Proof/manifest too large: block completion; do not truncate.
WAL/database high water: stop new preparation; preserve existing evidence.
Inspector capacity unavailable: refuse before copying/spawning.
Cleanup failure: retain ownership and charge; do not pretend capacity was released.
Payload purge may release live-payload usage. Tombstones, permits and manifests continue consuming metadata capacity.

Buffers and inspection
ownedBufferBytes = Σ byteLength(privately retained owned buffers)
This does not cap caller-owned objects, transient codec allocations, native SQLite memory or total JavaScript heap.

For inspection:

S = captured main + WAL + SHM logical file sizes
H = S + inspectionScratchAllowanceBytes
Reserve one snapshot, one inspector process and H scratch bytes before starting. Enforce the respective snapshot, aggregate scratch, process, buffer, output and deadline limits.

Release process capacity only after confirmed exit. Release snapshot capacity only after confirmed cleanup. Native scratch growth beyond the allowance fails inspection and blocks handoff; it does not authorize truncating originals.

These are logical admission/high-water controls—not hard physical-disk or power-loss guarantees.

5. Recovery and finalization handoff
No new action is introduced.

Operation	Authority
Ordinary allocation/reservation/append	WRITE plus current scope/writer
Own Stream closure	WRITE plus current writer
Receipt/disposition lookup	READ
Explicit Session closure	FINALIZE
Fencing and recovery mutation	RECOVER
Public barrier reconciliation	READ and RECOVER
Final sealing	FINALIZE plus separately established current barrier
Sealed-Session payload purge	PURGE
A FINALIZE-only caller may close admission but cannot mint a barrier or publish recovery candidates.

Handoff boundary	Durable state and retry behavior
Before Session-close commit	Session remains open unless inspection establishes the commit.
Close committed, acknowledgement lost	Inspect status; repeat close idempotently. Never reopen admission.
Closed, recoverer unavailable	Remain CLOSING; existing valid permits may drain; no new admission and no seal.
Fence committed, recoverer disappears	Remain RECOVERING; old writers stay invalid.
Replacement recoverer takes over	Obtain fresh current authorization; perform a new fence; invalidate the previous barrier; preserve bytes, receipts and legitimate close boundaries.
Recovery stops mid-page/publication	Resume from durable state under the current/new barrier. No second ordinal.
Recovery reports resolved	Return Session/scope/epoch barrier; not a trusted “done” boolean.
Finalizer receives stale barrier	Reject; obtain a fresh recovery handoff.
Finalization commit acknowledgement lost	Read terminal state; return identical existing manifest or continue unsealed recovery.
Retries are explicit calls. No hidden busy/retry loop is authorized.

The finalizer independently verifies every permit, Stream disposition, retained record and receipt under BEGIN IMMEDIATE.

Classification rules remain:

Classification	Required proof
FINALIZED_COMPLETE	Trustworthy closed capture accounting; all storage resolved; exact loss zero.
FINALIZED_WITH_DECLARED_LOSS	Complete known accounting; exact positive loss; explicit acceptance.
FINALIZED_INTERRUPTED_LOSS_UNKNOWN	Storage resolved but capture total unknown; explicit acceptance; captureLossCount=null.
Any unresolved comparison/storage or quarantine blocks sealing. Direct/recovery permits are not automatically new Phase 2 admissions. Known-failure totals count only proven admitted failures, not arbitrary permit counts.

6. SQLite runtime and initialization
Pinned requirement
Future qualification must report the actual engine, not infer it from Node:

Node: v26.13.0, Linux x64
Node executable SHA-256:
0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b
Required SQLite version: 3.54.0
Required source ID:
2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3
Previously pinned sorted compile-options digest:
152c89a47848df7dab9621b7a710ab1ae84319aac5fb1060ccc53b07b60ed139
Future authorized verification statements:

SELECT sqlite_version() AS version,
       sqlite_source_id() AS source_id;
PRAGMA compile_options;
SELECT json_extract('{"probe":1}', '$.probe') AS json_probe;
Capture the complete sorted compile-option list, not only its digest.

STRICT requires SQLite 3.37.0 or later. That minimum does not permit replacing the pinned engine. The complete V2 schema additionally requires working foreign keys, triggers, partial indexes and JSON extraction. Runtime/engine changes require requalification.

Initialization
Validate complete explicit Policy and runtime fingerprint.
Exclusively create the empty private qualification file.
Establish and read back the frozen new-file SQLite settings.
Begin schema transaction.
Create the previous literal tables/indexes and UPDATE guard.
Create Part 1’s INSERT guard.
Insert the parameter-bound singleton metadata row.
Commit.
Verify catalog inventory, STRICT tables, constraints, indexes, both triggers, header identity, integrity and foreign keys.
Expose the store only after successful verification.
Failed initialization is not silently adopted later.

Existing-file inspection
Require trusted quiescence covering writes, checkpoints, connection-close side effects and path replacement.

Copy a coherent main/WAL/SHM image into bounded private scratch.
Never inspect main alone while committed WAL exists.
Missing SHM may be rebuilt only in scratch.
Unexpected journal, unstable image, uncertain ownership or unprovable handoff causes refusal.
V1 and incompatible originals remain untouched.
No migration, repair, replacement, checkpoint or journal conversion is authorized.
Inspector constructor options remain:

readOnly: true
allowExtension: false
enableForeignKeyConstraints: true
enableDoubleQuotedStringLiterals: false
defensive: true
readBigInts: true
timeout: explicit inspectionLockWaitMs
allowExtension is the constructor option. enableLoadExtension() is an instance method.

The inspector opens a private qualification copy, never a production/application database. Confirm inspector closure and unchanged originals before writable handoff. A supervisor deadline bounds synchronous inspection work.

7. Regression traceability
Required future tests only. No execution or PASS is claimed.

The static test names below contain explicit subcases for every named item in their row. Constraint probes must distinguish CHECK behavior from earlier trigger rejection using isolated qualification fixtures—not by removing protection from a real repository.

Invariants / exact objects	Required test
All columns’ STRICT types/nullability; all seven primary keys	SQL_ALL_COLUMNS_STRICT_NULLABILITY_PK
m_id, m_version, m_identity, m_incarnation, m_counters, m_policy	SQL_META_CHECKS
sc_keys, sc_epoch, sc_revoked	SQL_SCOPE_CHECKS
se_id, se_state, se_epoch, se_manifest	SQL_SESSION_CHECKS
st_id, st_epoch, st_verifier, st_claimed, st_admission, st_disposition, st_invocation, st_gate, st_resolution_epoch, st_close_proof	SQL_STREAM_CHECKS
ri_key, ri_counter	SQL_RIDE_CHECKS
r_keys, r_sequence, r_kind, r_transport, r_length, r_epoch, r_flags, r_publication, r_payload	SQL_RECORD_CHECKS
p_id, p_counters, p_origin, p_state, p_phase, p_admitted, p_origin_admission	SQL_PERMIT_DOMAINS
p_candidate_group, p_candidate_domain, p_retained_link, p_phase_fields, p_state_phase, p_bound_admission	SQL_PERMIT_BINDING_SHAPES
p_failure, p_block, p_ack, p_resolution_epoch	SQL_PERMIT_DISPOSITION_SHAPES
p_reservation, p_reservation_state, p_active_reservation, p_retained_reservation	SQL_PERMIT_RESERVATION_SHAPES
fk_sessions_scope, fk_streams_session	FK_NAMESPACE_PARENTS
fk_records_session, fk_records_stream	FK_RECORD_PARENTS
fk_permits_session, fk_permits_stream, fk_permits_retained	FK_PERMIT_PARENTS
All composite FK parent uniqueness, collation and child lookup definitions	FK_COMPOSITE_KEYS_AND_INDEXES
streams_scope_identity, records_scope_identity	UNIQUE_COMPOSITE_PARENT_KEYS
records_stream_sequence	UNIQUE_RECORD_SEQUENCE_ALL_ORIGINS
publication_identity, ride_sequence	UNIQUE_PUBLICATION_AND_RIDE_ORDINAL
permits_invocation, permits_capture_sequence	UNIQUE_PERMIT_INVOCATION_AND_CAPTURE
All eighteen index definitions, predicates and scan prefixes	CATALOG_ALL_INDEXES
Exact tables, autoindexes, two triggers, no views/extras	CATALOG_COMPLETE_V2_INVENTORY
Trigger tests
Condition	Required test
Every non-RESERVED initial state	INSERT_REJECTS_EACH_NONINITIAL_STATE
Initial phase/admission/binding/failure/block/ack fields	INSERT_REJECTS_EACH_NONINITIAL_FIELD
Exact initial holds	INSERT_REQUIRES_POLICY_RESERVATION
ID/invocation replacement	INSERT_REJECTS_REPLACE_UPSERT_AND_REUSE
Origin gates, claim and epochs	INSERT_ORIGIN_AUTHORIZATION_SHAPES
Recovery ordinal beyond capture boundary	INSERT_RECOVERY_ORDINAL_DOES_NOT_CHANGE_CAPTURE_HIGH_WATER
Permit identity/binding/link immutability	UPDATE_IMMUTABLE_IDENTITIES_AND_BINDING
Phase/admission/ack monotonicity	UPDATE_MONOTONIC_KNOWLEDGE
Failure subtype sticky; construction never gains candidate	UPDATE_CONSTRUCTION_FAILURE_NONRECOVERABLE
REFUSED never becomes admitted	UPDATE_REFUSED_NONRECOVERABLE
Quarantine exact-repeat-only	UPDATE_QUARANTINE_FROZEN
Every permitted/forbidden state pair	PERMIT_TRANSITION_MATRIX
Restoration requires candidate-absence subtype/current epoch	UPDATE_RESTORATION_PROOF_GATES
Identical repetition	UPDATE_IDENTICAL_IDEMPOTENT
PERMIT_TRANSITION_MATRIX covers all ordered pairs in:

RESERVED, BOUND, PREPARED, PUBLISHED, REFUSED,
KNOWN_FAILURE, INTERRUPTED_UNKNOWN, UNRESOLVED, QUARANTINED
It also tests conditional phase/subtype/proof restrictions; an allowed state-pair entry alone is insufficient.

Lifecycle, authority and handoff
Invariant	Test
Stream open, own close, Session close, fence, each completion disposition, quarantine, no reopen	STREAM_TRANSITION_MATRIX
Session allocation, close/reclose, fence/refence, quarantine, all seals, no reopen	SESSION_TRANSITION_MATRIX
Every operation/action combination	AUTHORITY_OPERATION_ACTION_MATRIX
FINALIZE-only caller waits for recoverer	HANDOFF_FINALIZE_ONLY_CANNOT_FENCE
Recoverer loss and replacement fence	HANDOFF_REPLACEMENT_RECOVERER [independent actors/connections]
Stale barrier after takeover	HANDOFF_STALE_BARRIER_REJECTED [independent actors/connections]
Lost seal acknowledgement	HANDOFF_FINALIZATION_ACK_LOST [subprocess crash]
Complete / declared / unknown classifications	FINALIZATION_CLASSIFICATION_PROOFS
Unknown loss remains null; zero pending records insufficient	FINALIZATION_UNKNOWN_AND_UNRESOLVED_PERMITS
Cross-origin, bridge and crash tests
Invariant	Test
All origin-pair sequence collisions	SEQUENCE_ORIGIN_PAIR_MATRIX [separate connections]
Two bound permits before retention	SEQUENCE_CONCURRENT_BOUND_CANDIDATES [separate processes]
Exact duplicate vs differing bytes/IDs, prepared/published/purged	SEQUENCE_EXISTING_RECORD_MATRIX
Interrupted permit and repeated recovery	SEQUENCE_INTERRUPTED_AND_DUPLICATE_RECOVERY
Forced digest collision	BYTES_DIGEST_COLLISION_NOT_EQUALITY
Original, prepared, verified-source, lost and metadata-only sources	BYTES_SOURCE_PROVENANCE_MATRIX
Every bridge case in Part 1	BRIDGE_OUTCOME_MATRIX
Deferred call cannot borrow later frame	BRIDGE_DEFERRED_ORIGIN_ISOLATION
Nested call/direct append/re-entrant close	BRIDGE_NESTING_DIRECT_AND_CLOSE
Every interruption boundary in Part 1	CRASH_PHASE_BOUNDARY_MATRIX [subprocess crashes]
Prepare/publish versus close/fence/seal	CONCURRENT_LIFECYCLE_ORDERING [independent actors/connections]
Original receipt/ordinal after retries and acknowledgement loss	RECEIPT_STABILITY_AND_ACK_KNOWLEDGE
Resource and inspection tests
Invariant	Test
Every Policy field, including nested row caps: missing/type/boundary/exhaustion	POLICY_ALL_FIELDS_VALIDATION
Each reservation equation and permit-state release rule	RESOURCE_PERMIT_STATE_ACCOUNTING
Stream/Session/Account/Repository isolation	RESOURCE_SCOPE_ACCOUNTING_MATRIX
Concurrent durable reservations	RESOURCE_CROSS_PROCESS_RESERVATIONS [separate processes]
Duplicate replay without another charge	RESOURCE_DUPLICATE_REPLAY
Unresolved/quarantined charges persist	RESOURCE_UNRESOLVED_AND_QUARANTINED_RETENTION
Buffer ownership/release	RESOURCE_OWNED_BUFFER_ACCOUNTING
Snapshot/process/output/deadline/cleanup limits	RESOURCE_INSPECTOR_ACCOUNTING [supervised subprocess]
Pinned version/source/options/API/JSON/STRICT support	RUNTIME_COMPLETE_PIN
New-store creation and initialization failures	INITIALIZATION_ATOMICITY
V1/incompatible refusal without original changes	INSPECTION_COMPATIBILITY_PRESERVATION
WAL/SHM/journal and coherence cases	INSPECTION_SIDECAR_MATRIX
Lost lease/path substitution/unsafe handoff	INSPECTION_OWNERSHIP_AND_HANDOFF [independent actor]
Integrity/FK/catalog/trigger defects	INSPECTION_CORRUPTION_AND_SCHEMA_MATRIX
8. Exact file inventory and frozen boundaries
Thirteen proposed modified files, all under artifacts/rahal/lib/rawEvidence/persistence/:

model.ts
store.ts
namespace.ts
repository.ts
recovery.ts
lifecycle.ts
sqlite.node.ts
namespace.test.ts
repository.test.ts
recovery.test.ts
lifecycle.test.ts
sqlite.node.test.ts
qualification.node.test.ts
Four byte-preserved files:

transport.ts
jsonParser.ts
transport.test.ts
jsonParser.test.ts
No eighteenth source file is required. The Node-only invocation-ID attestation resides within the existing affected files; it is not native acquisition or production integration.

Prohibited changes remain:

Phase 1/2 contracts or acquisition behavior.
RawEvidenceSink public union or new public authority.
Application entrypoints or schemas.
Health V9, motorcycle identity, H0–H20.
Task #8 and both roadmaps.
Production integration, migrations, schema repair or historical rewriting.
Any implementation, test execution, merge or deployment without separate authorization.
9. Owner decisions and limits of proof
OWNER DECISION REQUIRED:

All resource values in the mandatory Policy.
Approval of the added INSERT guard and recovery-operation ordinal rule.
Approval of the private Node invocation-ID attestation supplement.
Approval of byte-source provenance and fail-closed inspection/handoff requirements.
Separate BUILD and qualification authorization, preceded by the then-current HEAD/tree and complete protected-file baseline.
The following are not claimed:

That the literal SQL has executed successfully.
That trigger ordering, runtime behavior or any regression has passed.
That arbitrary external candidate custody can be proved from metadata.
That arbitrary replacement adapters are qualified.
That the current source implements the proposed quiescence/handoff mechanism.
That the fixture is production authentication or motorcycle-ownership integration.
That logical quotas establish hard physical-disk/native-memory limits.
That this specification closes Health, H4 or any H0–H20 gate.
Unsupported provenance, ownership or handoff is defined to refuse, not to select a fallback. Quarantine has no ordinary repair path; any repair policy requires separate approval.

The remaining resource values and execution evidence are explicitly pending—not silently invented. The requested documentary sections are present across Parts 1 and 2.

EXECUTABLE SPECIFICATION COMPLETE — READY FOR OWNER REVIEW

This is not BUILD, test, merge or deployment authorization.
```

### PART 3 — Consolidated Permit table and full UPDATE guard proposal (Pasted markdown.md)

```text
I’ll read the new request and address the remaining permit-transition and source-consistency issues, keeping the work read-only.

8 actions

The preferred correction works: the known failure keeps its confirmed BOUND phase and restores directly to PREPARED in one recovery transaction. It does not return to BOUND. I also found that the current adapter hash matches the later P2.12 frozen inspection candidate, not the older P2.10 hash. I’ll verify byte equality and include that distinction with the complete permit constraints and trigger.

Ran cmp and 4 other actions

## 1. Corrected transitions and matching permit constraints

This is a **complete consolidated proposal for the permit table and UPDATE guard**, not a claim that V2 is implemented or tested. It replaces the inconsistent permit definitions only; the rest of the specification remains unchanged.

### Corrected restoration rule

Remove `KNOWN_FAILURE → BOUND`.

For `CANDIDATE_NOT_RETAINED`:

`OLD: state=KNOWN_FAILURE, confirmed phase=BOUND`

`NEW: state=PREPARED, confirmed phase=PREPARED`

In one immediate recovery transaction, the Core:

1. Checks current RECOVER authority, barrier and Stream.
2. Verifies original-byte provenance and original-invocation linkage.
3. Checks the retained candidate, comparing complete bytes if one exists.
4. Reacquires the needed capacity.
5. Inserts the original candidate—or links to an exact existing candidate.
6. Sets the retained link and advances the permit to PREPARED.
7. Commits.

There is no intermediate BOUND-state update. When the old permit has released its reservations, capacity is reacquired transaction-locally and consumed by materialization in that same transaction. Failure rolls back to the old known-failure row.

The `CANDIDATE_NOT_RETAINED` subtype remains historical metadata after restoration. It is **not counted as current loss once the permit is restored**.

### Complete state-pair matrix

Abbreviations: R=RESERVED, B=BOUND, P=PREPARED, D=PUBLISHED, F=REFUSED, K=KNOWN_FAILURE, I=INTERRUPTED_UNKNOWN, U=UNRESOLVED, Q=QUARANTINED.

| **OLD \\ NEW** | **R** | **B** | **P** | **D** | **F** | **K** | **I** | **U** | **Q** |
| :------------- | ----: | ----: | ----: | ----: | ----: | ----: | ----: | ----: | ----: |
| R              |     ✓ |     ✓ |     — |     — |     ✓ |     C |     ✓ |     ✓ |     ✓ |
| B              |     — |     ✓ |     ✓ |     — |     — |     N |     ✓ |     ✓ |     ✓ |
| P              |     — |     — |     ✓ |     ✓ |     — |     — |     — |     ✓ |     ✓ |
| D              |     — |     — |     — |     ✓ |     — |     — |     — |     ✓ |     ✓ |
| F              |     — |     — |     — |     — |     = |     — |     — |     — |     — |
| K              |     — |     — |     N |     — |     — |   =/N |     — |     — |     N |
| I              |     — |     ✓ |     — |     — |     — |     — |     ✓ |     ✓ |     ✓ |
| U              |     — |     ✓ |     ✓ |     ✓ |     ✓ |   C/N |     ✓ |     ✓ |     ✓ |
| Q              |     — |     — |     — |     — |     — |     — |     — |     — |     = |

- `C`: construction-no-candidate, confirmed phase RESERVED.
- `N`: candidate-not-retained, confirmed phase BOUND.
- `=`: byte-for-byte identical row only.
- K→K permits current-barrier absence revalidation for subtype N; subtype C permits only an identical row.
- Every ✓ remains subject to the phase, field, authority and provenance rules below. A state-pair entry alone never permits a skipped phase.

### Confirmed-phase matrix

| **OLD phase → NEW phase**          | **Permitted OLD states** | **Required NEW state** | **Required proof and boundary**                                                                                                                  |
| :--------------------------------- | :----------------------- | :--------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------- |
| RESERVED → BOUND                   | R, I, U                  | B                      | Original candidate; complete first binding; reacquired holds where needed; binding transaction.                                                  |
| BOUND → PREPARED                   | B, U, K/N                | P                      | Immutable candidate tuple; exact original bytes or established retained custody; retained relationship; atomic materialization/link transaction. |
| PREPARED → PUBLISHED               | P, U                     | D                      | Verified retained candidate and durable publication receipt; publication transaction.                                                            |
| Same phase                         | As state matrix permits  | Must match that phase  | Reconciliation does not invent or advance a phase.                                                                                               |
| Any regression or other phase jump | None                     | Forbidden              | Rejected by trigger.                                                                                                                             |

For U→P, the old phase must be BOUND or PREPARED. For U→D, it must be PREPARED or PUBLISHED. An old RESERVED phase cannot reach either target directly.

Same-phase U→P requires an existing proven PREPARED relationship. Same-phase U→D requires an existing proven publication relationship and receipt. Metadata similarity alone is insufficient.

Ordinary progression requires current WRITE authority and writer credentials. Recovery-only progression requires RECOVER, Session RECOVERING, a current barrier and current `resolution_epoch`. The trigger below enforces the corresponding durable epoch shapes; the Core checks actual authority and byte provenance.

### Complete matching permit table

The composite parent keys must have these definitions in the initial V2 schema. These restate the two existing parent-key indexes, not additional indexes or instructions to modify an existing database:

`CREATE UNIQUE INDEX streams_scope_identity`

`ON streams(id, session_id);`

`CREATE UNIQUE INDEX records_scope_identity`

`ON records(id, session_id, stream_id);`

`CREATE TABLE permits (`

`    id TEXT PRIMARY KEY NOT NULL,`

`    session_id TEXT NOT NULL,`

`    stream_id TEXT NOT NULL,`

`    writer_epoch INTEGER NOT NULL,`

`    invocation_no INTEGER NOT NULL,`

`    origin TEXT NOT NULL,`

`state TEXT NOT NULL,`

`    last_confirmed_phase TEXT NOT NULL,`

`    admitted INTEGER,`

`    record_id TEXT,`

`    sequence INTEGER,`

`    kind TEXT,`

`    candidate_length INTEGER,`

`    candidate_digest TEXT,`

`    retained_record_id TEXT,`

`    failure_kind TEXT,`

`    block_reason TEXT,`

`    ack_observed INTEGER,`

`    resolution_epoch INTEGER,`

`    reserve_record INTEGER NOT NULL,`

`    reserve_ride INTEGER NOT NULL,`

`    reserved_payload_bytes INTEGER NOT NULL,`

`CONSTRAINT p_id CHECK (`

`        length(id) > 0 AND length(session_id) > 0`

`AND length(stream_id) > 0`

`),`

`CONSTRAINT p_counters CHECK (`

`        writer_epoch BETWEEN 1 AND 9007199254740991`

`AND invocation_no BETWEEN 1 AND 9007199254740991`

`),`

`CONSTRAINT p_origin CHECK (`

`        origin IN ('COORDINATOR','DIRECT_APPEND','RECOVERY_SURVIVOR')`

`),`

`CONSTRAINT p_state CHECK (`

`state IN (`

`'RESERVED','BOUND','PREPARED','PUBLISHED','REFUSED',`

`'KNOWN_FAILURE','INTERRUPTED_UNKNOWN','UNRESOLVED',`

`'QUARANTINED'`

`)`

`),`

`CONSTRAINT p_phase CHECK (`

`        last_confirmed_phase IN (`

`'RESERVED','BOUND','PREPARED','PUBLISHED'`

`)`

`),`

`CONSTRAINT p_admitted CHECK (`

`        admitted IS NULL OR admitted IN (0,1)`

`),`

`CONSTRAINT p_origin_admission CHECK (`

`(origin = 'COORDINATOR'`

`AND (admitted IS NOT 0 OR state = 'REFUSED'))`

`OR`

`(origin <> 'COORDINATOR' AND admitted IS NULL)`

`),`

`CONSTRAINT p_candidate_group CHECK (`

`(`

`            record_id IS NULL AND sequence IS NULL AND kind IS NULL`

`AND candidate_length IS NULL AND candidate_digest IS NULL`

`)`

`OR`

`(`

`            record_id IS NOT NULL AND sequence IS NOT NULL`

`AND kind IS NOT NULL AND candidate_length IS NOT NULL`

`AND candidate_digest IS NOT NULL`

`)`

`),`

`CONSTRAINT p_candidate_domain CHECK (`

`        record_id IS NULL OR (`

`            length(record_id) > 0`

`AND sequence BETWEEN 1 AND 9007199254740991`

`AND kind IN ('GPS_POSITION_CALLBACK','CAPTURE_EVENT')`

`AND candidate_length BETWEEN 1 AND 9007199254740991`

`AND length(candidate_digest) = 64`

`AND candidate_digest NOT GLOB '*[^0-9a-f]*'`

`)`

`),`

`CONSTRAINT p_retained_link CHECK (`

`        retained_record_id IS NULL`

`OR (record_id IS NOT NULL AND retained_record_id = record_id)`

`),`

`CONSTRAINT p_phase_fields CHECK (`

`(`

`            last_confirmed_phase = 'RESERVED'`

`AND record_id IS NULL AND retained_record_id IS NULL`

`)`

`OR`

`(`

`            last_confirmed_phase = 'BOUND'`

`AND record_id IS NOT NULL AND retained_record_id IS NULL`

`)`

`OR`

`(`

`            last_confirmed_phase IN ('PREPARED','PUBLISHED')`

`AND record_id IS NOT NULL`

`AND retained_record_id IS NOT NULL`

`)`

`),`

`CONSTRAINT p_state_phase CHECK (`

`(state = 'RESERVED'`

`AND last_confirmed_phase = 'RESERVED'`

`AND admitted IS NULL AND failure_kind IS NULL)`

`OR (state = 'BOUND'`

`AND last_confirmed_phase = 'BOUND'`

`AND failure_kind IS NULL)`

`OR (state = 'PREPARED'`

`AND last_confirmed_phase = 'PREPARED')`

`OR (state = 'PUBLISHED'`

`AND last_confirmed_phase = 'PUBLISHED')`

`OR (state = 'REFUSED'`

`AND last_confirmed_phase = 'RESERVED'`

`AND failure_kind IS NULL`

`AND (origin <> 'COORDINATOR' OR admitted IS 0))`

`OR (state = 'KNOWN_FAILURE' AND (`

`(failure_kind = 'CONSTRUCTION_NO_CANDIDATE'`

`AND last_confirmed_phase = 'RESERVED'`

`AND origin = 'COORDINATOR' AND admitted IS 1)`

`OR`

`(failure_kind = 'CANDIDATE_NOT_RETAINED'`

`AND last_confirmed_phase = 'BOUND')`

`))`

`OR (state = 'INTERRUPTED_UNKNOWN'`

`AND last_confirmed_phase IN ('RESERVED','BOUND')`

`AND failure_kind IS NULL)`

`OR state IN ('UNRESOLVED','QUARANTINED')`

`),`

`CONSTRAINT p_bound_admission CHECK (`

`        last_confirmed_phase = 'RESERVED'`

`OR origin <> 'COORDINATOR'`

`OR admitted IS 1`

`),`

`CONSTRAINT p_failure CHECK (`

`        failure_kind IS NULL`

`OR (`

`            failure_kind = 'CONSTRUCTION_NO_CANDIDATE'`

`AND state = 'KNOWN_FAILURE'`

`AND last_confirmed_phase = 'RESERVED'`

`)`

`OR (`

`            failure_kind = 'CANDIDATE_NOT_RETAINED'`

`AND last_confirmed_phase IN ('BOUND','PREPARED','PUBLISHED')`

`AND state IN (`

`'KNOWN_FAILURE','PREPARED','PUBLISHED',`

`'UNRESOLVED','QUARANTINED'`

`)`

`)`

`),`

`CONSTRAINT p_block CHECK (`

`(state = 'UNRESOLVED'`

`AND block_reason IN ('STORAGE_UNKNOWN','EXACT_UNAVAILABLE')`

`AND block_reason IS NOT NULL)`

`OR`

`(state = 'QUARANTINED'`

`AND block_reason IN (`

`'CANDIDATE_CONFLICT','PROTOCOL_VIOLATION'`

`)`

`AND block_reason IS NOT NULL)`

`OR`

`(state NOT IN ('UNRESOLVED','QUARANTINED')`

`AND block_reason IS NULL)`

`),`

`CONSTRAINT p_ack CHECK (`

`        ack_observed IS NULL`

`OR (`

`            last_confirmed_phase = 'PUBLISHED'`

`AND ack_observed IN (0,1)`

`)`

`),`

`CONSTRAINT p_resolution_epoch CHECK (`

`(resolution_epoch IS NULL`

`OR resolution_epoch BETWEEN 1 AND 9007199254740991)`

`AND (`

`(`

`                origin <> 'RECOVERY_SURVIVOR'`

`AND state <> 'INTERRUPTED_UNKNOWN'`

`AND NOT (`

`state = 'KNOWN_FAILURE'`

`AND failure_kind = 'CANDIDATE_NOT_RETAINED'`

`)`

`)`

`OR resolution_epoch IS NOT NULL`

`)`

`),`

`CONSTRAINT p_reservation CHECK (`

`        reserve_record IN (0,1)`

`AND reserve_ride = reserve_record`

`AND reserved_payload_bytes BETWEEN 0 AND 9007199254740991`

`AND (`

`(reserve_record = 0 AND reserved_payload_bytes = 0)`

`OR`

`(reserve_record = 1 AND reserved_payload_bytes > 0)`

`)`

`),`

`CONSTRAINT p_reservation_state CHECK (`

`state NOT IN ('REFUSED','KNOWN_FAILURE','INTERRUPTED_UNKNOWN')`

`OR reserve_record = 0`

`),`

`CONSTRAINT p_active_reservation CHECK (`

`state NOT IN ('RESERVED','BOUND') OR reserve_record = 1`

`),`

`CONSTRAINT p_retained_reservation CHECK (`

`(`

`            last_confirmed_phase NOT IN ('PREPARED','PUBLISHED')`

`OR reserve_record = 0`

`)`

`AND (`

`            reserve_record = 0`

`OR last_confirmed_phase <> 'BOUND'`

`OR reserved_payload_bytes = candidate_length`

`)`

`),`

`CONSTRAINT fk_permits_session`

`FOREIGN KEY(session_id) REFERENCES sessions(id),`

`CONSTRAINT fk_permits_stream`

`FOREIGN KEY(stream_id, session_id)`

`REFERENCES streams(id, session_id),`

`CONSTRAINT fk_permits_retained`

`FOREIGN KEY(retained_record_id, session_id, stream_id)`

`REFERENCES records(id, session_id, stream_id)`

`) STRICT;`

The existing INSERT guard still requires every origin to enter RESERVED with null candidate/admission/acknowledgement fields and exact initial reservations. The existing permit indexes remain, including the Coordinator-only sequence uniqueness rule A.

The safe-integer constant above is a numeric-domain boundary, not an invented resource default.

## 2. Complete integrated UPDATE guard

**SQLite NULL-semantics correction to the table above:** the KNOWN_FAILURE branch of `p_state_phase` must explicitly require a non-null subtype. Its definitive form is:

`OR (state = 'KNOWN_FAILURE'`

`AND failure_kind IS NOT NULL`

`AND (`

`(failure_kind = 'CONSTRUCTION_NO_CANDIDATE'`

`AND last_confirmed_phase = 'RESERVED'`

`AND origin = 'COORDINATOR' AND admitted IS 1)`

`OR`

`(failure_kind = 'CANDIDATE_NOT_RETAINED'`

`AND last_confirmed_phase = 'BOUND')`

`))`

This prevents a missing subtype from passing a CHECK as SQL UNKNOWN.

The full trigger below includes the state matrix, stepwise phase confirmation, immutable binding, sticky failure subtype, monotone knowledge, reservation preservation, retained-record checks and current-epoch enforcement. It replaces the earlier UPDATE-trigger proposal; the INSERT trigger remains separate.

`CREATE TRIGGER permits_update_guard`

`BEFORE UPDATE ON permits`

`FOR EACH ROW`

`BEGIN`

`SELECT CASE WHEN`

`        NEW.id IS NOT OLD.id`

`OR NEW.session_id IS NOT OLD.session_id`

`OR NEW.stream_id IS NOT OLD.stream_id`

`OR NEW.writer_epoch IS NOT OLD.writer_epoch`

`OR NEW.invocation_no IS NOT OLD.invocation_no`

`OR NEW.origin IS NOT OLD.origin`

`THEN RAISE(ABORT, 'PERMIT_IDENTITY_IMMUTABLE') END;`

`SELECT CASE WHEN`

`(`

`            OLD.state IN ('REFUSED','QUARANTINED')`

`OR (`

`                OLD.state = 'KNOWN_FAILURE'`

`AND OLD.failure_kind = 'CONSTRUCTION_NO_CANDIDATE'`

`)`

`)`

`AND (`

`            NEW.state, NEW.last_confirmed_phase, NEW.admitted,`

`            NEW.record_id, NEW.sequence, NEW.kind,`

`            NEW.candidate_length, NEW.candidate_digest,`

`            NEW.retained_record_id, NEW.failure_kind,`

`            NEW.block_reason, NEW.ack_observed,`

`            NEW.resolution_epoch, NEW.reserve_record,`

`            NEW.reserve_ride, NEW.reserved_payload_bytes`

`) IS NOT (`

`            OLD.state, OLD.last_confirmed_phase, OLD.admitted,`

`            OLD.record_id, OLD.sequence, OLD.kind,`

`            OLD.candidate_length, OLD.candidate_digest,`

`            OLD.retained_record_id, OLD.failure_kind,`

`            OLD.block_reason, OLD.ack_observed,`

`            OLD.resolution_epoch, OLD.reserve_record,`

`            OLD.reserve_ride, OLD.reserved_payload_bytes`

`)`

`THEN RAISE(ABORT, 'PERMIT_TERMINAL_ROW_IMMUTABLE') END;`

`SELECT CASE WHEN NOT (`

`        NEW.state = OLD.state`

`OR (`

`            OLD.state = 'RESERVED'`

`AND NEW.state IN (`

`'BOUND','REFUSED','KNOWN_FAILURE',`

`'INTERRUPTED_UNKNOWN','UNRESOLVED','QUARANTINED'`

`)`

`)`

`OR (`

`            OLD.state = 'BOUND'`

`AND NEW.state IN (`

`'PREPARED','KNOWN_FAILURE',`

`'INTERRUPTED_UNKNOWN','UNRESOLVED','QUARANTINED'`

`)`

`)`

`OR (`

`            OLD.state = 'PREPARED'`

`AND NEW.state IN ('PUBLISHED','UNRESOLVED','QUARANTINED')`

`)`

`OR (`

`            OLD.state = 'PUBLISHED'`

`AND NEW.state IN ('UNRESOLVED','QUARANTINED')`

`)`

`OR (`

`            OLD.state = 'KNOWN_FAILURE'`

`AND OLD.failure_kind = 'CANDIDATE_NOT_RETAINED'`

`AND NEW.state IN ('PREPARED','QUARANTINED')`

`)`

`OR (`

`            OLD.state = 'INTERRUPTED_UNKNOWN'`

`AND NEW.state IN ('BOUND','UNRESOLVED','QUARANTINED')`

`)`

`OR (`

`            OLD.state = 'UNRESOLVED'`

`AND NEW.state IN (`

`'BOUND','PREPARED','PUBLISHED','REFUSED',`

`'KNOWN_FAILURE','INTERRUPTED_UNKNOWN','QUARANTINED'`

`)`

`)`

`)`

`THEN RAISE(ABORT, 'PERMIT_STATE_TRANSITION_FORBIDDEN') END;`

`SELECT CASE WHEN NOT (`

`        NEW.last_confirmed_phase = OLD.last_confirmed_phase`

`OR (`

`            OLD.last_confirmed_phase = 'RESERVED'`

`AND NEW.last_confirmed_phase = 'BOUND'`

`AND OLD.state IN (`

`'RESERVED','INTERRUPTED_UNKNOWN','UNRESOLVED'`

`)`

`AND NEW.state = 'BOUND'`

`AND OLD.failure_kind IS NULL`

`AND NEW.failure_kind IS NULL`

`)`

`OR (`

`            OLD.last_confirmed_phase = 'BOUND'`

`AND NEW.last_confirmed_phase = 'PREPARED'`

`AND (`

`                OLD.state IN ('BOUND','UNRESOLVED')`

`OR (`

`                    OLD.state = 'KNOWN_FAILURE'`

`AND OLD.failure_kind = 'CANDIDATE_NOT_RETAINED'`

`)`

`)`

`AND NEW.state = 'PREPARED'`

`)`

`OR (`

`            OLD.last_confirmed_phase = 'PREPARED'`

`AND NEW.last_confirmed_phase = 'PUBLISHED'`

`AND OLD.state IN ('PREPARED','UNRESOLVED')`

`AND NEW.state = 'PUBLISHED'`

`)`

`)`

`THEN RAISE(ABORT, 'PERMIT_PHASE_STEP_REQUIRED') END;`

`SELECT CASE WHEN OLD.record_id IS NOT NULL AND (`

`        NEW.record_id IS NOT OLD.record_id`

`OR NEW.sequence IS NOT OLD.sequence`

`OR NEW.kind IS NOT OLD.kind`

`OR NEW.candidate_length IS NOT OLD.candidate_length`

`OR NEW.candidate_digest IS NOT OLD.candidate_digest`

`)`

`THEN RAISE(ABORT, 'PERMIT_CANDIDATE_IMMUTABLE') END;`

`SELECT CASE WHEN OLD.retained_record_id IS NOT NULL`

`AND NEW.retained_record_id IS NOT OLD.retained_record_id`

`THEN RAISE(ABORT, 'PERMIT_RETAINED_LINK_IMMUTABLE') END;`

`SELECT CASE WHEN OLD.admitted IS NOT NULL`

`AND NEW.admitted IS NOT OLD.admitted`

`THEN RAISE(ABORT, 'PERMIT_ADMISSION_KNOWLEDGE_IMMUTABLE') END;`

`SELECT CASE WHEN`

`(`

`            OLD.failure_kind IS NOT NULL`

`AND NEW.failure_kind IS NOT OLD.failure_kind`

`)`

`OR (`

`            OLD.failure_kind IS NULL`

`AND NEW.failure_kind IS NOT NULL`

`AND NEW.state <> 'KNOWN_FAILURE'`

`)`

`THEN RAISE(ABORT, 'PERMIT_FAILURE_SUBTYPE_IMMUTABLE') END;`

`SELECT CASE WHEN`

`(OLD.ack_observed IS 1 AND NEW.ack_observed IS NOT 1)`

`OR (OLD.ack_observed IS 0 AND NEW.ack_observed IS NULL)`

`THEN RAISE(ABORT, 'PERMIT_ACK_KNOWLEDGE_REGRESSION') END;`

`SELECT CASE WHEN OLD.resolution_epoch IS NOT NULL AND (`

`        NEW.resolution_epoch IS NULL`

`OR NEW.resolution_epoch < OLD.resolution_epoch`

`)`

`THEN RAISE(ABORT, 'PERMIT_RESOLUTION_EPOCH_REGRESSION') END;`

`SELECT CASE WHEN`

`        NEW.state IN ('UNRESOLVED','QUARANTINED')`

`AND (`

`            NEW.reserve_record IS NOT OLD.reserve_record`

`OR NEW.reserve_ride IS NOT OLD.reserve_ride`

`OR NEW.reserved_payload_bytes IS NOT OLD.reserved_payload_bytes`

`)`

`THEN RAISE(ABORT, 'PERMIT_UNCERTAIN_RESERVATION_PRESERVED') END;`

`SELECT CASE WHEN NEW.record_id IS NOT NULL`

`AND NOT EXISTS (`

`SELECT 1 FROM meta AS m`

`WHERE m.id = 1`

`AND typeof(`

`                  json_extract(m.policy, '$.parser.maxBytes')`

`) = 'integer'`

`AND NEW.candidate_length <=`

`                  json_extract(m.policy, '$.parser.maxBytes')`

`)`

`THEN RAISE(ABORT, 'PERMIT_CANDIDATE_SIZE_INVALID') END;`

`SELECT CASE WHEN`

`        NEW.reserve_record = 1`

`AND NEW.last_confirmed_phase = 'RESERVED'`

`AND NOT EXISTS (`

`SELECT 1 FROM meta AS m`

`WHERE m.id = 1`

`AND typeof(`

`                  json_extract(m.policy, '$.parser.maxBytes')`

`) = 'integer'`

`AND NEW.reserved_payload_bytes =`

`                  json_extract(m.policy, '$.parser.maxBytes')`

`)`

`THEN RAISE(ABORT, 'PERMIT_RESERVED_SIZE_INVALID') END;`

`SELECT CASE WHEN`

`        NEW.last_confirmed_phase IN ('PREPARED','PUBLISHED')`

`AND (`

`            NEW.last_confirmed_phase <> OLD.last_confirmed_phase`

`OR (`

`                OLD.state = 'UNRESOLVED'`

`AND NEW.state IN ('PREPARED','PUBLISHED')`

`)`

`)`

`AND NOT EXISTS (`

`SELECT 1 FROM records AS r`

`WHERE r.id = NEW.retained_record_id`

`AND r.id = NEW.record_id`

`AND r.session_id = NEW.session_id`

`AND r.stream_id = NEW.stream_id`

`AND r.sequence = NEW.sequence`

`AND r.kind = NEW.kind`

`AND r.transport = 'RAHAL_RAW_ENVELOPE_JSON_V1'`

`AND r.length = NEW.candidate_length`

`AND r.digest = NEW.candidate_digest`

`AND r.purged = 0`

`AND r.bytes IS NOT NULL`

`AND length(r.bytes) = NEW.candidate_length`

`)`

`THEN RAISE(ABORT, 'PERMIT_RETAINED_RECORD_REQUIRED') END;`

`SELECT CASE WHEN`

`        NEW.last_confirmed_phase = 'PUBLISHED'`

`AND (`

`            OLD.last_confirmed_phase <> 'PUBLISHED'`

`OR (`

`                OLD.state = 'UNRESOLVED'`

`AND NEW.state = 'PUBLISHED'`

`)`

`)`

`AND NOT EXISTS (`

`SELECT 1 FROM records AS r`

`WHERE r.id = NEW.retained_record_id`

`AND r.session_id = NEW.session_id`

`AND r.stream_id = NEW.stream_id`

`AND r.published = 1`

`AND typeof(r.commit_id) = 'text'`

`AND length(r.commit_id) > length('raw-publication:v1:')`

`AND substr(`

`                  r.commit_id, 1, length('raw-publication:v1:')`

`) = 'raw-publication:v1:'`

`AND typeof(r.ordinal) = 'integer'`

`AND r.ordinal BETWEEN 1 AND 9007199254740991`

`)`

`THEN RAISE(ABORT, 'PERMIT_PUBLICATION_RECEIPT_REQUIRED') END;`

`SELECT CASE WHEN`

`(`

`            NEW.state, NEW.last_confirmed_phase, NEW.admitted,`

`            NEW.record_id, NEW.sequence, NEW.kind,`

`            NEW.candidate_length, NEW.candidate_digest,`

`            NEW.retained_record_id, NEW.failure_kind,`

`            NEW.block_reason, NEW.ack_observed,`

`            NEW.resolution_epoch, NEW.reserve_record,`

`            NEW.reserve_ride, NEW.reserved_payload_bytes`

`) IS NOT (`

`            OLD.state, OLD.last_confirmed_phase, OLD.admitted,`

`            OLD.record_id, OLD.sequence, OLD.kind,`

`            OLD.candidate_length, OLD.candidate_digest,`

`            OLD.retained_record_id, OLD.failure_kind,`

`            OLD.block_reason, OLD.ack_observed,`

`            OLD.resolution_epoch, OLD.reserve_record,`

`            OLD.reserve_ride, OLD.reserved_payload_bytes`

`)`

`AND NOT EXISTS (`

`SELECT 1`

`FROM sessions AS se`

`JOIN streams AS st ON st.session_id = se.id`

`WHERE se.id = NEW.session_id`

`AND st.id = NEW.stream_id`

`AND (`

`(`

`                      se.state IN ('OPEN','CLOSING')`

`AND NEW.origin IN ('COORDINATOR','DIRECT_APPEND')`

`AND st.epoch = NEW.writer_epoch`

`AND NEW.resolution_epoch IS NULL`

`AND OLD.resolution_epoch IS NULL`

`AND OLD.state NOT IN (`

`'INTERRUPTED_UNKNOWN','UNRESOLVED'`

`)`

`AND NOT (`

`                          OLD.state = 'KNOWN_FAILURE'`

`AND OLD.failure_kind = 'CANDIDATE_NOT_RETAINED'`

`)`

`AND NEW.state <> 'INTERRUPTED_UNKNOWN'`

`AND NOT (`

`                          NEW.state = 'KNOWN_FAILURE'`

`AND NEW.failure_kind = 'CANDIDATE_NOT_RETAINED'`

`)`

`AND (`

`(`

`                              se.state = 'OPEN'`

`AND st.admission_state = 'OPEN'`

`)`

`OR`

`(`

`                              st.admission_state = 'CLOSED'`

`AND st.close_high_water IS NOT NULL`

`AND NEW.invocation_no <= st.close_high_water`

`)`

`)`

`)`

`OR`

`(`

`                      se.state = 'RECOVERING'`

`AND st.admission_state = 'CLOSED'`

`AND NEW.resolution_epoch = se.recovery_epoch`

`AND (`

`(`

`                              NEW.origin IN (`

`'COORDINATOR','DIRECT_APPEND'`

`)`

`AND st.epoch > NEW.writer_epoch`

`)`

`OR`

`(`

`                              NEW.origin = 'RECOVERY_SURVIVOR'`

`AND st.epoch >= NEW.writer_epoch`

`)`

`)`

`)`

`)`

`)`

`THEN RAISE(`

`        ABORT,`

`'PERMIT_CURRENT_WRITER_OR_RECOVERY_EPOCH_REQUIRED'`

`) END;`

`END;`

### Enforcement boundary

The trigger verifies structural relationships, not original-byte provenance or account authority. In particular:

- Matching digest/length is **not** candidate-equality proof.
- The Core must compare complete original canonical bytes before inserting/linking a candidate.
- Reconciliation may use previously established atomic retained custody; it cannot manufacture that custody from similar metadata.
- Capacity reacquisition is checked under the same immediate transaction.
- Actual access-context validation, writer verifier and current barrier checks remain mandatory.
- A record insert/link and PREPARED phase confirmation commit atomically.
- Publication and PUBLISHED confirmation commit atomically in a later transaction.
- Same-phase reconciliation allocates neither another candidate nor another receipt.

The source evidence, exact in-flight equation, runtime decision and final consistency verdict follow.

## 3. Exact `maxCoordinatorInFlight` accounting

Use one local handle per invocation. Its charge state is:

`HELD → REGISTERED → RELEASED`

The exact equation is:

`inFlightCharge(t)`

`  = Σ over invocation handles h:`

`      1 if h.chargeState ∈ {HELD, REGISTERED}`

`0 otherwise`

Admission is allowed only when adding one handle keeps this quantity within the explicitly approved `maxCoordinatorInFlight`.

### Lifecycle

| **Step**                     | **Handle and charge**                                                                                                                                                                    |
| :--------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admission-hold reservation   | Create one HELD handle; charge increases by one.                                                                                                                                         |
| Durable permit reservation   | Same handle remains HELD. No second charge.                                                                                                                                              |
| Deferred-slot registration   | Attach the deferred slot to that handle, register it for drain, and change HELD→REGISTERED in one synchronous critical section. No await or user callback occurs during this conversion. |
| Adapter invocation           | Same REGISTERED handle.                                                                                                                                                                  |
| Sink capture and append work | Same handle; sink entry does not acquire another Coordinator charge.                                                                                                                     |
| Durable outcome accounting   | Charge remains present while adapter/sink tasks or accounting remain outstanding.                                                                                                        |
| Slot removal                 | Change to RELEASED and remove the slot only after settlement or the explicit unresolved handoff described below.                                                                         |

The admission hold is **converted**, not added to the registered-slot count. Do not calculate usage by independently adding two collections that can contain the same invocation.

### Release conditions

A registered handle can be released when:

1. Its adapter task and every captured sink task have settled; and
2. Its outcome has been accounted for, **or** an explicit unresolved handoff preserves the permit reference, uncertainty and required candidate custody.

An unresolved handoff cannot conceal a still-running local append task. Retained candidate buffers remain charged to their applicable buffer budget. Durable unresolved reservations remain charged independently.

A drain timeout changes none of these conditions. It neither releases the handle nor cancels accepted work.

A definite reservation failure before adapter invocation releases the unused hold. An uncertain reservation result prevents invocation and requires explicit uncertainty handling.

**Exact regression name:**

`COORDINATOR_ONE_CHARGE_HOLD_TO_SLOT_AND_TIMEOUT`

Required assertions: one charge during conversion, re-entrant close observes the registered slot, nested invocation adds exactly one separate charge, timeout preserves charges, and eventual settlement releases each charge once.

## 4. Phase 2 source evidence

### Inspected identity

`Repository HEAD:`

`e320d65986df2ce5459b623e25ce20c10610a626`

`File:`

`artifacts/rahal/lib/rawEvidence/gpsAdapter.ts`

`Working-file SHA-256:`

`c724ab90486be26fb4b112a3b73767813f6307192ef90dbdaecb4ef16bfae9b2`

`HEAD-blob SHA-256:`

`c724ab90486be26fb4b112a3b73767813f6307192ef90dbdaecb4ef16bfae9b2`

The approved frozen packet identifies inspection candidate:

`63b537a6257cec7a5471dd8d393474a2a6175b8c`

Reference: `attached_assets/0_RAHAL_P2.12_Approved_Frozen_Specification_1793593387740.md:46–54`.

Its adapter blob has the same SHA-256. I also performed direct byte comparisons:

`Working adapter equals HEAD blob byte-for-byte.`

`Working adapter equals frozen P2.12 inspection-candidate blob byte-for-byte.`

This confirms the inspected adapter against that frozen candidate—not merely against this conversation’s description.

**Baseline distinction:** the older P2.11 brief lists the earlier P2.10 hash `dad434d1…`. That is not the later frozen P2.12 adapter baseline. The frozen packet explicitly describes the corrected method resolution at lines 102–106. No Git provenance repair or source modification was performed.

### Relevant exact excerpts

**`sinkMethods()`, lines 70–77:**

`const appendObservation = method('appendObservation');`

`const appendCaptureEvent = method('appendCaptureEvent');`

`// Snapshot methods with the original receiver; leave its state untouched.`

`// Wrappers avoid bind() reading potentially accessor-backed name/length.`

`return {`

`appendObservation: (lease, record) => Reflect.apply(appendObservation, input, [lease, record]),`

`appendCaptureEvent: (lease, record) => Reflect.apply(appendCaptureEvent, input, [lease, record]),`

`};`

**`admit()`, lines 155–158:**

`if (next === null) fail('SEQUENCE_EXHAUSTED');`

`const seq = next;`

`next = seq === Number.MAX_SAFE_INTEGER ? null : seq + 1;`

`return seq; // Before any clock, codec or await; synchronous invocation order.`

**`submit()`, lines 160–168:**

`async function submit<T extends RawObservation | CaptureEvent>(record: T,`

`append: (lease: CaptureLease, record: T) => Promise<SinkResult>, position?: PositionAssessment): Promise<CaptureOutcome<T>> {`

`try {`

`const sinkResult = await append(lease, record);`

`// Sink results belong to the injected boundary. Do not mutate/freeze them.`

`return Object.freeze({ status: 'SINK_RESULT', record, sinkResult, ...(position ? { position } : {}) });`

`} catch {`

`return Object.freeze({ status: 'SINK_FAILURE', code: 'SINK_EXCEPTION', record, ...(position ? { position } : {}) });`

`}`

**`captureCallback()`, lines 171–178:**

`async captureCallback(payload: unknown, supplied?: CaptureLease): Promise<CaptureOutcome<RawObservation>> {`

`let seq: number;`

`try { seq = admit(supplied); } catch (error) { return failure(error, 'ADMISSION'); }`

`let record: RawObservation;`

`let position: PositionAssessment;`

`try {`

`const originalPayload = encodeRawValue(payload, limits);`

`const decoded = decodeRawValue(originalPayload, limits);`

Its construction block ends at **201–202**:

`} catch (error) { return failure(error, 'CONSTRUCTION'); }`

`return submit(record, appendObservation, position);`

**`captureSourceError()`, lines 204–212:**

`async captureSourceError(error: GpsClassifiedError, supplied?: CaptureLease): Promise<CaptureOutcome<CaptureEvent>> {`

`let seq: number;`

`try {`

`// Admission checks must precede construction; invalid classifications`

`// do not consume sequence or retain arbitrary provider messages.`

`if (closed) fail('SESSION_CLOSED');`

`if (typeof error !== 'string' || !Object.hasOwn(eventMapping, error)) fail('INVALID_SOURCE_ERROR');`

`seq = admit(supplied);`

`} catch (cause) { return failure(cause, 'ADMISSION'); }`

Its construction block ends at **227–228**:

`} catch (cause) { return failure(cause, 'CONSTRUCTION'); }`

`return submit(record, appendCaptureEvent);`

### Proven call order

`Coordinator reserves permit and registers slot`

`→ adapter method starts executing synchronously`

`→ admit() allocates sequence`

`→ synchronous construction and receipt clock`

`→ submit()`

`→ append(lease, record) is evaluated`

`→ Reflect.apply invokes the injected sink`

`→ bridge captures this invocation’s permit`

`→ submit() suspends at await`

`→ adapter invocation returns its Promise`

An `async` function does not postpone execution of its body until a later task. The argument to `await` is evaluated first.

**Qualified conclusion:** every inspected path that reaches the sink invokes it before the first await and before the adapter method returns. Admission/construction failures intentionally reach no sink.

### Nested receipt-clock path

For observations:

`captureCallback()`

`→ admit()`

`→ createRawObservation()`

`→ receiptClock()`

`→ possible nested Coordinator invocation`

`→ nested sink capture`

`→ nested frame pop`

`→ outer construction resumes`

`→ outer submit()`

`→ outer sink capture`

The receipt-clock call is direct in `contracts.ts:199–207`. Capture events call it directly at `gpsAdapter.ts:215–217`.

Therefore the nested sink may be invoked first even though the outer sequence was allocated first. Separate frames and registered slots are required; publication order must not be mistaken for source sequence order.

The proposed synchronous bridge preserves this inspected Phase 2 behavior. No Phase 2 change is required.

## 5. Runtime owner decision

Node v26.13.0 / SQLite 3.54.0 remains **proposed, not binary-verified**.

| **Choice**                                                                         | **Consequences**                                                                                                                                                                                                                                           |
| :--------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Approve official Node v26.13.0 with bundled SQLite 3.54.0**                   | Preserve the proposed official distribution profile. Review applicable 3.54.1 fixes and explicitly accept the remaining patch-level risk. Authenticate the archive and verify the actual executable/runtime fingerprint before qualification.              |
| **B. Select a separately authenticated runtime containing SQLite 3.54.1 or later** | Establish a new explicit distribution/version/hash profile. Capture its actual SQLite source ID, compile options and Node API behavior. Recheck the complete schema and concurrency/crash behavior against that profile. No inherited qualification claim. |

Neither choice permits replacing SQLite inside the selected Node binary, using an unapproved custom rebuild, or treating source-header inspection as binary execution evidence.

**Exact owner decision required:** approve A after patch-applicability review, or name and approve the specific authenticated distribution for B. Approval must identify the intended runtime artifact and required fingerprint-verification process before qualification begins.

## 6. Consistency and regression evidence

The complete table, its explicit non-null known-failure correction, and the full trigger above form one consolidated proposal.

| **Invariant**                                          | **Enforcement**                                                                                                                     |
| :----------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------- |
| No K/N→BOUND                                           | State matrix rejects it.                                                                                                            |
| K/N restoration                                        | BOUND→PREPARED phase step; current recovery epoch; immutable candidate; retained relationship; Core provenance and capacity checks. |
| No RESERVED-phase jump to PREPARED/PUBLISHED           | Phase-step guard rejects both, regardless of final-row shape.                                                                       |
| Same-phase U reconciliation                            | Target state must match the stored phase; retained/publication checks apply.                                                        |
| Construction failure cannot acquire a candidate        | Terminal-row guard and RESERVED-phase/null-candidate constraints.                                                                   |
| Refusal cannot become admitted                         | Terminal-row guard and admission constraints.                                                                                       |
| Binding cannot change                                  | Candidate immutability guard.                                                                                                       |
| Writer/invocation identity cannot change               | Identity guard.                                                                                                                     |
| Failure subtype cannot be replaced/cleared             | Sticky-subtype guard.                                                                                                               |
| Quarantine cannot reverse                              | Terminal-row guard.                                                                                                                 |
| Uncertainty cannot release reservations                | Reservation-preservation guard.                                                                                                     |
| RECOVERY_SURVIVOR cannot use ordinary writer authority | Epoch guard’s ordinary branch excludes it.                                                                                          |
| No digest-only restoration                             | Mandatory Core provenance and full-byte comparison; SQL metadata matching is expressly insufficient.                                |
| Idempotent repeated row                                | Identical state/phase/fields pass without advancing knowledge or allocating anything.                                               |

Required future tests, without an execution claim:

`PERMIT_STATE_PHASE_EXHAUSTIVE`

`PERMIT_KNOWN_FAILURE_NULL_SUBTYPE_REJECTED`

`PERMIT_CANDIDATE_NOT_RETAINED_RESTORES_TO_PREPARED_ONLY`

`PERMIT_RESERVED_PHASE_CANNOT_SKIP_BOUND`

`PERMIT_BOUND_PHASE_CANNOT_SKIP_PREPARED`

`PERMIT_SAME_PHASE_RECONCILIATION_PROOF`

`PERMIT_RESTORATION_CAPACITY_ATOMICITY`

`PERMIT_IMMUTABLE_BINDING_AND_FAILURE_SUBTYPE`

`PERMIT_TERMINAL_ROWS_IDENTICAL_ONLY`

`PERMIT_UNCERTAIN_RESERVATIONS_PRESERVED`

`PERMIT_RECOVERY_ORIGIN_AND_EPOCH_MATRIX`

`PERMIT_RETAINED_RECORD_AND_RECEIPT_REQUIRED`

`PERMIT_EXACT_BYTES_NOT_METADATA_EQUALITY`

`COORDINATOR_ONE_CHARGE_HOLD_TO_SLOT_AND_TIMEOUT`

`PERMIT_STATE_PHASE_EXHAUSTIVE` must exercise every ordered state pair and old/new phase pair, across all origins, using valid witnesses for conditional cells and negative variants for each required field/proof. It must not assert that every ✓ accepts arbitrary row contents.

Capacity, fence-takeover and competing-publication tests require independent connections/actors. Crash tests require subprocess interruption. None has been run.

**DESIGN DEFECTS CLOSED — READY FOR OWNER APPROVAL**

This is a documentary consistency conclusion, not implementation or runtime qualification. Resource values and the runtime choice still require owner approval. No BUILD, test, merge or deployment authorization is implied.

```


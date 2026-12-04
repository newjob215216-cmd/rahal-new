#ifndef RAHAL_CATALOG_CAPTURE_H
#define RAHAL_CATALOG_CAPTURE_H
/* A22 ABI 1: all integer wire fields big endian; cell tags N=0,I=1,T=2.
 * Header: magic[8], version:u32, projectionCount:u32, bytes:u64, rows:u64.
 * Projection: id:u32, width:u16, reserved:u16=0, rows:u32.
 * Cell: tag:u8, bytes:u32, payload (NULL=0, signed int64=8, text=UTF-8).
 * No BLOB/REAL, omitted projection, padding, trailing data or optional field.
 * A preflight receipt is six u64: encodedBytes, rows, cells, logicalBytes,
 * maximumCellBytes, projections. All queries run on the SAME engine/transaction.
 */
#define A22_PROJECTIONS 86
#define A22_HEADER 32
#define A22_SAFE 9007199254740991LL
typedef struct { const char *name; unsigned rows; } A22Index;
static const char *const a22_tables[] = {
  "meta","scopes","sessions","streams","rides","permits","records","invocations","invocation_evidence"
};
static const unsigned a22_table_rows[][3] = {
  {7,0,0},{5,0,3},{6,2,4},{13,1,3},{2,0,1},{24,18,11},{24,29,14},{45,47,8},{48,58,10}
};
static const A22Index a22_indexes[] = {
  {"scopes_ride_identity",3},{"sessions_scope_identity",3},{"sessions_ride_identity",3},
  {"streams_scope_identity",3},{"invocations_namespace_identity",5},{"invocations_scope_identity",6},
  {"invocations_creator_identity",6},{"invocations_adapter_admission_parent",3},{"invocations_stream_number",3},
  {"permits_scope_identity",4},{"permits_candidate_identity",9},{"permits_active_identity",5},
  {"permits_phase_identity",5},{"permits_creator",2},{"permits_candidate_owner",3},{"permits_candidate_record",2},
  {"records_scope_identity",4},{"records_owner_scope_identity",5},{"records_receipt_reference",5},
  {"records_receipt_identity",7},{"records_purged_publication_identity",10},{"records_owner",2},
  {"records_stream_sequence",3},{"publication_identity",2},{"publication_counter_identity",2},{"ride_sequence",3},
  {"journal_invocation_event",3},{"journal_head_identity",5},{"journal_scope_identity",4},
  {"journal_invocation_scope_identity",5},{"journal_position_scope_identity",5},{"journal_purged_input_identity",11},
  {"scopes_account",3},{"sessions_scope",3},{"streams_session",3},{"records_session",3},{"records_pending",4},
  {"records_lifecycle",4},{"permits_stream_state",4},{"permits_session_state",4},{"permits_retained_record",2},
  {"invocations_session",3},{"invocations_canonical_owner",3},{"journal_session",4},
  {"journal_evidence_position",5},{"journal_discovered_record",4},{"sqlite_autoindex_scopes_1",2},
  {"sqlite_autoindex_sessions_1",2},{"sqlite_autoindex_streams_1",2},{"sqlite_autoindex_rides_1",2},
  {"sqlite_autoindex_permits_1",2},{"sqlite_autoindex_records_1",2},{"sqlite_autoindex_invocations_1",2},
  {"sqlite_autoindex_invocation_evidence_1",2}
};
#endif

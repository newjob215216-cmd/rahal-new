/** Historical V1 fixture, copied verbatim from retained sqlite.node.test.ts.
 * Test-only input, not a migration, initializer or supported database opener. */
export const HISTORICAL_V1_FIXTURE30=`
CREATE TABLE meta(id INTEGER PRIMARY KEY CHECK(id=1),version INTEGER NOT NULL,incarnation TEXT NOT NULL,
 next_namespace INTEGER NOT NULL,next_publication INTEGER NOT NULL,policy TEXT NOT NULL);
CREATE TABLE scopes(key TEXT PRIMARY KEY,account_key TEXT NOT NULL,ride_key TEXT NOT NULL,epoch INTEGER NOT NULL,revoked INTEGER NOT NULL);
CREATE TABLE sessions(id TEXT PRIMARY KEY,scope_key TEXT NOT NULL REFERENCES scopes(key),state TEXT NOT NULL,
 recovery_epoch INTEGER NOT NULL DEFAULT 1,manifest TEXT);
CREATE TABLE streams(id TEXT PRIMARY KEY,session_id TEXT NOT NULL REFERENCES sessions(id),epoch INTEGER NOT NULL,
 verifier TEXT NOT NULL,claimed INTEGER NOT NULL DEFAULT 0,clean_close TEXT);
CREATE TABLE records(id TEXT PRIMARY KEY,session_id TEXT NOT NULL REFERENCES sessions(id),
 stream_id TEXT NOT NULL REFERENCES streams(id),ride_key TEXT NOT NULL,sequence INTEGER NOT NULL,kind TEXT NOT NULL,
 transport TEXT NOT NULL,bytes BLOB,digest TEXT NOT NULL,length INTEGER NOT NULL,
 preparing_epoch INTEGER NOT NULL,published INTEGER NOT NULL DEFAULT 0,commit_id TEXT,
 ordinal INTEGER,recovered INTEGER NOT NULL DEFAULT 0,purged INTEGER NOT NULL DEFAULT 0,
 CHECK((published=0 AND commit_id IS NULL AND ordinal IS NULL) OR
 (published=1 AND commit_id IS NOT NULL AND ordinal IS NOT NULL)),
 CHECK((purged=0 AND bytes IS NOT NULL) OR (purged=1 AND bytes IS NULL)));
CREATE TABLE rides(key TEXT PRIMARY KEY,next_ordinal INTEGER NOT NULL);
CREATE INDEX records_session ON records(session_id,id);
CREATE INDEX records_pending ON records(session_id,published,id);
CREATE UNIQUE INDEX publication_identity ON records(commit_id) WHERE commit_id IS NOT NULL;
CREATE UNIQUE INDEX ride_sequence ON records(ride_key,ordinal) WHERE ordinal IS NOT NULL;
`;

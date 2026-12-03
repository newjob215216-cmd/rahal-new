-- Separately named disposable-local prototype. NOT a migration or production SQL.
CREATE ROLE durable_lease_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE
 NOINHERIT NOREPLICATION NOBYPASSRLS;
CREATE SCHEMA durable_lease AUTHORIZATION durable_lease_owner;
SET ROLE durable_lease_owner;
CREATE TABLE durable_lease.authority(
 lease uuid PRIMARY KEY,
 slot text NOT NULL,
 checkout uuid NOT NULL UNIQUE,
 predecessor uuid UNIQUE REFERENCES durable_lease.authority(lease),
 state text NOT NULL CHECK(state IN ('READY','CONSUMED','UNKNOWN','TERMINAL')),
 terminal text CHECK(terminal IN ('COMMIT_CONFIRMED','ROLLBACK_CONFIRMED')),
 backend integer NOT NULL,
 backend_start text NOT NULL,
 xid text NOT NULL,
 session_role name NOT NULL,
 target text NOT NULL,
 database_name name NOT NULL,
 motorcycle text NOT NULL,
 owner_id text NOT NULL,
 epoch text NOT NULL,
 fingerprint text NOT NULL,
 evaluation_at text NOT NULL,
 payload text NOT NULL,
 token text NOT NULL,
 tag bytea NOT NULL,
 guard_name name NOT NULL UNIQUE,
 guard_oid oid NOT NULL,
 consume_xid text,
 CHECK((state='TERMINAL')=(terminal IS NOT NULL))
);
CREATE UNIQUE INDEX one_unresolved_slot ON durable_lease.authority(slot)
 WHERE state IN ('READY','CONSUMED','UNKNOWN');
CREATE TABLE durable_lease.entries(
 lease uuid PRIMARY KEY REFERENCES durable_lease.authority(lease),
 backend integer NOT NULL,xid text NOT NULL,snapshot text NOT NULL
);
REVOKE ALL ON ALL TABLES IN SCHEMA durable_lease FROM PUBLIC,qual_app;
GRANT USAGE ON SCHEMA durable_lease TO qual_app,health_boundary_owner;
GRANT SELECT ON durable_lease.authority TO health_boundary_owner;
GRANT INSERT ON durable_lease.entries TO health_boundary_owner;
RESET ROLE;

-- Native attempt 1 failed closed: a restricted SECURITY DEFINER cannot see the
-- login backend's start time in pg_stat_activity. Keep the incarnation check;
-- expose only THIS backend's start through a fixed, no-argument trusted helper.
-- Owned by the existing disposable bootstrap/issuer administrator, not an
-- ordinary role. No dynamic SQL, caller-selected PID or broad stats grant.
CREATE FUNCTION durable_lease.incarnation()
RETURNS text LANGUAGE sql SECURITY DEFINER
SET search_path=pg_catalog,pg_temp AS $$
 SELECT backend_start::text FROM pg_catalog.pg_stat_activity WHERE pid=pg_backend_pid()
$$;
REVOKE ALL ON FUNCTION durable_lease.incarnation() FROM PUBLIC,qual_app;
GRANT EXECUTE ON FUNCTION durable_lease.incarnation() TO health_boundary_owner;

-- Authority creation/consumption/terminal classification have NO ordinary-role
-- API. Only the separately connected trusted fixture issuer can commit them.
-- No existing function, role membership or accepted object ACL is changed.
CREATE FUNCTION durable_lease.publish(lease_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,pg_temp AS $$
DECLARE a durable_lease.authority%ROWTYPE; o oid; winner text; started text;
BEGIN
 SELECT * INTO a FROM durable_lease.authority WHERE lease=lease_id;
 IF NOT FOUND OR a.state<>'CONSUMED' OR a.consume_xid IS NULL
  OR a.backend<>pg_backend_pid() OR a.xid<>pg_current_xact_id()::text
  OR a.session_role<>session_user OR a.database_name<>current_database()
  OR a.target<>(SELECT target FROM health_private.authority_key)
 THEN RAISE EXCEPTION 'Durable authority rejected' USING ERRCODE='42501'; END IF;
 started:=durable_lease.incarnation();
 IF started IS DISTINCT FROM a.backend_start THEN
  RAISE EXCEPTION 'Backend incarnation rejected' USING ERRCODE='42501'; END IF;
 o:=to_regclass(format('durable_lease.%I',a.guard_name));
 IF o IS NULL OR o<>a.guard_oid OR NOT EXISTS(
  SELECT 1 FROM pg_class WHERE oid=o AND relkind='S'
   AND relowner='durable_lease_owner'::regrole)
 THEN RAISE EXCEPTION 'Missing durable guard' USING ERRCODE='42501'; END IF;
 -- Created and COMMITTED by the independent issuer before any callback.
 -- Unlike transactional DDL/rows, nextval cannot be restored by SAVEPOINT,
 -- ROLLBACK, DISCARD TEMP/ALL, RESET ALL or loss of the calling backend.
 IF nextval(o)<>1 THEN
  RAISE EXCEPTION 'Durable attempt spent' USING ERRCODE='42501'; END IF;
 winner:=health_private.publish_v9(a.payload,a.token,a.tag);
 INSERT INTO durable_lease.entries VALUES(a.lease,pg_backend_pid(),a.xid,winner);
 RETURN winner;
END $$;
ALTER FUNCTION durable_lease.publish(uuid) OWNER TO health_boundary_owner;
REVOKE ALL ON FUNCTION durable_lease.publish(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION durable_lease.publish(uuid) TO qual_app;
